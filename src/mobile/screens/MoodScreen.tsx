import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Calendar, Pencil, Trash2, TrendingUp, X } from 'lucide-react-native';
import { Card, Chip, EmptyState, MiniBars, ScreenScroll, SectionTitle, SegmentedControl, commonText, touchFeedback } from '../components/ui';
import { GuideTarget, useTutorialGuide } from '../components/TutorialOverlay';
import { MoodEntry, MoodReportEntry, useApp } from '../context/AppContext';
import { colors, fonts, radii, shadows } from '../theme';

type Tab = 'hoje' | 'historico' | 'relatorio';

const moods = [
  { value: 1 as const, emoji: '😔', label: 'Muito ruim', color: colors.danger, bg: colors.redSoft },
  { value: 2 as const, emoji: '😟', label: 'Ruim', color: colors.secondaryStrong, bg: colors.pinkSoft },
  { value: 3 as const, emoji: '😐', label: 'Neutro', color: colors.warning, bg: colors.yellowSoft },
  { value: 4 as const, emoji: '😊', label: 'Bom', color: colors.infoStrong, bg: colors.blueSoft },
  { value: 5 as const, emoji: '😄', label: 'Ótimo', color: colors.success, bg: colors.greenSoft },
];

const moodGuidance: Record<1 | 2 | 3 | 4 | 5, { message: string; question: string }> = {
  1: {
    message: 'Sinto muito que esteja pesado. Reduza a meta de hoje ao próximo passo possível.',
    question: 'O que poderia tornar os próximos dez minutos um pouco mais seguros?',
  },
  2: {
    message: 'Você não precisa atravessar tudo de uma vez. Respire e escolha uma necessidade agora.',
    question: 'Qual apoio ou limite faria diferença neste momento?',
  },
  3: {
    message: 'Um dia neutro também merece atenção. Pequenos sinais ajudam a entender seu ritmo.',
    question: 'O que consumiu energia e o que devolveu energia hoje?',
  },
  4: {
    message: 'Que bom perceber esse momento. Registrar o que ajudou torna esse cuidado repetível.',
    question: 'Qual escolha contribuiu mais para você se sentir assim?',
  },
  5: {
    message: 'Celebre sem cobrança de repetir tudo amanhã. Este momento já tem valor.',
    question: 'O que você gostaria de guardar como lembrança deste dia?',
  },
};

const monthPt = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const daysPt = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function formatDate(dateStr: string) {
  const date = new Date(`${dateStr}T00:00:00`);
  return `${date.getDate()} ${monthPt[date.getMonth()]}`;
}

function formatDay(dateStr: string) {
  const date = new Date(`${dateStr}T00:00:00`);
  return daysPt[date.getDay()];
}

export function MoodScreen() {
  const {
    user,
    moodEntries,
    addMoodEntry,
    updateMoodEntry,
    deleteMoodEntry,
    loadMonthlyMoodReport,
  } = useApp();
  const { activeTarget, reportTargetPress } = useTutorialGuide();
  const guideMoodActive = activeTarget?.startsWith('mood-') ?? false;
  const wasGuideActive = useRef(false);
  const [tab, setTab] = useState<Tab>('hoje');
  const [selectedMood, setSelectedMood] = useState<1 | 2 | 3 | 4 | 5 | null>(null);
  const [note, setNote] = useState('');
  const [status, setStatus] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [editingEntry, setEditingEntry] = useState<MoodEntry | null>(null);
  const [monthlyEntries, setMonthlyEntries] = useState<MoodReportEntry[]>([]);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState('');
  const today = new Date().toISOString().split('T')[0];
  const todayEntry = moodEntries.find((entry) => entry.date === today);

  useEffect(() => {
    if (guideMoodActive && !wasGuideActive.current) {
      setTab('hoje');
      setSelectedMood(4);
      setNote('Consegui fazer uma pausa depois do almoço.');
      setStatus('');
    } else if (!guideMoodActive && wasGuideActive.current) {
      setSelectedMood(null);
      setNote('');
      setStatus('');
    }
    wasGuideActive.current = guideMoodActive;
  }, [guideMoodActive]);

  useEffect(() => {
    if (tab !== 'relatorio') return;
    let active = true;
    setReportLoading(true);
    setReportError('');
    void loadMonthlyMoodReport().then((result) => {
      if (!active) return;
      if (result.ok) {
        setMonthlyEntries(result.moods || []);
      } else {
        setMonthlyEntries([]);
        setReportError(result.message || 'Não foi possível carregar o relatório mensal.');
      }
      setReportLoading(false);
    });
    return () => {
      active = false;
    };
  }, [tab, moodEntries, user.includeMoodNotesInReports]);

  const sorted = useMemo(() => [...moodEntries].sort((a, b) => b.date.localeCompare(a.date)), [moodEntries]);
  const chartData = useMemo(() => {
    const now = new Date();
    return Array.from({ length: now.getDate() }, (_, index) => {
      const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), index + 1));
      const dateStr = date.toISOString().split('T')[0];
      return monthlyEntries.find((entry) => entry.date === dateStr)?.mood ?? null;
    });
  }, [monthlyEntries]);
  const distribution = useMemo(() => moods.map((mood) => ({
    ...mood,
    count: monthlyEntries.filter((entry) => entry.mood === mood.value).length,
  })), [monthlyEntries]);
  const avgMood = monthlyEntries.length
    ? (monthlyEntries.reduce((sum, entry) => sum + entry.mood, 0) / monthlyEntries.length).toFixed(1)
    : '0.0';
  const reportNotes = monthlyEntries.filter((entry) => entry.note?.trim());

  const saveMood = async () => {
    if (guideMoodActive) {
      reportTargetPress('mood-save');
      setStatus('Demonstração do guia: nenhum dado foi salvo.');
      return;
    }
    if (!selectedMood) return;
    setStatus('');
    const result = await addMoodEntry({ date: today, mood: selectedMood, note: note.trim() });
    if (!result.ok) {
      setStatus(result.message || 'Não foi possível salvar o registro.');
      return;
    }
    setNote('');
  };

  const saveEditedMood = async (mood: 1 | 2 | 3 | 4 | 5, editedNote: string) => {
    if (!editingEntry) return false;
    const result = await updateMoodEntry(editingEntry.id, {
      date: editingEntry.date,
      mood,
      note: editedNote.trim(),
    });
    if (!result.ok) {
      setStatus(result.message || 'Não foi possível atualizar o registro.');
      return false;
    }
    setEditingEntry(null);
    setStatus('Registro de humor atualizado.');
    return true;
  };

  return (
    <ScreenScroll>
      <SegmentedControl
        value={tab}
        options={[
          { value: 'hoje', label: 'Hoje' },
          { value: 'historico', label: 'Histórico' },
          { value: 'relatorio', label: 'Relatório' },
        ]}
        onChange={setTab}
      />

      {tab === 'hoje' && (
        todayEntry && !guideMoodActive ? (
          <TodayMood
            entry={todayEntry}
            onEdit={() => setEditingEntry(todayEntry)}
            onReset={() => deleteMoodEntry(todayEntry.id)}
          />
        ) : (
          <View style={styles.stack}>
            <View>
              <Text style={commonText.title}>Como você se sente agora?</Text>
              <Text style={commonText.subtitle}>Selecione o emoji que melhor representa seu estado emocional.</Text>
            </View>
            <View style={styles.moodSelector}>
              {moods.map((mood) => {
                const button = (
                  <Pressable
                    accessibilityLabel={mood.label}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selectedMood === mood.value }}
                    aria-checked={selectedMood === mood.value}
                    onPress={() => {
                      setSelectedMood(mood.value);
                      if (mood.value === 4) reportTargetPress('mood-good');
                    }}
                    style={({ pressed }) => [
                      styles.moodButton,
                      { backgroundColor: selectedMood === mood.value ? mood.bg : colors.glass },
                      selectedMood === mood.value && { borderColor: mood.color },
                      touchFeedback(pressed),
                    ]}
                  >
                    <Text style={styles.moodEmoji}>{mood.emoji}</Text>
                    <Text style={[styles.moodScore, { color: mood.color }]}>{mood.value}</Text>
                  </Pressable>
                );
                return mood.value === 4 ? (
                  <GuideTarget id="mood-good" key={mood.value} style={styles.moodTarget}>
                    {button}
                  </GuideTarget>
                ) : (
                  <View key={mood.value} style={styles.moodTarget}>
                    {button}
                  </View>
                );
              })}
            </View>
            {selectedMood && (
              <Text style={styles.selectedMood}>
                {moods.find((mood) => mood.value === selectedMood)?.emoji} {moods.find((mood) => mood.value === selectedMood)?.label}
              </Text>
            )}
            {selectedMood ? (
              <View style={styles.guidance}>
                <Text style={styles.guidanceMessage}>{moodGuidance[selectedMood].message}</Text>
                <Text style={styles.guidanceQuestion}>{moodGuidance[selectedMood].question}</Text>
              </View>
            ) : null}
            <GuideTarget id="mood-note" style={styles.guideBlock}>
              <View>
                <Text style={styles.label}>Nota opcional</Text>
                <TextInput
                  multiline
                  numberOfLines={4}
                  value={note}
                  onFocus={() => reportTargetPress('mood-note')}
                  onChangeText={setNote}
                  placeholder="Como foi seu dia? O que aconteceu?"
                  placeholderTextColor={colors.softMuted}
                  showSoftInputOnFocus={!guideMoodActive}
                  style={styles.noteInput}
                />
              </View>
            </GuideTarget>
            {status ? <Text style={commonText.error}>{status}</Text> : null}
            <GuideTarget id="mood-save" style={styles.guideBlock}>
              <Pressable
                accessibilityLabel="Salvar registro de humor"
                accessibilityRole="button"
                disabled={!selectedMood}
                onPress={saveMood}
                style={({ pressed }) => [styles.saveButton, touchFeedback(pressed, !selectedMood), !selectedMood && { opacity: 0.45 }]}
              >
                <Text style={styles.saveButtonText}>Salvar Registro</Text>
              </Pressable>
            </GuideTarget>
          </View>
        )
      )}

      {tab === 'historico' && (
        <View style={styles.stack}>
          <Text style={commonText.subtitle}>{moodEntries.length} registros no total</Text>
          {sorted.length ? sorted.map((entry) => (
            <HistoryItem
              key={entry.id}
              entry={entry}
              expanded={expanded === entry.id}
              onToggle={() => setExpanded(expanded === entry.id ? null : entry.id)}
              onDelete={() => deleteMoodEntry(entry.id)}
              onEdit={() => setEditingEntry(entry)}
            />
          )) : (
            <EmptyState icon="📝" title="Nenhum registro ainda" body="Comece registrando seu humor hoje." />
          )}
        </View>
      )}

      {tab === 'relatorio' && (
        <View style={styles.stack}>
          {reportLoading ? <Text style={commonText.subtitle}>Carregando relatório mensal...</Text> : null}
          {reportError ? <Text style={commonText.error}>{reportError}</Text> : null}
          <Text style={commonText.subtitle}>
            {monthPt[new Date().getMonth()]} · {new Date().getFullYear()}
          </Text>
          <View style={styles.summaryRow}>
            <ReportTile value={monthlyEntries.length} label="Registros no mês" color={colors.primaryStrong} bg={colors.lavender} />
            <ReportTile value={avgMood} label="Média mensal" color={colors.success} bg={colors.greenSoft} />
          </View>
          <Card>
            <View style={styles.cardTitleRow}>
              <TrendingUp size={17} color={colors.primaryStrong} />
              <Text style={styles.cardTitle}>Oscilação no mês atual</Text>
            </View>
            <MiniBars values={chartData} />
          </Card>
          <Card>
            <View style={styles.cardTitleRow}>
              <Calendar size={17} color={colors.primaryStrong} />
              <Text style={styles.cardTitle}>Distribuição de humor</Text>
            </View>
            <View style={styles.distributionList}>
              {distribution.map((item) => (
                <View key={item.value} style={styles.distributionItem}>
                  <Text style={styles.distributionEmoji}>{item.emoji}</Text>
                  <View style={styles.distributionTrack}>
                    <View
                      style={[
                        styles.distributionFill,
                        {
                          width: `${monthlyEntries.length ? Math.max(8, (item.count / monthlyEntries.length) * 100) : 0}%`,
                          backgroundColor: item.color,
                        },
                      ]}
                    />
                  </View>
                  <Text style={styles.distributionCount}>{item.count}</Text>
                </View>
              ))}
            </View>
          </Card>
          {reportNotes.length ? (
            <Card>
              <View style={styles.cardTitleRow}>
                <Calendar size={17} color={colors.primaryStrong} />
                <Text style={styles.cardTitle}>Comentários autorizados</Text>
              </View>
              <View style={styles.reportNoteList}>
                {reportNotes.map((entry) => (
                  <View key={entry.date} style={styles.reportNote}>
                    <Text style={styles.reportNoteDate}>{formatDate(entry.date)}</Text>
                    <Text style={styles.reportNoteText}>{entry.note}</Text>
                  </View>
                ))}
              </View>
            </Card>
          ) : null}
        </View>
      )}
      <EditMoodModal
        entry={editingEntry}
        onClose={() => setEditingEntry(null)}
        onSubmit={saveEditedMood}
      />
    </ScreenScroll>
  );
}

function TodayMood({
  entry,
  onEdit,
  onReset,
}: {
  entry: MoodEntry;
  onEdit: () => void;
  onReset: () => void;
}) {
  const mood = moods.find((item) => item.value === entry.mood)!;
  return (
    <View style={styles.stack}>
      <Card style={{ backgroundColor: mood.bg, alignItems: 'center' }}>
        <Text style={styles.todayEmoji}>{mood.emoji}</Text>
        <Text style={styles.todayTitle}>Você está {mood.label.toLowerCase()} hoje</Text>
        {entry.note ? <Text style={styles.todayNote}>{entry.note}</Text> : null}
        <View style={styles.guidance}>
          <Text style={styles.guidanceMessage}>{moodGuidance[entry.mood].message}</Text>
          <Text style={styles.guidanceQuestion}>{moodGuidance[entry.mood].question}</Text>
        </View>
        <Chip label={`Registrado em ${formatDate(entry.date)}`} color={mood.color} />
      </Card>
      <View style={styles.recordActions}>
        <Pressable accessibilityLabel="Editar registro de hoje" accessibilityRole="button" onPress={onEdit} style={({ pressed }) => [styles.editButton, touchFeedback(pressed)]}>
          <Pencil size={15} color={colors.primaryStrong} />
          <Text style={styles.editText}>Editar registro</Text>
        </Pressable>
        <Pressable accessibilityLabel="Excluir registro de hoje" accessibilityRole="button" onPress={onReset} style={({ pressed }) => [styles.resetButton, touchFeedback(pressed)]}>
          <Trash2 size={15} color={colors.danger} />
          <Text style={styles.resetText}>Excluir</Text>
        </Pressable>
      </View>
    </View>
  );
}

function HistoryItem({
  entry,
  expanded,
  onToggle,
  onEdit,
  onDelete,
}: {
  entry: MoodEntry;
  expanded: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const mood = moods.find((item) => item.value === entry.mood)!;
  return (
    <Card style={{ borderColor: `${mood.color}55`, borderWidth: 1 }}>
      <Pressable onPress={onToggle} style={({ pressed }) => [styles.historyHeader, touchFeedback(pressed)]}>
        <View style={[styles.historyIcon, { backgroundColor: mood.bg }]}>
          <Text style={styles.historyEmoji}>{mood.emoji}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.historyTitle}>{mood.label}</Text>
          <Text style={styles.historyDate}>{formatDay(entry.date)}, {formatDate(entry.date)}</Text>
        </View>
        <View style={[styles.dot, { backgroundColor: mood.color }]} />
      </Pressable>
      {expanded && (
        <View style={styles.historyExpanded}>
          <Text style={styles.historyNote}>{entry.note || 'Sem nota.'}</Text>
          <View style={styles.historyActions}>
            <Pressable accessibilityLabel={`Editar registro de ${formatDate(entry.date)}`} accessibilityRole="button" onPress={onEdit} style={({ pressed }) => [styles.editInline, touchFeedback(pressed)]}>
              <Pencil size={13} color={colors.primaryStrong} />
              <Text style={styles.editInlineText}>Editar</Text>
            </Pressable>
            <Pressable accessibilityLabel={`Excluir registro de ${formatDate(entry.date)}`} accessibilityRole="button" onPress={onDelete} style={({ pressed }) => [styles.deleteInline, touchFeedback(pressed)]}>
              <Trash2 size={13} color={colors.danger} />
              <Text style={styles.deleteText}>Excluir registro</Text>
            </Pressable>
          </View>
        </View>
      )}
    </Card>
  );
}

function EditMoodModal({
  entry,
  onClose,
  onSubmit,
}: {
  entry: MoodEntry | null;
  onClose: () => void;
  onSubmit: (mood: 1 | 2 | 3 | 4 | 5, note: string) => Promise<boolean>;
}) {
  const [value, setValue] = useState<1 | 2 | 3 | 4 | 5>(entry?.mood || 3);
  const [editedNote, setEditedNote] = useState(entry?.note || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!entry) return;
    setValue(entry.mood);
    setEditedNote(entry.note);
  }, [entry]);

  const save = async () => {
    setSaving(true);
    await onSubmit(value, editedNote);
    setSaving(false);
  };

  return (
    <Modal visible={Boolean(entry)} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay} accessibilityViewIsModal>
        <View style={styles.editSheet}>
          <View style={styles.editHeader}>
            <View>
              <Text style={styles.editTitle}>Editar humor</Text>
              <Text style={commonText.subtitle}>{entry ? formatDate(entry.date) : ''}</Text>
            </View>
            <Pressable accessibilityLabel="Fechar edição de humor" accessibilityRole="button" onPress={onClose} style={({ pressed }) => [styles.closeButton, touchFeedback(pressed)]}>
              <X size={18} color={colors.primaryStrong} />
            </Pressable>
          </View>
          <View accessibilityRole="radiogroup" style={styles.moodSelector}>
            {moods.map((mood) => (
              <View key={mood.value} style={styles.moodTarget}>
                <Pressable
                  accessibilityLabel={mood.label}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: value === mood.value }}
                  aria-checked={value === mood.value}
                  onPress={() => setValue(mood.value)}
                  style={({ pressed }) => [
                    styles.moodButton,
                    { backgroundColor: value === mood.value ? mood.bg : colors.glass },
                    value === mood.value && { borderColor: mood.color },
                    touchFeedback(pressed),
                  ]}
                >
                  <Text style={styles.moodEmoji}>{mood.emoji}</Text>
                  <Text style={[styles.moodScore, { color: mood.color }]}>{mood.value}</Text>
                </Pressable>
              </View>
            ))}
          </View>
          <TextInput
            accessibilityLabel="Nota do registro de humor"
            multiline
            value={editedNote}
            onChangeText={setEditedNote}
            placeholder="Como foi seu dia? O que aconteceu?"
            placeholderTextColor={colors.softMuted}
            style={styles.noteInput}
          />
          <Pressable accessibilityLabel="Salvar alterações do humor" accessibilityRole="button" disabled={saving} onPress={save} style={({ pressed }) => [styles.saveButton, touchFeedback(pressed, saving), saving && { opacity: 0.55 }]}>
            <Text style={styles.saveButtonText}>{saving ? 'Salvando...' : 'Salvar alterações'}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function ReportTile({ value, label, color, bg }: { value: string | number; label: string; color: string; bg: string }) {
  return (
    <View style={[styles.reportTile, { backgroundColor: bg }]}>
      <Text style={[styles.reportValue, { color }]}>{value}</Text>
      <Text style={styles.reportLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: 16,
  },
  guideBlock: {
    width: '100%',
  },
  moodTarget: {
    flex: 1,
  },
  moodSelector: {
    flexDirection: 'row',
    gap: 8,
  },
  guidance: {
    backgroundColor: colors.brandSoft,
    borderColor: colors.glassBorder,
    borderRadius: radii.lg,
    borderWidth: 1,
    gap: 6,
    padding: 14,
  },
  guidanceMessage: {
    color: colors.brandInk,
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    lineHeight: 20,
  },
  guidanceQuestion: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 19,
  },
  moodButton: {
    alignItems: 'center',
    borderColor: colors.glassBorder,
    borderRadius: radii.lg,
    borderWidth: 2,
    flex: 1,
    gap: 4,
    paddingVertical: 12,
    ...shadows.glass,
    width: '100%',
  },
  moodEmoji: {
    fontSize: 28,
  },
  moodScore: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 10,
  },
  selectedMood: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 16,
  },
  label: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 15,
    marginBottom: 8,
  },
  noteInput: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.lg,
    color: colors.ink,
    fontFamily: fonts.body,
    fontSize: 16,
    minHeight: 104,
    padding: 14,
    textAlignVertical: 'top',
  },
  saved: {
    backgroundColor: colors.greenSoft,
    borderRadius: radii.md,
    color: colors.success,
    fontFamily: fonts.bodySemiBold,
    padding: 12,
    textAlign: 'center',
  },
  saveButton: {
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderColor: colors.glassBorder,
    borderWidth: 1,
    borderRadius: radii.lg,
    minHeight: 52,
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
  },
  saveButtonText: {
    color: colors.onAccent,
    fontFamily: fonts.heading,
    fontSize: 17,
  },
  todayEmoji: {
    fontSize: 60,
  },
  todayTitle: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 20,
    textAlign: 'center',
  },
  todayNote: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 13,
    fontStyle: 'italic',
    lineHeight: 20,
    textAlign: 'center',
  },
  resetButton: {
    alignItems: 'center',
    backgroundColor: colors.glass,
    borderColor: `${colors.danger}55`,
    borderRadius: radii.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    minHeight: 50,
  },
  resetText: {
    color: colors.danger,
    fontFamily: fonts.heading,
    fontSize: 15,
  },
  recordActions: {
    flexDirection: 'row',
    gap: 10,
  },
  editButton: {
    alignItems: 'center',
    backgroundColor: colors.lavender,
    borderColor: colors.primaryStrong,
    borderRadius: radii.lg,
    borderWidth: 1,
    flex: 1,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    minHeight: 50,
  },
  editText: {
    color: colors.primaryStrong,
    fontFamily: fonts.heading,
    fontSize: 14,
  },
  historyHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  historyIcon: {
    alignItems: 'center',
    borderRadius: radii.md,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  historyEmoji: {
    fontSize: 24,
  },
  historyTitle: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 15,
  },
  historyDate: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 12,
  },
  dot: {
    borderRadius: 6,
    height: 12,
    width: 12,
  },
  historyExpanded: {
    backgroundColor: colors.lavender,
    borderRadius: radii.md,
    gap: 10,
    marginTop: 12,
    padding: 12,
  },
  historyNote: {
    color: colors.ink,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 20,
  },
  historyActions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 18,
  },
  editInline: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  editInlineText: {
    color: colors.primaryStrong,
    fontFamily: fonts.bodySemiBold,
    fontSize: 12,
  },
  deleteInline: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  deleteText: {
    color: colors.danger,
    fontFamily: fonts.bodySemiBold,
    fontSize: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 12,
  },
  reportTile: {
    alignItems: 'center',
    borderRadius: radii.lg,
    flex: 1,
    padding: 16,
  },
  reportValue: {
    fontFamily: fonts.headingBold,
    fontSize: 28,
  },
  reportLabel: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 11,
  },
  cardTitleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  cardTitle: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 16,
  },
  distributionList: {
    gap: 10,
  },
  distributionItem: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  distributionEmoji: {
    fontSize: 22,
    width: 30,
  },
  distributionTrack: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.pill,
    flex: 1,
    height: 12,
    overflow: 'hidden',
  },
  distributionFill: {
    borderRadius: radii.pill,
    height: '100%',
  },
  distributionCount: {
    color: colors.muted,
    fontFamily: fonts.bodySemiBold,
    fontSize: 12,
    width: 22,
  },
  reportNoteList: {
    gap: 10,
  },
  reportNote: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    gap: 4,
    padding: 12,
  },
  reportNoteDate: {
    color: colors.primaryStrong,
    fontFamily: fonts.bodySemiBold,
    fontSize: 11,
  },
  reportNoteText: {
    color: colors.ink,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
  },
  modalOverlay: {
    backgroundColor: colors.overlay,
    flex: 1,
    justifyContent: 'flex-end',
  },
  editSheet: {
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    gap: 16,
    padding: 22,
    paddingBottom: 28,
    ...shadows.card,
  },
  editHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  editTitle: {
    color: colors.ink,
    fontFamily: fonts.headingBold,
    fontSize: 21,
  },
  closeButton: {
    alignItems: 'center',
    backgroundColor: colors.glass,
    borderColor: colors.glassBorder,
    borderRadius: radii.pill,
    borderWidth: 1,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
});
