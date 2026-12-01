import 'dotenv/config';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import bcrypt from 'bcryptjs';
import cors from 'cors';
import { stringify } from 'csv-stringify/sync';
import express, { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import jwt from 'jsonwebtoken';
import PDFDocument from 'pdfkit';
import { AuthPurpose, Difficulty, MoodEntry, PrismaClient, User } from '@prisma/client';
import { Resend } from 'resend';
import { z } from 'zod';

const prisma = new PrismaClient();
const app = express();
const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const port = Number(process.env.PORT || 3333);
const apiUrl = process.env.API_URL || `http://localhost:${port}`;
const appUrl = process.env.APP_URL || 'http://localhost:8081';
const emailFrom = process.env.EMAIL_FROM || 'Serena <onboarding@resend.dev>';
const emailDevCode = process.env.EMAIL_DEV_CODE || '123456';
const jwtSecret = process.env.JWT_SECRET || 'serena-dev-secret';

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET é obrigatório em produção.');
}

const moodNoteKey = crypto.createHash('sha256').update(`serena:mood-notes:${jwtSecret}`).digest();
const encryptedNotePrefix = 'serena:v1:';
const authAttempts = new Map<string, { count: number; resetAt: number }>();

type AuthRequest = Request & { userId?: string };

app.use(helmet());
app.use(cors({
  origin: process.env.NODE_ENV === 'production' ? appUrl : true,
  credentials: true,
  exposedHeaders: ['Content-Disposition'],
}));
app.use(express.json({ limit: '1mb' }));
app.use((_req, res, next) => {
  res.set('cache-control', 'no-store');
  next();
});
app.use('/auth', (req, res, next) => {
  const key = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const current = authAttempts.get(key);
  if (!current || current.resetAt <= now) {
    authAttempts.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
    if (authAttempts.size > 10_000) {
      const oldest = authAttempts.keys().next().value;
      if (oldest) authAttempts.delete(oldest);
    }
    return next();
  }
  if (current.count >= 30) {
    return res.status(429).json({ error: 'rate_limited', message: 'Tente novamente em alguns minutos.' });
  }
  current.count += 1;
  next();
});

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  acceptTerms: z.literal(true),
});
const verifyEmailCodeSchema = z.object({
  email: z.string().email(),
  code: z.string().length(6),
  deviceKey: z.string().min(6).optional(),
  deviceLabel: z.string().max(120).optional(),
});
const resendEmailVerificationSchema = z.object({
  email: z.string().email(),
});
const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(4),
  deviceKey: z.string().min(6).optional(),
  deviceLabel: z.string().max(120).optional(),
});
const verify2faSchema = z.object({
  email: z.string().email(),
  code: z.string().length(6),
  deviceKey: z.string().min(6).optional(),
  deviceLabel: z.string().max(120).optional(),
});
const dateOnlySchema = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return Number(value.slice(0, 4)) >= 1000
      && !Number.isNaN(parsed.getTime())
      && parsed.toISOString().slice(0, 10) === value;
  }, 'invalid_date');
const moodSchema = z.object({
  date: dateOnlySchema,
  mood: z.number().int().min(1).max(5),
  note: z.string().max(5000).optional().default(''),
});
const taskSchema = z.object({
  title: z.string().min(1).max(180),
  description: z.string().max(5000).optional(),
  points: z.union([z.literal(10), z.literal(25), z.literal(50)]),
  difficulty: z.nativeEnum(Difficulty),
  category: z.string().min(1).max(60),
});
const preferencesSchema = z.object({
  includeMoodNotesInReports: z.boolean().optional(),
  tutorialCompleted: z.boolean().optional(),
  highContrast: z.boolean().optional(),
  colorVisionMode: z.enum(['default', 'deuteranopia', 'protanopia', 'tritanopia']).optional(),
  largeText: z.boolean().optional(),
});
const plantPurchaseSchema = z.object({
  item: z.enum(['water', 'fertilizer', 'bloom', 'sticker']),
});

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function dateOnly(value: string) {
  return new Date(`${value}T00:00:00.000Z`);
}

function toIsoDate(value: Date) {
  return value.toISOString().split('T')[0];
}

function routeParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value || '';
}

function safeSpreadsheetCell(value: string) {
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

function hashSecret(value: string) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function encryptMoodNote(note: string) {
  if (!note) return '';
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', moodNoteKey, iv);
  const encrypted = Buffer.concat([cipher.update(note, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${encryptedNotePrefix}${iv.toString('base64url')}:${tag.toString('base64url')}:${encrypted.toString('base64url')}`;
}

function decryptMoodNote(note: string | null) {
  if (!note || !note.startsWith(encryptedNotePrefix)) return note || '';
  const [ivEncoded, tagEncoded, encryptedEncoded] = note.slice(encryptedNotePrefix.length).split(':');
  if (!ivEncoded || !tagEncoded || !encryptedEncoded) throw new Error('invalid_encrypted_mood_note');
  const decipher = crypto.createDecipheriv('aes-256-gcm', moodNoteKey, Buffer.from(ivEncoded, 'base64url'));
  decipher.setAuthTag(Buffer.from(tagEncoded, 'base64url'));
  return Buffer.concat([
    decipher.update(Buffer.from(encryptedEncoded, 'base64url')),
    decipher.final(),
  ]).toString('utf8');
}

function publicMood(entry: MoodEntry) {
  return {
    ...entry,
    date: toIsoDate(entry.date),
    note: decryptMoodNote(entry.note),
  };
}

function makeCode() {
  return String(crypto.randomInt(100000, 999999));
}

function makeEmailCode() {
  return resend ? makeCode() : emailDevCode;
}

function makeToken() {
  return crypto.randomBytes(32).toString('hex');
}

function signToken(user: Pick<User, 'id' | 'sessionVersion'>) {
  return jwt.sign({ sub: user.id, sv: user.sessionVersion }, jwtSecret, { expiresIn: '7d' });
}

function publicUser(user: User) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    emailVerified: user.emailVerified,
    points: user.points,
    streak: user.streak,
    breathingSessions: user.breathingSessions,
    includeMoodNotesInReports: user.includeMoodNotesInReports,
    tutorialCompleted: user.tutorialCompleted,
    highContrast: user.highContrast,
    colorVisionMode: user.colorVisionMode,
    largeText: user.largeText,
    termsAccepted: Boolean(user.termsAcceptedAt),
    plantWater: user.plantWater,
    plantFertilizer: user.plantFertilizer,
    plantStickers: user.plantStickers,
    plantGrowth: user.plantGrowth,
    plantBloomed: user.plantBloomed,
  };
}

function deviceKeyFromRequest(req: Request, explicit?: string) {
  if (explicit) return hashSecret(explicit);
  const agent = req.get('user-agent') || 'unknown-device';
  const forwarded = req.get('x-forwarded-for') || req.ip || '';
  return hashSecret(`${agent}|${forwarded}`);
}

async function sendEmail(to: string, subject: string, html: string) {
  if (!resend) return { skipped: true };
  const result = await resend.emails.send({ from: emailFrom, to, subject, html }) as {
    error?: { message?: string };
  };
  if (result.error) {
    const error = new Error(result.error.message || 'email_delivery_failed');
    error.name = 'EmailDeliveryError';
    throw error;
  }
  return { skipped: false };
}

async function createAuthCode(
  email: string,
  purpose: AuthPurpose,
  userId?: string,
  code = makeEmailCode(),
  ttlMs = 10 * 60 * 1000,
) {
  await prisma.authCode.updateMany({
    where: { email, purpose, consumedAt: null },
    data: { consumedAt: new Date() },
  });
  await prisma.authCode.create({
    data: {
      email,
      userId,
      purpose,
      codeHash: hashSecret(code),
      expiresAt: new Date(Date.now() + ttlMs),
    },
  });
  return code;
}

async function sendAuthCode(user: User, purpose: AuthPurpose) {
  const code = await createAuthCode(user.email, purpose, user.id);
  const subject = purpose === AuthPurpose.NEW_DEVICE ? 'Serena: novo acesso' : 'Serena: código de acesso';
  const delivery = await sendEmail(user.email, subject, `
    <div style="font-family:Arial,sans-serif;line-height:1.5">
      <h2>Seu código Serena</h2>
      <p>Use o código abaixo para confirmar o acesso. Ele expira em 10 minutos.</p>
      <p style="font-size:28px;font-weight:700;letter-spacing:4px">${code}</p>
      <p>Se não foi você, ignore este e-mail e revise sua senha.</p>
    </div>
  `);
  return { devCode: delivery.skipped ? code : undefined };
}

async function sendVerificationEmail(user: User) {
  const code = await createAuthCode(user.email, AuthPurpose.VERIFY_EMAIL, user.id, makeEmailCode(), 24 * 60 * 60 * 1000);
  const verifyUrl = `${apiUrl}/auth/verify-email?email=${encodeURIComponent(user.email)}&token=${code}`;
  const delivery = await sendEmail(user.email, 'Serena: confirme seu e-mail', `
    <div style="font-family:Arial,sans-serif;line-height:1.5">
      <h2>Confirme seu e-mail</h2>
      <p>Finalize seu cadastro na Serena usando o código abaixo ou pelo link.</p>
      <p style="font-size:28px;font-weight:700;letter-spacing:4px">${code}</p>
      <p><a href="${verifyUrl}">Confirmar e-mail</a></p>
      <p>O link expira em 24 horas.</p>
    </div>
  `);
  return { devCode: delivery.skipped ? code : undefined };
}

async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.get('authorization');
  const token = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
  if (!token) return res.status(401).json({ error: 'missing_token' });
  try {
    const payload = jwt.verify(token, jwtSecret) as { sub?: string; sv?: number };
    if (!payload.sub || payload.sv === undefined) {
      return res.status(401).json({ error: 'invalid_token' });
    }
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { sessionVersion: true },
    });
    if (!user || user.sessionVersion !== payload.sv) {
      return res.status(401).json({ error: 'invalid_token' });
    }
    req.userId = payload.sub;
    next();
  } catch {
    return res.status(401).json({ error: 'invalid_token' });
  }
}

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'serena-api' });
});

app.get('/health/ready', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ ok: true, service: 'serena-api', database: 'ready' });
  } catch {
    res.status(503).json({ ok: false, service: 'serena-api', database: 'unavailable' });
  }
});

app.post('/auth/register', async (req, res, next) => {
  try {
    const body = registerSchema.parse(req.body);
    const email = normalizeEmail(body.email);
    const passwordHash = await bcrypt.hash(body.password, 12);
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser?.emailVerified) {
      return res.status(409).json({ error: 'already_exists' });
    }
    const user = existingUser
      ? await prisma.user.update({
        where: { id: existingUser.id },
        data: {
          name: body.name.trim(),
          passwordHash,
          termsAcceptedAt: new Date(),
        },
      })
      : await prisma.user.create({
        data: {
          name: body.name.trim(),
          email,
          passwordHash,
          termsAcceptedAt: new Date(),
        },
      });
    const delivery = await sendVerificationEmail(user);
    res.status(existingUser ? 200 : 201).json({
      message: 'verification_email_sent',
      requires2fa: true,
      purpose: 'register',
      devCode: delivery.devCode,
      user: publicUser(user),
    });
  } catch (error) {
    next(error);
  }
});

app.post('/auth/verify-email/resend', async (req, res, next) => {
  try {
    const body = resendEmailVerificationSchema.parse(req.body);
    const email = normalizeEmail(body.email);
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || user.emailVerified) {
      return res.json({ message: 'if_email_needs_verification_email_sent' });
    }
    const delivery = await sendVerificationEmail(user);
    res.json({
      message: 'verification_email_sent',
      requires2fa: true,
      purpose: 'register',
      devCode: delivery.devCode,
    });
  } catch (error) {
    next(error);
  }
});

app.get('/auth/verify-email', async (req, res, next) => {
  try {
    const email = req.query.email ? normalizeEmail(String(req.query.email)) : undefined;
    const token = String(req.query.token || req.query.code || '');
    const authCode = await prisma.authCode.findFirst({
      where: {
        ...(email ? { email } : {}),
        codeHash: hashSecret(token),
        purpose: AuthPurpose.VERIFY_EMAIL,
        consumedAt: null,
        expiresAt: { gt: new Date() },
      },
    });
    if (!authCode?.userId) return res.status(400).send('Link inválido ou expirado.');
    await prisma.$transaction([
      prisma.user.update({ where: { id: authCode.userId }, data: { emailVerified: true } }),
      prisma.authCode.update({ where: { id: authCode.id }, data: { consumedAt: new Date() } }),
    ]);
    res.redirect(`${appUrl}/login?verified=1`);
  } catch (error) {
    next(error);
  }
});

app.post('/auth/verify-email', async (req, res, next) => {
  try {
    const body = verifyEmailCodeSchema.parse(req.body);
    const email = normalizeEmail(body.email);
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(401).json({ error: 'invalid_code' });
    const authCode = await prisma.authCode.findFirst({
      where: {
        email,
        codeHash: hashSecret(body.code),
        purpose: AuthPurpose.VERIFY_EMAIL,
        consumedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });
    if (!authCode) return res.status(401).json({ error: 'invalid_code' });
    const deviceKey = deviceKeyFromRequest(req, body.deviceKey);
    const [verifiedUser] = await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { emailVerified: true } }),
      prisma.authCode.update({ where: { id: authCode.id }, data: { consumedAt: new Date() } }),
      prisma.userDevice.upsert({
        where: { userId_deviceKey: { userId: user.id, deviceKey } },
        update: { trusted: true, label: body.deviceLabel, lastSeenAt: new Date() },
        create: { userId: user.id, deviceKey, label: body.deviceLabel, trusted: true },
      }),
    ]);
    res.json({ token: signToken(verifiedUser), user: publicUser(verifiedUser) });
  } catch (error) {
    next(error);
  }
});

app.post('/auth/login', async (req, res, next) => {
  try {
    const body = loginSchema.parse(req.body);
    const email = normalizeEmail(body.email);
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(401).json({ error: 'invalid_credentials' });
    const validPassword = await bcrypt.compare(body.password, user.passwordHash);
    if (!validPassword) return res.status(401).json({ error: 'invalid_credentials' });
    if (!user.emailVerified) {
      const delivery = await sendVerificationEmail(user);
      return res.status(403).json({
        error: 'email_not_verified',
        message: 'verification_email_sent',
        requires2fa: true,
        purpose: 'register',
        devCode: delivery.devCode,
      });
    }

    const deviceKey = deviceKeyFromRequest(req, body.deviceKey);
    const knownDevice = await prisma.userDevice.findUnique({
      where: { userId_deviceKey: { userId: user.id, deviceKey } },
    });
    const purpose = knownDevice?.trusted ? AuthPurpose.LOGIN : AuthPurpose.NEW_DEVICE;
    const delivery = await sendAuthCode(user, purpose);
    res.json({
      requires2fa: true,
      purpose: purpose === AuthPurpose.NEW_DEVICE ? 'new-device' : 'login',
      devCode: delivery.devCode,
    });
  } catch (error) {
    next(error);
  }
});

app.post('/auth/2fa/verify', async (req, res, next) => {
  try {
    const body = verify2faSchema.parse(req.body);
    const email = normalizeEmail(body.email);
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(401).json({ error: 'invalid_code' });
    const authCode = await prisma.authCode.findFirst({
      where: {
        email,
        codeHash: hashSecret(body.code),
        purpose: { in: [AuthPurpose.LOGIN, AuthPurpose.NEW_DEVICE] },
        consumedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });
    if (!authCode) return res.status(401).json({ error: 'invalid_code' });
    const deviceKey = deviceKeyFromRequest(req, body.deviceKey);
    await prisma.$transaction([
      prisma.authCode.update({ where: { id: authCode.id }, data: { consumedAt: new Date() } }),
      prisma.userDevice.upsert({
        where: { userId_deviceKey: { userId: user.id, deviceKey } },
        update: { trusted: true, label: body.deviceLabel, lastSeenAt: new Date() },
        create: { userId: user.id, deviceKey, label: body.deviceLabel, trusted: true },
      }),
    ]);
    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (error) {
    next(error);
  }
});

app.post('/auth/forgot-password', async (req, res, next) => {
  try {
    const email = normalizeEmail(z.object({ email: z.string().email() }).parse(req.body).email);
    const user = await prisma.user.findUnique({ where: { email } });
    let devToken: string | undefined;
    if (user) {
      const token = makeToken();
      if (!resend) devToken = token;
      await prisma.authCode.create({
        data: {
          email,
          userId: user.id,
          purpose: AuthPurpose.RESET_PASSWORD,
          codeHash: hashSecret(token),
          expiresAt: new Date(Date.now() + 30 * 60 * 1000),
        },
      });
      await sendEmail(email, 'Serena: redefinição de senha', `
        <div style="font-family:Arial,sans-serif;line-height:1.5">
          <h2>Redefinir senha</h2>
          <p>Use este link para criar uma nova senha:</p>
          <p><a href="${appUrl}/login?resetToken=${token}">Redefinir senha</a></p>
          <p>O link expira em 30 minutos.</p>
        </div>
      `);
    }
    res.json({ message: 'if_email_exists_reset_sent', ...(devToken ? { devToken } : {}) });
  } catch (error) {
    next(error);
  }
});

app.post('/auth/reset-password', async (req, res, next) => {
  try {
    const body = z.object({ token: z.string().min(20), password: z.string().min(6) }).parse(req.body);
    const authCode = await prisma.authCode.findFirst({
      where: {
        codeHash: hashSecret(body.token),
        purpose: AuthPurpose.RESET_PASSWORD,
        consumedAt: null,
        expiresAt: { gt: new Date() },
      },
    });
    if (!authCode?.userId) return res.status(400).json({ error: 'invalid_or_expired_token' });
    const passwordHash = await bcrypt.hash(body.password, 12);
    await prisma.$transaction([
      prisma.user.update({
        where: { id: authCode.userId },
        data: { passwordHash, sessionVersion: { increment: 1 } },
      }),
      prisma.authCode.update({ where: { id: authCode.id }, data: { consumedAt: new Date() } }),
      prisma.userDevice.deleteMany({ where: { userId: authCode.userId } }),
    ]);
    res.json({ message: 'password_updated' });
  } catch (error) {
    next(error);
  }
});

app.get('/me', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: req.userId } });
    res.json({ user: publicUser(user) });
  } catch (error) {
    next(error);
  }
});

app.patch('/me/preferences', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const preferences = preferencesSchema.parse(req.body);
    const user = await prisma.user.update({
      where: { id: req.userId },
      data: preferences,
    });
    res.json({ user: publicUser(user) });
  } catch (error) {
    next(error);
  }
});

app.delete('/me', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    await prisma.user.delete({ where: { id: req.userId } });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

app.get('/moods', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const moods = await prisma.moodEntry.findMany({
      where: { userId: req.userId },
      orderBy: { date: 'desc' },
    });
    res.json({ moods: moods.map(publicMood) });
  } catch (error) {
    next(error);
  }
});

app.post('/moods', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const body = moodSchema.parse(req.body);
    const mood = await prisma.moodEntry.upsert({
      where: { userId_date: { userId: req.userId!, date: dateOnly(body.date) } },
      update: { mood: body.mood, note: encryptMoodNote(body.note) },
      create: {
        userId: req.userId!,
        date: dateOnly(body.date),
        mood: body.mood,
        note: encryptMoodNote(body.note),
      },
    });
    res.status(201).json({ mood: publicMood(mood) });
  } catch (error) {
    next(error);
  }
});

app.patch('/moods/:id', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const id = routeParam(req.params.id);
    const body = moodSchema.partial().parse(req.body);
    const mood = await prisma.moodEntry.update({
      where: { id, userId: req.userId! },
      data: {
        mood: body.mood,
        note: body.note === undefined ? undefined : encryptMoodNote(body.note),
        date: body.date ? dateOnly(body.date) : undefined,
      },
    });
    res.json({ mood: publicMood(mood) });
  } catch (error) {
    next(error);
  }
});

app.delete('/moods/:id', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const id = routeParam(req.params.id);
    await prisma.moodEntry.delete({ where: { id, userId: req.userId! } });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

app.get('/tasks', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const tasks = await prisma.task.findMany({ where: { userId: req.userId }, orderBy: { createdAt: 'desc' } });
    res.json({ tasks });
  } catch (error) {
    next(error);
  }
});

app.post('/tasks', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const body = taskSchema.parse(req.body);
    const task = await prisma.task.create({ data: { ...body, userId: req.userId! } });
    res.status(201).json({ task });
  } catch (error) {
    next(error);
  }
});

app.patch('/tasks/:id', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const id = routeParam(req.params.id);
    const body = taskSchema.partial().strict().parse(req.body);
    const task = await prisma.task.update({ where: { id, userId: req.userId! }, data: body });
    res.json({ task });
  } catch (error) {
    next(error);
  }
});

app.post('/tasks/:id/complete', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const id = routeParam(req.params.id);
    const result = await prisma.$transaction(async (transaction) => {
      const completion = await transaction.task.updateMany({
        where: { id, userId: req.userId!, completed: false },
        data: { completed: true, completedAt: new Date() },
      });
      const task = await transaction.task.findFirstOrThrow({
        where: { id, userId: req.userId! },
      });
      const user = completion.count === 1
        ? await transaction.user.update({
          where: { id: req.userId },
          data: { points: { increment: task.points } },
        })
        : await transaction.user.findUniqueOrThrow({ where: { id: req.userId } });
      return { task, user };
    });
    res.json({ task: result.task, user: publicUser(result.user) });
  } catch (error) {
    next(error);
  }
});

app.delete('/tasks/:id', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const id = routeParam(req.params.id);
    await prisma.task.delete({ where: { id, userId: req.userId! } });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

app.get('/rewards/plant', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: req.userId } });
    res.json({ user: publicUser(user) });
  } catch (error) {
    next(error);
  }
});

app.post('/rewards/plant/purchase', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const { item } = plantPurchaseSchema.parse(req.body);
    const costs = { water: 25, fertilizer: 50, bloom: 100, sticker: 75 } as const;
    const cost = costs[item];
    const updated = item === 'water'
      ? await prisma.$executeRaw`
          UPDATE \`User\`
          SET points = points - ${cost},
              plantWater = plantWater + 1,
              plantGrowth = LEAST(100, plantGrowth + 5)
          WHERE id = ${req.userId} AND points >= ${cost}
        `
      : item === 'fertilizer'
        ? await prisma.$executeRaw`
            UPDATE \`User\`
            SET points = points - ${cost},
                plantFertilizer = plantFertilizer + 1,
                plantGrowth = LEAST(100, plantGrowth + 15)
            WHERE id = ${req.userId} AND points >= ${cost}
          `
        : item === 'sticker'
          ? await prisma.$executeRaw`
              UPDATE \`User\`
              SET points = points - ${cost},
                  plantStickers = plantStickers + 1
              WHERE id = ${req.userId} AND points >= ${cost}
            `
          : await prisma.$executeRaw`
              UPDATE \`User\`
              SET points = points - ${cost},
                  plantGrowth = 100,
                  plantBloomed = true
              WHERE id = ${req.userId}
                AND points >= ${cost}
                AND plantGrowth >= 60
            `;

    if (updated !== 1) {
      const current = await prisma.user.findUniqueOrThrow({ where: { id: req.userId } });
      if (current.points < cost) {
        return res.status(400).json({ error: 'insufficient_points' });
      }
      if (item === 'bloom' && current.plantGrowth < 60) {
        return res.status(400).json({ error: 'plant_not_ready' });
      }
      throw new Error('plant_purchase_not_applied');
    }

    const user = await prisma.user.findUniqueOrThrow({ where: { id: req.userId } });
    res.json({ user: publicUser(user), purchased: item, cost });
  } catch (error) {
    next(error);
  }
});

app.post('/wellbeing/sessions', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const body = z.object({ pattern: z.string().min(1), durationSec: z.number().int().min(1) }).parse(req.body);
    const [session, user] = await prisma.$transaction([
      prisma.breathingSession.create({ data: { ...body, userId: req.userId! } }),
      prisma.user.update({ where: { id: req.userId }, data: { breathingSessions: { increment: 1 } } }),
    ]);
    res.status(201).json({ session, user: publicUser(user) });
  } catch (error) {
    next(error);
  }
});

app.get('/reports/dashboard', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const [user, moods, tasks] = await Promise.all([
      prisma.user.findUniqueOrThrow({ where: { id: req.userId } }),
      prisma.moodEntry.findMany({ where: { userId: req.userId }, orderBy: { date: 'desc' }, take: 30 }),
      prisma.task.findMany({ where: { userId: req.userId } }),
    ]);
    const completed = tasks.filter((task) => task.completed);
    const moodAverage = moods.length ? moods.reduce((sum, entry) => sum + entry.mood, 0) / moods.length : null;
    res.json({
      user: publicUser(user),
      moodAverage,
      moodCount: moods.length,
      taskCount: tasks.length,
      tasksCompleted: completed.length,
      pointsEarned: completed.reduce((sum, task) => sum + task.points, 0),
    });
  } catch (error) {
    next(error);
  }
});

app.get('/reports/mood-monthly', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const now = new Date();
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const [user, moods] = await Promise.all([
      prisma.user.findUniqueOrThrow({ where: { id: req.userId } }),
      prisma.moodEntry.findMany({
        where: { userId: req.userId, date: { gte: start } },
        orderBy: { date: 'asc' },
      }),
    ]);
    res.json({
      moods: moods.map((entry) => ({
        date: toIsoDate(entry.date),
        mood: entry.mood,
        ...(user.includeMoodNotesInReports ? { note: decryptMoodNote(entry.note) } : {}),
      })),
    });
  } catch (error) {
    next(error);
  }
});

app.get('/exports/mood.csv', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const [user, moods] = await Promise.all([
      prisma.user.findUniqueOrThrow({ where: { id: req.userId } }),
      prisma.moodEntry.findMany({ where: { userId: req.userId }, orderBy: { date: 'desc' } }),
    ]);
    const csv = stringify(moods.map((entry) => ({
      date: toIsoDate(entry.date),
      mood: entry.mood,
      note: user.includeMoodNotesInReports ? safeSpreadsheetCell(decryptMoodNote(entry.note)) : '',
    })), { header: true });
    res.header('content-type', 'text/csv; charset=utf-8');
    res.attachment('serena-humor.csv').send(csv);
  } catch (error) {
    next(error);
  }
});

app.get('/exports/tasks.csv', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const tasks = await prisma.task.findMany({ where: { userId: req.userId }, orderBy: { createdAt: 'desc' } });
    const csv = stringify(tasks.map((task) => ({
      title: safeSpreadsheetCell(task.title),
      category: safeSpreadsheetCell(task.category),
      difficulty: task.difficulty,
      points: task.points,
      completed: task.completed,
      completedAt: task.completedAt?.toISOString() || '',
    })), { header: true });
    res.header('content-type', 'text/csv; charset=utf-8');
    res.attachment('serena-tarefas.csv').send(csv);
  } catch (error) {
    next(error);
  }
});

app.get('/exports/user-report.pdf', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const [user, moods, tasks] = await Promise.all([
      prisma.user.findUniqueOrThrow({ where: { id: req.userId } }),
      prisma.moodEntry.findMany({ where: { userId: req.userId } }),
      prisma.task.findMany({ where: { userId: req.userId } }),
    ]);
    const completed = tasks.filter((task) => task.completed);
    const avgMood = moods.length ? (moods.reduce((sum, entry) => sum + entry.mood, 0) / moods.length).toFixed(1) : 'sem registros';

    res.header('content-type', 'application/pdf');
    res.attachment('relatorio-serena.pdf');
    const doc = new PDFDocument({ margin: 48 });
    doc.pipe(res);
    doc.fontSize(22).text('Relatório Serena', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(`Usuário: ${user.name}`);
    doc.text(`E-mail: ${user.email}`);
    doc.text(`Gerado em: ${new Date().toLocaleDateString('pt-BR')}`);
    doc.moveDown();
    doc.fontSize(16).text('Resumo');
    doc.fontSize(12).text(`Registros de humor: ${moods.length}`);
    doc.text(`Média de humor: ${avgMood}`);
    doc.text(`Tarefas concluídas: ${completed.length}/${tasks.length}`);
    doc.text(`Pontos: ${user.points}`);
    doc.text(`Sessões de respiração: ${user.breathingSessions}`);
    if (user.includeMoodNotesInReports) {
      const notes = moods
        .map((entry) => ({ date: toIsoDate(entry.date), note: decryptMoodNote(entry.note) }))
        .filter((entry) => entry.note);
      if (notes.length) {
        doc.moveDown();
        doc.fontSize(16).text('Comentários de humor');
        notes.forEach((entry) => doc.fontSize(10).text(`${entry.date}: ${entry.note}`));
      }
    }
    doc.moveDown();
    doc.fontSize(10).fillColor('#666666').text('Dados sensíveis devem ser armazenados e compartilhados com cuidado, conforme LGPD.');
    doc.end();
  } catch (error) {
    next(error);
  }
});

app.get('/bi/user-summary.csv', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const [user, moods, tasks] = await Promise.all([
      prisma.user.findUniqueOrThrow({ where: { id: req.userId } }),
      prisma.moodEntry.findMany({ where: { userId: req.userId } }),
      prisma.task.findMany({ where: { userId: req.userId } }),
    ]);
    const csv = stringify([{
      userId: user.id,
      moodCount: moods.length,
      moodAverage: moods.length ? moods.reduce((sum, entry) => sum + entry.mood, 0) / moods.length : '',
      tasksTotal: tasks.length,
      tasksCompleted: tasks.filter((task) => task.completed).length,
      points: user.points,
      breathingSessions: user.breathingSessions,
    }], { header: true });
    res.header('content-type', 'text/csv; charset=utf-8');
    res.attachment('serena-bi-summary.csv').send(csv);
  } catch (error) {
    next(error);
  }
});

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof z.ZodError) {
    return res.status(400).json({ error: 'validation_error', issues: error.issues });
  }
  if (typeof error === 'object' && error && 'code' in error && error.code === 'P2002') {
    return res.status(409).json({ error: 'already_exists' });
  }
  if (typeof error === 'object' && error && 'code' in error && error.code === 'P2025') {
    return res.status(404).json({ error: 'not_found' });
  }
  if (error instanceof Error && error.name === 'EmailDeliveryError') {
    return res.status(502).json({ error: 'email_delivery_failed', message: error.message });
  }
  console.error(error);
  return res.status(500).json({ error: 'internal_error' });
});

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  app.listen(port, () => {
    console.log(`Serena API listening on ${apiUrl}`);
  });
}

export { app, prisma };
