import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { readJson, removeKey, writeJson } from '../storage';
import {
  ApiError,
  buyPlantItem,
  createTask,
  downloadAuthorizedExport,
  editTask as editTaskApi,
  editMood,
  fetchAppData,
  fetchMonthlyMoodReport,
  finishTask,
  forgotPassword as requestPasswordResetApi,
  loginUser,
  recordBreathingSession,
  registerUser,
  removeMood,
  removeTask,
  removeAccount,
  resendVerificationCode,
  resetPassword as submitPasswordReset,
  saveMood,
  savePreferences,
  verifyEmail,
  verifyLoginCode,
} from '../services/api';
import { colors } from '../theme';

export interface MoodEntry {
  id: string;
  date: string;
  mood: 1 | 2 | 3 | 4 | 5;
  note: string;
}

export interface MoodReportEntry {
  date: string;
  mood: 1 | 2 | 3 | 4 | 5;
  note?: string;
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

export type ColorVisionMode = 'default' | 'deuteranopia' | 'protanopia' | 'tritanopia';

export interface User {
  id?: string;
  name: string;
  email: string;
  points: number;
  streak: number;
  breathingSessions: number;
  emailVerified: boolean;
  includeMoodNotesInReports: boolean;
  tutorialCompleted: boolean;
  highContrast: boolean;
  colorVisionMode: ColorVisionMode;
  largeText: boolean;
  termsAccepted: boolean;
  plantWater: number;
  plantFertilizer: number;
  plantStickers: number;
  plantGrowth: number;
  plantBloomed: boolean;
}

export interface MoodReportResult extends AuthResult {
  moods?: MoodReportEntry[];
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
  resetToken?: string;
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
  requestPasswordReset: (email: string) => Promise<AuthResult>;
  resetPassword: (resetToken: string, password: string) => Promise<AuthResult>;
  logout: () => Promise<void>;
  addMoodEntry: (entry: Omit<MoodEntry, 'id'>) => Promise<AuthResult>;
  updateMoodEntry: (id: string, updates: Partial<MoodEntry>) => Promise<AuthResult>;
  loadMonthlyMoodReport: () => Promise<MoodReportResult>;
  deleteMoodEntry: (id: string) => Promise<AuthResult>;
  addTask: (task: Omit<Task, 'id' | 'completed' | 'createdAt'>) => Promise<AuthResult>;
  editTask: (id: string, updates: Partial<Omit<Task, 'id' | 'createdAt'>>) => Promise<AuthResult>;
  completeTask: (id: string) => Promise<AuthResult>;
  deleteTask: (id: string) => Promise<AuthResult>;
  incrementBreathingSessions: (pattern: string, durationSec: number) => Promise<AuthResult>;
  updatePreferences: (preferences: Partial<Pick<User,
    'includeMoodNotesInReports' | 'tutorialCompleted' | 'highContrast' | 'colorVisionMode' | 'largeText'>>) => Promise<AuthResult>;
  purchasePlantItem: (item: 'water' | 'fertilizer' | 'bloom' | 'sticker') => Promise<AuthResult>;
  deleteAccount: () => Promise<AuthResult>;
  downloadExport: (path: string) => Promise<AuthResult>;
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
  points: 0,
  streak: 0,
  breathingSessions: 0,
  emailVerified: false,
  includeMoodNotesInReports: false,
  tutorialCompleted: false,
  highContrast: false,
  colorVisionMode: 'default',
  largeText: false,
  termsAccepted: false,
  plantWater: 0,
  plantFertilizer: 0,
  plantStickers: 0,
  plantGrowth: 0,
  plantBloomed: false,
};

const achievementsTemplate: Achievement[] = [
  { id: 'a1', title: 'Primeiro Passo', description: 'Complete sua primeira tarefa', icon: '🌱', unlocked: false, pointsRequired: 10, color: colors.success },
  { id: 'a2', title: 'Em Ritmo', description: 'Acumule 100 pontos', icon: '🎵', unlocked: false, pointsRequired: 100, color: colors.info },
  { id: 'a3', title: 'Produtiva', description: 'Acumule 250 pontos', icon: '⚡', unlocked: false, pointsRequired: 250, color: colors.secondary },
  { id: 'a4', title: 'Focada', description: 'Acumule 500 pontos', icon: '🎯', unlocked: false, pointsRequired: 500, color: colors.primary },
  { id: 'a5', title: 'Equilibrada', description: 'Acumule 1000 pontos', icon: '⚖️', unlocked: false, pointsRequired: 1000, color: colors.warning },
  { id: 'a6', title: 'Mestre do Foco', description: 'Acumule 2500 pontos', icon: '🏆', unlocked: false, pointsRequired: 2500, color: colors.brand },
];

const defaultMoodEntries: MoodEntry[] = [];

const defaultTasks: Task[] = [];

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
      const [storedLoggedIn, storedToken, storedUser] = await Promise.all([
        readJson(`${STORAGE_PREFIX}logged_in`, false),
        readJson(`${STORAGE_PREFIX}token`, ''),
        readJson(`${STORAGE_PREFIX}user`, defaultUser),
      ]);
      if (!mounted) return;
      let sessionIsValid = storedLoggedIn && Boolean(storedToken);
      if (sessionIsValid) {
        try {
          const data = await fetchAppData(storedToken);
          if (!mounted) return;
          setUser(data.user);
          setMoodEntries(data.moods);
          setTasks(data.tasks);
        } catch (error) {
          if (error instanceof ApiError && error.status === 401) {
            sessionIsValid = false;
            await Promise.all([
              removeKey(`${STORAGE_PREFIX}logged_in`),
              removeKey(`${STORAGE_PREFIX}token`),
            ]);
          } else {
            setUser(storedUser);
          }
        }
      }
      if (!mounted) return;
      setIsLoggedIn(sessionIsValid);
      setToken(sessionIsValid ? storedToken : '');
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
        ? await registerUser({
          name: payload.name || '',
          email,
          password: payload.password,
          acceptTerms: true,
        })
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
      try {
        const data = await fetchAppData(response.token);
        setUser(data.user);
        setMoodEntries(data.moods);
        setTasks(data.tasks);
      } catch {
        setUser(response.user);
        setMoodEntries([]);
        setTasks([]);
      }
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

  const requestPasswordReset = async (email: string): Promise<AuthResult> => {
    try {
      const result = await requestPasswordResetApi(email.trim().toLowerCase());
      return {
        ok: true,
        message: result.devToken
          ? 'Ambiente local: defina uma nova senha agora.'
          : 'Se o e-mail estiver cadastrado, enviaremos o link de redefinição.',
        resetToken: result.devToken,
      };
    } catch {
      return { ok: false, message: 'Não foi possível solicitar a redefinição.' };
    }
  };

  const resetPassword = async (resetToken: string, password: string): Promise<AuthResult> => {
    try {
      await submitPasswordReset(resetToken, password);
      return { ok: true, message: 'Senha atualizada. Entre novamente.' };
    } catch (error) {
      if (error instanceof ApiError && error.code === 'invalid_or_expired_token') {
        return { ok: false, message: 'O link expirou ou já foi utilizado.' };
      }
      return { ok: false, message: 'Não foi possível atualizar a senha.' };
    }
  };

  const logout = async () => {
    setIsLoggedIn(false);
    setToken('');
    setUser(defaultUser);
    setMoodEntries([]);
    setTasks([]);
    await Promise.all([
      removeKey(`${STORAGE_PREFIX}logged_in`),
      removeKey(`${STORAGE_PREFIX}token`),
      removeKey(`${STORAGE_PREFIX}user`),
    ]);
  };

  const addMoodEntry = async (entry: Omit<MoodEntry, 'id'>): Promise<AuthResult> => {
    try {
      const response = await saveMood(token, entry);
      setMoodEntries((previous) => [
        ...previous.filter((item) => item.date !== response.mood.date),
        response.mood,
      ]);
      return { ok: true };
    } catch {
      return { ok: false, message: 'Não foi possível salvar o registro de humor.' };
    }
  };

  const updateMoodEntry = async (id: string, updates: Partial<MoodEntry>): Promise<AuthResult> => {
    try {
      const response = await editMood(token, id, updates);
      setMoodEntries((previous) => previous.map((entry) => (entry.id === id ? response.mood : entry)));
      return { ok: true };
    } catch {
      return { ok: false, message: 'Não foi possível atualizar o registro.' };
    }
  };

  const deleteMoodEntry = async (id: string): Promise<AuthResult> => {
    try {
      await removeMood(token, id);
      setMoodEntries((previous) => previous.filter((entry) => entry.id !== id));
      return { ok: true };
    } catch {
      return { ok: false, message: 'Não foi possível excluir o registro.' };
    }
  };

  const loadMonthlyMoodReport = async (): Promise<MoodReportResult> => {
    try {
      const response = await fetchMonthlyMoodReport(token);
      return { ok: true, moods: response.moods };
    } catch {
      return { ok: false, message: 'Não foi possível carregar o relatório mensal.' };
    }
  };

  const addTask = async (task: Omit<Task, 'id' | 'completed' | 'createdAt'>): Promise<AuthResult> => {
    try {
      const response = await createTask(token, task);
      setTasks((previous) => [response.task, ...previous]);
      return { ok: true };
    } catch {
      return { ok: false, message: 'Não foi possível criar a tarefa.' };
    }
  };

  const editTask = async (
    id: string,
    updates: Partial<Omit<Task, 'id' | 'createdAt'>>,
  ): Promise<AuthResult> => {
    try {
      const response = await editTaskApi(token, id, updates);
      setTasks((previous) => previous.map((task) => (task.id === id ? response.task : task)));
      return { ok: true };
    } catch {
      return { ok: false, message: 'Não foi possível atualizar a tarefa.' };
    }
  };

  const completeTask = async (id: string): Promise<AuthResult> => {
    try {
      const response = await finishTask(token, id);
      setTasks((previous) => previous.map((item) => (item.id === id ? response.task : item)));
      setUser(response.user);
      return { ok: true };
    } catch {
      return { ok: false, message: 'Não foi possível concluir a tarefa.' };
    }
  };

  const deleteTask = async (id: string): Promise<AuthResult> => {
    try {
      await removeTask(token, id);
      setTasks((previous) => previous.filter((task) => task.id !== id));
      return { ok: true };
    } catch {
      return { ok: false, message: 'Não foi possível excluir a tarefa.' };
    }
  };

  const incrementBreathingSessions = async (pattern: string, durationSec: number): Promise<AuthResult> => {
    try {
      const response = await recordBreathingSession(token, pattern, durationSec);
      setUser(response.user);
      return { ok: true };
    } catch {
      return { ok: false, message: 'Não foi possível registrar a sessão.' };
    }
  };

  const updatePreferences: AppContextType['updatePreferences'] = async (preferences) => {
    try {
      const response = await savePreferences(token, preferences);
      setUser(response.user);
      return { ok: true };
    } catch {
      return { ok: false, message: 'Não foi possível salvar as preferências.' };
    }
  };

  const purchasePlantItem: AppContextType['purchasePlantItem'] = async (item) => {
    try {
      const response = await buyPlantItem(token, item);
      setUser(response.user);
      return { ok: true, message: `${response.cost} pontos trocados com sucesso.` };
    } catch (error) {
      if (error instanceof ApiError && error.code === 'insufficient_points') {
        return { ok: false, message: 'Você ainda não tem pontos suficientes.' };
      }
      if (error instanceof ApiError && error.code === 'plant_not_ready') {
        return { ok: false, message: 'Cuide da planta até 60% antes de fazê-la florescer.' };
      }
      return { ok: false, message: 'Não foi possível concluir a troca.' };
    }
  };

  const deleteAccount = async (): Promise<AuthResult> => {
    try {
      await removeAccount(token);
      await logout();
      return { ok: true };
    } catch {
      return { ok: false, message: 'Não foi possível excluir a conta.' };
    }
  };

  const downloadExport = async (path: string): Promise<AuthResult> => {
    try {
      await downloadAuthorizedExport(path, token);
      return { ok: true };
    } catch {
      return { ok: false, message: 'Não foi possível gerar o arquivo.' };
    }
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
        requestPasswordReset,
        resetPassword,
        logout,
        addMoodEntry,
        updateMoodEntry,
        deleteMoodEntry,
        loadMonthlyMoodReport,
        addTask,
        completeTask,
        editTask,
        deleteTask,
        incrementBreathingSessions,
        updatePreferences,
        purchasePlantItem,
        downloadExport,
        deleteAccount,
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
