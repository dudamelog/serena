import React, { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { CheckCircle2, Circle, Lock, Pencil, Plus, Sparkles, Trash2, TrendingUp, X } from 'lucide-react-native';
import { Card, Chip, EmptyState, ScreenScroll, SegmentedControl, touchFeedback } from '../components/ui';
import { Task, useApp } from '../context/AppContext';
import { colors, fonts, radii, shadows } from '../theme';

type Tab = 'pendentes' | 'concluidas' | 'conquistas';

const categories = ['saúde', 'bem-estar', 'trabalho', 'organização', 'estudo', 'outro'];
const difficulties = [
  { value: 'easy' as const, label: 'Fácil', points: 10 as const, color: colors.success, bg: colors.greenSoft },
  { value: 'medium' as const, label: 'Médio', points: 25 as const, color: colors.infoStrong, bg: colors.blueSoft },
  { value: 'hard' as const, label: 'Difícil', points: 50 as const, color: colors.primaryStrong, bg: colors.lavender },
];
const positiveMessages = [
  'Cada pequeno passo conta muito.',
  'Você está cuidando de si. Isso é poderoso.',
  'Não é sobre perfeição, é sobre presença.',
  'Uma tarefa de cada vez.',
  'Orgulhe-se do que você conquistou hoje.',
];
const motivations = ['Autocuidado', 'Compromisso comigo', 'Estava no ritmo', 'Queria me sentir bem', 'Consegui agora'];

export function TasksScreen() {
  const { user, tasks, achievements, addTask, editTask, completeTask, deleteTask, purchasePlantItem } = useApp();
  const [tab, setTab] = useState<Tab>('pendentes');
  const [showAdd, setShowAdd] = useState(false);
  const [completion, setCompletion] = useState<{ title: string; points: number; message: string } | null>(null);
  const [motivation, setMotivation] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newDifficulty, setNewDifficulty] = useState<'easy' | 'medium' | 'hard'>('easy');
  const [newCategory, setNewCategory] = useState('outro');
  const [statusMessage, setStatusMessage] = useState('');
  const [buying, setBuying] = useState('');
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const pending = tasks.filter((task) => !task.completed);
  const completed = tasks.filter((task) => task.completed);
  const level = Math.floor(user.points / 500) + 1;
  const levelProgress = (user.points % 500) / 500;
  const thisWeekCount = useMemo(() => {
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    return completed.filter((task) => task.completedAt && new Date(task.completedAt) >= weekAgo).length;
  }, [completed]);

  const saveTask = async () => {
    if (!newTitle.trim()) return;
    const difficulty = difficulties.find((item) => item.value === newDifficulty)!;
    const payload = {
      title: newTitle.trim(),
      description: newDesc.trim() || undefined,
      difficulty: newDifficulty,
      points: difficulty.points,
      category: newCategory,
    };
    const result = editingTask
      ? await editTask(editingTask.id, payload)
      : await addTask(payload);
    if (!result.ok) {
      setStatusMessage(result.message || `Não foi possível ${editingTask ? 'atualizar' : 'criar'} a tarefa.`);
      return;
    }
    setNewTitle('');
    setNewDesc('');
    setNewDifficulty('easy');
    setNewCategory('outro');
    setEditingTask(null);
    setShowAdd(false);
    setStatusMessage(editingTask ? 'Tarefa atualizada.' : 'Tarefa criada.');
  };

  const openNewTask = () => {
    setEditingTask(null);
    setNewTitle('');
    setNewDesc('');
    setNewDifficulty('easy');
    setNewCategory('outro');
    setShowAdd(true);
  };

  const openTaskEditor = (task: Task) => {
    setEditingTask(task);
    setNewTitle(task.title);
    setNewDesc(task.description || '');
    setNewDifficulty(task.difficulty);
    setNewCategory(task.category);
    setShowAdd(true);
  };

  const finishTask = async (id: string) => {
    const task = tasks.find((item) => item.id === id);
    if (!task || task.completed) return;
    const result = await completeTask(id);
    if (!result.ok) {
      setStatusMessage(result.message || 'Não foi possível concluir a tarefa.');
      return;
    }
    setCompletion({
      title: task.title,
      points: task.points,
      message: positiveMessages[Math.floor(Math.random() * positiveMessages.length)],
    });
    setMotivation(null);
  };

  const buyForPlant = async (item: 'water' | 'fertilizer' | 'bloom' | 'sticker') => {
    setBuying(item);
    const result = await purchasePlantItem(item);
    setBuying('');
    setStatusMessage(result.message || (result.ok ? 'Troca concluída.' : 'Não foi possível concluir a troca.'));
  };

  return (
    <>
      <ScreenScroll>
        <View style={styles.pointsHeader}>
          <View style={styles.pointsTop}>
            <View>
              <Text style={styles.pointsLabel}>Total de pontos</Text>
              <Text style={styles.pointsValue}>{user.points} <Text style={styles.pointsSuffix}>pts</Text></Text>
            </View>
            <View style={styles.levelBadge}>
              <Text style={styles.levelCaption}>Nível</Text>
              <Text style={styles.levelValue}>{level}</Text>
            </View>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${Math.max(4, levelProgress * 100)}%` }]} />
          </View>
        </View>

        {thisWeekCount > 0 && (
          <View style={styles.weekBanner}>
            <TrendingUp size={18} color={colors.success} />
            <Text style={styles.weekText}>Você completou {thisWeekCount} {thisWeekCount === 1 ? 'tarefa' : 'tarefas'} esta semana.</Text>
          </View>
        )}

        {statusMessage ? <Text style={styles.statusMessage}>{statusMessage}</Text> : null}

        <SegmentedControl
          value={tab}
          options={[
            { value: 'pendentes', label: `Tarefas (${pending.length})` },
            { value: 'concluidas', label: 'Concluídas' },
            { value: 'conquistas', label: 'Conquistas' },
          ]}
          onChange={setTab}
        />

        {tab === 'pendentes' && (
          <View style={styles.stack}>
            <Pressable accessibilityLabel="Adicionar nova tarefa" accessibilityRole="button" onPress={openNewTask} style={({ pressed }) => [styles.addButton, touchFeedback(pressed)]}>
              <Plus size={20} color={colors.primaryStrong} />
              <Text style={styles.addText}>Adicionar nova tarefa</Text>
            </Pressable>
            {pending.length ? pending.map((task) => (
              <TaskCard key={task.id} task={task} onComplete={finishTask} onEdit={openTaskEditor} onDelete={async (id) => {
                const result = await deleteTask(id);
                if (!result.ok) setStatusMessage(result.message || 'Não foi possível excluir a tarefa.');
              }} />
            )) : (
              <EmptyState icon="✅" title="Tudo em dia" body="Adicione novas tarefas para continuar ganhando pontos." />
            )}
          </View>
        )}

        {tab === 'concluidas' && (
          <View style={styles.stack}>
            <View style={styles.completedSummary}>
              <Sparkles size={16} color={colors.primaryStrong} />
              <Text style={styles.completedSummaryText}>
                {completed.length} concluídas. +{completed.reduce((sum, task) => sum + task.points, 0)} pts ganhos.
              </Text>
            </View>
            {completed.length ? completed.map((task) => (
              <TaskCard key={task.id} task={task} onComplete={finishTask} onEdit={openTaskEditor} onDelete={async (id) => {
                const result = await deleteTask(id);
                if (!result.ok) setStatusMessage(result.message || 'Não foi possível excluir a tarefa.');
              }} />
            )) : (
              <EmptyState icon="📋" title="Nenhuma concluída ainda" />
            )}
          </View>
        )}

        {tab === 'conquistas' && (
          <View style={styles.stack}>
            <PlantCompanion
              growth={user.plantGrowth}
              bloomed={user.plantBloomed}
              water={user.plantWater}
              fertilizer={user.plantFertilizer}
              stickers={user.plantStickers}
              points={user.points}
              buying={buying}
              onBuy={buyForPlant}
            />
            <Text style={styles.achievementCount}>
              {achievements.filter((achievement) => achievement.unlocked).length}/{achievements.length} desbloqueadas
            </Text>
            <View style={styles.achievementGrid}>
              {achievements.map((achievement) => (
                <Card
                  key={achievement.id}
                  style={[
                    styles.achievementCard,
                    achievement.unlocked && { borderColor: `${achievement.color}44`, borderWidth: 1 },
                    !achievement.unlocked && { opacity: 0.62, backgroundColor: colors.surfaceMuted },
                  ]}
                >
                  <View style={[styles.achievementIcon, { backgroundColor: achievement.unlocked ? `${achievement.color}22` : colors.surfaceMuted }]}>
                    {achievement.unlocked
                      ? <Text style={styles.achievementEmoji}>{achievement.icon}</Text>
                      : <Lock size={18} color={colors.softMuted} />}
                  </View>
                  <Text style={styles.achievementTitle}>{achievement.title}</Text>
                  <Text style={styles.achievementDesc}>{achievement.description}</Text>
                  <Chip
                    label={achievement.unlocked ? 'Desbloqueada' : `${achievement.pointsRequired} pts`}
                    color={achievement.unlocked ? achievement.color : colors.softMuted}
                  />
                </Card>
              ))}
            </View>
          </View>
        )}
      </ScreenScroll>

      <AddTaskModal
        visible={showAdd}
        editing={Boolean(editingTask)}
        title={newTitle}
        desc={newDesc}
        difficulty={newDifficulty}
        category={newCategory}
        onTitle={setNewTitle}
        onDesc={setNewDesc}
        onDifficulty={setNewDifficulty}
        onCategory={setNewCategory}
        onClose={() => {
          setShowAdd(false);
          setEditingTask(null);
        }}
        onSubmit={saveTask}
      />

      <Modal visible={!!completion} transparent animationType="slide" onRequestClose={() => setCompletion(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.sheet}>
            <View style={styles.dragHandle} />
            <Text style={styles.completionIcon}>✨</Text>
            <Text style={styles.sheetTitle}>Tarefa concluída</Text>
            <Text style={styles.sheetSubtitle}>+{completion?.points} pts. {completion?.title}</Text>
            <View style={styles.positiveBox}>
              <Text style={styles.positiveText}>{completion?.message}</Text>
            </View>
            <Text style={styles.motivationQuestion}>O que te impulsionou agora?</Text>
            <View style={styles.motivationList}>
              {motivations.map((item) => (
                <Chip key={item} label={item} selected={motivation === item} onPress={() => setMotivation(item)} />
              ))}
            </View>
            <Pressable accessibilityLabel={motivation ? 'Obrigada por compartilhar' : 'Continuar'} accessibilityRole="button" onPress={() => setCompletion(null)} style={({ pressed }) => [styles.modalPrimary, touchFeedback(pressed)]}>
              <Text style={styles.modalPrimaryText}>{motivation ? 'Obrigada por compartilhar' : 'Continuar'}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

function PlantCompanion({
  growth,
  bloomed,
  water,
  fertilizer,
  stickers,
  points,
  buying,
  onBuy,
}: {
  growth: number;
  bloomed: boolean;
  water: number;
  fertilizer: number;
  stickers: number;
  points: number;
  buying: string;
  onBuy: (item: 'water' | 'fertilizer' | 'bloom' | 'sticker') => void;
}) {
  const mascot = bloomed ? '🌸' : growth >= 60 ? '🌿' : growth >= 25 ? '🪴' : '🌱';
  const items = [
    { id: 'water' as const, label: 'Água', emoji: '💧', cost: 25 },
    { id: 'fertilizer' as const, label: 'Adubo', emoji: '🫘', cost: 50 },
    { id: 'bloom' as const, label: 'Florescer', emoji: '🌸', cost: 100 },
    { id: 'sticker' as const, label: 'Adesivo', emoji: '✨', cost: 75 },
  ];
  return (
    <Card style={styles.plantCard}>
      <View style={styles.plantTop}>
        <View style={styles.plantMascot}>
          <Text style={styles.plantEmoji}>{mascot}</Text>
        </View>
        <View style={styles.plantCopy}>
          <Text style={styles.plantTitle}>Sua planta Serena</Text>
          <Text style={styles.plantSubtitle}>{bloomed ? 'Ela floresceu com seus cuidados.' : `${growth}% de crescimento`}</Text>
          <View style={styles.plantTrack}>
            <View style={[styles.plantFill, { width: `${Math.max(4, growth)}%` }]} />
          </View>
        </View>
      </View>
      <Text style={styles.plantInventory}>💧 {water}  ·  🫘 {fertilizer}  ·  ✨ {stickers}  ·  {points} pts disponíveis</Text>
      <View style={styles.plantShop}>
        {items.map((item) => (
          <Pressable
            accessibilityLabel={`Trocar ${item.cost} pontos por ${item.label}`}
            accessibilityRole="button"
            accessibilityState={{ disabled: buying !== '' }}
            key={item.id}
            disabled={buying !== ''}
            onPress={() => onBuy(item.id)}
            style={({ pressed }) => [styles.plantItem, touchFeedback(pressed, buying !== '')]}
          >
            <Text style={styles.plantItemEmoji}>{item.emoji}</Text>
            <Text style={styles.plantItemLabel}>{item.label}</Text>
            <Text style={styles.plantItemCost}>{buying === item.id ? '...' : `${item.cost} pts`}</Text>
          </Pressable>
        ))}
      </View>
    </Card>
  );
}

function TaskCard({
  task,
  onComplete,
  onEdit,
  onDelete,
}: {
  task: Task;
  onComplete: (id: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
}) {
  const difficulty = difficulties.find((item) => item.value === task.difficulty)!;
  return (
    <Card style={[styles.taskCard, task.completed && styles.taskCompleted]}>
      <Pressable
        accessibilityLabel={`${task.completed ? 'Tarefa concluída' : 'Concluir tarefa'}: ${task.title}`}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: task.completed, disabled: task.completed }}
        onPress={() => onComplete(task.id)}
        disabled={task.completed}
        hitSlop={8}
        style={({ pressed }) => touchFeedback(pressed, task.completed)}
      >
        {task.completed
          ? <CheckCircle2 size={25} color={colors.success} />
          : <Circle size={25} color={colors.primaryStrong} />}
      </Pressable>
      <View style={styles.taskBody}>
        <Text style={[styles.taskTitle, task.completed && styles.taskTitleDone]}>{task.title}</Text>
        {task.description ? <Text style={styles.taskDesc}>{task.description}</Text> : null}
        <View style={styles.taskTags}>
          <Chip label={`+${task.points} pts`} color={difficulty.color} />
          <Chip label={task.category} color={colors.muted} />
          {task.completed && <Text style={styles.doneText}>Concluída</Text>}
        </View>
      </View>
      <View style={styles.taskActions}>
        <Pressable
          accessibilityLabel={`Editar tarefa: ${task.title}`}
          accessibilityRole="button"
          onPress={() => onEdit(task)}
          style={({ pressed }) => [styles.editTaskButton, touchFeedback(pressed)]}
        >
          <Pencil size={15} color={colors.primaryStrong} />
        </Pressable>
        <Pressable
          accessibilityLabel={`Excluir tarefa: ${task.title}`}
          accessibilityRole="button"
          onPress={() => onDelete(task.id)}
          style={({ pressed }) => [styles.deleteButton, touchFeedback(pressed)]}
        >
          <Trash2 size={15} color={colors.danger} />
        </Pressable>
      </View>
    </Card>
  );
}

function AddTaskModal({
  visible,
  editing,
  title,
  desc,
  difficulty,
  category,
  onTitle,
  onDesc,
  onDifficulty,
  onCategory,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  editing: boolean;
  title: string;
  desc: string;
  difficulty: 'easy' | 'medium' | 'hard';
  category: string;
  onTitle: (value: string) => void;
  onDesc: (value: string) => void;
  onDifficulty: (value: 'easy' | 'medium' | 'hard') => void;
  onCategory: (value: string) => void;
  onClose: () => void;
  onSubmit: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay} accessibilityViewIsModal>
        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>{editing ? 'Editar Tarefa' : 'Nova Tarefa'}</Text>
            <Pressable accessibilityLabel="Fechar editor de tarefa" accessibilityRole="button" onPress={onClose} style={({ pressed }) => [styles.closeButton, touchFeedback(pressed)]}>
              <X size={17} color={colors.primaryStrong} />
            </Pressable>
          </View>
          <TextInput accessibilityLabel="Título da tarefa" value={title} onChangeText={onTitle} placeholder="O que você precisa fazer?" placeholderTextColor={colors.softMuted} style={styles.modalInput} />
          <TextInput accessibilityLabel="Descrição da tarefa" value={desc} onChangeText={onDesc} placeholder="Detalhes adicionais" placeholderTextColor={colors.softMuted} style={styles.modalInput} />
          <Text style={styles.modalLabel}>Dificuldade e pontos</Text>
          <View style={styles.diffRow}>
            {difficulties.map((item) => (
              <Pressable
                accessibilityLabel={`${item.label}, ${item.points} pontos`}
                accessibilityRole="radio"
                accessibilityState={{ checked: difficulty === item.value }}
                aria-checked={difficulty === item.value}
                key={item.value}
                onPress={() => onDifficulty(item.value)}
                style={({ pressed }) => [styles.diffButton, { backgroundColor: difficulty === item.value ? item.bg : colors.surfaceMuted, borderColor: difficulty === item.value ? item.color : 'transparent' }, touchFeedback(pressed)]}
              >
                <Text style={[styles.diffLabel, { color: item.color }]}>{item.label}</Text>
                <Text style={styles.diffPoints}>+{item.points} pts</Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.modalLabel}>Categoria</Text>
          <View style={styles.categoryList}>
            {categories.map((item) => (
              <Chip key={item} label={item} selected={category === item} onPress={() => onCategory(item)} />
            ))}
          </View>
          <Pressable accessibilityLabel={editing ? 'Salvar alterações da tarefa' : 'Criar tarefa'} accessibilityRole="button" disabled={!title.trim()} onPress={onSubmit} style={({ pressed }) => [styles.modalPrimary, touchFeedback(pressed, !title.trim()), !title.trim() && { opacity: 0.45 }]}>
            <Text style={styles.modalPrimaryText}>{editing ? 'Salvar alterações' : 'Criar Tarefa'}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: 12,
  },
  pointsHeader: {
    backgroundColor: colors.brandSoft,
    borderColor: colors.glassBorder,
    borderWidth: 1,
    borderRadius: radii.xl,
    gap: 14,
    padding: 18,
  },
  pointsTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  pointsLabel: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 12,
  },
  pointsValue: {
    color: colors.brandInk,
    fontFamily: fonts.headingBold,
    fontSize: 32,
  },
  pointsSuffix: {
    fontSize: 14,
  },
  levelBadge: {
    alignItems: 'center',
    backgroundColor: colors.brand,
    borderRadius: radii.lg,
    minWidth: 62,
    padding: 10,
  },
  levelCaption: {
    color: colors.onAccent,
    fontFamily: fonts.body,
    fontSize: 10,
  },
  levelValue: {
    color: colors.onAccent,
    fontFamily: fonts.headingBold,
    fontSize: 22,
  },
  progressTrack: {
    backgroundColor: colors.border,
    borderRadius: 99,
    height: 7,
    overflow: 'hidden',
  },
  progressFill: {
    backgroundColor: colors.brand,
    height: '100%',
  },
  weekBanner: {
    alignItems: 'center',
    backgroundColor: colors.greenSoft,
    borderRadius: radii.lg,
    flexDirection: 'row',
    gap: 10,
    padding: 14,
  },
  weekText: {
    color: colors.ink,
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
  },
  addButton: {
    alignItems: 'center',
    backgroundColor: colors.glass,
    borderColor: colors.primaryStrong,
    borderRadius: radii.lg,
    borderStyle: 'dashed',
    borderWidth: 2,
    flexDirection: 'row',
    gap: 10,
    minHeight: 52,
    paddingHorizontal: 16,
  },
  addText: {
    color: colors.primaryStrong,
    fontFamily: fonts.heading,
    fontSize: 15,
  },
  completedSummary: {
    alignItems: 'center',
    backgroundColor: colors.lavender,
    borderRadius: radii.lg,
    flexDirection: 'row',
    gap: 10,
    padding: 14,
  },
  completedSummaryText: {
    color: colors.ink,
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 12,
  },
  achievementCount: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 13,
  },
  achievementGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  achievementCard: {
    alignItems: 'center',
    flexBasis: '47%',
    flexGrow: 1,
    gap: 8,
  },
  achievementIcon: {
    alignItems: 'center',
    borderRadius: radii.lg,
    height: 52,
    justifyContent: 'center',
    width: 52,
  },
  achievementEmoji: {
    fontSize: 26,
  },
  achievementTitle: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 14,
    textAlign: 'center',
  },
  achievementDesc: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 10,
    lineHeight: 15,
    textAlign: 'center',
  },
  taskCard: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
  },
  taskCompleted: {
    opacity: 0.72,
  },
  taskBody: {
    flex: 1,
    gap: 4,
  },
  taskTitle: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 15,
  },
  taskTitleDone: {
    color: colors.softMuted,
    textDecorationLine: 'line-through',
  },
  taskDesc: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
  },
  taskTags: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  doneText: {
    color: colors.success,
    fontFamily: fonts.bodySemiBold,
    fontSize: 11,
  },
  taskActions: {
    gap: 6,
  },
  editTaskButton: {
    alignItems: 'center',
    backgroundColor: colors.lavender,
    borderColor: colors.glassBorder,
    borderWidth: 1,
    borderRadius: radii.md,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  deleteButton: {
    alignItems: 'center',
    backgroundColor: colors.glass,
    borderColor: colors.glassBorder,
    borderWidth: 1,
    borderRadius: radii.md,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  modalOverlay: {
    backgroundColor: colors.overlay,
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderWidth: 1,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    gap: 14,
    padding: 22,
    paddingBottom: 28,
    ...shadows.card,
  },
  dragHandle: {
    alignSelf: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: 999,
    height: 5,
    width: 44,
  },
  sheetHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    color: colors.ink,
    fontFamily: fonts.headingBold,
    fontSize: 21,
    textAlign: 'center',
  },
  closeButton: {
    alignItems: 'center',
    backgroundColor: colors.glass,
    borderColor: colors.glassBorder,
    borderWidth: 1,
    borderRadius: 16,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  modalInput: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.lg,
    color: colors.ink,
    fontFamily: fonts.body,
    fontSize: 16,
    minHeight: 50,
    paddingHorizontal: 14,
  },
  modalLabel: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 14,
  },
  diffRow: {
    flexDirection: 'row',
    gap: 8,
  },
  diffButton: {
    alignItems: 'center',
    borderRadius: radii.md,
    borderWidth: 2,
    flex: 1,
    paddingVertical: 10,
  },
  diffLabel: {
    fontFamily: fonts.heading,
    fontSize: 13,
  },
  diffPoints: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 10,
  },
  categoryList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  modalPrimary: {
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderColor: colors.glassBorder,
    borderWidth: 1,
    borderRadius: radii.lg,
    minHeight: 50,
    justifyContent: 'center',
    ...shadows.liquid,
  },
  modalPrimaryText: {
    color: colors.onAccent,
    fontFamily: fonts.heading,
    fontSize: 16,
  },
  completionIcon: {
    fontSize: 42,
    textAlign: 'center',
  },
  sheetSubtitle: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 13,
    textAlign: 'center',
  },
  positiveBox: {
    backgroundColor: colors.lavender,
    borderRadius: radii.lg,
    padding: 14,
  },
  positiveText: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },
  motivationQuestion: {
    color: colors.softMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    textAlign: 'center',
  },
  motivationList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
  },
  statusMessage: {
    backgroundColor: colors.brandSoft,
    borderRadius: radii.md,
    color: colors.brandInk,
    fontFamily: fonts.bodySemiBold,
    fontSize: 12,
    padding: 10,
    textAlign: 'center',
  },
  plantCard: {
    gap: 14,
  },
  plantTop: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 14,
  },
  plantMascot: {
    alignItems: 'center',
    backgroundColor: colors.greenSoft,
    borderColor: colors.success,
    borderRadius: 34,
    borderWidth: 1,
    height: 68,
    justifyContent: 'center',
    width: 68,
  },
  plantEmoji: {
    fontSize: 38,
  },
  plantCopy: {
    flex: 1,
    gap: 5,
  },
  plantTitle: {
    color: colors.ink,
    fontFamily: fonts.headingBold,
    fontSize: 18,
  },
  plantSubtitle: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 11,
  },
  plantTrack: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.pill,
    height: 8,
    overflow: 'hidden',
  },
  plantFill: {
    backgroundColor: colors.success,
    borderRadius: radii.pill,
    height: '100%',
  },
  plantInventory: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 11,
  },
  plantShop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  plantItem: {
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    flexBasis: '47%',
    flexGrow: 1,
    padding: 10,
  },
  plantItemEmoji: {
    fontSize: 20,
  },
  plantItemLabel: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 13,
  },
  plantItemCost: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 10,
  },
});
