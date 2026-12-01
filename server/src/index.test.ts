import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import { after, before, test } from 'node:test';
import { z } from 'zod';
import { app, prisma } from './index.js';
import { seedDemo } from '../prisma/seed.js';

interface RequestOptions {
  method?: string;
  token?: string;
  body?: unknown;
}

interface ApiResponse {
  status: number;
  body: unknown;
  text: string;
  headers: Headers;
}

const codeResponseSchema = z.object({ devCode: z.string().regex(/^\d{6}$/) });
const tokenResponseSchema = z.object({ token: z.string().min(1) });
const resetResponseSchema = z.object({ devToken: z.string().min(20) });
const moodResponseSchema = z.object({ mood: z.object({ id: z.string().min(1) }) });
const monthlyResponseSchema = z.object({
  moods: z.array(z.object({
    date: z.string(),
    mood: z.number().int().min(1).max(5),
    note: z.string().optional(),
  })),
});
const taskResponseSchema = z.object({ task: z.object({ id: z.string().min(1) }) });
const userResponseSchema = z.object({
  user: z.object({
    points: z.number().int(),
    plantWater: z.number().int(),
    plantGrowth: z.number().int(),
  }),
});
const completionResponseSchema = z.object({ user: z.object({ points: z.number().int() }) });

let server: Server;
let baseUrl = '';
const emailPrefix = `serena-test-${Date.now()}`;

before(async () => {
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => resolve());
  });
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('test_server_address_unavailable');
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await prisma.user.deleteMany({ where: { email: { startsWith: emailPrefix } } });
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  await prisma.$disconnect();
});

async function request(path: string, options: RequestOptions = {}): Promise<ApiResponse> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers['content-type'] = 'application/json';
  if (options.token) headers.authorization = `Bearer ${options.token}`;
  const response = await fetch(`${baseUrl}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  const text = await response.text();
  const body: unknown = text && response.headers.get('content-type')?.includes('application/json')
    ? JSON.parse(text)
    : undefined;
  return { status: response.status, body, text, headers: response.headers };
}

async function createVerifiedUser(label: string) {
  const suffix = `${label}-${randomUUID()}`;
  const email = `${emailPrefix}-${suffix}@example.com`;
  const password = 'SenhaSegura123!';
  const registration = await request('/auth/register', {
    method: 'POST',
    body: { name: `Teste ${label}`, email, password, acceptTerms: true },
  });
  assert.equal(registration.status, 201);
  const registrationBody = codeResponseSchema.parse(registration.body);

  const verification = await request('/auth/verify-email', {
    method: 'POST',
    body: {
      email,
      code: registrationBody.devCode,
      deviceKey: `device-${suffix}`,
      deviceLabel: 'Test runner',
    },
  });
  assert.equal(verification.status, 200);
  const verificationBody = tokenResponseSchema.parse(verification.body);
  return { email, password, token: verificationBody.token };
}

async function deleteAccount(token: string) {
  const response = await request('/me', { method: 'DELETE', token });
  assert.equal(response.status, 204);
}

test('redefinição de senha invalida sessões e exclusão remove a conta', async () => {
  const user = await createVerifiedUser('session');
  assert.equal((await request('/me', { token: user.token })).status, 200);

  const forgot = await request('/auth/forgot-password', {
    method: 'POST',
    body: { email: user.email },
  });
  assert.equal(forgot.status, 200);
  const forgotBody = resetResponseSchema.parse(forgot.body);

  const reset = await request('/auth/reset-password', {
    method: 'POST',
    body: { token: forgotBody.devToken, password: 'NovaSenha456!' },
  });
  assert.equal(reset.status, 200);
  assert.equal((await request('/me', { token: user.token })).status, 401);

  const login = await request('/auth/login', {
    method: 'POST',
    body: {
      email: user.email,
      password: 'NovaSenha456!',
      deviceKey: `new-${randomUUID()}`,
      deviceLabel: 'New test device',
    },
  });
  assert.equal(login.status, 200);
  const loginBody = codeResponseSchema.parse(login.body);
  const verification = await request('/auth/2fa/verify', {
    method: 'POST',
    body: {
      email: user.email,
      code: loginBody.devCode,
      deviceKey: `new-${randomUUID()}`,
      deviceLabel: 'New test device',
    },
  });
  assert.equal(verification.status, 200);
  const freshToken = tokenResponseSchema.parse(verification.body).token;

  await deleteAccount(freshToken);
  assert.equal((await request('/me', { token: freshToken })).status, 401);
});

test('dados são isolados, notas são criptografadas e relatórios respeitam consentimento', async () => {
  const owner = await createVerifiedUser('owner');
  const outsider = await createVerifiedUser('outsider');
  const today = new Date().toISOString().split('T')[0];
  const privateNote = '=SEGREDO_DO_USUARIO';

  const created = await request('/moods', {
    method: 'POST',
    token: owner.token,
    body: { date: today, mood: 4, note: privateNote },
  });
  assert.equal(created.status, 201);
  const moodId = moodResponseSchema.parse(created.body).mood.id;

  const stored = await prisma.moodEntry.findUniqueOrThrow({ where: { id: moodId } });
  assert.notEqual(stored.note, privateNote);
  assert.match(stored.note || '', /^serena:v1:/);

  assert.equal((await request(`/moods/${moodId}`, {
    method: 'PATCH',
    token: outsider.token,
    body: { mood: 1 },
  })).status, 404);
  assert.equal((await request(`/moods/${moodId}`, {
    method: 'DELETE',
    token: outsider.token,
  })).status, 404);

  const privateMonthly = await request('/reports/mood-monthly', { token: owner.token });
  assert.equal(privateMonthly.status, 200);
  assert.equal('note' in monthlyResponseSchema.parse(privateMonthly.body).moods[0], false);
  const privateCsv = await request('/exports/mood.csv', { token: owner.token });
  assert.equal(privateCsv.status, 200);
  assert.equal(privateCsv.text.includes(privateNote), false);

  assert.equal((await request('/me/preferences', {
    method: 'PATCH',
    token: owner.token,
    body: { includeMoodNotesInReports: true },
  })).status, 200);
  const authorizedMonthly = await request('/reports/mood-monthly', { token: owner.token });
  assert.equal(monthlyResponseSchema.parse(authorizedMonthly.body).moods[0].note, privateNote);
  const authorizedCsv = await request('/exports/mood.csv', { token: owner.token });
  assert.match(authorizedCsv.text, /'=SEGREDO_DO_USUARIO/);

  const task = await request('/tasks', {
    method: 'POST',
    token: owner.token,
    body: {
      title: '=HYPERLINK("https://example.invalid")',
      description: '',
      points: 10,
      difficulty: 'easy',
      category: '@categoria',
    },
  });
  assert.equal(task.status, 201);
  const tasksCsv = await request('/exports/tasks.csv', { token: owner.token });
  assert.match(tasksCsv.text, /'=HYPERLINK/);
  assert.match(tasksCsv.text, /'@categoria/);

  await deleteAccount(owner.token);
  await deleteAccount(outsider.token);
});

test('conclusão e compras concorrentes preservam pontos exatamente uma vez', async () => {
  const user = await createVerifiedUser('concurrency');
  const created = await request('/tasks', {
    method: 'POST',
    token: user.token,
    body: {
      title: 'Tarefa concorrente',
      description: '',
      points: 25,
      difficulty: 'medium',
      category: 'teste',
    },
  });
  assert.equal(created.status, 201);
  const taskId = taskResponseSchema.parse(created.body).task.id;

  const completions = await Promise.all(Array.from({ length: 20 }, () => request(`/tasks/${taskId}/complete`, {
    method: 'POST',
    token: user.token,
  })));
  assert.equal(completions.every((response) => response.status === 200), true);
  assert.equal(completions.every((response) => completionResponseSchema.safeParse(response.body).success), true);

  const afterCompletion = userResponseSchema.parse((await request('/me', { token: user.token })).body);
  assert.equal(afterCompletion.user.points, 25);

  const purchases = await Promise.all([
    request('/rewards/plant/purchase', { method: 'POST', token: user.token, body: { item: 'water' } }),
    request('/rewards/plant/purchase', { method: 'POST', token: user.token, body: { item: 'water' } }),
  ]);
  assert.deepEqual(purchases.map((response) => response.status).sort(), [200, 400]);

  const afterPurchase = userResponseSchema.parse((await request('/me', { token: user.token })).body);
  assert.equal(afterPurchase.user.points, 0);
  assert.equal(afterPurchase.user.plantWater, 1);
  assert.equal(afterPurchase.user.plantGrowth, 5);

  await deleteAccount(user.token);
});

test('seed de apresentação é idempotente e não duplica tarefas', async () => {
  await seedDemo(prisma);
  await seedDemo(prisma);
  const demo = await prisma.user.findUniqueOrThrow({
    where: { email: 'demo@serena.app' },
    include: {
      tasks: {
        where: {
          title: { in: ['Tomar medicação', 'Exercício de respiração', 'Planejar semana'] },
        },
      },
    },
  });
  assert.deepEqual(
    demo.tasks.map((task) => task.id).sort(),
    ['demo-task-breathing', 'demo-task-medication', 'demo-task-planning'],
  );
});
