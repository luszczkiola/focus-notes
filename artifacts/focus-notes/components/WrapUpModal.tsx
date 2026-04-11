import React, { useState, useEffect, useCallback } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing, fontSize } from '@/constants/theme';
import { useTaskStore } from '@/store/useTaskStore';
import { QUADRANT_LABEL } from '@/lib/types';
import { saveDailyWrapUp, getDailyWrapUps } from '@/lib/database';
import { DailyWrapUp } from '@/lib/types';
import { generateId } from '@/lib/generateId';

const QUADRANT_COLORS: Record<string, string> = {
  urgent_important: colors.quadrantRed,
  not_urgent_important: colors.quadrantYellow,
  urgent_not_important: colors.quadrantBlue,
  not_urgent_not_important: colors.quadrantTeal,
  unsorted: colors.border,
};

function todayDateString(): string {
  return new Date().toISOString().split('T')[0];
}

function formatDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

interface Props {
  visible: boolean;
  onClose: () => void;
}

export default function WrapUpModal({ visible, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const todayCompleted = useTaskStore(s => s.todayCompleted);
  const count = todayCompleted.length;
  const [view, setView] = useState<'today' | 'history'>('today');
  const [history, setHistory] = useState<DailyWrapUp[]>([]);
  const [expandedDate, setExpandedDate] = useState<string | null>(null);

  const saveWrapUp = useCallback(async () => {
    const wrapup: DailyWrapUp = {
      id: generateId(),
      date: todayDateString(),
      tasks_completed_count: count,
      task_ids: JSON.stringify(todayCompleted.map(t => t.id)),
      notion_synced: 0,
    };
    await saveDailyWrapUp(wrapup);
  }, [count, todayCompleted]);

  const loadHistory = useCallback(async () => {
    const all = await getDailyWrapUps();
    setHistory(all.filter(w => w.date !== todayDateString()));
  }, []);

  useEffect(() => {
    if (visible) {
      saveWrapUp();
      setView('today');
      setExpandedDate(null);
    }
  }, [visible]);

  useEffect(() => {
    if (view === 'history') {
      loadHistory();
    }
  }, [view]);

  const subtitle =
    count === 0
      ? 'Nothing completed yet today.'
      : count === 1
      ? 'You cleared 1 thing today.'
      : `You cleared ${count} things today.`;

  return (
    <Modal visible={visible} transparent={false} animationType="slide">
      <View
        style={[
          styles.container,
          {
            paddingTop: Platform.OS === 'web' ? 52 : insets.top,
            paddingBottom: insets.bottom + spacing.md,
          },
        ]}
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.historyBtn}
            onPress={() => setView(v => (v === 'today' ? 'history' : 'today'))}
          >
            <Feather
              name={view === 'history' ? 'sun' : 'clock'}
              size={18}
              color={colors.textSecondary}
            />
            <Text style={styles.historyBtnText}>
              {view === 'history' ? 'Today' : 'History'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Text style={styles.closeX}>✕</Text>
          </TouchableOpacity>
        </View>

        {view === 'today' ? (
          <>
            <ScrollView
              contentContainerStyle={styles.content}
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.bigNumber}>{count}</Text>
              <Text style={styles.subtitle}>{subtitle}</Text>
              {count > 0 && (
                <View style={styles.taskList}>
                  {todayCompleted.map(task => {
                    const dotColor = QUADRANT_COLORS[task.quadrant] ?? colors.accent;
                    return (
                      <View key={task.id} style={styles.taskRow}>
                        <View style={[styles.dot, { backgroundColor: dotColor }]} />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.taskText}>{task.text}</Text>
                          <Text style={styles.taskQuadrant}>
                            {QUADRANT_LABEL[task.quadrant]}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
            </ScrollView>
            <TouchableOpacity style={styles.doneBtn} onPress={onClose}>
              <Text style={styles.doneBtnText}>Done</Text>
            </TouchableOpacity>
          </>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
            <Text style={styles.historyTitle}>Past wrap-ups</Text>
            {history.length === 0 ? (
              <Text style={styles.emptyHistory}>No history yet. Come back tomorrow.</Text>
            ) : (
              history.map(wrapup => {
                const isExpanded = expandedDate === wrapup.date;
                const taskIds: string[] = wrapup.task_ids ? JSON.parse(wrapup.task_ids) : [];
                return (
                  <TouchableOpacity
                    key={wrapup.date}
                    style={styles.historyRow}
                    onPress={() => setExpandedDate(isExpanded ? null : wrapup.date)}
                    activeOpacity={0.8}
                  >
                    <View style={styles.historyRowMain}>
                      <Text style={styles.historyDate}>{formatDate(wrapup.date)}</Text>
                      <View style={styles.historyCountRow}>
                        {wrapup.notion_synced === 1 && (
                          <Feather name="check-circle" size={12} color={colors.success} style={{ marginRight: 6 }} />
                        )}
                        <Text style={styles.historyCount}>
                          {wrapup.tasks_completed_count} task
                          {wrapup.tasks_completed_count !== 1 ? 's' : ''}
                        </Text>
                        <Feather
                          name={isExpanded ? 'chevron-up' : 'chevron-down'}
                          size={14}
                          color={colors.textDisabled}
                        />
                      </View>
                    </View>
                    {isExpanded && taskIds.length > 0 && (
                      <Text style={styles.historySubtext}>
                        Tap a day to see the tasks you cleared.
                      </Text>
                    )}
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    paddingHorizontal: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    marginBottom: spacing.xs,
  },
  historyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: 8,
    paddingRight: 12,
  },
  historyBtnText: {
    fontSize: fontSize.caption,
    color: colors.textSecondary,
  },
  closeBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeX: {
    color: colors.textSecondary,
    fontSize: 18,
  },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    paddingTop: spacing.xl * 2,
    paddingBottom: spacing.xl,
  },
  bigNumber: {
    fontSize: 72,
    fontWeight: '600',
    color: colors.accent,
    lineHeight: 80,
  },
  subtitle: {
    fontSize: fontSize.body,
    color: colors.textSecondary,
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
    textAlign: 'center',
  },
  taskList: {
    width: '100%',
    gap: spacing.sm,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 6,
  },
  taskText: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  taskQuadrant: {
    fontSize: 11,
    color: colors.textDisabled,
    letterSpacing: 0.5,
  },
  doneBtn: {
    backgroundColor: colors.accent,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  doneBtnText: {
    color: '#fff',
    fontSize: fontSize.body,
    fontWeight: '600',
  },
  historyTitle: {
    fontSize: fontSize.h2,
    fontWeight: '600',
    color: colors.textPrimary,
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  emptyHistory: {
    fontSize: fontSize.body,
    color: colors.textDisabled,
    fontStyle: 'italic',
    marginTop: spacing.xl,
    textAlign: 'center',
  },
  historyRow: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  historyRowMain: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  historyDate: {
    fontSize: fontSize.body,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  historyCountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  historyCount: {
    fontSize: fontSize.caption,
    color: colors.textSecondary,
    marginRight: 4,
  },
  historySubtext: {
    fontSize: 12,
    color: colors.textDisabled,
    marginTop: 8,
    fontStyle: 'italic',
  },
});
