import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Accessibility, Bell, BookOpen, CheckSquare, ChevronRight, Download, Flame, LogOut, RotateCcw, Star, Trash2, Wind } from 'lucide-react-native';
import { TermsModal } from '../components/TermsModal';
import { Card, Logo, ScreenScroll, StatBox, touchFeedback } from '../components/ui';
import { useApp } from '../context/AppContext';
import { colors, fonts, radii } from '../theme';

export function ProfileScreen() {
  const { user, logout, deleteAccount, tasks, moodEntries, achievements, updatePreferences, downloadExport } = useApp();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const level = Math.floor(user.points / 500) + 1;
  const completedTasks = tasks.filter((task) => task.completed).length;
  const unlocked = achievements.filter((achievement) => achievement.unlocked).length;
  const initials = user.name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();

  const doLogout = async () => {
    await logout();
    router.replace('/login');
  };

  const doDeleteAccount = async () => {
    setDeleting(true);
    const result = await deleteAccount();
    setDeleting(false);
    if (!result.ok) {
      Alert.alert('Excluir conta', result.message);
      return;
    }
    router.replace('/login');
  };

  const openExport = async (path: string) => {
    const result = await downloadExport(path);
    if (!result.ok) Alert.alert('Exportação', result.message);
  };

  const savePreference = async (preferences: Parameters<typeof updatePreferences>[0]) => {
    const result = await updatePreferences(preferences);
    if (!result.ok) Alert.alert('Preferências', result.message);
  };

  return (
    <ScreenScroll>
      <View style={styles.profileHero}>
        <Logo size={40} variant="wordmark" />
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <Text style={styles.name}>{user.name}</Text>
        <Text style={styles.email}>{user.email || 'usuario@serena.app'}</Text>
        <View style={styles.levelPill}>
          <Text style={styles.levelPillText}>Nível {level} - {user.name}</Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <StatBox icon={<Star size={20} color={colors.primaryStrong} />} value={user.points} label="Pontos totais" color={colors.lavender} style={styles.statHalf} />
        <StatBox icon={<Flame size={20} color={colors.warning} />} value={`${user.streak} dias`} label="Sequência" color={colors.yellowSoft} style={styles.statHalf} />
        <StatBox icon={<CheckSquare size={20} color={colors.success} />} value={completedTasks} label="Tarefas" color={colors.greenSoft} style={styles.statHalf} />
        <StatBox icon={<Wind size={20} color={colors.infoStrong} />} value={user.breathingSessions} label="Respiração" color={colors.blueSoft} style={styles.statHalf} />
      </View>

      <Card>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Conquistas</Text>
          <Text style={styles.caption}>{unlocked}/{achievements.length}</Text>
        </View>
        <View style={styles.achievementRow}>
          {achievements.map((achievement) => (
            <View
              key={achievement.id}
              style={[
                styles.achievementIcon,
                { backgroundColor: achievement.unlocked ? `${achievement.color}22` : colors.surfaceMuted },
                !achievement.unlocked && { opacity: 0.45 },
              ]}
            >
              <Text style={styles.achievementEmoji}>{achievement.icon}</Text>
            </View>
          ))}
        </View>
      </Card>

      <Card>
        <Text style={styles.cardTitle}>Resumo de Humor</Text>
        <View style={styles.moodSummary}>
          <SummaryTile value={moodEntries.length} label="Registros" bg={colors.lavender} color={colors.primaryStrong} />
          <SummaryTile
            value={moodEntries.length ? (moodEntries.reduce((sum, entry) => sum + entry.mood, 0) / moodEntries.length).toFixed(1) : '-'}
            label="Média"
            bg={colors.greenSoft}
            color={colors.success}
          />
          <SummaryTile value={user.streak} label="Sequência" bg={colors.blueSoft} color={colors.infoStrong} />
        </View>
      </Card>

      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <SettingRow icon={<Bell size={18} color={colors.primaryStrong} />} label="Notificações" desc="Lembretes sem alertas intrusivos" bg={colors.lavender} />
        <SettingRow icon={<BookOpen size={18} color={colors.infoStrong} />} label="Termos de Serviço" desc="Privacidade, LGPD e uso responsável" bg={colors.blueSoft} onPress={() => setShowTerms(true)} />
        <SettingRow icon={<RotateCcw size={18} color={colors.success} />} label="Rever tutorial" desc="Abrir novamente o guia da planta Serena" bg={colors.greenSoft} onPress={() => savePreference({ tutorialCompleted: false })} />
        <SettingRow icon={<Download size={18} color={colors.success} />} label="Exportar Humor CSV" desc="Baixar registros autorizados" bg={colors.greenSoft} onPress={() => openExport('/exports/mood.csv')} />
        <SettingRow icon={<Download size={18} color={colors.success} />} label="Exportar Tarefas CSV" desc="Baixar tarefas e status" bg={colors.greenSoft} onPress={() => openExport('/exports/tasks.csv')} />
        <SettingRow icon={<Download size={18} color={colors.success} />} label="Relatório PDF" desc="Baixar resumo pessoal" bg={colors.greenSoft} onPress={() => openExport('/exports/user-report.pdf')} />
      </Card>

      <Card>
        <View style={styles.settingsHeader}>
          <Accessibility size={19} color={colors.brandStrong} />
          <Text style={styles.cardTitle}>Privacidade e acessibilidade</Text>
        </View>
        <SettingToggle
          label="Comentários nos relatórios"
          desc="Incluir notas de humor nos arquivos exportados"
          value={user.includeMoodNotesInReports}
          onChange={(value) => savePreference({ includeMoodNotesInReports: value })}
        />
        <SettingToggle
          label="Alto contraste"
          desc="Aumentar a separação visual dos elementos"
          value={user.highContrast}
          onChange={(value) => savePreference({ highContrast: value })}
        />
        <SettingToggle
          label="Texto ampliado"
          desc="Aumentar textos para leitura confortável"
          value={user.largeText}
          onChange={(value) => savePreference({ largeText: value })}
        />
        <Text style={styles.visionLabel}>Modo de visão de cores</Text>
        <View style={styles.visionOptions}>
          {([
            ['default', 'Padrão'],
            ['deuteranopia', 'Verde'],
            ['protanopia', 'Vermelho'],
            ['tritanopia', 'Azul'],
          ] as const).map(([value, label]) => (
            <Pressable
              key={value}
              accessibilityLabel={`Modo de visão de cores: ${label}`}
              accessibilityRole="radio"
              accessibilityState={{ checked: user.colorVisionMode === value }}
              onPress={() => savePreference({ colorVisionMode: value })}
              style={({ pressed }) => [
                styles.visionOption,
                user.colorVisionMode === value && styles.visionOptionSelected,
                touchFeedback(pressed),
              ]}
            >
              <Text style={[styles.visionText, user.colorVisionMode === value && styles.visionTextSelected]}>{label}</Text>
            </Pressable>
          ))}
        </View>
      </Card>

      {!confirmLogout ? (
        <Pressable accessibilityLabel="Sair da conta" accessibilityRole="button" onPress={() => setConfirmLogout(true)} style={({ pressed }) => [styles.logoutButton, touchFeedback(pressed)]}>
          <LogOut size={18} color={colors.danger} />
          <Text style={styles.logoutText}>Sair da conta</Text>
        </Pressable>
      ) : (
        <View style={styles.confirmBox}>
          <Text style={styles.confirmTitle}>Tem certeza que deseja sair?</Text>
          <View style={styles.confirmActions}>
            <Pressable accessibilityLabel="Cancelar saída da conta" accessibilityRole="button" onPress={() => setConfirmLogout(false)} style={({ pressed }) => [styles.cancelButton, touchFeedback(pressed)]}>
              <Text style={styles.cancelText}>Cancelar</Text>
            </Pressable>
            <Pressable accessibilityLabel="Confirmar saída da conta" accessibilityRole="button" onPress={doLogout} style={({ pressed }) => [styles.confirmButton, touchFeedback(pressed)]}>
              <Text style={styles.confirmText}>Sair</Text>
            </Pressable>
          </View>
        </View>
      )}

      {!confirmDelete ? (
        <Pressable accessibilityLabel="Excluir conta e todos os dados" accessibilityRole="button" onPress={() => setConfirmDelete(true)} style={({ pressed }) => [styles.logoutButton, touchFeedback(pressed)]}>
          <Trash2 size={18} color={colors.danger} />
          <Text style={styles.logoutText}>Excluir conta e dados</Text>
        </Pressable>
      ) : (
        <View style={styles.confirmBox}>
          <Text style={styles.confirmTitle}>Excluir permanentemente sua conta, humor, tarefas e histórico?</Text>
          <View style={styles.confirmActions}>
            <Pressable accessibilityLabel="Cancelar exclusão da conta" accessibilityRole="button" disabled={deleting} onPress={() => setConfirmDelete(false)} style={({ pressed }) => [styles.cancelButton, touchFeedback(pressed, deleting)]}>
              <Text style={styles.cancelText}>Cancelar</Text>
            </Pressable>
            <Pressable accessibilityLabel="Confirmar exclusão permanente da conta" accessibilityRole="button" disabled={deleting} onPress={doDeleteAccount} style={({ pressed }) => [styles.confirmButton, touchFeedback(pressed, deleting)]}>
              <Text style={styles.confirmText}>{deleting ? 'Excluindo...' : 'Excluir permanentemente'}</Text>
            </Pressable>
          </View>
        </View>
      )}

      <Text style={styles.footer}>Serena v1.0 - Em conformidade com a LGPD</Text>
      <TermsModal visible={showTerms} onClose={() => setShowTerms(false)} />
    </ScreenScroll>
  );
}

function SettingRow({
  icon,
  label,
  desc,
  bg,
  onPress,
}: {
  icon: React.ReactNode;
  label: string;
  desc: string;
  bg: string;
  onPress?: () => void;
}) {
  return (
    <Pressable accessibilityLabel={label} accessibilityRole={onPress ? 'button' : undefined} accessibilityState={{ disabled: !onPress }} disabled={!onPress} onPress={onPress} style={({ pressed }) => [styles.settingRow, onPress && touchFeedback(pressed)]}>
      <View style={[styles.settingIcon, { backgroundColor: bg }]}>{icon}</View>
      <View style={{ flex: 1 }}>
        <Text style={styles.settingLabel}>{label}</Text>
        <Text style={styles.settingDesc}>{desc}</Text>
      </View>
      <ChevronRight size={16} color={colors.muted} />
    </Pressable>
  );
}

function SettingToggle({
  label,
  desc,
  value,
  onChange,
}: {
  label: string;
  desc: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <View style={styles.toggleRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.settingLabel}>{label}</Text>
        <Text style={styles.settingDesc}>{desc}</Text>
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.surfaceMuted, true: colors.primary }}
        thumbColor={value ? colors.brandInk : colors.softMuted}
      />
    </View>
  );
}

function SummaryTile({ value, label, bg, color }: { value: string | number; label: string; bg: string; color: string }) {
  return (
    <View style={[styles.summaryTile, { backgroundColor: bg }]}>
      <Text style={[styles.summaryValue, { color }]}>{value}</Text>
      <Text style={styles.caption}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  profileHero: {
    alignItems: 'center',
    backgroundColor: colors.brandSoft,
    borderRadius: radii.xl,
    padding: 22,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: colors.brand,
    borderRadius: 24,
    height: 74,
    justifyContent: 'center',
    marginTop: 10,
    width: 74,
  },
  avatarText: {
    color: colors.onAccent,
    fontFamily: fonts.headingBold,
    fontSize: 28,
  },
  name: {
    color: colors.ink,
    fontFamily: fonts.headingBold,
    fontSize: 22,
    marginTop: 10,
  },
  email: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 13,
    marginTop: 2,
  },
  levelPill: {
    backgroundColor: colors.brand,
    borderRadius: radii.pill,
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  levelPillText: {
    color: colors.onAccent,
    fontFamily: fonts.heading,
    fontSize: 14,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statHalf: {
    flexBasis: '47%',
  },
  cardHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  cardTitle: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 17,
  },
  caption: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 11,
  },
  achievementRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  achievementIcon: {
    alignItems: 'center',
    borderRadius: radii.md,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  achievementEmoji: {
    fontSize: 21,
  },
  moodSummary: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  summaryTile: {
    alignItems: 'center',
    borderRadius: radii.md,
    flex: 1,
    padding: 12,
  },
  summaryValue: {
    fontFamily: fonts.headingBold,
    fontSize: 22,
  },
  settingRow: {
    alignItems: 'center',
    borderBottomColor: colors.surfaceMuted,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: 12,
    padding: 15,
  },
  settingIcon: {
    alignItems: 'center',
    borderRadius: radii.md,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  settingLabel: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 14,
  },
  settingDesc: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 11,
  },
  settingsHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    marginBottom: 6,
  },
  toggleRow: {
    alignItems: 'center',
    borderBottomColor: colors.surfaceMuted,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 12,
  },
  visionLabel: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 14,
    marginTop: 12,
  },
  visionOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  visionOption: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderRadius: radii.pill,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  visionOptionSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primaryStrong,
  },
  visionText: {
    color: colors.muted,
    fontFamily: fonts.bodySemiBold,
    fontSize: 11,
  },
  visionTextSelected: {
    color: colors.onAccent,
  },
  logoutButton: {
    alignItems: 'center',
    backgroundColor: colors.redSoft,
    borderRadius: radii.lg,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    minHeight: 52,
  },
  logoutText: {
    color: colors.danger,
    fontFamily: fonts.heading,
    fontSize: 16,
  },
  confirmBox: {
    backgroundColor: colors.redSoft,
    borderRadius: radii.lg,
    gap: 12,
    padding: 16,
  },
  confirmTitle: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 15,
    textAlign: 'center',
  },
  confirmActions: {
    flexDirection: 'row',
    gap: 10,
  },
  cancelButton: {
    alignItems: 'center',
    backgroundColor: colors.lavender,
    borderRadius: radii.md,
    flex: 1,
    minHeight: 46,
    justifyContent: 'center',
  },
  cancelText: {
    color: colors.primaryStrong,
    fontFamily: fonts.heading,
  },
  confirmButton: {
    alignItems: 'center',
    backgroundColor: colors.danger,
    borderRadius: radii.md,
    flex: 1,
    minHeight: 46,
    justifyContent: 'center',
  },
  confirmText: {
    color: colors.onDanger,
    fontFamily: fonts.heading,
  },
  footer: {
    color: colors.softMuted,
    fontFamily: fonts.body,
    fontSize: 11,
    textAlign: 'center',
  },
});
