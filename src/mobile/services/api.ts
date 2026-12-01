import { Linking, Platform } from 'react-native';
import { API_BASE_URL } from '../config';
import { readJson, writeJson } from '../storage';
import type { MoodEntry, MoodReportEntry, Task, User } from '../context/AppContext';

const DEVICE_KEY = 'serena_mobile_device_key';

export type AuthPurpose = 'login' | 'register' | 'new-device';

export interface AuthStartResponse {
  requires2fa: boolean;
  purpose: AuthPurpose;
  devCode?: string;
}

export interface AuthSessionResponse {
  token: string;
  user: User;
}

export class ApiError extends Error {
  status: number;
  code?: string;
  payload?: Record<string, unknown>;

  constructor(message: string, status: number, code?: string, payload?: Record<string, unknown>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.payload = payload;
  }
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'content-type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : {};
  if (!response.ok) {
    throw new ApiError(data.message || data.error || 'Erro ao comunicar com o servidor.', response.status, data.error, data);
  }
  return data as T;
}

export async function getDeviceKey() {
  const stored = await readJson<string | null>(DEVICE_KEY, null);
  if (stored) return stored;
  const random = Math.random().toString(36).slice(2);
  const key = `serena-${Date.now()}-${random}`;
  await writeJson(DEVICE_KEY, key);
  return key;
}

export async function registerUser(payload: { name: string; email: string; password: string; acceptTerms: true }) {
  return apiRequest<AuthStartResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function resendVerificationCode(payload: { email: string }) {
  return apiRequest<AuthStartResponse>('/auth/verify-email/resend', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function loginUser(payload: { email: string; password: string }) {
  const deviceKey = await getDeviceKey();
  return apiRequest<AuthStartResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      ...payload,
      deviceKey,
      deviceLabel: Platform.OS === 'web' ? 'Navegador local' : `Serena ${Platform.OS}`,
    }),
  });
}

export async function verifyEmail(payload: { email: string; code: string }) {
  const deviceKey = await getDeviceKey();
  return apiRequest<AuthSessionResponse>('/auth/verify-email', {
    method: 'POST',
    body: JSON.stringify({
      ...payload,
      deviceKey,
      deviceLabel: Platform.OS === 'web' ? 'Navegador local' : `Serena ${Platform.OS}`,
    }),
  });
}

export async function verifyLoginCode(payload: { email: string; code: string }) {
  const deviceKey = await getDeviceKey();
  return apiRequest<AuthSessionResponse>('/auth/2fa/verify', {
    method: 'POST',
    body: JSON.stringify({
      ...payload,
      deviceKey,
      deviceLabel: Platform.OS === 'web' ? 'Navegador local' : `Serena ${Platform.OS}`,
    }),
  });
}

async function authorizedRequest<T>(path: string, token: string, options: RequestInit = {}) {
  return apiRequest<T>(path, {
    ...options,
    headers: {
      authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });
}

export function forgotPassword(email: string) {
  return apiRequest<{ message: string; devToken?: string }>('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export function resetPassword(token: string, password: string) {
  return apiRequest<{ message: string }>('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ token, password }),
  });
}

export async function fetchAppData(token: string) {
  const [me, moods, tasks] = await Promise.all([
    authorizedRequest<{ user: User }>('/me', token),
    authorizedRequest<{ moods: MoodEntry[] }>('/moods', token),
    authorizedRequest<{ tasks: Task[] }>('/tasks', token),
  ]);
  return { user: me.user, moods: moods.moods, tasks: tasks.tasks };
}

export function fetchMonthlyMoodReport(token: string) {
  return authorizedRequest<{ moods: MoodReportEntry[] }>('/reports/mood-monthly', token);
}

export function saveMood(token: string, entry: Omit<MoodEntry, 'id'>) {
  return authorizedRequest<{ mood: MoodEntry }>('/moods', token, {
    method: 'POST',
    body: JSON.stringify(entry),
  });
}

export function editMood(token: string, id: string, updates: Partial<MoodEntry>) {
  return authorizedRequest<{ mood: MoodEntry }>(`/moods/${id}`, token, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
}

export function removeMood(token: string, id: string) {
  return authorizedRequest<Record<string, never>>(`/moods/${id}`, token, { method: 'DELETE' });
}

export function createTask(token: string, task: Omit<Task, 'id' | 'completed' | 'createdAt'>) {
  return authorizedRequest<{ task: Task }>('/tasks', token, {
    method: 'POST',
    body: JSON.stringify(task),
  });
}

export function editTask(token: string, id: string, updates: Partial<Omit<Task, 'id' | 'createdAt'>>) {
  return authorizedRequest<{ task: Task }>(`/tasks/${id}`, token, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
}

export function finishTask(token: string, id: string) {
  return authorizedRequest<{ task: Task; user: User }>(`/tasks/${id}/complete`, token, {
    method: 'POST',
  });
}

export function removeTask(token: string, id: string) {
  return authorizedRequest<Record<string, never>>(`/tasks/${id}`, token, { method: 'DELETE' });
}

export function recordBreathingSession(token: string, pattern: string, durationSec: number) {
  return authorizedRequest<{ user: User }>('/wellbeing/sessions', token, {
    method: 'POST',
    body: JSON.stringify({ pattern, durationSec }),
  });
}

export function savePreferences(
  token: string,
  preferences: Partial<Pick<User,
    'includeMoodNotesInReports' | 'tutorialCompleted' | 'highContrast' | 'colorVisionMode' | 'largeText'>>,
) {
  return authorizedRequest<{ user: User }>('/me/preferences', token, {
    method: 'PATCH',
    body: JSON.stringify(preferences),
  });
}

export function removeAccount(token: string) {
  return authorizedRequest<Record<string, never>>('/me', token, { method: 'DELETE' });
}

export function buyPlantItem(token: string, item: 'water' | 'fertilizer' | 'bloom' | 'sticker') {
  return authorizedRequest<{ user: User; purchased: string; cost: number }>('/rewards/plant/purchase', token, {
    method: 'POST',
    body: JSON.stringify({ item }),
  });
}

export async function downloadAuthorizedExport(path: string, token: string) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new ApiError('Não foi possível gerar a exportação.', response.status);
  const blob = await response.blob();
  const disposition = response.headers.get('content-disposition') || '';
  const filename = disposition.match(/filename="?([^";]+)"?/)?.[1] || 'serena-export';

  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
    return;
  }

  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  }
  await Linking.openURL(`data:${blob.type};base64,${btoa(binary)}`);
}
