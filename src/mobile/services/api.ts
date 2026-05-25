import { Platform } from 'react-native';
import { API_BASE_URL } from '../config';
import { readJson, writeJson } from '../storage';
import type { User } from '../context/AppContext';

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

export async function registerUser(payload: { name: string; email: string; password: string }) {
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
