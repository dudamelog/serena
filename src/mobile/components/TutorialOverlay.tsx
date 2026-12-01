import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowLeft, ArrowRight } from 'lucide-react-native';
import { colors, fonts, radii, shadows } from '../theme';
import { touchFeedback } from './ui';

const steps = [
  {
    emoji: '🌱',
    title: 'Olá, eu sou a Serena',
    body: 'Sou sua planta companheira. Vou mostrar como cuidar da rotina e de você, um passo de cada vez.',
  },
  {
    emoji: '😊',
    title: 'Registre como você está',
    body: 'Use a aba Humor uma vez por dia. Você pode adicionar uma nota e decidir se ela entra nos relatórios.',
  },
  {
    emoji: '✅',
    title: 'Tarefas viram cuidado',
    body: 'Concluir tarefas rende pontos. Troque-os por água, adubo, flores e adesivos para o meu vasinho.',
  },
  {
    emoji: '🫶',
    title: 'Apoio sempre acessível',
    body: 'Zen reúne respiração, mindfulness e música. O botão SOS abre protocolos e contatos de emergência imediatamente.',
  },
];

export function TutorialOverlay({ visible, onComplete }: { visible: boolean; onComplete: () => Promise<void> | void }) {
  const [step, setStep] = useState(0);
  const current = steps[step];
  const isLast = step === steps.length - 1;

  const complete = async () => {
    await onComplete();
    setStep(0);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={complete}>
      <View style={styles.overlay} accessibilityViewIsModal>
        <View style={styles.card}>
          <View style={styles.progress}>
            {steps.map((item, index) => (
              <View key={item.title} style={[styles.dot, index <= step && styles.dotActive]} />
            ))}
          </View>
          <View style={styles.mascotWrap}>
            <Text style={styles.mascot}>{current.emoji}</Text>
          </View>
          <Text style={styles.eyebrow}>GUIA INICIAL</Text>
          <Text style={styles.title}>{current.title}</Text>
          <Text style={styles.body}>{current.body}</Text>
          <View style={styles.actions}>
            {step > 0 ? (
              <Pressable accessibilityLabel="Etapa anterior" accessibilityRole="button" onPress={() => setStep((value) => value - 1)} style={({ pressed }) => [styles.secondary, touchFeedback(pressed)]}>
                <ArrowLeft size={18} color={colors.brandInk} />
              </Pressable>
            ) : (
              <Pressable accessibilityLabel="Pular tutorial" accessibilityRole="button" onPress={complete} style={({ pressed }) => [styles.skip, touchFeedback(pressed)]}>
                <Text style={styles.skipText}>Pular</Text>
              </Pressable>
            )}
            <Pressable accessibilityLabel={isLast ? 'Começar a usar Serena' : 'Próxima etapa'} accessibilityRole="button" onPress={isLast ? complete : () => setStep((value) => value + 1)} style={({ pressed }) => [styles.primary, touchFeedback(pressed)]}>
              <Text style={styles.primaryText}>{isLast ? 'Começar' : 'Próximo'}</Text>
              {!isLast ? <ArrowRight size={18} color={colors.onAccent} /> : null}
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
    justifyContent: 'center',
    padding: 20,
  },
  card: {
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
  progress: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 22,
  },
  dot: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.pill,
    height: 6,
    width: 28,
  },
  dotActive: {
    backgroundColor: colors.brandStrong,
  },
  mascotWrap: {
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
  mascot: {
    fontSize: 48,
  },
  eyebrow: {
    color: colors.brandStrong,
    fontFamily: fonts.bodySemiBold,
    fontSize: 10,
    letterSpacing: 1.6,
  },
  title: {
    color: colors.ink,
    fontFamily: fonts.headingBold,
    fontSize: 24,
    marginTop: 6,
    textAlign: 'center',
  },
  body: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 22,
    marginTop: 10,
    textAlign: 'center',
  },
  actions: {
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
  secondary: {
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
  },
  primaryText: {
    color: colors.onAccent,
    fontFamily: fonts.heading,
    fontSize: 16,
  },
});
