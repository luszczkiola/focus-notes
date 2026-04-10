import React, { useState, useRef, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing, fontSize } from '@/constants/theme';
import { useTaskStore } from '@/store/useTaskStore';
import { Task, TaskQuadrant, QUADRANT_LABEL } from '@/lib/types';

interface Props {
  visible: boolean;
  onClose: () => void;
}

type CategoryFilter = 'All' | 'DO' | 'DECIDE' | 'DELEGATE' | 'DELETE' | 'UNSORTED';

const FILTER_CHIPS: CategoryFilter[] = ['All', 'DO', 'DECIDE', 'DELEGATE', 'DELETE', 'UNSORTED'];

const CHIP_COLORS: Record<CategoryFilter, string> = {
  All: colors.accent,
  DO: colors.quadrantRed,
  DECIDE: colors.quadrantYellow,
  DELEGATE: colors.quadrantBlue,
  DELETE: colors.quadrantTeal,
  UNSORTED: colors.textSecondary,
};

const QUADRANT_TO_FILTER: Record<TaskQuadrant, CategoryFilter> = {
  urgent_important: 'DO',
  not_urgent_important: 'DECIDE',
  urgent_not_important: 'DELEGATE',
  not_urgent_not_important: 'DELETE',
  unsorted: 'UNSORTED',
};

const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function buildCalendar(year: number, month: number) {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export default function MonthlyOverviewModal({ visible, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const [activeChip, setActiveChip] = useState<CategoryFilter>('All');
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const lastTapDay = useRef<number | null>(null);
  const lastTapTime = useRef(0);

  const loadHistory = useTaskStore(s => s.loadHistory);
  const historyTasks = useTaskStore(s => s.historyTasks);

  useEffect(() => {
    if (visible) {
      loadHistory();
      setActiveChip('All');
      setSelectedDay(null);
    }
  }, [visible]);

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const today = now.getDate();
  const monthLabel = now.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

  const calendarCells = buildCalendar(year, month);

  const topPad = Platform.OS === 'web' ? 52 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const handleDayTap = (day: number) => {
    const nowMs = Date.now();
    const isDoubleTap = lastTapDay.current === day && nowMs - lastTapTime.current < 400;
    lastTapDay.current = day;
    lastTapTime.current = nowMs;
    if (isDoubleTap || selectedDay === day) setSelectedDay(null);
    else setSelectedDay(day);
  };

  const thisMonthTasks = historyTasks.filter(t => {
    if (!t.completed_at) return false;
    const d = new Date(t.completed_at);
    return d.getFullYear() === year && d.getMonth() === month;
  });

  const tasksByDay: Record<number, Task[]> = {};
  for (const t of thisMonthTasks) {
    const day = new Date(t.completed_at!).getDate();
    if (!tasksByDay[day]) tasksByDay[day] = [];
    tasksByDay[day].push(t);
  }

  const filteredTasks = thisMonthTasks.filter(t => {
    const filterLabel = QUADRANT_TO_FILTER[t.quadrant];
    const chipMatch = activeChip === 'All' || filterLabel === activeChip;
    const dayMatch = selectedDay === null || new Date(t.completed_at!).getDate() === selectedDay;
    return chipMatch && dayMatch;
  });

  const groupedByDay: Record<number, Task[]> = {};
  for (const t of filteredTasks) {
    const day = new Date(t.completed_at!).getDate();
    if (!groupedByDay[day]) groupedByDay[day] = [];
    groupedByDay[day].push(t);
  }
  const sortedDays = Object.keys(groupedByDay).map(Number).sort((a, b) => b - a);

  const dotsForDay = (day: number) =>
    (tasksByDay[day] ?? [])
      .slice(0, 3)
      .map(t => CHIP_COLORS[QUADRANT_TO_FILTER[t.quadrant]]);

  return (
    <Modal visible={visible} transparent={false} animationType="slide">
      <View style={[styles.fixedSection, { paddingTop: topPad + 4 }]}>
        <View style={styles.header}>
          <View>
            <Text style={styles.monthTitle}>{monthLabel}</Text>
            <Text style={styles.cleared}>
              {thisMonthTasks.length} task{thisMonthTasks.length !== 1 ? 's' : ''} cleared
            </Text>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Text style={styles.closeX}>✕</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsContainer}
        >
          {FILTER_CHIPS.map(chip => {
            const chipColor = CHIP_COLORS[chip];
            const isActive = activeChip === chip;
            return (
              <TouchableOpacity
                key={chip}
                style={[
                  styles.chip,
                  {
                    borderColor: isActive ? chipColor : colors.border,
                    backgroundColor: isActive ? `${chipColor}26` : colors.surface,
                  },
                ]}
                onPress={() => setActiveChip(chip)}
              >
                {chip !== 'All' && (
                  <View style={[styles.chipDot, { backgroundColor: chipColor }]} />
                )}
                <Text style={[styles.chipText, { color: isActive ? chipColor : colors.textSecondary }]}>
                  {chip}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.calendar}>
          <View style={styles.dayLabelsRow}>
            {DAY_LABELS.map((l, i) => (
              <View key={i} style={styles.dayLabelCell}>
                <Text style={styles.dayLabelText}>{l}</Text>
              </View>
            ))}
          </View>
          <View style={styles.calendarGrid}>
            {calendarCells.map((day, idx) => {
              if (!day) return <View key={`e-${idx}`} style={styles.dayCell} />;
              const isToday = day === today;
              const isSelected = selectedDay === day;
              const hasTasks = !!(tasksByDay[day]?.length);
              const dots = dotsForDay(day);
              return (
                <TouchableOpacity
                  key={day}
                  style={[
                    styles.dayCell,
                    isToday && !isSelected && styles.todayCell,
                    isSelected && styles.selectedCell,
                  ]}
                  onPress={() => hasTasks && handleDayTap(day)}
                  disabled={!hasTasks}
                  activeOpacity={hasTasks ? 0.7 : 1}
                >
                  <Text style={[
                    styles.dayNumber,
                    isToday && !isSelected && styles.todayNumber,
                    isSelected && styles.selectedNumber,
                    !hasTasks && styles.disabledNumber,
                  ]}>
                    {day}
                  </Text>
                  <View style={styles.dotsRow}>
                    {dots.map((dotColor, di) => (
                      <View key={di} style={[styles.taskDot, { backgroundColor: dotColor }]} />
                    ))}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <TouchableOpacity
          style={styles.hintRow}
          onPress={() => selectedDay && setSelectedDay(null)}
          disabled={!selectedDay}
        >
          <Text style={[styles.hintText, { color: selectedDay ? colors.accent : colors.textDisabled }]}>
            {selectedDay ? `${today === selectedDay ? 'Today' : selectedDay} · Tap again to see all` : 'Tap a day to filter'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.taskScroll}
        contentContainerStyle={[styles.taskScrollContent, { paddingBottom: bottomPad + spacing.md }]}
        showsVerticalScrollIndicator={false}
      >
        {sortedDays.length === 0 ? (
          <Text style={styles.emptyText}>
            {thisMonthTasks.length === 0
              ? 'No completed tasks this month yet.'
              : 'No tasks match this filter.'}
          </Text>
        ) : (
          sortedDays.map(day => {
            const dateStr = new Date(year, month, day).toLocaleDateString('en-GB', {
              day: 'numeric', month: 'short',
            }).toUpperCase();
            return (
              <View key={day} style={styles.dayGroup}>
                <Text style={styles.groupHeader}>{dateStr}</Text>
                {groupedByDay[day].map((task, ti) => {
                  const filterLabel = QUADRANT_TO_FILTER[task.quadrant];
                  const taskColor = CHIP_COLORS[filterLabel];
                  return (
                    <View key={ti} style={styles.taskCard}>
                      <View style={[styles.taskColorBar, { backgroundColor: taskColor }]} />
                      <View style={styles.taskCardContent}>
                        <View style={[styles.taskDotSmall, { backgroundColor: taskColor }]} />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.taskName}>{task.text}</Text>
                          <Text style={styles.taskQuadrant}>{filterLabel}</Text>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            );
          })
        )}
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fixedSection: {
    backgroundColor: colors.bg,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  monthTitle: {
    fontSize: fontSize.h1,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  cleared: {
    fontSize: fontSize.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeX: {
    color: colors.textSecondary,
    fontSize: 20,
  },
  chipsContainer: {
    flexDirection: 'row',
    paddingVertical: spacing.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 32,
    borderRadius: 16,
    paddingHorizontal: 12,
    borderWidth: 1,
    marginRight: spacing.xs,
    overflow: 'hidden',
  },
  chipDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 5,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '500',
  },
  calendar: {
    paddingTop: spacing.xs,
  },
  dayLabelsRow: {
    flexDirection: 'row',
    marginBottom: spacing.xs,
  },
  dayLabelCell: {
    flex: 1,
    alignItems: 'center',
  },
  dayLabelText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: `${100 / 7}%`,
    alignItems: 'center',
    paddingVertical: 4,
    minHeight: 42,
  },
  todayCell: {
    backgroundColor: `${colors.accent}20`,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.accent,
  },
  selectedCell: {
    backgroundColor: colors.accent,
    borderRadius: 8,
  },
  dayNumber: {
    fontSize: 13,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  todayNumber: {
    color: colors.accent,
    fontWeight: '700',
  },
  selectedNumber: {
    color: '#fff',
    fontWeight: '700',
  },
  disabledNumber: {
    color: colors.textDisabled,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 2,
    marginTop: 2,
    height: 5,
  },
  taskDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  hintRow: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  hintText: {
    fontSize: fontSize.caption,
  },
  taskScroll: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  taskScrollContent: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
  dayGroup: {
    marginBottom: spacing.md,
  },
  groupHeader: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
    letterSpacing: 1,
    marginBottom: spacing.xs,
    textTransform: 'uppercase',
  },
  taskCard: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    overflow: 'hidden',
    marginBottom: spacing.xs,
  },
  taskColorBar: {
    width: 3,
  },
  taskCardContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  taskDotSmall: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    flexShrink: 0,
  },
  taskName: {
    fontSize: 13,
    color: colors.textPrimary,
    marginBottom: 2,
  },
  taskQuadrant: {
    fontSize: 11,
    color: colors.textDisabled,
    letterSpacing: 0.5,
  },
  emptyText: {
    textAlign: 'center',
    color: colors.textDisabled,
    fontSize: fontSize.body,
    paddingVertical: spacing.xl,
  },
});
