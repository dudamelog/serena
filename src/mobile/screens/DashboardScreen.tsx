import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { AlertTriangle, CheckSquare, Flame, Heart, Plus, Smile, Star, TrendingUp } from 'lucide-react-native';
import { Card, GradientButton, MiniBars, ScreenScroll, SectionTitle, StatBox, commonText, touchFeedback } from '../components/ui';
import { useApp } from '../context/AppContext';
import { colors, fonts, radii, shadows } from '../theme';

const moodLabels: Record<number, string> = { 1: 'Muito ruim', 2: 'Ruim', 3: 'Neutro', 4: 'Bom', 5: 'Ótimo' };
const moodEmojis: Record<number, string> = { 1: '😔', 2: '😟', 3: '😐', 4: '😊', 5: '😄' };
const moodColors: Record<number, string> = { 1: colors.danger, 2: colors.secondaryStrong, 3: colors.warning, 4: colors.infoStrong, 5: colors.success };
const daysPt = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export function DashboardScreen() {
  const { user, moodEntries, tasks, achievements } = useApp();
  const firstName = user.name.trim().split(' ')[0] || 'usuário';
  const today = new Date().toISOString().split('T')[0];
  const todayMood = moodEntries.find((entry) => entry.date === today);
  const pendingTasks = tasks.filter((task) => !task.completed).length;
  const completedToday = tasks.filter((task) => task.completed && task.completedAt === today).length;
  const level = Math.floor(user.points / 500) + 1;
  const levelProgress = (user.points % 500) / 500;
  const nextLevelPoints = Math.ceil(user.points / 500) * 500 || 500;
  const unlockedCount = achievements.filter((achievement) => achievement.unlocked).length;

  const last7 = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    const dateStr = date.toISOString().split('T')[0];
    const entry = moodEntries.find((item) => item.date === dateStr);
    return { label: daysPt[date.getDay()], mood: entry?.mood ?? null };
  });

  return (
    <ScreenScroll>
      <View>
        <Text style={commonText.eyebrow}>Bem-vindo(a), {firstName}</Text>
        <Text style={commonText.title}>Como você está hoje?</Text>
      </View>

      {todayMood ? (
        <Pressable onPress={() => router.push('/humor')} style={({ pressed }) => [styles.todayMood, { backgroundColor: `${moodColors[todayMood.mood]}18` }, touchFeedback(pressed)]}>
          <Text style={styles.moodEmoji}>{moodEmojis[todayMood.mood]}</Text>
          <View style={styles.todayMoodText}>
            <Text style={styles.todayMoodTitle}>Humor de hoje: {moodLabels[todayMood.mood]}</Text>
            {todayMood.note ? <Text style={styles.todayMoodNote} numberOfLines={2}>{todayMood.note}</Text> : null}
          </View>
        </Pressable>
      ) : (
        <GradientButton
          label="Registrar humor"
          onPress={() => router.push('/humor')}
          icon={<Smile size={22} color={colors.onAccent} />}
        />
      )}

      <View style={styles.statsRow}>
        <StatBox icon={<Flame size={20} color={colors.warning} />} value={user.streak} label="Dias" color={colors.yellowSoft} />
        <StatBox icon={<Star size={20} color={colors.primaryStrong} />} value={user.points} label="Pontos" color={colors.lavender} />
        <StatBox icon={<TrendingUp size={20} color={colors.success} />} value={`Nv ${level}`} label="Nível" color={colors.greenSoft} />
      </View>

      <Card>
        <View style={styles.levelHeader}>
          <Text style={styles.cardTitle}>Nível {level} para {level + 1}</Text>
          <Text style={styles.caption}>{user.points} / {nextLevelPoints} pts</Text>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${Math.max(4, levelProgress * 100)}%` }]} />
        </View>
        <Text style={styles.caption}>
          {Math.max(0, nextLevelPoints - user.points)} pontos para o próximo nível. {unlockedCount}/{achievements.length} conquistas.
        </Text>
      </Card>

      <Card>
        <SectionTitle title="Humor esta semana" action="Ver" onAction={() => router.push('/humor')} />
        <MiniBars values={last7.map((item) => item.mood)} />
        <View style={styles.chartLabels}>
          {last7.map((item) => (
            <Text key={item.label} style={styles.chartLabel}>{item.label}</Text>
          ))}
        </View>
      </Card>

      <Card>
        <SectionTitle title="Tarefas de hoje" action="Ver" onAction={() => router.push('/tarefas')} />
        <View style={styles.taskSummary}>
          <SummaryTile value={completedToday} label="Concluídas" color={colors.primaryStrong} bg={colors.lavender} />
          <SummaryTile value={pendingTasks} label="Pendentes" color={colors.secondaryStrong} bg={colors.pinkSoft} />
          <SummaryTile
            value={`${tasks.length ? Math.round((tasks.filter((task) => task.completed).length / tasks.length) * 100) : 0}%`}
            label="Total"
            color={colors.success}
            bg={colors.greenSoft}
          />
        </View>
      </Card>

      <View style={styles.quickGrid}>
        <QuickAction icon={<Heart size={22} color={colors.secondaryStrong} />} label="Respiração" sublabel="Exercício guiado" bg={colors.pinkSoft} onPress={() => router.push('/bem-estar')} />
        <QuickAction icon={<AlertTriangle size={22} color={colors.danger} />} label="Central SOS" sublabel="Protocolos de crise" bg={colors.redSoft} onPress={() => router.push('/crise')} />
        <QuickAction icon={<Plus size={22} color={colors.infoStrong} />} label="Nova Tarefa" sublabel="Adicionar afazer" bg={colors.blueSoft} onPress={() => router.push('/tarefas')} />
        <QuickAction icon={<CheckSquare size={22} color={colors.success} />} label="Conquistas" sublabel={`${unlockedCount} desbloqueadas`} bg={colors.greenSoft} onPress={() => router.push('/tarefas')} />
      </View>
    </ScreenScroll>
  );
}

function SummaryTile({ value, label, color, bg }: { value: string | number; label: string; color: string; bg: string }) {
  return (
    <View style={[styles.summaryTile, { backgroundColor: bg }]}>
      <Text style={[styles.summaryValue, { color }]}>{value}</Text>
      <Text style={styles.caption}>{label}</Text>
    </View>
  );
}

function QuickAction({
  icon,
  label,
  sublabel,
  bg,
  onPress,
}: {
  icon: React.ReactNode;
  label: string;
  sublabel: string;
  bg: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.quickAction, { backgroundColor: bg }, touchFeedback(pressed)]}>
      <View style={styles.quickIcon}>{icon}</View>
      <View style={styles.quickText}>
        <Text style={styles.quickLabel}>{label}</Text>
        <Text style={styles.quickSublabel}>{sublabel}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  todayMood: {
    alignItems: 'center',
    borderColor: colors.glassBorder,
    borderWidth: 1,
    borderRadius: radii.lg,
    flexDirection: 'row',
    gap: 14,
    padding: 16,
    ...shadows.glass,
  },
  moodEmoji: {
    fontSize: 42,
  },
  todayMoodText: {
    flex: 1,
  },
  todayMoodTitle: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 17,
  },
  todayMoodNote: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  levelHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  cardTitle: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 16,
  },
  caption: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 11,
  },
  progressTrack: {
    backgroundColor: colors.lavender,
    borderRadius: 999,
    height: 9,
    marginBottom: 8,
    overflow: 'hidden',
  },
  progressFill: {
    backgroundColor: colors.primaryStrong,
    borderRadius: 999,
    height: '100%',
  },
  chartLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  chartLabel: {
    color: colors.softMuted,
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 10,
    textAlign: 'center',
  },
  taskSummary: {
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
    fontSize: 23,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  quickAction: {
    borderColor: colors.glassBorder,
    borderWidth: 1,
    borderRadius: radii.lg,
    flexBasis: '47%',
    flexGrow: 1,
    flexDirection: 'row',
    gap: 10,
    minHeight: 86,
    padding: 14,
    ...shadows.glass,
  },
  quickIcon: {
    alignItems: 'center',
    backgroundColor: colors.glass,
    borderRadius: radii.md,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  quickText: {
    flex: 1,
    justifyContent: 'center',
  },
  quickLabel: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 14,
  },
  quickSublabel: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 16,
  },
  pressed: {
    opacity: 0.8,
  },
});
