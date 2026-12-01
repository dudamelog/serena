import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import { after, before, test } from 'node:test';
import { z } from 'zod';
import { app, prisma } from './index.js';

interface RequestOptions {
  method?: string;
  token?: string;
  origin?: string;
  body?: unknown;
}

interface ApiResponse {
  status: number;
  body: unknown;
  text: string;
  headers: Headers;
}

const authStartSchema = z.object({ devCode: z.string().regex(/^\d{6}$/) });
const authSessionSchema = z.object({ token: z.string().min(1) });
const errorSchema = z.object({ error: z.string() });
const moodSchema = z.object({
  mood: z.object({
    id: z.string(),
    date: z.string(),
    mood: z.number().int().min(1).max(5),
    note: z.string(),
  }),
});
const moodsSchema = z.object({
  moods: z.array(z.object({
    id: z.string(),
    date: z.string(),
    mood: z.number().int().min(1).max(5),
    note: z.string(),
  })),
});
const taskSchema = z.object({
  task: z.object({
    id: z.string(),
    completed: z.boolean(),
  }),
});
const tasksSchema = z.object({
  tasks: z.array(z.object({
    id: z.string(),
    completed: z.boolean(),
  }).passthrough()),
});
const userSchema = z.object({
  user: z.object({
    points: z.number().int(),
    breathingSessions: z.number().int(),
    plantFertilizer: z.number().int(),
    plantGrowth: z.number().int(),
    plantBloomed: z.boolean(),
  }).passthrough(),
});
const monthlySchema = z.object({
  moods: z.array(z.object({
    date: z.string(),
    mood: z.number().int().min(1).max(5),
    note: z.string().optional(),
  })),
});
const dashboardSchema = z.object({
  moodAverage: z.number().nullable(),
  moodCount: z.number().int(),
  taskCount: z.number().int(),
  tasksCompleted: z.number().int(),
  pointsEarned: z.number().int(),
});

let server: Server;
let baseUrl = '';
const emailPrefix = `serena-istqb-${Date.now()}`;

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
  if (options.origin) headers.origin = options.origin;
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

function testEmail(label: string) {
  return `${emailPrefix}-${label}-${randomUUID()}@example.com`;
}

async function createVerifiedUser(label: string) {
  const email = testEmail(label);
  const password = 'SenhaSegura123!';
  const registration = await request('/auth/register', {
    method: 'POST',
    body: { name: `Teste ${label}`, email, password, acceptTerms: true },
  });
  assert.equal(registration.status, 201);
  const registrationBody = authStartSchema.parse(registration.body);
  const verification = await request('/auth/verify-email', {
    method: 'POST',
    body: {
      email,
      code: registrationBody.devCode,
      deviceKey: `device-${randomUUID()}`,
      deviceLabel: 'ISTQB runner',
    },
  });
  assert.equal(verification.status, 200);
  return { email, token: authSessionSchema.parse(verification.body).token };
}

test('TC-AUTH-EPBVA-001 [EP+BVA] valida limites de cadastro e consentimento', async () => {
  const validBase = {
    name: 'AB',
    email: testEmail('register-base'),
    password: '123456',
    acceptTerms: true,
  };
  const invalidPartitions = [
    { id: 'nome abaixo do mínimo', body: { ...validBase, name: 'A' } },
    { id: 'senha abaixo do mínimo', body: { ...validBase, email: testEmail('password-short'), password: '12345' } },
    { id: 'e-mail fora da partição válida', body: { ...validBase, email: 'email-invalido' } },
    { id: 'consentimento falso', body: { ...validBase, email: testEmail('terms-false'), acceptTerms: false } },
    { id: 'consentimento ausente', body: { name: 'AB', email: testEmail('terms-missing'), password: '123456' } },
  ];

  for (const partition of invalidPartitions) {
    const response = await request('/auth/register', { method: 'POST', body: partition.body });
    assert.equal(response.status, 400, partition.id);
    assert.equal(errorSchema.parse(response.body).error, 'validation_error', partition.id);
  }

  const lowerBoundary = await request('/auth/register', {
    method: 'POST',
    body: { ...validBase, email: testEmail('valid-boundary') },
  });
  assert.equal(lowerBoundary.status, 201);
});

test('TC-AUTH-ST-001 [State Transition+BVA] código só confirma uma vez e respeita tamanho', async () => {
  const email = testEmail('auth-state');
  const registration = await request('/auth/register', {
    method: 'POST',
    body: { name: 'Estado Auth', email, password: '123456', acceptTerms: true },
  });
  assert.equal(registration.status, 201);
  const code = authStartSchema.parse(registration.body).devCode;

  assert.equal((await request('/auth/verify-email', {
    method: 'POST',
    body: { email, code: '12345' },
  })).status, 400);
  assert.equal((await request('/auth/verify-email', {
    method: 'POST',
    body: { email, code: '1234567' },
  })).status, 400);
  assert.equal((await request('/auth/verify-email', {
    method: 'POST',
    body: { email, code: code === '000000' ? '999999' : '000000' },
  })).status, 401);

  const verified = await request('/auth/verify-email', {
    method: 'POST',
    body: { email, code, deviceKey: `device-${randomUUID()}` },
  });
  assert.equal(verified.status, 200);
  const token = authSessionSchema.parse(verified.body).token;
  assert.equal((await request('/me', { token })).status, 200);

  const reused = await request('/auth/verify-email', {
    method: 'POST',
    body: { email, code, deviceKey: `device-${randomUUID()}` },
  });
  assert.equal(reused.status, 401);
});

test('TC-MOOD-EPBVA-001 [EP+BVA] valida humor, data, nota e unicidade diária', async () => {
  const user = await createVerifiedUser('mood-boundary');
  const today = new Date().toISOString().split('T')[0];
  const valid = { date: today, mood: 3, note: '' };
  const invalidPartitions = [
    { id: 'humor abaixo do mínimo', body: { ...valid, mood: 0 } },
    { id: 'humor acima do máximo', body: { ...valid, mood: 6 } },
    { id: 'humor não inteiro', body: { ...valid, mood: 2.5 } },
    { id: 'formato de data inválido', body: { ...valid, date: '01/12/2026' } },
    { id: 'dia inexistente', body: { ...valid, date: '2026-02-30' } },
    { id: 'nota acima do máximo', body: { ...valid, note: 'n'.repeat(5001) } },
  ];

  for (const partition of invalidPartitions) {
    const response = await request('/moods', { method: 'POST', token: user.token, body: partition.body });
    assert.equal(response.status, 400, partition.id);
  }

  const lowerBoundary = await request('/moods', {
    method: 'POST',
    token: user.token,
    body: { date: today, mood: 1, note: 'n'.repeat(5000) },
  });
  assert.equal(lowerBoundary.status, 201);
  const first = moodSchema.parse(lowerBoundary.body).mood;

  const upperBoundary = await request('/moods', {
    method: 'POST',
    token: user.token,
    body: { date: today, mood: 5, note: 'atualizada' },
  });
  assert.equal(upperBoundary.status, 201);
  const updated = moodSchema.parse(upperBoundary.body).mood;
  assert.equal(updated.id, first.id);
  assert.equal(updated.mood, 5);
  assert.equal(updated.note, 'atualizada');

  const list = moodsSchema.parse((await request('/moods', { token: user.token })).body);
  assert.equal(list.moods.filter((mood) => mood.date === today).length, 1);
});

test('TC-TASK-EPBVA-ST-001 [EP+BVA+State Transition] valida tarefa e impede atalhos de conclusão', async () => {
  const user = await createVerifiedUser('task-boundary');
  const valid = {
    title: 'T',
    description: '',
    points: 10,
    difficulty: 'easy',
    category: 'c',
  };
  const minimum = await request('/tasks', { method: 'POST', token: user.token, body: valid });
  assert.equal(minimum.status, 201);

  const maximum = await request('/tasks', {
    method: 'POST',
    token: user.token,
    body: { ...valid, title: 't'.repeat(180), category: 'c'.repeat(60) },
  });
  assert.equal(maximum.status, 201);

  const invalidPartitions = [
    { id: 'título vazio', body: { ...valid, title: '' } },
    { id: 'título acima do máximo', body: { ...valid, title: 't'.repeat(181) } },
    { id: 'categoria vazia', body: { ...valid, category: '' } },
    { id: 'categoria acima do máximo', body: { ...valid, category: 'c'.repeat(61) } },
    { id: 'pontuação fora das classes permitidas', body: { ...valid, points: 11 } },
    { id: 'dificuldade desconhecida', body: { ...valid, difficulty: 'extreme' } },
  ];
  for (const partition of invalidPartitions) {
    const response = await request('/tasks', { method: 'POST', token: user.token, body: partition.body });
    assert.equal(response.status, 400, partition.id);
  }

  const transitionTask = taskSchema.parse((await request('/tasks', {
    method: 'POST',
    token: user.token,
    body: { ...valid, title: 'Transição', points: 25, difficulty: 'medium' },
  })).body).task;

  assert.equal((await request(`/tasks/${transitionTask.id}`, {
    method: 'PATCH',
    token: user.token,
    body: { completed: true },
  })).status, 400);
  let persisted = tasksSchema.parse((await request('/tasks', { token: user.token })).body)
    .tasks.find((task) => task.id === transitionTask.id);
  assert.equal(persisted?.completed, false);

  assert.equal((await request(`/tasks/${transitionTask.id}/complete`, {
    method: 'POST',
    token: user.token,
  })).status, 200);
  assert.equal(userSchema.parse((await request('/me', { token: user.token })).body).user.points, 25);

  assert.equal((await request(`/tasks/${transitionTask.id}`, {
    method: 'PATCH',
    token: user.token,
    body: { completed: false },
  })).status, 400);
  assert.equal((await request(`/tasks/${transitionTask.id}/complete`, {
    method: 'POST',
    token: user.token,
  })).status, 200);
  assert.equal(userSchema.parse((await request('/me', { token: user.token })).body).user.points, 25);

  persisted = tasksSchema.parse((await request('/tasks', { token: user.token })).body)
    .tasks.find((task) => task.id === transitionTask.id);
  assert.equal(persisted?.completed, true);
});

test('TC-PLANT-DT-001 [Decision Table] aplica saldo e crescimento nas regras de florescimento', async () => {
  const user = await createVerifiedUser('plant-decisions');
  const databaseUser = await prisma.user.findUniqueOrThrow({ where: { email: user.email } });

  await prisma.user.update({
    where: { id: databaseUser.id },
    data: { points: 99, plantGrowth: 60, plantBloomed: false },
  });
  const insufficient = await request('/rewards/plant/purchase', {
    method: 'POST', token: user.token, body: { item: 'bloom' },
  });
  assert.equal(insufficient.status, 400);
  assert.equal(errorSchema.parse(insufficient.body).error, 'insufficient_points');

  await prisma.user.update({
    where: { id: databaseUser.id },
    data: { points: 100, plantGrowth: 59, plantBloomed: false },
  });
  const notReady = await request('/rewards/plant/purchase', {
    method: 'POST', token: user.token, body: { item: 'bloom' },
  });
  assert.equal(notReady.status, 400);
  assert.equal(errorSchema.parse(notReady.body).error, 'plant_not_ready');

  await prisma.user.update({
    where: { id: databaseUser.id },
    data: { points: 100, plantGrowth: 60, plantBloomed: false },
  });
  const bloom = userSchema.parse((await request('/rewards/plant/purchase', {
    method: 'POST', token: user.token, body: { item: 'bloom' },
  })).body).user;
  assert.equal(bloom.points, 0);
  assert.equal(bloom.plantGrowth, 100);
  assert.equal(bloom.plantBloomed, true);

  await prisma.user.update({
    where: { id: databaseUser.id },
    data: { points: 50, plantGrowth: 95, plantBloomed: false },
  });
  const fertilizer = userSchema.parse((await request('/rewards/plant/purchase', {
    method: 'POST', token: user.token, body: { item: 'fertilizer' },
  })).body).user;
  assert.equal(fertilizer.points, 0);
  assert.equal(fertilizer.plantGrowth, 100);
  assert.equal(fertilizer.plantFertilizer, 1);
});

test('TC-AUTHZ-USE-001 [Use Case] bloqueia edição, conclusão e exclusão de tarefa alheia', async () => {
  const owner = await createVerifiedUser('task-owner');
  const outsider = await createVerifiedUser('task-outsider');
  const task = taskSchema.parse((await request('/tasks', {
    method: 'POST',
    token: owner.token,
    body: { title: 'Privada', description: '', points: 25, difficulty: 'medium', category: 'teste' },
  })).body).task;

  assert.equal((await request(`/tasks/${task.id}`, {
    method: 'PATCH', token: outsider.token, body: { title: 'Invadida' },
  })).status, 404);
  assert.equal((await request(`/tasks/${task.id}/complete`, {
    method: 'POST', token: outsider.token,
  })).status, 404);
  assert.equal((await request(`/tasks/${task.id}`, {
    method: 'DELETE', token: outsider.token,
  })).status, 404);

  const ownerTasks = tasksSchema.parse((await request('/tasks', { token: owner.token })).body);
  assert.equal(ownerTasks.tasks.find((entry) => entry.id === task.id)?.completed, false);
  assert.equal(userSchema.parse((await request('/me', { token: outsider.token })).body).user.points, 0);
});

test('TC-REPORT-USE-BVA-001 [Use Case+BVA] respeita mês, métricas e limites de respiração', async () => {
  const user = await createVerifiedUser('reports');
  const now = new Date();
  const currentMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const previousMonthEnd = new Date(currentMonthStart.getTime() - 24 * 60 * 60 * 1000);
  const currentDate = currentMonthStart.toISOString().split('T')[0];
  const previousDate = previousMonthEnd.toISOString().split('T')[0];

  assert.equal((await request('/moods', {
    method: 'POST', token: user.token, body: { date: previousDate, mood: 1, note: 'anterior' },
  })).status, 201);
  assert.equal((await request('/moods', {
    method: 'POST', token: user.token, body: { date: currentDate, mood: 5, note: 'atual' },
  })).status, 201);

  const monthly = monthlySchema.parse((await request('/reports/mood-monthly', { token: user.token })).body);
  assert.deepEqual(monthly.moods.map((mood) => mood.date), [currentDate]);

  const easyTask = await request('/tasks', {
    method: 'POST', token: user.token,
    body: { title: 'Pendente', description: '', points: 10, difficulty: 'easy', category: 'teste' },
  });
  assert.equal(easyTask.status, 201);
  const completedTask = taskSchema.parse((await request('/tasks', {
    method: 'POST', token: user.token,
    body: { title: 'Concluída', description: '', points: 25, difficulty: 'medium', category: 'teste' },
  })).body).task;
  assert.equal((await request(`/tasks/${completedTask.id}/complete`, {
    method: 'POST', token: user.token,
  })).status, 200);

  const dashboard = dashboardSchema.parse((await request('/reports/dashboard', { token: user.token })).body);
  assert.equal(dashboard.moodCount, 2);
  assert.equal(dashboard.moodAverage, 3);
  assert.equal(dashboard.taskCount, 2);
  assert.equal(dashboard.tasksCompleted, 1);
  assert.equal(dashboard.pointsEarned, 25);

  const invalidSessions = [
    { pattern: '4-4', durationSec: 0 },
    { pattern: '4-4', durationSec: 1.5 },
    { pattern: '', durationSec: 1 },
  ];
  for (const body of invalidSessions) {
    assert.equal((await request('/wellbeing/sessions', {
      method: 'POST', token: user.token, body,
    })).status, 400);
  }
  assert.equal((await request('/wellbeing/sessions', {
    method: 'POST', token: user.token, body: { pattern: '4-4', durationSec: 1 },
  })).status, 201);
  assert.equal(userSchema.parse((await request('/me', { token: user.token })).body).user.breathingSessions, 1);

  assert.equal((await request('/me/preferences', {
    method: 'PATCH', token: user.token, body: { colorVisionMode: 'unknown' },
  })).status, 400);
  const tasksCsv = await request('/exports/tasks.csv', {
    token: user.token,
    origin: 'http://localhost:8083',
  });
  assert.equal(tasksCsv.status, 200);
  assert.match(tasksCsv.headers.get('content-type') || '', /^text\/csv/);
  assert.match(tasksCsv.headers.get('content-disposition') || '', /serena-tarefas\.csv/);
  assert.equal(tasksCsv.headers.get('access-control-expose-headers'), 'Content-Disposition');
});
