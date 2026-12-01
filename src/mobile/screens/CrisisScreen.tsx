import React, { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Anchor, Brain, ChevronDown, ChevronUp, Heart, Phone, Wind } from 'lucide-react-native';
import { router } from 'expo-router';
import { GradientButton, ScreenScroll, touchFeedback } from '../components/ui';
import { colors, fonts, radii, shadows } from '../theme';

interface Protocol {
  id: string;
  title: string;
  subtitle: string;
  color: string;
  bg: string;
  fill: string;
  icon: React.ReactNode;
  steps: { title: string; instruction: string; emoji: string }[];
}

const protocols: Protocol[] = [
  {
    id: 'grounding',
    title: 'Técnica 5-4-3-2-1',
    subtitle: 'Ancoragem no presente',
    color: colors.infoStrong,
    fill: colors.info,
    bg: colors.blueSoft,
    icon: <Anchor size={22} color={colors.infoStrong} />,
    steps: [
      { title: '5 coisas que você vê', instruction: 'Olhe ao redor e nomeie 5 objetos. Observe cor, forma e tamanho.', emoji: '👁️' },
      { title: '4 coisas que você toca', instruction: 'Toque quatro superfícies. Sinta textura, temperatura e peso.', emoji: '✋' },
      { title: '3 coisas que você ouve', instruction: 'Escute com calma e identifique três sons ao seu redor.', emoji: '👂' },
      { title: '2 coisas que você cheira', instruction: 'Respire e identifique dois aromas, mesmo que sejam sutis.', emoji: '👃' },
      { title: '1 coisa que você saboreia', instruction: 'Perceba o gosto na boca ou tome um gole de água.', emoji: '💧' },
    ],
  },
  {
    id: 'breathing',
    title: 'Respiração Quadrada',
    subtitle: 'Acalmar o sistema nervoso',
    color: colors.primaryStrong,
    fill: colors.primary,
    bg: colors.lavender,
    icon: <Wind size={22} color={colors.primaryStrong} />,
    steps: [
      { title: 'Prepare a postura', instruction: 'Sente-se com apoio, solte os ombros e apoie os pés no chão.', emoji: '🪑' },
      { title: 'Inspire em 4', instruction: 'Inspire lentamente pelo nariz contando até quatro.', emoji: '🌬️' },
      { title: 'Segure em 4', instruction: 'Segure o ar com suavidade, sem forçar.', emoji: '⏸️' },
      { title: 'Expire em 4', instruction: 'Solte o ar pela boca contando até quatro.', emoji: '💨' },
      { title: 'Repita', instruction: 'Faça pelo menos quatro ciclos, prestando atenção no corpo.', emoji: '🔁' },
    ],
  },
  {
    id: 'panic',
    title: 'Ataque de Pânico',
    subtitle: 'Protocolo de emergência',
    color: colors.secondaryStrong,
    fill: colors.secondary,
    bg: colors.pinkSoft,
    icon: <Heart size={22} color={colors.secondaryStrong} />,
    steps: [
      { title: 'Reconheça', instruction: 'É intenso, mas passa. Seu corpo está reagindo ao estresse.', emoji: '💙' },
      { title: 'Mude de posição', instruction: 'Sente ou deite. Apoie os pés e perceba o suporte sob você.', emoji: '🪑' },
      { title: 'Respire devagar', instruction: 'Inspire em 4 segundos e expire em 6 segundos.', emoji: '🌬️' },
      { title: 'Fale consigo', instruction: 'Repita: estou segura, isso vai passar, eu consigo.', emoji: '💬' },
      { title: 'Observe', instruction: 'Não lute contra as sensações. Observe e continue respirando.', emoji: '⏱️' },
    ],
  },
  {
    id: 'cognitive',
    title: 'Reestruturação Cognitiva',
    subtitle: 'Desafiar pensamentos ansiosos',
    color: colors.warning,
    fill: colors.warningAccent,
    bg: colors.yellowSoft,
    icon: <Brain size={22} color={colors.warning} />,
    steps: [
      { title: 'Identifique o pensamento', instruction: 'Diga: estou pensando que... e seja específica.', emoji: '📝' },
      { title: 'Questione a evidência', instruction: 'O que apoia esse pensamento? O que contradiz?', emoji: '🔍' },
      { title: 'Considere alternativas', instruction: 'Existe outra explicação possível para a situação?', emoji: '🔄' },
      { title: 'Reavalie o pior cenário', instruction: 'Qual a probabilidade real? Como você lidaria?', emoji: '⚖️' },
      { title: 'Formule algo equilibrado', instruction: 'Crie uma frase mais precisa e menos ameaçadora.', emoji: '✨' },
    ],
  },
];

const contacts = [
  { name: 'CVV', number: '188', desc: 'Apoio emocional 24h, gratuito', color: colors.success, bg: colors.greenSoft },
  { name: 'SAMU', number: '192', desc: 'Emergências médicas', color: colors.danger, bg: colors.redSoft },
  { name: 'Bombeiros', number: '193', desc: 'Emergências gerais', color: colors.warning, bg: colors.yellowSoft },
];
const affirmations = [
  'Você não precisa resolver tudo agora.',
  'Esse momento vai passar.',
  'Um passo de cada vez.',
  'Seus sentimentos são válidos.',
];

export function CrisisScreen() {
  const [expanded, setExpanded] = useState('grounding');
  const [affirmation] = useState(() => affirmations[Math.floor(Math.random() * affirmations.length)]);

  return (
    <ScreenScroll>
      <View style={styles.message}>
        <Text style={styles.messageEmoji}>🫂</Text>
        <Text style={styles.messageText}>Estamos aqui. Respire. {affirmation}</Text>
      </View>

      <Text style={styles.sectionTitle}>Contatos de Emergência</Text>
      <View style={styles.stack}>
        {contacts.map((contact) => (
          <Pressable accessibilityLabel={`${contact.name}: ligar ${contact.number}`} accessibilityRole="link" key={contact.number} onPress={() => Linking.openURL(`tel:${contact.number}`)} style={({ pressed }) => [styles.contactCard, { backgroundColor: contact.bg }, touchFeedback(pressed)]}>
            <View style={[styles.contactIcon, { backgroundColor: `${contact.color}22` }]}>
              <Phone size={18} color={contact.color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.contactName}>{contact.name}</Text>
              <Text style={styles.contactDesc}>{contact.desc}</Text>
            </View>
            <View style={[styles.numberPill, { backgroundColor: contact.color }]}>
              <Text style={styles.numberText}>{contact.number}</Text>
            </View>
          </Pressable>
        ))}
      </View>

      <GradientButton label="Respiração Guiada" onPress={() => router.push('/bem-estar')} icon={<Wind size={20} color={colors.onAccent} />} />

      <Text style={styles.sectionTitle}>Protocolos de Apoio</Text>
      <View style={styles.stack}>
        {protocols.map((protocol) => (
          <ProtocolCard
            key={protocol.id}
            protocol={protocol}
            expanded={expanded === protocol.id}
            onToggle={() => setExpanded(expanded === protocol.id ? '' : protocol.id)}
          />
        ))}
      </View>
    </ScreenScroll>
  );
}

function ProtocolCard({
  protocol,
  expanded,
  onToggle,
}: {
  protocol: Protocol;
  expanded: boolean;
  onToggle: () => void;
}) {
  const [activeStep, setActiveStep] = useState(0);
  const step = protocol.steps[activeStep];

  return (
    <View style={[styles.protocolCard, expanded && { borderColor: `${protocol.color}55`, borderWidth: 1 }]}>
      <Pressable accessibilityLabel={`${expanded ? 'Recolher' : 'Expandir'} ${protocol.title}`} accessibilityRole="button" accessibilityState={{ expanded }} onPress={onToggle} style={({ pressed }) => [styles.protocolHeader, touchFeedback(pressed)]}>
        <View style={[styles.protocolIcon, { backgroundColor: protocol.bg }]}>{protocol.icon}</View>
        <View style={{ flex: 1 }}>
          <Text style={styles.protocolTitle}>{protocol.title}</Text>
          <Text style={styles.protocolSubtitle}>{protocol.subtitle}</Text>
        </View>
        {expanded ? <ChevronUp size={18} color={colors.muted} /> : <ChevronDown size={18} color={colors.muted} />}
      </Pressable>
      {expanded && (
        <View style={styles.protocolBody}>
          <View style={styles.stepNav}>
            {protocol.steps.map((_, index) => (
              <Pressable
                key={index}
                accessibilityLabel={`Etapa ${index + 1}: ${protocol.steps[index].title}`}
                accessibilityRole="button"
                accessibilityState={{ selected: activeStep === index }}
                onPress={() => setActiveStep(index)}
                style={({ pressed }) => [styles.stepButton, { backgroundColor: activeStep === index ? protocol.fill : protocol.bg }, touchFeedback(pressed)]}
              >
                <Text style={[styles.stepButtonText, { color: activeStep === index ? colors.onAccent : protocol.color }]}>{index + 1}</Text>
              </Pressable>
            ))}
          </View>
          <View style={[styles.stepCard, { backgroundColor: protocol.bg }]}>
            <Text style={styles.stepEmoji}>{step.emoji}</Text>
            <Text style={styles.stepTitle}>Passo {activeStep + 1}: {step.title}</Text>
            <Text style={styles.stepInstruction}>{step.instruction}</Text>
          </View>
          <View style={styles.stepActions}>
            <Pressable accessibilityLabel="Etapa anterior" accessibilityRole="button" accessibilityState={{ disabled: activeStep === 0 }} disabled={activeStep === 0} onPress={() => setActiveStep((value) => Math.max(0, value - 1))} style={({ pressed }) => [styles.stepAction, { backgroundColor: protocol.bg }, touchFeedback(pressed, activeStep === 0), activeStep === 0 && { opacity: 0.35 }]}>
              <Text style={[styles.stepActionText, { color: protocol.color }]}>Anterior</Text>
            </Pressable>
            <Pressable accessibilityLabel="Próxima etapa" accessibilityRole="button" accessibilityState={{ disabled: activeStep === protocol.steps.length - 1 }} disabled={activeStep === protocol.steps.length - 1} onPress={() => setActiveStep((value) => Math.min(protocol.steps.length - 1, value + 1))} style={({ pressed }) => [styles.stepAction, { backgroundColor: protocol.color }, touchFeedback(pressed, activeStep === protocol.steps.length - 1), activeStep === protocol.steps.length - 1 && { opacity: 0.35 }]}>
              <Text style={[styles.stepActionText, { color: colors.onAccent }]}>Próximo</Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: 10,
  },
  message: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 10,
  },
  messageEmoji: {
    fontSize: 22,
  },
  messageText: {
    color: colors.muted,
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 21,
  },
  sectionTitle: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 17,
  },
  contactCard: {
    alignItems: 'center',
    borderRadius: radii.lg,
    flexDirection: 'row',
    gap: 12,
    padding: 14,
  },
  contactIcon: {
    alignItems: 'center',
    borderRadius: radii.md,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  contactName: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 15,
  },
  contactDesc: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 11,
  },
  numberPill: {
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  numberText: {
    color: colors.onDanger,
    fontFamily: fonts.headingBold,
    fontSize: 16,
  },
  protocolCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    overflow: 'hidden',
    ...shadows.card,
  },
  protocolHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    padding: 14,
  },
  protocolIcon: {
    alignItems: 'center',
    borderRadius: radii.md,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  protocolTitle: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 15,
  },
  protocolSubtitle: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 12,
  },
  protocolBody: {
    gap: 12,
    padding: 14,
    paddingTop: 0,
  },
  stepNav: {
    flexDirection: 'row',
    gap: 7,
  },
  stepButton: {
    alignItems: 'center',
    borderRadius: 15,
    height: 30,
    justifyContent: 'center',
    width: 30,
  },
  stepButtonText: {
    fontFamily: fonts.heading,
    fontSize: 13,
  },
  stepCard: {
    borderRadius: radii.lg,
    padding: 14,
  },
  stepEmoji: {
    fontSize: 25,
  },
  stepTitle: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 15,
    marginTop: 4,
  },
  stepInstruction: {
    color: colors.ink,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 21,
    marginTop: 4,
  },
  stepActions: {
    flexDirection: 'row',
    gap: 10,
  },
  stepAction: {
    alignItems: 'center',
    borderRadius: radii.md,
    flex: 1,
    paddingVertical: 11,
  },
  stepActionText: {
    fontFamily: fonts.heading,
    fontSize: 14,
  },
});
