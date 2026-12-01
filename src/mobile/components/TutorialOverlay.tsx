import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ArrowLeft, ArrowRight, X } from 'lucide-react-native';
import { colors, fonts, radii, shadows } from '../theme';
import { touchFeedback } from './ui';

export type TutorialRoute = '/' | '/humor' | '/tarefas' | '/bem-estar' | '/crise' | '/perfil';

interface GuideStep {
  area: string;
  route: TutorialRoute;
  emoji: string;
  title: string;
  body: string;
  highlights: string[];
  nextLabel: string;
}

const areas: { label: string; emoji: string; route: TutorialRoute }[] = [
  { label: 'Início', emoji: '⌂', route: '/' },
  { label: 'Humor', emoji: '😊', route: '/humor' },
  { label: 'SOS', emoji: '!', route: '/crise' },
  { label: 'Tarefas', emoji: '✓', route: '/tarefas' },
  { label: 'Zen', emoji: '♡', route: '/bem-estar' },
  { label: 'Perfil', emoji: '◯', route: '/perfil' },
];

const steps: GuideStep[] = [
  {
    area: 'Início',
    route: '/',
    emoji: '🌱',
    title: 'Este é o mapa da Serena',
    body: 'A barra inferior mantém as áreas principais sempre ao alcance. Durante o guia, a Serena abrirá cada área para você reconhecer o caminho.',
    highlights: [
      'Início reúne seu resumo diário, pontos e atalhos.',
      'A área atual fica destacada na barra inferior.',
      'SOS permanece no centro para acesso imediato.',
    ],
    nextLabel: 'Ver exemplo de humor',
  },
  {
    area: 'Humor',
    route: '/humor',
    emoji: '😊',
    title: 'Registre como você está',
    body: 'Um registro leva poucos segundos: escolha um estado, acrescente contexto se quiser e salve. Teste o exemplo abaixo — nada será gravado.',
    highlights: [
      'O histórico ajuda a reconhecer padrões, sem julgar dias difíceis.',
      'Você decide no Perfil se notas pessoais entram nos relatórios.',
    ],
    nextLabel: 'Conhecer tarefas',
  },
  {
    area: 'Tarefas',
    route: '/tarefas',
    emoji: '✅',
    title: 'Transforme planos em passos possíveis',
    body: 'Crie uma tarefa, escolha a dificuldade e conclua no seu ritmo. A pontuação representa progresso, não cobrança.',
    highlights: [
      'Fácil, médio e difícil rendem 10, 25 e 50 pontos.',
      'Pontos podem virar água, adubo, flores e adesivos para a planta.',
      'Conquistas mostram marcos sem interromper seu fluxo.',
    ],
    nextLabel: 'Explorar o Zen',
  },
  {
    area: 'Zen',
    route: '/bem-estar',
    emoji: '🧘',
    title: 'Pause com orientação',
    body: 'Escolha uma técnica de respiração e siga o tempo visual. Você pode pausar, reiniciar ou usar uma prática curta de mindfulness.',
    highlights: [
      'Cada técnica explica o benefício antes de começar.',
      'Músicas só iniciam quando você toca em reproduzir.',
      'Você mantém o controle da duração e pode sair a qualquer momento.',
    ],
    nextLabel: 'Localizar o SOS',
  },
  {
    area: 'SOS',
    route: '/crise',
    emoji: '🫶',
    title: 'Apoio imediato, sem menus escondidos',
    body: 'A área SOS abre protocolos passo a passo e contatos de emergência. As instruções principais ficam disponíveis sem depender da API.',
    highlights: [
      'CVV 188, SAMU 192 e Bombeiros 193 ficam visíveis no topo.',
      'Os protocolos dividem a ação em uma etapa por vez.',
      'Em risco imediato, priorize o serviço de emergência adequado.',
    ],
    nextLabel: 'Revisar seus controles',
  },
  {
    area: 'Perfil',
    route: '/perfil',
    emoji: '⚙️',
    title: 'Ajuste a Serena para você',
    body: 'No Perfil ficam privacidade, exportações, acessibilidade e este guia. As preferências podem ser alteradas quando precisar.',
    highlights: [
      'Exporte seus dados em CSV ou PDF.',
      'Ative alto contraste, texto ampliado ou modos de visão de cores.',
      'Reabra o guia sem perder seus registros.',
    ],
    nextLabel: 'Concluir guia',
  },
];

const moodOptions = [
  { score: 1, emoji: '😔', label: 'Muito difícil', note: 'Hoje tudo pareceu pesado; vou procurar apoio.' },
  { score: 2, emoji: '😟', label: 'Difícil', note: 'Tive um dia tenso e preciso desacelerar.' },
  { score: 3, emoji: '😐', label: 'Neutro', note: 'O dia teve altos e baixos, sem algo dominante.' },
  { score: 4, emoji: '😊', label: 'Bom', note: 'Consegui fazer uma pausa depois do almoço.' },
  { score: 5, emoji: '😄', label: 'Muito bom', note: 'Uma conversa me deixou mais leve hoje.' },
];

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
  const [demoMood, setDemoMood] = useState(4);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const wasVisible = useRef(false);
  const current = steps[step];
  const selectedMood = moodOptions.find((item) => item.score === demoMood)!;
  const isLast = step === steps.length - 1;

  useEffect(() => {
    if (visible && !wasVisible.current) {
      setStep(0);
      setDemoMood(4);
      setError('');
      onNavigate(steps[0].route);
    }
    wasVisible.current = visible;
  }, [onNavigate, visible]);

  const goToStep = (nextStep: number) => {
    setError('');
    setStep(nextStep);
    onNavigate(steps[nextStep].route);
  };

  const complete = async () => {
    if (submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const completed = await onComplete();
      if (completed) {
        setStep(0);
        setDemoMood(4);
      } else {
        setError('Não foi possível concluir o guia. Tente novamente.');
      }
    } catch {
      setError('Não foi possível concluir o guia. Verifique sua conexão.');
    } finally {
      setSubmitting(false);
    }
  };

  const primaryAction = () => {
    if (isLast) {
      void complete();
      return;
    }
    goToStep(step + 1);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => void complete()}
      statusBarTranslucent
    >
      <View style={styles.overlay} accessibilityViewIsModal>
        <View style={styles.card}>
          <View style={styles.topRow}>
            <Text style={styles.stepLabel}>GUIA SERENA · {step + 1} DE {steps.length}</Text>
            <Pressable
              accessibilityLabel="Pular e concluir guia"
              accessibilityRole="button"
              disabled={submitting}
              onPress={() => void complete()}
              style={({ pressed }) => [styles.close, touchFeedback(pressed, submitting)]}
            >
              <X size={18} color={colors.brandInk} />
            </Pressable>
          </View>

          <View style={styles.progress} accessibilityLabel={`Etapa ${step + 1} de ${steps.length}`}>
            {steps.map((item, index) => (
              <View key={item.area} style={[styles.dot, index <= step && styles.dotActive]} />
            ))}
          </View>

          <ScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            <Text style={styles.accessLabel}>ÁREA EM DESTAQUE</Text>
            <View style={styles.areaMap}>
              {areas.map((area) => {
                const active = area.route === current.route;
                const danger = area.route === '/crise';
                return (
                  <View
                    accessibilityLabel={`${area.label}${active ? ', área atual' : ''}`}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    key={area.route}
                    style={[styles.areaItem, active && styles.areaItemActive, active && danger && styles.areaItemDanger]}
                  >
                    <Text style={[styles.areaEmoji, active && styles.areaTextActive]}>{area.emoji}</Text>
                    <Text style={[styles.areaText, active && styles.areaTextActive]}>{area.label}</Text>
                  </View>
                );
              })}
            </View>

            <View style={styles.hero}>
              <View style={styles.mascotWrap}>
                <Text style={styles.mascot}>{current.emoji}</Text>
              </View>
              <View style={styles.heroCopy}>
                <Text style={styles.eyebrow}>VOCÊ ESTÁ EM {current.area.toUpperCase()}</Text>
                <Text style={styles.title}>{current.title}</Text>
              </View>
            </View>
            <Text style={styles.body}>{current.body}</Text>

            {current.route === '/humor' ? (
              <View style={styles.demo}>
                <View style={styles.demoHeader}>
                  <Text style={styles.demoTitle}>Exemplo prático</Text>
                  <Text style={styles.demoBadge}>NÃO SERÁ SALVO</Text>
                </View>
                <Text style={styles.demoInstruction}>1. Escolha como o dia está se sentindo:</Text>
                <View accessibilityRole="radiogroup" style={styles.moodRow}>
                  {moodOptions.map((mood) => {
                    const selected = demoMood === mood.score;
                    return (
                      <Pressable
                        accessibilityLabel={`${mood.score} de 5, ${mood.label}`}
                        accessibilityRole="radio"
                        accessibilityState={{ selected }}
                        key={mood.score}
                        onPress={() => setDemoMood(mood.score)}
                        style={({ pressed }) => [styles.moodOption, selected && styles.moodOptionSelected, touchFeedback(pressed)]}
                      >
                        <Text style={styles.moodEmoji}>{mood.emoji}</Text>
                        <Text style={[styles.moodScore, selected && styles.moodScoreSelected]}>{mood.score}</Text>
                      </Pressable>
                    );
                  })}
                </View>
                <Text accessibilityLiveRegion="polite" style={styles.demoResult}>
                  {selectedMood.emoji} {selectedMood.label}
                </Text>
                <Text style={styles.demoInstruction}>2. Se quiser, acrescente uma nota:</Text>
                <View style={styles.noteExample}>
                  <Text style={styles.noteLabel}>Nota opcional</Text>
                  <Text style={styles.noteText}>{selectedMood.note}</Text>
                </View>
                <Text style={styles.demoInstruction}>3. Toque em “Salvar Registro” na tela de Humor.</Text>
                <Text style={styles.demoHint}>O registro real só é criado quando você confirma na tela. Este exemplo serve apenas para treinar.</Text>
              </View>
            ) : null}

            <View style={styles.highlights}>
              {current.highlights.map((highlight) => (
                <View key={highlight} style={styles.highlightRow}>
                  <View style={styles.bullet} />
                  <Text style={styles.highlightText}>{highlight}</Text>
                </View>
              ))}
            </View>
          </ScrollView>

          {!!error && <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>}
          <View style={styles.actions}>
            {step > 0 ? (
              <Pressable
                accessibilityLabel="Etapa anterior"
                accessibilityRole="button"
                disabled={submitting}
                onPress={() => goToStep(step - 1)}
                style={({ pressed }) => [styles.secondary, touchFeedback(pressed, submitting)]}
              >
                <ArrowLeft size={18} color={colors.brandInk} />
              </Pressable>
            ) : (
              <View style={styles.secondaryPlaceholder} />
            )}
            <Pressable
              accessibilityLabel={isLast ? 'Concluir guia' : current.nextLabel}
              accessibilityRole="button"
              disabled={submitting}
              onPress={primaryAction}
              style={({ pressed }) => [styles.primary, touchFeedback(pressed, submitting)]}
            >
              {submitting
                ? <ActivityIndicator color={colors.onAccent} />
                : (
                  <>
                    <Text style={styles.primaryText}>{current.nextLabel}</Text>
                    {!isLast ? <ArrowRight size={18} color={colors.onAccent} /> : null}
                  </>
                )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    alignItems: 'center',
    backgroundColor: colors.overlay,
    flex: 1,
    justifyContent: 'flex-end',
    paddingBottom: 92,
    paddingHorizontal: 14,
    paddingTop: 14,
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.glassBorder,
    borderRadius: radii.xl,
    borderWidth: 1,
    maxHeight: '82%',
    maxWidth: 480,
    overflow: 'hidden',
    width: '100%',
    ...shadows.glass,
  },
  topRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  stepLabel: {
    color: colors.brandStrong,
    fontFamily: fonts.bodySemiBold,
    fontSize: 10,
    letterSpacing: 1.2,
  },
  close: {
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.pill,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  progress: {
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  dot: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.pill,
    flex: 1,
    height: 5,
  },
  dotActive: {
    backgroundColor: colors.brandStrong,
  },
  content: {
    paddingBottom: 14,
    paddingHorizontal: 18,
  },
  accessLabel: {
    color: colors.softMuted,
    fontFamily: fonts.bodySemiBold,
    fontSize: 9,
    letterSpacing: 1.1,
    marginBottom: 7,
  },
  areaMap: {
    flexDirection: 'row',
    gap: 5,
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  areaItem: {
    alignItems: 'center',
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    flex: 1,
    minHeight: 47,
    paddingHorizontal: 2,
    paddingVertical: 5,
  },
  areaItemActive: {
    backgroundColor: colors.brandStrong,
    borderColor: colors.brandStrong,
    transform: [{ scale: 1.05 }],
  },
  areaItemDanger: {
    backgroundColor: colors.danger,
    borderColor: colors.danger,
  },
  areaEmoji: {
    color: colors.brandInk,
    fontFamily: fonts.headingBold,
    fontSize: 14,
  },
  areaText: {
    color: colors.muted,
    fontFamily: fonts.bodySemiBold,
    fontSize: 8,
    marginTop: 2,
  },
  areaTextActive: {
    color: colors.onDanger,
  },
  hero: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  mascotWrap: {
    alignItems: 'center',
    backgroundColor: colors.greenSoft,
    borderColor: colors.success,
    borderRadius: radii.lg,
    borderWidth: 1,
    height: 58,
    justifyContent: 'center',
    width: 58,
  },
  mascot: {
    fontSize: 31,
  },
  heroCopy: {
    flex: 1,
  },
  eyebrow: {
    color: colors.brandStrong,
    fontFamily: fonts.bodySemiBold,
    fontSize: 9,
    letterSpacing: 1,
  },
  title: {
    color: colors.ink,
    fontFamily: fonts.headingBold,
    fontSize: 22,
    lineHeight: 26,
    marginTop: 3,
  },
  body: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 10,
  },
  demo: {
    backgroundColor: colors.brandSoft,
    borderColor: colors.glassBorder,
    borderRadius: radii.lg,
    borderWidth: 1,
    gap: 8,
    marginTop: 14,
    padding: 13,
  },
  demoHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  demoTitle: {
    color: colors.ink,
    fontFamily: fonts.headingBold,
    fontSize: 16,
  },
  demoBadge: {
    color: colors.infoStrong,
    fontFamily: fonts.bodySemiBold,
    fontSize: 8,
    letterSpacing: 0.7,
  },
  demoInstruction: {
    color: colors.brandInk,
    fontFamily: fonts.bodySemiBold,
    fontSize: 10,
    lineHeight: 15,
  },
  moodRow: {
    flexDirection: 'row',
    gap: 6,
  },
  moodOption: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    flex: 1,
    paddingVertical: 6,
  },
  moodOptionSelected: {
    borderColor: colors.brandStrong,
    borderWidth: 2,
  },
  moodEmoji: {
    fontSize: 20,
  },
  moodScore: {
    color: colors.muted,
    fontFamily: fonts.bodySemiBold,
    fontSize: 9,
  },
  moodScoreSelected: {
    color: colors.brandStrong,
  },
  demoResult: {
    color: colors.primaryStrong,
    fontFamily: fonts.headingBold,
    fontSize: 14,
  },
  noteExample: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    padding: 10,
  },
  noteLabel: {
    color: colors.softMuted,
    fontFamily: fonts.bodySemiBold,
    fontSize: 8,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  noteText: {
    color: colors.ink,
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 3,
  },
  demoHint: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 9,
    lineHeight: 14,
  },
  highlights: {
    gap: 8,
    marginTop: 14,
  },
  highlightRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 9,
  },
  bullet: {
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    height: 7,
    marginTop: 6,
    width: 7,
  },
  highlightText: {
    color: colors.brandInk,
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 17,
  },
  error: {
    color: colors.danger,
    fontFamily: fonts.bodySemiBold,
    fontSize: 11,
    paddingHorizontal: 18,
    paddingTop: 8,
  },
  actions: {
    borderTopColor: colors.border,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 9,
    padding: 14,
  },
  secondary: {
    alignItems: 'center',
    backgroundColor: colors.brandSoft,
    borderRadius: radii.lg,
    height: 48,
    justifyContent: 'center',
    width: 52,
  },
  secondaryPlaceholder: {
    width: 0,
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
});
