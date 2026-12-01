import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native';
import { ArrowLeft, ArrowRight, X } from 'lucide-react-native';
import { colors, fonts, radii, shadows } from '../theme';
import { touchFeedback } from './ui';

export type TutorialRoute = '/' | '/humor' | '/tarefas' | '/bem-estar' | '/crise' | '/perfil';

interface TargetRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface TutorialTargetContextValue {
  activeTarget: string | null;
  targets: Record<string, TargetRect>;
  targetEvent: { id: string; sequence: number };
  setActiveTarget: (id: string | null) => void;
  updateTarget: (id: string, rect: TargetRect) => void;
  removeTarget: (id: string) => void;
  reportTargetPress: (id: string) => void;
}

const TutorialTargetContext = createContext<TutorialTargetContextValue>({
  activeTarget: null,
  targets: {},
  targetEvent: { id: '', sequence: 0 },
  setActiveTarget: () => undefined,
  updateTarget: () => undefined,
  removeTarget: () => undefined,
  reportTargetPress: () => undefined,
});

export function TutorialTargetProvider({ children }: { children: React.ReactNode }) {
  const [activeTarget, setActiveTarget] = useState<string | null>(null);
  const [targets, setTargets] = useState<Record<string, TargetRect>>({});
  const [targetEvent, setTargetEvent] = useState({ id: '', sequence: 0 });

  const updateTarget = useCallback((id: string, rect: TargetRect) => {
    setTargets((current) => {
      const previous = current[id];
      if (
        previous
        && Math.abs(previous.x - rect.x) < 1
        && Math.abs(previous.y - rect.y) < 1
        && Math.abs(previous.width - rect.width) < 1
        && Math.abs(previous.height - rect.height) < 1
      ) {
        return current;
      }
      return { ...current, [id]: rect };
    });
  }, []);

  const removeTarget = useCallback((id: string) => {
    setTargets((current) => {
      if (!current[id]) return current;
      const next = { ...current };
      delete next[id];
      return next;
    });
  }, []);

  const reportTargetPress = useCallback((id: string) => {
    setTargetEvent((current) => ({ id, sequence: current.sequence + 1 }));
  }, []);

  const value = useMemo(() => ({
    activeTarget,
    targets,
    targetEvent,
    setActiveTarget,
    updateTarget,
    removeTarget,
    reportTargetPress,
  }), [activeTarget, removeTarget, reportTargetPress, targetEvent, targets, updateTarget]);

  return (
    <TutorialTargetContext.Provider value={value}>
      <View style={styles.providerRoot}>{children}</View>
    </TutorialTargetContext.Provider>
  );
}

export function GuideTarget({
  id,
  children,
  style,
}: {
  id: string;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const ref = useRef<View>(null);
  const { activeTarget, updateTarget, removeTarget } = useContext(TutorialTargetContext);
  const { width, height } = useWindowDimensions();

  const measure = useCallback(() => {
    const node = ref.current as (View & {
      getBoundingClientRect?: () => { left: number; top: number; width: number; height: number };
    }) | null;
    const webRect = node?.getBoundingClientRect?.();
    if (webRect && webRect.width > 0 && webRect.height > 0) {
      updateTarget(id, {
        x: webRect.left,
        y: webRect.top,
        width: webRect.width,
        height: webRect.height,
      });
      return;
    }
    node?.measureInWindow((x, y, measuredWidth, measuredHeight) => {
      if (measuredWidth > 0 && measuredHeight > 0) {
        updateTarget(id, { x, y, width: measuredWidth, height: measuredHeight });
      }
    });
  }, [id, updateTarget]);

  useEffect(() => {
    const frame = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(frame);
  }, [activeTarget, height, measure, width]);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const node = ref.current as unknown as HTMLElement | null;
    if (!node) return undefined;
    let frame = 0;
    const measureAfterScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    const scrollContainers: HTMLElement[] = [];
    let parent = node.parentElement;
    while (parent) {
      scrollContainers.push(parent);
      parent = parent.parentElement;
    }
    scrollContainers.forEach((container) => container.addEventListener('scroll', measureAfterScroll, { passive: true }));
    return () => {
      scrollContainers.forEach((container) => container.removeEventListener('scroll', measureAfterScroll));
      cancelAnimationFrame(frame);
    };
  }, [measure]);

  useEffect(() => () => {
    removeTarget(id);
  }, [id, removeTarget]);

  return (
    <View ref={ref} collapsable={false} onLayout={measure} style={style}>
      {children}
    </View>
  );
}

export function useTutorialGuide() {
  return useContext(TutorialTargetContext);
}

interface TutorialStep {
  kind: 'welcome' | 'coach' | 'finish';
  route: TutorialRoute;
  area: string;
  title: string;
  body: string;
  nextLabel: string;
  targetId?: string;
  shape?: 'circle' | 'rounded';
  hint?: string;
}

const steps: TutorialStep[] = [
  {
    kind: 'welcome',
    route: '/',
    area: 'Boas-vindas',
    title: 'Olá, eu sou a Serena',
    body: 'Sou sua planta companheira. Vou mostrar onde ficam as funções principais e como usar cada área, um passo de cada vez.',
    nextLabel: 'Próximo',
  },
  {
    kind: 'coach',
    route: '/',
    area: 'Humor',
    title: 'Toque em Humor',
    body: 'O ícone de rosto na barra inferior abre o registro diário. O restante da tela fica escurecido para indicar exatamente onde agir.',
    hint: 'Este círculo marca o ponto de acesso.',
    nextLabel: 'Abrir Humor',
    targetId: 'tab-humor',
    shape: 'circle',
  },
  {
    kind: 'coach',
    route: '/humor',
    area: 'Humor · passo 1 de 3',
    title: 'Escolha como você está',
    body: 'Toque no emoji que mais se aproxima do momento. No exemplo, “Bom” está selecionado apenas para demonstrar.',
    hint: 'A escolha gera uma mensagem de acolhimento, sem julgamento.',
    nextLabel: 'Próximo passo',
    targetId: 'mood-good',
    shape: 'circle',
  },
  {
    kind: 'coach',
    route: '/humor',
    area: 'Humor · passo 2 de 3',
    title: 'Adicione contexto, se quiser',
    body: 'A nota é opcional. Ela ajuda a lembrar o que aconteceu, mas você controla se esse texto entra nos relatórios.',
    hint: 'O texto exibido é um exemplo e não será salvo.',
    nextLabel: 'Próximo passo',
    targetId: 'mood-note',
    shape: 'rounded',
  },
  {
    kind: 'coach',
    route: '/humor',
    area: 'Humor · passo 3 de 3',
    title: 'Confirme o registro',
    body: 'Depois de revisar o emoji e a nota, este botão cria o registro do dia. Durante o guia, nenhum dado é enviado.',
    hint: 'Na utilização normal, toque uma vez e aguarde a confirmação.',
    nextLabel: 'Conhecer Tarefas',
    targetId: 'mood-save',
    shape: 'rounded',
  },
  {
    kind: 'coach',
    route: '/humor',
    area: 'Tarefas',
    title: 'Organize o próximo passo',
    body: 'Em Tarefas, você define dificuldade, conclui atividades e recebe pontos para cuidar da planta Serena.',
    hint: 'Fácil, médio e difícil rendem 10, 25 e 50 pontos.',
    nextLabel: 'Abrir Tarefas',
    targetId: 'tab-tasks',
    shape: 'circle',
  },
  {
    kind: 'coach',
    route: '/tarefas',
    area: 'Zen',
    title: 'Faça uma pausa guiada',
    body: 'Zen reúne respiração com cronômetro, mindfulness e músicas que só começam quando você autoriza.',
    hint: 'Você pode pausar ou sair a qualquer momento.',
    nextLabel: 'Abrir Zen',
    targetId: 'tab-zen',
    shape: 'circle',
  },
  {
    kind: 'coach',
    route: '/bem-estar',
    area: 'SOS',
    title: 'Encontre apoio imediato',
    body: 'SOS mantém protocolos passo a passo e os contatos CVV 188, SAMU 192 e Bombeiros 193 em posição central.',
    hint: 'As instruções principais não dependem da API.',
    nextLabel: 'Abrir SOS',
    targetId: 'tab-sos',
    shape: 'circle',
  },
  {
    kind: 'coach',
    route: '/crise',
    area: 'Perfil',
    title: 'Controle seus dados e a interface',
    body: 'No Perfil ficam exportações, privacidade das notas, alto contraste, texto ampliado, visão de cores e este guia.',
    hint: 'Você pode rever o tutorial sempre que precisar.',
    nextLabel: 'Abrir Perfil',
    targetId: 'tab-profile',
    shape: 'circle',
  },
  {
    kind: 'finish',
    route: '/perfil',
    area: 'Conclusão',
    title: 'Tudo pronto para começar',
    body: 'A barra inferior continua sendo seu mapa. Explore no seu ritmo e use SOS sempre que precisar de orientação imediata.',
    nextLabel: 'Concluir guia',
  },
];

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), maximum);
}

function focusRect(target: TargetRect, shape: TutorialStep['shape'], screenWidth: number, screenHeight: number) {
  const padding = shape === 'circle' ? 14 : 9;
  if (shape === 'circle') {
    const size = Math.max(target.width, target.height) + padding * 2;
    return {
      x: clamp(target.x + target.width / 2 - size / 2, 0, screenWidth - size),
      y: clamp(target.y + target.height / 2 - size / 2, 0, screenHeight - size),
      width: size,
      height: size,
    };
  }
  const x = clamp(target.x - padding, 0, screenWidth);
  const y = clamp(target.y - padding, 0, screenHeight);
  return {
    x,
    y,
    width: Math.min(target.width + padding * 2, screenWidth - x),
    height: Math.min(target.height + padding * 2, screenHeight - y),
  };
}

export function TutorialOverlay({
  visible,
  onComplete,
  onNavigate,
}: {
  visible: boolean;
  onComplete: () => Promise<boolean>;
  onNavigate: (route: TutorialRoute) => void;
}) {
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const wasVisible = useRef(false);
  const handledTargetSequence = useRef(0);
  const { width, height } = useWindowDimensions();
  const { targets, targetEvent, setActiveTarget } = useContext(TutorialTargetContext);
  const current = steps[step];
  const target = current.targetId ? targets[current.targetId] : undefined;
  const focus = target ? focusRect(target, current.shape, width, height) : undefined;

  useEffect(() => {
    if (visible && !wasVisible.current) {
      setStep(0);
      setError('');
      handledTargetSequence.current = targetEvent.sequence;
      onNavigate(steps[0].route);
    }
    wasVisible.current = visible;
  }, [onNavigate, targetEvent.sequence, visible]);

  useEffect(() => {
    setActiveTarget(visible ? current.targetId || null : null);
    return () => setActiveTarget(null);
  }, [current.targetId, setActiveTarget, visible]);

  const goToStep = (nextStep: number) => {
    setError('');
    setStep(nextStep);
    onNavigate(steps[nextStep].route);
  };

  useEffect(() => {
    if (!visible || targetEvent.sequence <= handledTargetSequence.current) return;
    handledTargetSequence.current = targetEvent.sequence;
    if (current.kind !== 'coach' || targetEvent.id !== current.targetId) return;
    const nextStep = step + 1;
    setError('');
    setStep(nextStep);
    onNavigate(steps[nextStep].route);
  }, [current.kind, current.targetId, onNavigate, step, targetEvent, visible]);

  const complete = async () => {
    if (submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const completed = await onComplete();
      if (completed) setStep(0);
      else setError('Não foi possível concluir o guia. Tente novamente.');
    } catch {
      setError('Não foi possível concluir o guia. Verifique sua conexão.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!visible) return null;

  if (current.kind === 'welcome' || current.kind === 'finish') {
    return (
      <Modal visible transparent animationType="fade" onRequestClose={() => void complete()} statusBarTranslucent>
        <View style={styles.welcomeOverlay} accessibilityViewIsModal>
          <View style={styles.welcomeCard}>
            <View style={styles.welcomeMascot}>
              <Text style={styles.welcomeEmoji}>{current.kind === 'welcome' ? '🌱' : '✨'}</Text>
            </View>
            <Text style={styles.welcomeEyebrow}>{current.kind === 'welcome' ? 'GUIA INICIAL' : 'GUIA CONCLUÍDO'}</Text>
            <Text style={styles.welcomeTitle}>{current.title}</Text>
            <Text style={styles.welcomeBody}>{current.body}</Text>
            {!!error && <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>}
            <View style={styles.welcomeActions}>
              {current.kind === 'welcome' ? (
                <Pressable
                  accessibilityLabel="Pular tutorial"
                  accessibilityRole="button"
                  disabled={submitting}
                  onPress={() => void complete()}
                  style={({ pressed }) => [styles.skip, touchFeedback(pressed, submitting)]}
                >
                  <Text style={styles.skipText}>Pular</Text>
                </Pressable>
              ) : (
                <Pressable
                  accessibilityLabel="Etapa anterior"
                  accessibilityRole="button"
                  disabled={submitting}
                  onPress={() => goToStep(step - 1)}
                  style={({ pressed }) => [styles.backButton, touchFeedback(pressed, submitting)]}
                >
                  <ArrowLeft size={18} color={colors.brandInk} />
                </Pressable>
              )}
              <Pressable
                accessibilityLabel={current.nextLabel}
                accessibilityRole="button"
                disabled={submitting}
                onPress={current.kind === 'finish' ? () => void complete() : () => goToStep(step + 1)}
                style={({ pressed }) => [styles.primary, touchFeedback(pressed, submitting)]}
              >
                {submitting
                  ? <ActivityIndicator color={colors.onAccent} />
                  : (
                    <>
                      <Text style={styles.primaryText}>{current.nextLabel}</Text>
                      {current.kind === 'welcome' ? <ArrowRight size={18} color={colors.onAccent} /> : null}
                    </>
                  )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <View style={styles.coachRoot} pointerEvents="box-none">
        {focus ? (
          <>
            <View style={[styles.scrim, { left: 0, right: 0, top: 0, height: focus.y }]} />
            <View style={[styles.scrim, { left: 0, top: focus.y, width: focus.x, height: focus.height }]} />
            <View style={[styles.scrim, { left: focus.x + focus.width, right: 0, top: focus.y, height: focus.height }]} />
            <View style={[styles.scrim, { left: 0, right: 0, top: focus.y + focus.height, bottom: 0 }]} />
            <View
              pointerEvents="none"
              style={[
                styles.focusRing,
                current.shape === 'circle' ? styles.focusCircle : styles.focusRounded,
                { left: focus.x, top: focus.y, width: focus.width, height: focus.height },
              ]}
            >
              <View style={styles.focusMarker} />
            </View>
          </>
        ) : (
          <View style={styles.fullScrim} />
        )}

        <View
          style={[
            styles.coachCard,
            {
              left: Math.max(16, (width - Math.min(400, width - 32)) / 2),
              width: Math.min(400, width - 32),
            },
            focus && focus.y > height * 0.42
              ? { bottom: Math.max(94, height - focus.y + 18) }
              : { top: focus ? Math.min(height - 250, focus.y + focus.height + 18) : height * 0.3 },
          ]}
        >
          <View style={styles.coachTop}>
            <View>
              <Text style={styles.coachProgress}>PASSO {step} DE {steps.length - 2}</Text>
              <Text style={styles.coachArea}>{current.area.toUpperCase()}</Text>
            </View>
            <Pressable
              accessibilityLabel="Pular e concluir guia"
              accessibilityRole="button"
              disabled={submitting}
              onPress={() => void complete()}
              style={({ pressed }) => [styles.close, touchFeedback(pressed, submitting)]}
            >
              <X size={17} color={colors.brandInk} />
            </Pressable>
          </View>
          {!focus ? (
            <View style={styles.loadingTarget}>
              <ActivityIndicator color={colors.brandStrong} />
              <Text style={styles.loadingText}>Localizando o item na tela…</Text>
            </View>
          ) : (
            <>
              <Text style={styles.coachTitle}>{current.title}</Text>
              <Text style={styles.coachBody}>{current.body}</Text>
              {current.hint ? (
                <View style={styles.hint}>
                  <View style={styles.hintDot} />
                  <Text style={styles.hintText}>{current.hint}</Text>
                </View>
              ) : null}
            </>
          )}
          {!!error && <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>}
          <View style={styles.coachActions}>
            <Pressable
              accessibilityLabel="Etapa anterior"
              accessibilityRole="button"
              disabled={submitting}
              onPress={() => goToStep(step - 1)}
              style={({ pressed }) => [styles.backButton, touchFeedback(pressed, submitting)]}
            >
              <ArrowLeft size={18} color={colors.brandInk} />
            </Pressable>
            <View accessibilityLiveRegion="polite" style={styles.touchInstruction}>
              <View style={styles.touchInstructionDot} />
              <Text style={styles.touchInstructionText}>
                {focus ? 'Toque no item destacado para continuar' : 'Localizando o item…'}
              </Text>
            </View>
          </View>
        </View>
      </View>
  );
}

const styles = StyleSheet.create({
  providerRoot: {
    flex: 1,
  },
  welcomeOverlay: {
    alignItems: 'center',
    backgroundColor: colors.overlay,
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  welcomeCard: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.glassBorder,
    borderRadius: radii.xl,
    borderWidth: 1,
    maxWidth: 430,
    padding: 26,
    width: '100%',
    ...shadows.glass,
  },
  welcomeMascot: {
    alignItems: 'center',
    backgroundColor: colors.greenSoft,
    borderColor: colors.success,
    borderRadius: 48,
    borderWidth: 1,
    height: 92,
    justifyContent: 'center',
    marginBottom: 18,
    width: 92,
  },
  welcomeEmoji: {
    fontSize: 48,
  },
  welcomeEyebrow: {
    color: colors.brandStrong,
    fontFamily: fonts.bodySemiBold,
    fontSize: 10,
    letterSpacing: 1.6,
  },
  welcomeTitle: {
    color: colors.ink,
    fontFamily: fonts.headingBold,
    fontSize: 24,
    marginTop: 6,
    textAlign: 'center',
  },
  welcomeBody: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 22,
    marginTop: 10,
    textAlign: 'center',
  },
  welcomeActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 24,
    width: '100%',
  },
  skip: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    minHeight: 48,
  },
  skipText: {
    color: colors.muted,
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
  },
  coachRoot: {
    ...StyleSheet.absoluteFillObject,
    elevation: 30,
    zIndex: 100,
  },
  scrim: {
    backgroundColor: colors.overlay,
    position: 'absolute',
  },
  fullScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.overlay,
  },
  focusRing: {
    alignItems: 'flex-end',
    borderColor: colors.primary,
    borderWidth: 4,
    justifyContent: 'flex-start',
    position: 'absolute',
    ...shadows.liquid,
  },
  focusCircle: {
    borderRadius: radii.pill,
  },
  focusRounded: {
    borderRadius: radii.lg,
  },
  focusMarker: {
    backgroundColor: colors.primary,
    borderColor: colors.surface,
    borderRadius: radii.pill,
    borderWidth: 3,
    height: 18,
    marginRight: -8,
    marginTop: -8,
    width: 18,
  },
  coachCard: {
    backgroundColor: colors.surface,
    borderColor: colors.glassBorder,
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: 18,
    position: 'absolute',
    ...shadows.glass,
  },
  coachTop: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  coachProgress: {
    color: colors.brandStrong,
    fontFamily: fonts.bodySemiBold,
    fontSize: 9,
    letterSpacing: 1,
  },
  coachArea: {
    color: colors.softMuted,
    fontFamily: fonts.bodySemiBold,
    fontSize: 9,
    letterSpacing: 1,
    marginTop: 2,
  },
  close: {
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.pill,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  coachTitle: {
    color: colors.ink,
    fontFamily: fonts.headingBold,
    fontSize: 21,
    marginTop: 12,
  },
  coachBody: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 7,
  },
  hint: {
    alignItems: 'flex-start',
    backgroundColor: colors.brandSoft,
    borderRadius: radii.md,
    flexDirection: 'row',
    gap: 8,
    marginTop: 11,
    padding: 10,
  },
  hintDot: {
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    height: 8,
    marginTop: 4,
    width: 8,
  },
  hintText: {
    color: colors.brandInk,
    flex: 1,
    fontFamily: fonts.bodySemiBold,
    fontSize: 10,
    lineHeight: 15,
  },
  loadingTarget: {
    alignItems: 'center',
    gap: 9,
    minHeight: 100,
    justifyContent: 'center',
  },
  loadingText: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 11,
  },
  coachActions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 9,
    marginTop: 14,
  },
  touchInstruction: {
    alignItems: 'center',
    backgroundColor: colors.brandSoft,
    borderRadius: radii.lg,
    flex: 1,
    flexDirection: 'row',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 12,
  },
  touchInstructionDot: {
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    height: 10,
    width: 10,
  },
  touchInstructionText: {
    color: colors.brandInk,
    flex: 1,
    fontFamily: fonts.bodySemiBold,
    fontSize: 10,
    lineHeight: 14,
  },
  backButton: {
    alignItems: 'center',
    backgroundColor: colors.brandSoft,
    borderRadius: radii.lg,
    height: 48,
    justifyContent: 'center',
    width: 52,
  },
  primary: {
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: radii.lg,
    flex: 1,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 12,
  },
  primaryText: {
    color: colors.onAccent,
    fontFamily: fonts.heading,
    fontSize: 15,
  },
  error: {
    color: colors.danger,
    fontFamily: fonts.bodySemiBold,
    fontSize: 11,
    marginTop: 10,
  },
});
