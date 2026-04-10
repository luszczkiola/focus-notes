import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  Modal,
  TextInput,
  KeyboardAvoidingView,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Swipeable } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing, fontSize } from '@/constants/theme';
import SharedHeader from '@/components/SharedHeader';
import MonthlyOverviewModal from '@/components/MonthlyOverviewModal';
import { useTaskStore } from '@/store/useTaskStore';
import { Task, TaskQuadrant, AgeState } from '@/lib/types';

type ViewMode = 'grid' | 'list';

const QUADRANT_DISPLAY: {
  key: TaskQuadrant;
  label: string;
  sublabel: string;
  color: string;
}[] = [
  { key: 'urgent_important', label: 'DO', sublabel: 'Urgent & Important', color: colors.quadrantRed },
  { key: 'not_urgent_important', label: 'DECIDE', sublabel: 'Not Urgent & Important', color: colors.quadrantYellow },
  { key: 'urgent_not_important', label: 'DELEGATE', sublabel: 'Urgent & Not Important', color: colors.quadrantBlue },
  { key: 'not_urgent_not_important', label: 'DELETE', sublabel: 'Not Urgent & Not Important', color: colors.quadrantTeal },
];

function ageOpacity(state: AgeState): number {
  if (state === 'aging') return 0.6;
  if (state === 'faded') return 0.3;
  return 1;
}

interface TaskCardProps {
  task: Task;
  color?: string;
  compact?: boolean;
  onComplete: () => void;
  onToggleToday: () => void;
  onMarkRelevant?: () => void;
  onArchive: () => void;
}

function TaskCard({ task, color, compact = false, onComplete, onToggleToday, onMarkRelevant, onArchive }: TaskCardProps) {
  const isFaded = task.age_state === 'faded';

  const renderRightActions = () => (
    <TouchableOpacity style={styles.swipeAction} onPress={onToggleToday}>
      <Feather name="sun" size={16} color="#fff" />
      <Text style={styles.swipeActionText}>Today</Text>
    </TouchableOpacity>
  );

  const renderLeftActions = () => (
    <TouchableOpacity style={styles.swipeDeleteAction} onPress={onArchive}>
      <Feather name="trash-2" size={16} color="#fff" />
      <Text style={styles.swipeActionText}>Delete</Text>
    </TouchableOpacity>
  );

  return (
    <Swipeable
      renderRightActions={renderRightActions}
      renderLeftActions={renderLeftActions}
      overshootRight={false}
      overshootLeft={false}
    >
      <View style={[
        compact ? styles.compactCard : styles.listCard,
        { opacity: ageOpacity(task.age_state) },
        task.is_today === 1 && styles.todayHighlight,
      ]}>
        {color && <View style={[styles.colorBar, { backgroundColor: color }]} />}
        <View style={compact ? styles.compactCardInner : styles.listCardInner}>
          {!compact && (
            <TouchableOpacity style={styles.listCircle} onPress={onComplete}>
              <Feather name="circle" size={18} color={color ?? colors.border} />
            </TouchableOpacity>
          )}
          <View style={styles.cardContent}>
            <Text
              style={[
                compact ? styles.compactCardText : styles.listCardText,
                isFaded && styles.fadedText,
              ]}
              numberOfLines={compact ? 2 : 1}
            >
              {task.text}
            </Text>
            {isFaded && (
              <View style={styles.relevantRow}>
                <Text style={styles.relevantQuestion}>Still relevant?</Text>
                <TouchableOpacity onPress={onMarkRelevant} style={styles.relevantBtn}>
                  <Text style={styles.relevantYes}>Yes</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={onArchive} style={styles.relevantBtn}>
                  <Text style={styles.relevantNo}>No</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </View>
    </Swipeable>
  );
}

interface AddTaskModalProps {
  visible: boolean;
  onClose: () => void;
  onAdd: (text: string, quadrant: TaskQuadrant) => void;
}

function AddTaskModal({ visible, onClose, onAdd }: AddTaskModalProps) {
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [quadrant, setQuadrant] = useState<TaskQuadrant>('unsorted');

  const handleAdd = () => {
    if (!text.trim()) return;
    onAdd(text.trim(), quadrant);
    setText('');
    setQuadrant('unsorted');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <TouchableOpacity style={styles.pickerBackdrop} activeOpacity={1} onPress={onClose} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={[styles.addSheet, { paddingBottom: insets.bottom + spacing.md }]}>
          <View style={styles.pickerHandle} />
          <Text style={styles.addSheetTitle}>Quick Add Task</Text>
          <TextInput
            style={styles.addInput}
            placeholder="What needs to be done?"
            placeholderTextColor={colors.textDisabled}
            value={text}
            onChangeText={setText}
            autoFocus
            color={colors.textPrimary}
            multiline
          />
          <Text style={styles.addPickLabel}>QUADRANT</Text>
          {QUADRANT_DISPLAY.map(q => (
            <TouchableOpacity
              key={q.key}
              style={[
                styles.pickerOption,
                {
                  borderColor: quadrant === q.key ? q.color : colors.border,
                  backgroundColor: quadrant === q.key ? `${q.color}22` : colors.surface,
                },
              ]}
              onPress={() => setQuadrant(q.key)}
            >
              <View style={[styles.pickerDot, { backgroundColor: q.color }]} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.pickerLabel, { color: quadrant === q.key ? q.color : colors.textSecondary }]}>{q.label}</Text>
                <Text style={styles.pickerSublabel}>{q.sublabel}</Text>
              </View>
              {quadrant === q.key && <Feather name="check" size={14} color={q.color} />}
            </TouchableOpacity>
          ))}
          <TouchableOpacity
            style={[styles.addConfirmBtn, !text.trim() && styles.addConfirmBtnDisabled]}
            onPress={handleAdd}
            disabled={!text.trim()}
          >
            <Text style={styles.addConfirmText}>Add Task</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

interface QuadrantPickerProps {
  task: Task | null;
  onClose: () => void;
  onPick: (quadrantKey: TaskQuadrant) => void;
}

function QuadrantPickerModal({ task, onClose, onPick }: QuadrantPickerProps) {
  const insets = useSafeAreaInsets();
  if (!task) return null;
  return (
    <Modal visible={!!task} transparent animationType="slide">
      <TouchableOpacity style={styles.pickerBackdrop} activeOpacity={1} onPress={onClose} />
      <View style={[styles.pickerSheet, { paddingBottom: insets.bottom + spacing.md }]}>
        <View style={styles.pickerHandle} />
        <Text style={styles.pickerTitle}>Move to quadrant</Text>
        <Text style={styles.pickerTaskName} numberOfLines={2}>"{task.text}"</Text>
        {QUADRANT_DISPLAY.map(q => (
          <TouchableOpacity
            key={q.key}
            style={[styles.pickerOption, { borderColor: q.color, backgroundColor: `${q.color}18` }]}
            onPress={() => onPick(q.key)}
          >
            <View style={[styles.pickerDot, { backgroundColor: q.color }]} />
            <View>
              <Text style={[styles.pickerLabel, { color: q.color }]}>{q.label}</Text>
              <Text style={styles.pickerSublabel}>{q.sublabel}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </Modal>
  );
}

export default function MatrixScreen() {
  const insets = useSafeAreaInsets();
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [monthlyVisible, setMonthlyVisible] = useState(false);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [pickerTask, setPickerTask] = useState<Task | null>(null);
  const bottomPad = Platform.OS === 'web' ? 84 : insets.bottom + 88;

  const tasks = useTaskStore(s => s.tasks);
  const addTask = useTaskStore(s => s.addTask);
  const completeTask = useTaskStore(s => s.completeTask);
  const archiveTask = useTaskStore(s => s.archiveTask);
  const updateTaskQuadrant = useTaskStore(s => s.updateTaskQuadrant);
  const toggleToday = useTaskStore(s => s.toggleToday);
  const markStillRelevant = useTaskStore(s => s.markStillRelevant);

  const activeTasks = useMemo(() => tasks.filter(t => t.status === 'active'), [tasks]);

  const byQuadrant = useMemo(() => {
    const map: Record<TaskQuadrant, Task[]> = {
      urgent_important: [],
      not_urgent_important: [],
      urgent_not_important: [],
      not_urgent_not_important: [],
      unsorted: [],
    };
    for (const t of activeTasks) {
      map[t.quadrant].push(t);
    }
    return map;
  }, [activeTasks]);

  const handleMoveToQuadrant = useCallback((quadrantKey: TaskQuadrant) => {
    if (!pickerTask) return;
    updateTaskQuadrant(pickerTask.id, quadrantKey);
    setPickerTask(null);
  }, [pickerTask, updateTaskQuadrant]);

  return (
    <View style={[styles.container, { paddingBottom: bottomPad }]}>
      <SharedHeader />

      {/* Toolbar */}
      <View style={styles.toolbar}>
        <View style={styles.viewToggle}>
          <TouchableOpacity
            style={[styles.toggleBtn, viewMode === 'grid' && styles.toggleBtnActive]}
            onPress={() => setViewMode('grid')}
          >
            <Text style={[styles.toggleBtnText, viewMode === 'grid' && styles.toggleBtnTextActive]}>Grid</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toggleBtn, viewMode === 'list' && styles.toggleBtnActive]}
            onPress={() => setViewMode('list')}
          >
            <Text style={[styles.toggleBtnText, viewMode === 'list' && styles.toggleBtnTextActive]}>List</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity style={styles.monthBtn} onPress={() => setMonthlyVisible(true)}>
          <Feather name="calendar" size={14} color={colors.textSecondary} />
          <Text style={styles.monthBtnText}>History</Text>
        </TouchableOpacity>
      </View>

      {viewMode === 'grid' ? (
        /* Full-screen 2×2 grid — fills all space between toolbar and FAB */
        <View style={styles.fullGrid}>
          {/* Row 1: DO + DECIDE */}
          <View style={styles.gridRow}>
            {QUADRANT_DISPLAY.slice(0, 2).map(q => {
              const qTasks = byQuadrant[q.key];
              return (
                <View key={q.key} style={[styles.gridCell, { backgroundColor: `${q.color}14`, borderColor: colors.border }]}>
                  <View style={styles.quadrantHeader}>
                    <View style={[styles.quadrantHeaderDot, { backgroundColor: q.color }]} />
                    <View style={styles.quadrantHeaderLabels}>
                      <Text style={[styles.quadrantHeaderLabel, { color: q.color }]}>{q.label}</Text>
                      <Text style={[styles.quadrantHeaderSublabel, { color: `${q.color}99` }]}>{q.sublabel}</Text>
                    </View>
                    <View style={[styles.countBadge, { backgroundColor: `${q.color}33` }]}>
                      <Text style={[styles.countBadgeText, { color: q.color }]}>{qTasks.length}</Text>
                    </View>
                  </View>
                  <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} nestedScrollEnabled>
                    {qTasks.length === 0 ? (
                      <Text style={styles.quadrantEmpty}>Nothing here. Good.</Text>
                    ) : (
                      qTasks.map(task => (
                        <TaskCard
                          key={task.id}
                          task={task}
                          color={q.color}
                          compact
                          onComplete={() => completeTask(task.id)}
                          onToggleToday={() => toggleToday(task.id)}
                          onMarkRelevant={() => markStillRelevant(task.id)}
                          onArchive={() => archiveTask(task.id)}
                        />
                      ))
                    )}
                  </ScrollView>
                </View>
              );
            })}
          </View>
          {/* Row 2: DELEGATE + DELETE */}
          <View style={styles.gridRow}>
            {QUADRANT_DISPLAY.slice(2, 4).map(q => {
              const qTasks = byQuadrant[q.key];
              return (
                <View key={q.key} style={[styles.gridCell, { backgroundColor: `${q.color}14`, borderColor: colors.border }]}>
                  <View style={styles.quadrantHeader}>
                    <View style={[styles.quadrantHeaderDot, { backgroundColor: q.color }]} />
                    <View style={styles.quadrantHeaderLabels}>
                      <Text style={[styles.quadrantHeaderLabel, { color: q.color }]}>{q.label}</Text>
                      <Text style={[styles.quadrantHeaderSublabel, { color: `${q.color}99` }]}>{q.sublabel}</Text>
                    </View>
                    <View style={[styles.countBadge, { backgroundColor: `${q.color}33` }]}>
                      <Text style={[styles.countBadgeText, { color: q.color }]}>{qTasks.length}</Text>
                    </View>
                  </View>
                  <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} nestedScrollEnabled>
                    {qTasks.length === 0 ? (
                      <Text style={styles.quadrantEmpty}>Nothing here. Good.</Text>
                    ) : (
                      qTasks.map(task => (
                        <TaskCard
                          key={task.id}
                          task={task}
                          color={q.color}
                          compact
                          onComplete={() => completeTask(task.id)}
                          onToggleToday={() => toggleToday(task.id)}
                          onMarkRelevant={() => markStillRelevant(task.id)}
                          onArchive={() => archiveTask(task.id)}
                        />
                      ))
                    )}
                  </ScrollView>
                </View>
              );
            })}
          </View>
        </View>
      ) : (
        <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
          <View style={styles.listSection}>
            {activeTasks.length === 0 ? (
              <Text style={styles.allClear}>You're all clear.</Text>
            ) : (
              <>
                {QUADRANT_DISPLAY.map(q => {
                  const qTasks = byQuadrant[q.key];
                  if (!qTasks.length) return null;
                  return (
                    <View key={q.key}>
                      <Text style={[styles.listGroupLabel, { color: q.color }]}>{q.label}</Text>
                      {qTasks.map(task => (
                        <TaskCard
                          key={task.id}
                          task={task}
                          color={q.color}
                          onComplete={() => completeTask(task.id)}
                          onToggleToday={() => toggleToday(task.id)}
                          onMarkRelevant={() => markStillRelevant(task.id)}
                          onArchive={() => archiveTask(task.id)}
                        />
                      ))}
                    </View>
                  );
                })}
                {byQuadrant.unsorted.length > 0 && (
                  <View>
                    <Text style={[styles.listGroupLabel, { color: colors.textSecondary }]}>UNSORTED</Text>
                    {byQuadrant.unsorted.map(task => (
                      <TouchableOpacity key={task.id} onPress={() => setPickerTask(task)} activeOpacity={0.75}>
                        <TaskCard
                          task={task}
                          onComplete={() => completeTask(task.id)}
                          onToggleToday={() => toggleToday(task.id)}
                          onMarkRelevant={() => markStillRelevant(task.id)}
                          onArchive={() => archiveTask(task.id)}
                        />
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </>
            )}
          </View>
          <View style={{ height: 80 }} />
        </ScrollView>
      )}

      {/* FAB */}
      <TouchableOpacity style={styles.fab} activeOpacity={0.85} onPress={() => setAddModalVisible(true)}>
        <Feather name="plus" size={24} color="#fff" />
      </TouchableOpacity>

      <MonthlyOverviewModal visible={monthlyVisible} onClose={() => setMonthlyVisible(false)} />
      <AddTaskModal
        visible={addModalVisible}
        onClose={() => setAddModalVisible(false)}
        onAdd={(text, quadrant) => addTask(text, quadrant)}
      />
      <QuadrantPickerModal
        task={pickerTask}
        onClose={() => setPickerTask(null)}
        onPick={handleMoveToQuadrant}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  viewToggle: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  toggleBtn: {
    paddingHorizontal: 16,
    paddingVertical: 7,
  },
  toggleBtnActive: {
    backgroundColor: colors.accent,
  },
  toggleBtnText: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  toggleBtnTextActive: {
    color: '#fff',
  },
  monthBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  monthBtnText: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  scroll: {
    flex: 1,
  },
  fullGrid: {
    flex: 1,
    padding: spacing.sm,
    gap: spacing.sm,
  },
  gridRow: {
    flex: 1,
    flexDirection: 'row',
    gap: spacing.sm,
  },
  gridCell: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 16,
    padding: spacing.sm,
    overflow: 'hidden',
  },
  quadrantHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  quadrantHeaderDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    marginTop: 3,
  },
  quadrantHeaderLabels: {
    flex: 1,
  },
  quadrantHeaderLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  quadrantHeaderSublabel: {
    fontSize: 9,
    fontWeight: '400',
    lineHeight: 13,
    marginTop: 1,
  },
  countBadge: {
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  countBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  quadrantEmpty: {
    fontSize: 10,
    color: colors.textDisabled,
    fontStyle: 'italic',
    marginTop: 4,
  },
  compactCard: {
    backgroundColor: colors.surface,
    borderRadius: 6,
    marginBottom: 4,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  compactCardInner: {
    flex: 1,
    padding: 7,
  },
  compactCardText: {
    fontSize: 11,
    color: colors.textPrimary,
    lineHeight: 16,
  },
  colorBar: {
    width: 3,
  },
  fadedText: {
    fontStyle: 'italic',
    color: colors.textSecondary,
  },
  todayHighlight: {
    borderWidth: 1,
    borderColor: `${colors.accent}44`,
  },
  cardContent: {
    flex: 1,
  },
  relevantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  relevantQuestion: {
    fontSize: 10,
    color: colors.textDisabled,
    fontStyle: 'italic',
  },
  relevantBtn: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: colors.elevated,
  },
  relevantYes: {
    fontSize: 10,
    color: colors.accent,
    fontWeight: '600',
  },
  relevantNo: {
    fontSize: 10,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  listCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    marginBottom: spacing.xs,
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  listCardInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: spacing.sm,
  },
  listCircle: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listCardText: {
    fontSize: 15,
    color: colors.textPrimary,
  },
  swipeAction: {
    backgroundColor: colors.accent,
    width: 72,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  swipeDeleteAction: {
    backgroundColor: colors.quadrantRed,
    width: 72,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  swipeActionText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
  unsortedSection: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
  },
  listSection: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  listGroupLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1,
    marginBottom: 6,
    marginTop: spacing.sm,
    textTransform: 'uppercase',
  },
  unsortedLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
    letterSpacing: 1,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  unsortedHint: {
    fontSize: 11,
    color: colors.textDisabled,
    marginBottom: spacing.sm,
  },
  unsortedCard: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: spacing.sm,
  },
  unsortedCardText: {
    flex: 1,
    fontSize: 14,
    color: colors.textPrimary,
  },
  allClear: {
    textAlign: 'center',
    color: colors.textDisabled,
    fontSize: fontSize.body,
    paddingVertical: spacing.xl * 2,
    fontStyle: 'italic',
  },
  fab: {
    position: 'absolute',
    right: spacing.md,
    bottom: Platform.OS === 'web' ? 100 : 104,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.accent,
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  // Picker
  pickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  pickerSheet: {
    backgroundColor: colors.elevated,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
  pickerHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  pickerTitle: {
    fontSize: fontSize.h3,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  pickerTaskName: {
    fontSize: fontSize.caption,
    color: colors.textSecondary,
    marginBottom: spacing.md,
    lineHeight: 18,
  },
  pickerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: spacing.xs,
    gap: spacing.sm,
  },
  pickerDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  pickerLabel: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  pickerSublabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  // Add task sheet
  addSheet: {
    backgroundColor: colors.elevated,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    maxHeight: '80%',
  },
  addSheetTitle: {
    fontSize: fontSize.h3,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  addInput: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontSize: fontSize.body,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
    minHeight: 60,
  },
  addPickLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
    letterSpacing: 1,
    marginBottom: spacing.xs,
  },
  addConfirmBtn: {
    backgroundColor: colors.accent,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  addConfirmBtnDisabled: {
    opacity: 0.4,
  },
  addConfirmText: {
    color: '#fff',
    fontSize: fontSize.body,
    fontWeight: '600',
  },
});
