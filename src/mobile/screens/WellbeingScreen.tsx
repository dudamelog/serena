import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, Pause, Play, RotateCcw, Sparkles, Wind } from 'lucide-react-native';
import { Card, Chip, ScreenScroll, touchFeedback } from '../components/ui';
import { useApp } from '../context/AppContext';
import { colors, fonts, radii, shadows } from '../theme';

interface BreathingPattern {
  id: string;
  name: string;
  description: string;
  benefit: string;
  color: string;
  fill: string;
  bg: string;
  phases: { name: string; duration: number; instruction: string }[];
}

const patterns: BreathingPattern[] = [
  {
    id: 'box',
    name: 'Respiração Quadrada',
    description: 'Ciclos de 4 segundos',
    benefit: 'Reduz ansiedade e melhora o foco',
    color: colors.primaryStrong,
    fill: colors.primary,
    bg: colors.lavender,
    phases: [
      { name: 'Inspire', duration: 4, instruction: 'Inspire pelo nariz lentamente.' },
      { name: 'Segure', duration: 4, instruction: 'Segure o ar com suavidade.' },
      { name: 'Expire', duration: 4, instruction: 'Solte o ar pela boca.' },
      { name: 'Segure', duration: 4, instruction: 'Espere com leveza.' },
    ],
  },
  {
    id: '478',
    name: 'Técnica 4-7-8',
    description: 'Inspire 4, segure 7, expire 8',
    benefit: 'Ativa o sistema parassimpático',
    color: colors.infoStrong,
    fill: colors.info,
    bg: colors.blueSoft,
    phases: [
      { name: 'Inspire', duration: 4, instruction: 'Inspire pelo nariz contando até quatro.' },
      { name: 'Segure', duration: 7, instruction: 'Segure o ar contando até sete.' },
      { name: 'Expire', duration: 8, instruction: 'Solte pela boca em oito segundos.' },
    ],
  },
  {
    id: 'calm',
    name: 'Respiração Calmante',
    description: 'Expire por mais tempo',
    benefit: 'Acalma o sistema nervoso rapidamente',
    color: colors.secondaryStrong,
    fill: colors.secondary,
    bg: colors.pinkSoft,
    phases: [
      { name: 'Inspire', duration: 4, instruction: 'Respire fundo pelo nariz.' },
      { name: 'Expire', duration: 8, instruction: 'Solte lentamente pela boca.' },
    ],
  },
];

const mindfulnessTips = [
  { emoji: '🌿', title: 'Escaneamento Corporal', desc: 'Percorra mentalmente seu corpo dos pés à cabeça e perceba onde existe tensão.' },
  { emoji: '🎵', title: 'Foco Sonoro', desc: 'Por 2 minutos, concentre-se apenas nos sons ao redor, sem julgá-los.' },
  { emoji: '🌱', title: 'Gratidão Presente', desc: 'Pense em três coisas simples pelas quais você é grata agora.' },
  { emoji: '✋', title: 'Consciência das Mãos', desc: 'Observe as mãos, linhas, textura e temperatura para ancorar no presente.' },
  { emoji: '☀️', title: 'Visualização Segura', desc: 'Imagine um lugar seguro usando visão, sons, cheiros e sensações.' },
];

const relaxingTracks = [
  { id: 'horizon', name: 'Horizonte calmo', description: 'Instrumental contínuo para desacelerar.', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3' },
  { id: 'garden', name: 'Jardim sereno', description: 'Melodia leve para acompanhar a respiração.', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3' },
  { id: 'night', name: 'Noite tranquila', description: 'Som ambiente para encerrar o dia.', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3' },
];

export function WellbeingScreen() {
  const { user, incrementBreathingSessions } = useApp();
  const [selectedPattern, setSelectedPattern] = useState(patterns[0]);
  const [isRunning, setIsRunning] = useState(false);
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [countdown, setCountdown] = useState(patterns[0].phases[0].duration);
  const [cycles, setCycles] = useState(0);
  const [sessionDone, setSessionDone] = useState(false);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const phaseTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const breathScale = useRef(new Animated.Value(1)).current;
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [activeTrack, setActiveTrack] = useState<string | null>(null);
  const [musicMessage, setMusicMessage] = useState('');
  const haloScale = useRef(new Animated.Value(1)).current;
  const haloOpacity = useRef(new Animated.Value(0.3)).current;
  const targetCycles = 4;
  const phase = selectedPattern.phases[phaseIndex];

  const stopTimers = () => {
    if (tickRef.current) clearInterval(tickRef.current);
    if (phaseTimeoutRef.current) clearTimeout(phaseTimeoutRef.current);
    tickRef.current = null;
    phaseTimeoutRef.current = null;
  };

  const phaseTargets = (index: number) => {
    const current = selectedPattern.phases[index];
    const previous = selectedPattern.phases[(index - 1 + selectedPattern.phases.length) % selectedPattern.phases.length];
    const shouldExpand = current.name === 'Inspire' || (current.name === 'Segure' && previous.name === 'Inspire');
    const shouldContract = current.name === 'Expire' || (current.name === 'Segure' && previous.name === 'Expire');
    const breath = shouldExpand ? 1.3 : shouldContract ? 0.82 : 1;
    return {
      breath,
      halo: shouldExpand ? 1.18 : shouldContract ? 0.94 : 1,
      opacity: shouldContract ? 0.18 : 0.34,
    };
  };

  const animateToNeutral = () => {
    Animated.parallel([
      Animated.timing(breathScale, {
        toValue: 1,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.timing(haloScale, {
        toValue: 1,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.timing(haloOpacity, {
        toValue: 0.3,
        duration: 220,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }),
    ]).start();
  };

  const animatePhase = (remainingSeconds: number) => {
    const targets = phaseTargets(phaseIndex);
    const duration = Math.max(250, remainingSeconds * 1000);

    Animated.parallel([
      Animated.timing(breathScale, {
        toValue: targets.breath,
        duration,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.timing(haloScale, {
        toValue: targets.halo,
        duration,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.timing(haloOpacity, {
        toValue: targets.opacity,
        duration: Math.min(duration, 900),
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: false,
      }),
    ]).start();
  };

  useEffect(() => {
    if (!isRunning) {
      stopTimers();
      breathScale.stopAnimation();
      haloScale.stopAnimation();
      haloOpacity.stopAnimation();
      return undefined;
    }

    const remainingSeconds = Math.max(1, countdown);
    animatePhase(remainingSeconds);

    tickRef.current = setInterval(() => {
      setCountdown((current) => Math.max(1, current - 1));
    }, 1000);

    phaseTimeoutRef.current = setTimeout(() => {
      const nextPhase = (phaseIndex + 1) % selectedPattern.phases.length;
      const nextPhaseDuration = selectedPattern.phases[nextPhase].duration;

      if (nextPhase === 0) {
        const nextCycles = cycles + 1;
        if (nextCycles >= targetCycles) {
          setCycles(targetCycles);
          setPhaseIndex(0);
          setCountdown(selectedPattern.phases[0].duration);
          setIsRunning(false);
          setSessionDone(true);
          const durationSec = selectedPattern.phases.reduce((total, item) => total + item.duration, 0) * targetCycles;
          void incrementBreathingSessions(selectedPattern.id, durationSec);
          return;
        }
        setCycles(nextCycles);
      }

      setCountdown(nextPhaseDuration);
      setPhaseIndex(nextPhase);
    }, remainingSeconds * 1000);

    return () => {
      stopTimers();
    };
  }, [cycles, isRunning, phaseIndex, selectedPattern, incrementBreathingSessions]);

  useEffect(() => {
    if (sessionDone) animateToNeutral();
  }, [sessionDone]);

  useEffect(() => () => {
    audioRef.current?.pause();
  }, []);

  const reset = () => {
    stopTimers();
    breathScale.stopAnimation();
    haloScale.stopAnimation();
    haloOpacity.stopAnimation();
    setIsRunning(false);
    setPhaseIndex(0);
    setCountdown(selectedPattern.phases[0].duration);
    setCycles(0);
    setSessionDone(false);
    animateToNeutral();
  };

  const selectPattern = (pattern: BreathingPattern) => {
    if (isRunning) return;
    stopTimers();
    breathScale.stopAnimation();
    haloScale.stopAnimation();
    haloOpacity.stopAnimation();
    setSelectedPattern(pattern);
    setPhaseIndex(0);
    setCountdown(pattern.phases[0].duration);
    setCycles(0);
    setSessionDone(false);
    animateToNeutral();
  };

  const toggleTrack = async (track: typeof relaxingTracks[number]) => {
    setMusicMessage('');
    if (Platform.OS !== 'web') {
      await Linking.openURL(track.url);
      return;
    }
    if (activeTrack === track.id) {
      audioRef.current?.pause();
      audioRef.current = null;
      setActiveTrack(null);
      return;
    }
    audioRef.current?.pause();
    const audio = new Audio(track.url);
    audio.loop = true;
    audio.volume = 0.35;
    try {
      await audio.play();
      audioRef.current = audio;
      setActiveTrack(track.id);
    } catch {
      setActiveTrack(null);
      setMusicMessage('Não foi possível iniciar a faixa. Verifique sua conexão.');
    }
  };

  return (
    <ScreenScroll>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Respiração e Mindfulness</Text>
          <Text style={styles.subtitle}>{user.breathingSessions} sessões realizadas</Text>
        </View>
        <View style={styles.meditationIcon}>
          <Text style={{ fontSize: 24 }}>🧘</Text>
        </View>
      </View>

      <View style={styles.patternSection}>
        <Text style={styles.label}>Escolha a técnica</Text>
        <View style={styles.patternRow}>
          {patterns.map((pattern) => (
            <Pressable
              key={pattern.id}
              accessibilityLabel={pattern.name}
              accessibilityRole="radio"
              accessibilityState={{ checked: selectedPattern.id === pattern.id, disabled: isRunning }}
              disabled={isRunning}
              onPress={() => selectPattern(pattern)}
              style={({ pressed }) => [
                styles.patternCard,
                {
                  backgroundColor: selectedPattern.id === pattern.id ? pattern.bg : colors.surfaceMuted,
                  borderColor: selectedPattern.id === pattern.id ? pattern.color : 'transparent',
                },
                touchFeedback(pressed, isRunning),
              ]}
            >
              <Text style={[styles.patternName, { color: selectedPattern.id === pattern.id ? pattern.color : colors.ink }]}>{pattern.name}</Text>
              <Text style={styles.patternDescription}>{pattern.description}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={[styles.breathingCard, { backgroundColor: selectedPattern.bg }]}>
        <Chip label={selectedPattern.benefit} color={selectedPattern.color} />
        <View style={styles.circleStage}>
          <Animated.View
            style={[
              styles.outerCircle,
              {
                borderColor: `${selectedPattern.fill}30`,
                backgroundColor: `${selectedPattern.fill}12`,
                opacity: haloOpacity,
                transform: [{ scale: haloScale }],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.mainCircle,
              {
                backgroundColor: selectedPattern.fill,
                shadowColor: selectedPattern.fill,
                transform: [{ scale: breathScale }],
              },
            ]}
          >
            <Text style={styles.circleLabel}>{isRunning ? phase.name : sessionDone ? 'Concluído' : 'Preparar'}</Text>
            {isRunning ? (
              <Text style={styles.circleCount}>{countdown}</Text>
            ) : sessionDone ? (
              <Check size={38} color={colors.onAccent} strokeWidth={3} />
            ) : (
              <Play size={38} color={colors.onAccent} fill={colors.onAccent} strokeWidth={1.8} />
            )}
          </Animated.View>
        </View>
        <Text style={styles.instruction}>{sessionDone ? 'Sessão completa. Parabéns.' : isRunning ? phase.instruction : selectedPattern.phases[0].instruction}</Text>
        {isRunning && (
          <View style={styles.phaseList}>
            {selectedPattern.phases.map((item, index) => (
              <View key={`${item.name}-${index}`} style={[styles.phasePill, { backgroundColor: index === phaseIndex ? selectedPattern.fill : `${selectedPattern.fill}22` }]}>
                <Text style={[styles.phasePillText, { color: index === phaseIndex ? colors.onAccent : selectedPattern.color }]}>{item.name} {item.duration}s</Text>
              </View>
            ))}
          </View>
        )}
        <View style={styles.cycles}>
          {Array.from({ length: targetCycles }).map((_, index) => (
            <View key={index} style={[styles.cycleDot, { width: index < cycles ? 24 : 12, backgroundColor: index < cycles ? selectedPattern.color : `${selectedPattern.color}35` }]} />
          ))}
          <Text style={styles.cycleText}>
            {sessionDone ? `${targetCycles}/${targetCycles} ciclos` : `Ciclo ${Math.min(cycles + 1, targetCycles)}/${targetCycles}`}
          </Text>
        </View>
        <View style={styles.controls}>
          <Pressable accessibilityLabel="Reiniciar sessão" accessibilityRole="button" onPress={reset} style={({ pressed }) => [styles.iconControl, touchFeedback(pressed)]}>
            <RotateCcw size={18} color={selectedPattern.color} />
          </Pressable>
          <Pressable accessibilityLabel={sessionDone ? 'Nova sessão' : isRunning ? 'Pausar' : 'Iniciar'} accessibilityRole="button" onPress={() => sessionDone ? reset() : setIsRunning((value) => !value)} style={({ pressed }) => [styles.primaryControl, { backgroundColor: sessionDone ? colors.success : selectedPattern.fill }, touchFeedback(pressed)]}>
            {isRunning ? <Pause size={20} color={colors.onAccent} /> : <Play size={20} color={colors.onAccent} />}
            <Text style={styles.primaryControlText}>{sessionDone ? 'Nova sessão' : isRunning ? 'Pausar' : 'Iniciar'}</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.sectionTitleRow}>
        <Text style={styles.musicEmoji}>🎧</Text>
        <Text style={styles.sectionTitle}>Música relaxante</Text>
      </View>
      <Text style={styles.musicIntro}>Faixas instrumentais externas. Você controla quando o som começa e termina.</Text>
      <View style={styles.musicList}>
        {relaxingTracks.map((track) => {
          const isActive = activeTrack === track.id;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${isActive ? 'Pausar' : 'Tocar'} ${track.name}`}
              key={track.id}
              onPress={() => void toggleTrack(track)}
              style={({ pressed }) => [styles.musicCard, isActive && styles.musicCardActive, touchFeedback(pressed)]}
            >
              <View style={styles.musicCopy}>
                <Text style={styles.musicName}>{track.name}</Text>
                <Text style={styles.musicDescription}>{track.description}</Text>
              </View>
              <View style={[styles.musicAction, isActive && styles.musicActionActive]}>
                {isActive ? <Pause size={17} color={colors.onDanger} /> : <Play size={17} color={colors.primaryStrong} />}
              </View>
            </Pressable>
          );
        })}
      </View>
      {!!musicMessage && <Text accessibilityLiveRegion="polite" style={styles.musicError}>{musicMessage}</Text>}

      <View style={styles.sectionTitleRow}>
        <Sparkles size={16} color={colors.primaryStrong} />
        <Text style={styles.sectionTitle}>Práticas de Mindfulness</Text>
      </View>
      {mindfulnessTips.map((tip) => (
        <MindfulnessTip key={tip.title} tip={tip} />
      ))}
    </ScreenScroll>
  );
}

function MindfulnessTip({ tip }: { tip: { emoji: string; title: string; desc: string } }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <Card>
      <Pressable accessibilityLabel={`${expanded ? 'Recolher' : 'Expandir'} ${tip.title}`} accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setExpanded((value) => !value)} style={({ pressed }) => [styles.tipHeader, touchFeedback(pressed)]}>
        <Text style={styles.tipEmoji}>{tip.emoji}</Text>
        <Text style={styles.tipTitle}>{tip.title}</Text>
      </Pressable>
      {expanded && <Text style={styles.tipDesc}>{tip.desc}</Text>}
    </Card>
  );
}

const styles = StyleSheet.create({
  musicEmoji: {
    fontSize: 16,
  },
  musicIntro: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
    marginTop: -8,
  },
  musicList: {
    gap: 8,
  },
  musicCard: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.glassBorder,
    borderRadius: radii.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    padding: 14,
    ...shadows.glass,
  },
  musicCardActive: {
    borderColor: colors.primary,
  },
  musicCopy: {
    flex: 1,
  },
  musicName: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 14,
  },
  musicDescription: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 2,
  },
  musicAction: {
    alignItems: 'center',
    backgroundColor: colors.lavender,
    borderRadius: radii.pill,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  musicActionActive: {
    backgroundColor: colors.primary,
  },
  musicError: {
    color: colors.danger,
    fontFamily: fonts.body,
    fontSize: 12,
  },
  headerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  title: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 21,
  },
  subtitle: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 12,
  },
  meditationIcon: {
    alignItems: 'center',
    backgroundColor: colors.lavender,
    borderRadius: radii.lg,
    height: 50,
    justifyContent: 'center',
    width: 50,
  },
  patternSection: {
    gap: 8,
  },
  label: {
    color: colors.muted,
    fontFamily: fonts.heading,
    fontSize: 14,
  },
  patternRow: {
    flexDirection: 'row',
    gap: 9,
  },
  patternCard: {
    borderColor: colors.glassBorder,
    borderRadius: radii.lg,
    borderWidth: 2,
    flex: 1,
    minHeight: 90,
    padding: 11,
    ...shadows.glass,
  },
  patternName: {
    fontFamily: fonts.heading,
    fontSize: 13,
  },
  patternDescription: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 2,
  },
  breathingCard: {
    alignItems: 'center',
    borderColor: colors.glassBorder,
    borderWidth: 1,
    borderRadius: radii.xl,
    gap: 16,
    padding: 22,
  },
  circleStage: {
    alignItems: 'center',
    height: 220,
    justifyContent: 'center',
    width: '100%',
  },
  outerCircle: {
    borderRadius: 100,
    borderWidth: 2,
    height: 200,
    position: 'absolute',
    width: 200,
  },
  mainCircle: {
    alignItems: 'center',
    borderRadius: 70,
    elevation: 6,
    height: 140,
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.28,
    shadowRadius: 22,
    width: 140,
  },
  circleLabel: {
    color: colors.onAccent,
    fontFamily: fonts.heading,
    fontSize: 13,
  },
  circleCount: {
    color: colors.onAccent,
    fontFamily: fonts.headingBold,
    fontSize: 38,
    lineHeight: 48,
  },
  instruction: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 21,
    minHeight: 42,
    textAlign: 'center',
  },
  phaseList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'center',
  },
  phasePill: {
    borderRadius: radii.pill,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  phasePillText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 10,
  },
  cycles: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 7,
  },
  cycleDot: {
    borderRadius: 99,
    height: 8,
  },
  cycleText: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 11,
    marginLeft: 4,
  },
  controls: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  iconControl: {
    alignItems: 'center',
    backgroundColor: colors.glass,
    borderColor: colors.glassBorder,
    borderWidth: 1,
    borderRadius: radii.lg,
    height: 52,
    justifyContent: 'center',
    width: 52,
    ...shadows.glass,
  },
  primaryControl: {
    alignItems: 'center',
    borderColor: colors.glassBorder,
    borderWidth: 1,
    borderRadius: radii.lg,
    flex: 1,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    minHeight: 52,
    ...shadows.liquid,
  },
  primaryControlText: {
    color: colors.onAccent,
    fontFamily: fonts.heading,
    fontSize: 16,
  },
  sectionTitleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  sectionTitle: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 17,
  },
  tipHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  tipEmoji: {
    fontSize: 25,
  },
  tipTitle: {
    color: colors.ink,
    flex: 1,
    fontFamily: fonts.heading,
    fontSize: 15,
  },
  tipDesc: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 21,
    marginTop: 10,
  },
});
