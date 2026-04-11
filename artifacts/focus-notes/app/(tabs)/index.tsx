import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Platform,
  Modal,
  KeyboardAvoidingView,
  Keyboard,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Swipeable } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing, fontSize } from '@/constants/theme';
import SharedHeader from '@/components/SharedHeader';
import { useTaskStore } from '@/store/useTaskStore';
import { Task, TaskQuadrant } from '@/lib/types';
import { formatRelativeTime } from '@/lib/formatTime';

type QuadrantKey = 'DO' | 'DECIDE' | 'DELEGATE' | 'DELETE';

const QUADRANT_MAP: Record<QuadrantKey, TaskQuadrant> = {
  DO: 'urgent_important',
  DECIDE: 'not_urgent_important',
  DELEGATE: 'urgent_not_important',
  DELETE: 'not_urgent_not_important',
};

const QUADRANT_COLORS: Record<QuadrantKey, string> = {
  DO: colors.quadrantRed,
  DECIDE: colors.quadrantYellow,
  DELEGATE: colors.quadrantBlue,
  DELETE: colors.quadrantTeal,
};

const QUADRANT_SUBLABELS: Record<QuadrantKey, string> = {
  DO: 'Urgent & Important',
  DECIDE: 'Not Urgent & Important',
  DELEGATE: 'Urgent & Not Important',
  DELETE: 'Not Urgent & Not Important',
};

const QUADRANT_KEYS: QuadrantKey[] = ['DO', 'DECIDE', 'DELEGATE', 'DELETE'];

interface ActionSheetProps {
  visible: boolean;
  task: Task;
  onClose: () => void;
  onAssignQuadrant: (q: TaskQuadrant) => void;
  onDelete: () => void;
}

function DumpActionSheet({ visible, task, onClose, onAssignQuadrant, onDelete }: ActionSheetProps) {
  const insets = useSafeAreaInsets();
  const [showQuadrantPicker, setShowQuadrantPicker] = useState(false);

  const handleClose = () => {
    setShowQuadrantPicker(false);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={handleClose} />
      <View style={[styles.actionSheet, { paddingBottom: insets.bottom + spacing.md }]}>
        <View style={styles.handle} />
        <Text style={styles.actionSheetTitle} numberOfLines={2}>"{task.text}"</Text>

        {!showQuadrantPicker ? (
          <>
            <TouchableOpacity style={styles.actionRow} onPress={() => setShowQuadrantPicker(true)}>
              <Feather name="grid" size={16} color={colors.accent} />
              <Text style={[styles.actionText, { color: colors.accent }]}>Assign to quadrant</Text>
            </TouchableOpacity>
            <View style={styles.actionDivider} />
            <TouchableOpacity style={styles.actionRow} onPress={() => { onDelete(); handleClose(); }}>
              <Feather name="trash-2" size={16} color={colors.quadrantRed} />
              <Text style={[styles.actionText, { color: colors.quadrantRed }]}>Delete</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.pickLabel}>Choose a quadrant</Text>
            {QUADRANT_KEYS.map(qKey => (
              <TouchableOpacity
                key={qKey}
                style={[styles.pickerOption, { borderColor: QUADRANT_COLORS[qKey], backgroundColor: `${QUADRANT_COLORS[qKey]}18` }]}
                onPress={() => { onAssignQuadrant(QUADRANT_MAP[qKey]); handleClose(); }}
              >
                <View style={[styles.pickerDot, { backgroundColor: QUADRANT_COLORS[qKey] }]} />
                <View>
                  <Text style={[styles.pickerLabel, { color: QUADRANT_COLORS[qKey] }]}>{qKey}</Text>
                  <Text style={styles.pickerSublabel}>{QUADRANT_SUBLABELS[qKey]}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </>
        )}
      </View>
    </Modal>
  );
}

export default function BrainDumpScreen() {
  const insets = useSafeAreaInsets();
  const [selectedQuadrant, setSelectedQuadrant] = useState<QuadrantKey | null>(null);
  const [text, setText] = useState('');
  const [actionTask, setActionTask] = useState<Task | null>(null);

  const tasks = useTaskStore(s => s.tasks);
  const addTask = useTaskStore(s => s.addTask);
  const archiveTask = useTaskStore(s => s.archiveTask);
  const updateTaskQuadrant = useTaskStore(s => s.updateTaskQuadrant);
  const toggleToday = useTaskStore(s => s.toggleToday);

  const allUnsorted = tasks.filter(t => t.quadrant === 'unsorted' && t.status === 'active');
  const unsortedDumps = allUnsorted.slice(0, 3);
  const moreCount = Math.max(0, allUnsorted.length - 3);

  const toggleQuadrant = (q: QuadrantKey) => {
    setSelectedQuadrant(prev => (prev === q ? null : q));
  };

  const handleCapture = useCallback(() => {
    if (!text.trim()) return;
    const quadrant: TaskQuadrant = selectedQuadrant ? QUADRANT_MAP[selectedQuadrant] : 'unsorted';
    addTask(text.trim(), quadrant);
    setText('');
    setSelectedQuadrant(null);
    Keyboard.dismiss();
  }, [text, selectedQuadrant, addTask]);

  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => setKeyboardOpen(true)
    );
    const hide = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => setKeyboardOpen(false)
    );
    return () => { show.remove(); hide.remove(); };
  }, []);

  const swipeableRefs = useRef<Map<string, Swipeable | null>>(new Map());

  const [isRecording, setIsRecording] = useState(false);
  const recognitionRef = useRef<any>(null);

  const handleMicPress = useCallback(() => {
    if (Platform.OS !== 'web') {
      Alert.alert('Voice input', 'Voice input is available in the web version. Open the app in your browser to use it.');
      return;
    }
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      Alert.alert('Not supported', 'Your browser does not support voice input. Try Chrome or Edge.');
      return;
    }
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }
    const recognition = new SpeechRec();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event: any) => {
      const transcript: string = event.results[0][0].transcript;
      setText(prev => prev.trim() ? prev.trim() + ' ' + transcript : transcript);
      setIsRecording(false);
    };
    recognition.onerror = () => setIsRecording(false);
    recognition.onend = () => setIsRecording(false);
    recognitionRef.current = recognition;
    recognition.start();
    setIsRecording(true);
  }, [isRecording]);

  const renderRightActions = (task: Task) => () => (
    <TouchableOpacity
      style={styles.swipeTodayAction}
      onPress={() => {
        toggleToday(task.id);
        swipeableRefs.current.get(task.id)?.close();
      }}
    >
      <Feather name="sun" size={16} color="#fff" />
      <Text style={styles.swipeActionText}>Today</Text>
    </TouchableOpacity>
  );

  const renderLeftActions = (task: Task) => () => (
    <TouchableOpacity
      style={styles.swipeDeleteAction}
      onPress={() => {
        archiveTask(task.id);
        swipeableRefs.current.get(task.id)?.close();
      }}
    >
      <Feather name="trash-2" size={16} color="#fff" />
      <Text style={styles.swipeActionText}>Delete</Text>
    </TouchableOpacity>
  );

  const bottomPad = Platform.OS === 'web' ? 84 : insets.bottom + 88;

  return (
    <View style={styles.container}>
      <SharedHeader />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        {/* Scrollable: quadrant picker + recent dumps */}
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.titleRow}>
            <Feather name="zap" size={22} color={colors.accent} />
            <Text style={styles.screenTitle}>Brain Dump</Text>
          </View>

          {/* Quadrant selector */}
          <View style={styles.quadrantGrid}>
            {[['DO', 'DECIDE'], ['DELEGATE', 'DELETE']].map((row, ri) => (
              <View key={ri} style={styles.quadrantRow}>
                {row.map(q => {
                  const qKey = q as QuadrantKey;
                  const qColor = QUADRANT_COLORS[qKey];
                  const isSelected = selectedQuadrant === qKey;
                  return (
                    <TouchableOpacity
                      key={q}
                      style={[
                        styles.quadrantBtn,
                        {
                          borderColor: isSelected ? qColor : colors.border,
                          backgroundColor: isSelected ? `${qColor}26` : colors.surface,
                        },
                      ]}
                      onPress={() => toggleQuadrant(qKey)}
                      activeOpacity={0.7}
                    >
                      <View style={[styles.quadrantDot, { backgroundColor: qColor }]} />
                      <Text style={[styles.quadrantLabel, { color: isSelected ? qColor : colors.textSecondary }]}>
                        {q}
                      </Text>
                      <Text style={[styles.quadrantSublabel, { color: isSelected ? `${qColor}cc` : colors.textDisabled }]}>
                        {QUADRANT_SUBLABELS[qKey]}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
          </View>

          {/* Recent unsorted (last 3) */}
          {unsortedDumps.length > 0 ? (
            <>
              <Text style={styles.recentLabel}>Recent — long-press to assign</Text>
              {unsortedDumps.map(task => (
                <Swipeable
                  key={task.id}
                  ref={ref => swipeableRefs.current.set(task.id, ref)}
                  renderRightActions={renderRightActions(task)}
                  renderLeftActions={renderLeftActions(task)}
                  overshootRight={false}
                  overshootLeft={false}
                >
                  <TouchableOpacity
                    style={[styles.dumpCard, task.is_today === 1 && styles.dumpCardToday]}
                    onLongPress={() => setActionTask(task)}
                    activeOpacity={0.85}
                    delayLongPress={400}
                  >
                    <View style={styles.dumpCardContent}>
                      {task.is_today === 1 && (
                        <Feather name="sun" size={12} color={colors.accent} style={styles.todayIcon} />
                      )}
                      <Text style={styles.dumpText} numberOfLines={2}>{task.text}</Text>
                    </View>
                    <Text style={styles.dumpTime}>{formatRelativeTime(task.created_at)}</Text>
                  </TouchableOpacity>
                </Swipeable>
              ))}
              {moreCount > 0 && (
                <Text style={styles.moreText}>+{moreCount} more in Matrix →</Text>
              )}
            </>
          ) : (
            <Text style={styles.emptyText}>Nothing yet. Just start typing.</Text>
          )}
        </ScrollView>

        {/* Fixed bottom: input + capture — stays above keyboard */}
        <View style={[styles.inputArea, { paddingBottom: keyboardOpen ? insets.bottom + 8 : bottomPad }]}>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.textInput}
              placeholder="What's on your mind?"
              placeholderTextColor={colors.textDisabled}
              multiline
              value={text}
              onChangeText={setText}
              textAlignVertical="top"
              color={colors.textPrimary}
            />
            <TouchableOpacity
              style={[styles.micBtn, isRecording && styles.micBtnActive]}
              activeOpacity={0.8}
              onPress={handleMicPress}
            >
              <Feather
                name={isRecording ? 'mic-off' : 'mic'}
                size={18}
                color={isRecording ? colors.quadrantRed : '#fff'}
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.captureBtn, !text.trim() && styles.captureBtnDisabled]}
            activeOpacity={0.85}
            onPress={handleCapture}
            disabled={!text.trim()}
          >
            <Text style={styles.captureBtnText}>
              {selectedQuadrant ? `Capture → ${selectedQuadrant}` : 'Capture'}
            </Text>
          </TouchableOpacity>

          <Text style={styles.hintText}>
            {selectedQuadrant
              ? `Will go to the ${selectedQuadrant} quadrant in Matrix`
              : 'Swipe left to delete · Swipe right for Today · Long-press to assign'}
          </Text>
        </View>
      </KeyboardAvoidingView>

      {actionTask && (
        <DumpActionSheet
          visible={!!actionTask}
          task={actionTask}
          onClose={() => setActionTask(null)}
          onAssignQuadrant={q => updateTaskQuadrant(actionTask.id, q)}
          onDelete={() => archiveTask(actionTask.id)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.lg,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
    marginTop: spacing.xs,
  },
  screenTitle: {
    fontSize: fontSize.h2,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  quadrantGrid: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  quadrantRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  quadrantBtn: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: spacing.md,
    gap: spacing.xs,
  },
  quadrantDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  quadrantLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
  },
  quadrantSublabel: {
    fontSize: 9,
    fontWeight: '400',
    textAlign: 'center',
    lineHeight: 13,
  },
  recentLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
  },
  dumpCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
  },
  dumpCardToday: {
    borderColor: `${colors.accent}55`,
    backgroundColor: `${colors.accent}0A`,
  },
  dumpCardContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginBottom: 4,
  },
  todayIcon: {
    marginTop: 3,
  },
  dumpText: {
    flex: 1,
    fontSize: fontSize.body,
    color: colors.textPrimary,
    lineHeight: 22,
  },
  dumpTime: {
    fontSize: fontSize.caption,
    color: colors.textSecondary,
  },
  emptyText: {
    textAlign: 'center',
    color: colors.textDisabled,
    fontSize: fontSize.body,
    paddingVertical: spacing.xl,
    fontStyle: 'italic',
  },
  moreText: {
    textAlign: 'center',
    color: colors.accent,
    fontSize: 13,
    fontWeight: '500',
    paddingVertical: spacing.sm,
  },
  swipeTodayAction: {
    backgroundColor: colors.accent,
    width: 72,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderRadius: 14,
    marginBottom: spacing.sm,
  },
  swipeDeleteAction: {
    backgroundColor: colors.quadrantRed,
    width: 72,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderRadius: 14,
    marginBottom: spacing.sm,
  },
  swipeActionText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
  // Fixed bottom input area
  inputArea: {
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  inputWrapper: {
    backgroundColor: colors.elevated,
    borderRadius: 12,
    padding: spacing.md,
    minHeight: 90,
    marginBottom: spacing.sm,
    position: 'relative',
  },
  textInput: {
    fontSize: fontSize.body,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    minHeight: 56,
    color: colors.textPrimary,
    lineHeight: 22,
    paddingRight: 52,
  },
  micBtn: {
    position: 'absolute',
    bottom: spacing.sm,
    right: spacing.sm,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  micBtnActive: {
    backgroundColor: colors.elevated,
    borderWidth: 1,
    borderColor: colors.quadrantRed,
  },
  captureBtn: {
    backgroundColor: colors.accent,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 6,
  },
  captureBtnDisabled: {
    opacity: 0.4,
  },
  captureBtnText: {
    color: '#fff',
    fontSize: fontSize.body,
    fontWeight: '700',
  },
  hintText: {
    fontSize: 11,
    color: colors.textDisabled,
    textAlign: 'center',
    marginBottom: spacing.xs,
    fontStyle: 'italic',
  },
  // Action sheet
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  actionSheet: {
    backgroundColor: colors.elevated,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  actionSheetTitle: {
    fontSize: fontSize.caption,
    color: colors.textSecondary,
    marginBottom: spacing.md,
    lineHeight: 18,
    fontStyle: 'italic',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 14,
  },
  actionText: {
    fontSize: fontSize.body,
    fontWeight: '500',
  },
  actionDivider: {
    height: 1,
    backgroundColor: colors.border,
  },
  pickLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
    fontWeight: '500',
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
});
