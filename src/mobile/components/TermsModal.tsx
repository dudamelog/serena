import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { X } from 'lucide-react-native';
import { colors, fonts, radii, shadows } from '../theme';
import { touchFeedback } from './ui';

export function TermsModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay} accessibilityViewIsModal>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View>
              <Text style={styles.eyebrow}>SERENA</Text>
              <Text style={styles.title}>Termos de Serviço e Privacidade</Text>
            </View>
            <Pressable accessibilityLabel="Fechar termos" accessibilityRole="button" onPress={onClose} style={({ pressed }) => [styles.close, touchFeedback(pressed)]}>
              <X size={18} color={colors.brandInk} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.content}>
            <Section title="1. Finalidade">
              A Serena apoia organização, registro de humor, respiração e protocolos de crise. Ela não substitui atendimento médico, psicológico ou serviços de emergência.
            </Section>
            <Section title="2. Dados tratados">
              Usamos e-mail, tarefas, registros de humor e preferências para entregar as funções solicitadas. Comentários de humor são criptografados no servidor e só entram em relatórios quando você autoriza.
            </Section>
            <Section title="3. Controle e LGPD">
              Você pode consultar, corrigir, exportar e excluir seus registros. O acesso exige autenticação, confirmação por e-mail e código de segundo fator.
            </Section>
            <Section title="4. Uso responsável">
              Em risco imediato, ligue para o SAMU 192, Bombeiros 193 ou CVV 188. Não use a aplicação como único recurso em uma emergência.
            </Section>
            <Section title="5. Consentimento">
              Ao criar uma conta, você confirma que leu estes termos e autoriza o tratamento dos dados necessário ao funcionamento da Serena. Preferências de relatório podem ser alteradas no perfil.
            </Section>
          </ScrollView>
          <Pressable accessibilityLabel="Entendi os termos" accessibilityRole="button" onPress={onClose} style={({ pressed }) => [styles.action, touchFeedback(pressed)]}>
            <Text style={styles.actionText}>Entendi</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text style={styles.body}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    alignItems: 'center',
    backgroundColor: colors.overlay,
    flex: 1,
    justifyContent: 'center',
    padding: 18,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderColor: colors.glassBorder,
    borderRadius: radii.xl,
    borderWidth: 1,
    maxHeight: '88%',
    maxWidth: 560,
    padding: 20,
    width: '100%',
    ...shadows.glass,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  eyebrow: {
    color: colors.brandStrong,
    fontFamily: fonts.bodySemiBold,
    fontSize: 10,
    letterSpacing: 1.5,
  },
  title: {
    color: colors.ink,
    fontFamily: fonts.headingBold,
    fontSize: 20,
  },
  close: {
    alignItems: 'center',
    backgroundColor: colors.brandSoft,
    borderRadius: radii.pill,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  content: {
    gap: 16,
    paddingBottom: 8,
  },
  section: {
    gap: 4,
  },
  sectionTitle: {
    color: colors.brandInk,
    fontFamily: fonts.heading,
    fontSize: 16,
  },
  body: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 21,
  },
  action: {
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: radii.lg,
    justifyContent: 'center',
    marginTop: 16,
    minHeight: 48,
  },
  actionText: {
    color: colors.onAccent,
    fontFamily: fonts.heading,
    fontSize: 16,
  },
});
