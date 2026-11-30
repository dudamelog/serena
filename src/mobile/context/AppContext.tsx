import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { readJson, removeKey, writeJson } from '../storage';
import { ApiError, loginUser, registerUser, resendVerificationCode, verifyEmail, verifyLoginCode } from '../services/api';
import { colors } from '../theme';

export interface MoodEntry {
  id: string;
  date: string;
  mood: 1 | 2 | 3 | 4 | 5;
  note: string;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  points: 10 | 25 | 50;
  difficulty: 'easy' | 'medium' | 'hard';
  completed: boolean;
  completedAt?: string;
  category: string;
  createdAt: string;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  pointsRequired: number;
  color: string;
}

export interface User {
  name: string;
  email: string;
  points: number;
  streak: number;
  breathingSessions: number;
  emailVerified: boolean;
}

type AuthPurpose = 'login' | 'register' | 'new-device';

interface PendingAuth {
  email: string;
  name?: string;
  purpose: AuthPurpose;
  devCode?: string;
}

interface AuthResult {
  ok: boolean;
  message?: string;
}

interface AppContextType {
  isHydrated: boolean;
  user: User;
  isLoggedIn: boolean;
  pendingAuth: PendingAuth | null;
  moodEntries: MoodEntry[];
  tasks: Task[];
  achievements: Achievement[];
  requestAuthCode: (payload: PendingAuth & { password: string }) => Promise<AuthResult>;
  resendAuthCode: () => Promise<AuthResult>;
  verifyAuthCode: (code: string) => Promise<AuthResult>;
  logout: () => Promise<void>;
  addMoodEntry: (entry: Omit<MoodEntry, 'id'>) => void;
  updateMoodEntry: (id: string, updates: Partial<MoodEntry>) => void;
  deleteMoodEntry: (id: string) => void;
  addTask: (task: Omit<Task, 'id' | 'completed' | 'createdAt'>) => void;
  completeTask: (id: string) => void;
  deleteTask: (id: string) => void;
  incrementBreathingSessions: () => void;
}

const STORAGE_PREFIX = 'serena_mobile_';

const today = new Date();
const fmt = (d: Date) => d.toISOString().split('T')[0];
const daysAgo = (n: number) => {
  const d = new Date(today);
  d.setDate(d.getDate() - n);
  return fmt(d);
};

const defaultUser: User = {
  name: 'Visitante',
  email: '',
  points: 385,
  streak: 7,
  breathingSessions: 3,
  emailVerified: false,
};

const achievementsTemplate: Achievement[] = [
  { id: 'a1', title: 'Primeiro Passo', description: 'Complete sua primeira tarefa', icon: '🌱', unlocked: false, pointsRequired: 10, color: colors.success },
  { id: 'a2', title: 'Em Ritmo', description: 'Acumule 100 pontos', icon: '🎵', unlocked: false, pointsRequired: 100, color: colors.info },
  { id: 'a3', title: 'Produtiva', description: 'Acumule 250 pontos', icon: '⚡', unlocked: false, pointsRequired: 250, color: colors.secondary },
  { id: 'a4', title: 'Focada', description: 'Acumule 500 pontos', icon: '🎯', unlocked: false, pointsRequired: 500, color: colors.primary },
  { id: 'a5', title: 'Equilibrada', description: 'Acumule 1000 pontos', icon: '⚖️', unlocked: false, pointsRequired: 1000, color: colors.warning },
  { id: 'a6', title: 'Mestre do Foco', description: 'Acumule 2500 pontos', icon: '🏆', unlocked: false, pointsRequired: 2500, color: colors.brand },
];

const defaultMoodEntries: MoodEntry[] = [
  { id: 'm1', date: daysAgo(6), mood: 3, note: 'Dia tranquilo, consegui me concentrar.' },
  { id: 'm2', date: daysAgo(5), mood: 4, note: 'Produtiva hoje.' },
  { id: 'm3', date: daysAgo(4), mood: 2, note: 'Cansada e ansiosa.' },
  { id: 'm4', date: daysAgo(3), mood: 3, note: 'Equilibrada.' },
  { id: 'm5', date: daysAgo(2), mood: 5, note: 'Excelente. Completei todos os objetivos.' },
  { id: 'm6', date: daysAgo(1), mood: 4, note: 'Respiração ajudou bastante.' },
];

const defaultTasks: Task[] = [
  { id: 't1', title: 'Tomar medicação', description: 'Lembrar no café da manhã', points: 10, difficulty: 'easy', completed: true, completedAt: daysAgo(1), category: 'saúde', createdAt: daysAgo(1) },
  { id: 't2', title: 'Exercício de respiração', description: '10 minutos de respiração guiada', points: 25, difficulty: 'medium', completed: true, completedAt: daysAgo(1), category: 'bem-estar', createdAt: daysAgo(1) },
  { id: 't3', title: 'Organizar mesa de trabalho', points: 10, difficulty: 'easy', completed: false, category: 'organização', createdAt: fmt(today) },
  { id: 't4', title: 'Responder e-mails pendentes', description: 'Separar por prioridade', points: 25, difficulty: 'medium', completed: false, category: 'trabalho', createdAt: fmt(today) },
  { id: 't5', title: 'Caminhar 30 minutos', description: 'Ao ar livre se possível', points: 25, difficulty: 'medium', completed: false, category: 'saúde', createdAt: fmt(today) },
];

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [isHydrated, setIsHydrated] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [pendingAuth, setPendingAuth] = useState<PendingAuth | null>(null);
  const [token, setToken] = useState('');
  const [user, setUser] = useState<User>(defaultUser);
  const [moodEntries, setMoodEntries] = useState<MoodEntry[]>(defaultMoodEntries);
  const [tasks, setTasks] = useState<Task[]>(defaultTasks);

  useEffect(() => {
    let mounted = true;
    async function hydrate() {
      const [storedLoggedIn, storedToken, storedUser, storedMood, storedTasks] = await Promise.all([
        readJson(`${STORAGE_PREFIX}logged_in`, false),
        readJson(`${STORAGE_PREFIX}token`, ''),
        readJson(`${STORAGE_PREFIX}user`, defaultUser),
        readJson(`${STORAGE_PREFIX}mood`, defaultMoodEntries),
        readJson(`${STORAGE_PREFIX}tasks`, defaultTasks),
      ]);
      if (!mounted) return;
      const hasBackendSession = storedLoggedIn && Boolean(storedToken);
      setIsLoggedIn(hasBackendSession);
      setToken(storedToken);
      setUser(hasBackendSession ? storedUser : defaultUser);
      setMoodEntries(storedMood);
      setTasks(storedTasks);
      setIsHydrated(true);
    }
    hydrate();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (isHydrated) writeJson(`${STORAGE_PREFIX}logged_in`, isLoggedIn);
  }, [isHydrated, isLoggedIn]);

  useEffect(() => {
    if (isHydrated) writeJson(`${STORAGE_PREFIX}token`, token);
  }, [isHydrated, token]);

  useEffect(() => {
    if (isHydrated) writeJson(`${STORAGE_PREFIX}user`, user);
  }, [isHydrated, user]);

  useEffect(() => {
    if (isHydrated) writeJson(`${STORAGE_PREFIX}mood`, moodEntries);
  }, [isHydrated, moodEntries]);

  useEffect(() => {
    if (isHydrated) writeJson(`${STORAGE_PREFIX}tasks`, tasks);
  }, [isHydrated, tasks]);

  const achievements = useMemo(
    () => achievementsTemplate.map((achievement) => ({
      ...achievement,
      unlocked: user.points >= achievement.pointsRequired,
    })),
    [user.points],
  );

  const requestAuthCode = async (payload: PendingAuth & { password: string }): Promise<AuthResult> => {
    if (!payload.email || payload.password.length < 4) {
      return { ok: false, message: 'Confira e-mail e senha.' };
    }
    const email = payload.email.trim().toLowerCase();
    try {
      const response = payload.purpose === 'register'
        ? await registerUser({ name: payload.name || '', email, password: payload.password })
        : await loginUser({ email, password: payload.password });
      setPendingAuth({
        email,
        name: payload.name,
        purpose: response.purpose,
        devCode: response.devCode,
      });
      return { ok: true };
    } catch (error) {
      if (error instanceof ApiError && error.code === 'email_not_verified') {
        setPendingAuth({
          email,
          name: payload.name,
          purpose: 'register',
          devCode: typeof error.payload?.devCode === 'string' ? error.payload.devCode : undefined,
        });
        return { ok: true };
      }
      if (error instanceof ApiError && error.code === 'already_exists') {
        return { ok: false, message: 'Este e-mail já está cadastrado.' };
      }
      if (error instanceof ApiError && error.code === 'invalid_credentials') {
        return { ok: false, message: 'E-mail ou senha inválidos.' };
      }
      if (error instanceof ApiError && error.code === 'email_delivery_failed') {
        return { ok: false, message: 'Não foi possível enviar o e-mail. Confira RESEND_API_KEY e EMAIL_FROM.' };
      }
      return { ok: false, message: 'Não foi possível conectar ao backend local.' };
    }
  };

  const resendAuthCode = async (): Promise<AuthResult> => {
    if (!pendingAuth) return { ok: false, message: 'Inicie o cadastro novamente.' };
    if (pendingAuth.purpose !== 'register') {
      return { ok: false, message: 'Volte e entre novamente para gerar outro código.' };
    }
    try {
      const response = await resendVerificationCode({ email: pendingAuth.email });
      setPendingAuth((current) => current ? { ...current, devCode: response.devCode } : current);
      return { ok: true, message: 'Código reenviado.' };
    } catch (error) {
      if (error instanceof ApiError && error.code === 'email_delivery_failed') {
        return { ok: false, message: 'Não foi possível enviar o e-mail. Confira RESEND_API_KEY e EMAIL_FROM.' };
      }
      return { ok: false, message: 'Não foi possível reenviar o código.' };
    }
  };

  const verifyAuthCode = async (code: string): Promise<AuthResult> => {
    if (!pendingAuth) return { ok: false, message: 'Inicie o login novamente.' };
    try {
      const response = pendingAuth.purpose === 'register'
        ? await verifyEmail({ email: pendingAuth.email, code })
        : await verifyLoginCode({ email: pendingAuth.email, code });
      setToken(response.token);
      setUser(response.user);
      setIsLoggedIn(true);
      setPendingAuth(null);
      return { ok: true };
    } catch (error) {
      if (error instanceof ApiError && error.code === 'invalid_code') {
        return { ok: false, message: 'Código inválido ou expirado.' };
      }
      return { ok: false, message: 'Não foi possível validar o código no backend.' };
    }
  };

  const logout = async () => {
    setIsLoggedIn(false);
    setToken('');
    await removeKey(`${STORAGE_PREFIX}logged_in`);
    await removeKey(`${STORAGE_PREFIX}token`);
  };

  const addMoodEntry = (entry: Omit<MoodEntry, 'id'>) => {
    const newEntry: MoodEntry = { ...entry, id: `m${Date.now()}` };
    setMoodEntries((previous) => [...previous.filter((item) => item.date !== entry.date), newEntry]);
  };

  const updateMoodEntry = (id: string, updates: Partial<MoodEntry>) => {
    setMoodEntries((previous) => previous.map((entry) => (entry.id === id ? { ...entry, ...updates } : entry)));
  };

  const deleteMoodEntry = (id: string) => {
    setMoodEntries((previous) => previous.filter((entry) => entry.id !== id));
  };

  const addTask = (task: Omit<Task, 'id' | 'completed' | 'createdAt'>) => {
    setTasks((previous) => [
      ...previous,
      { ...task, id: `t${Date.now()}`, completed: false, createdAt: fmt(new Date()) },
    ]);
  };

  const completeTask = (id: string) => {
    const task = tasks.find((item) => item.id === id);
    if (!task || task.completed) return;
    setTasks((previous) => previous.map((item) => (
      item.id === id ? { ...item, completed: true, completedAt: fmt(new Date()) } : item
    )));
    setUser((current) => ({ ...current, points: current.points + task.points }));
  };

  const deleteTask = (id: string) => {
    setTasks((previous) => previous.filter((task) => task.id !== id));
  };

  const incrementBreathingSessions = () => {
    setUser((current) => ({ ...current, breathingSessions: current.breathingSessions + 1 }));
  };

  return (
    <AppContext.Provider
      value={{
        isHydrated,
        user,
        isLoggedIn,
        pendingAuth,
        moodEntries,
        tasks,
        achievements,
        requestAuthCode,
        resendAuthCode,
        verifyAuthCode,
        logout,
        addMoodEntry,
        updateMoodEntry,
        deleteMoodEntry,
        addTask,
        completeTask,
        deleteTask,
        incrementBreathingSessions,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside AppProvider');
  return context;
}
