import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { colors, spacing, fontSize } from '@/constants/theme';
import SharedHeader from '@/components/SharedHeader';
import WrapUpModal from '@/components/WrapUpModal';
import SettingsModal from '@/components/SettingsModal';
import { useTaskStore } from '@/store/useTaskStore';
import { useSyncStore } from '@/store/useSyncStore';

const QUADRANT_COLORS: Record<string, string> = {
  urgent_important: colors.quadrantRed,
  not_urgent_important: colors.quadrantYellow,
  urgent_not_important: colors.quadrantBlue,
  not_urgent_not_important: colors.quadrantTeal,
  unsorted: colors.border,
};

const TIM_FERRISS_QUOTES = [
  "Focus on being productive instead of busy.",
  "What you do is infinitely more important than how you do it.",
  "A person's success in life can usually be measured by the number of uncomfortable conversations they're willing to have.",
  "If you are insecure, guess what? The rest of the world is, too. Stop letting it stop you.",
  "The question you should be asking isn't 'What do I want?' but 'What would excite me?'",
  "Being busy is a form of laziness — lazy thinking and indiscriminate action.",
  "The fishing is best where the fewest go. Eliminate, don't optimize.",
  "Someday is a disease that will take your dreams to the grave with you.",
  "Doing less meaningless work, so that you can focus on things of greater personal importance, is not laziness.",
  "An expert is a person who has made all the mistakes that can be made in a very narrow field.",
  "Lack of time is actually lack of priorities.",
  "Most people will choose unhappiness over uncertainty.",
  "Life punishes the vague wish and rewards the specific ask.",
  "The biggest waste of time is doing very efficiently that which need not be done at all.",
  "You are the average of the five people you most associate with.",
];

function getDayName(): string {
  return new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function TodayScreen() {
  const insets = useSafeAreaInsets();
  const bottomPad = Platform.OS === 'web' ? 84 : insets.bottom + 88;

  const [wrapUpVisible, setWrapUpVisible] = useState(false);
  const [settingsVisible, setSettingsVisible] = useState(false);

  const tasks = useTaskStore(s => s.tasks);
  const todayCompleted = useTaskStore(s => s.todayCompleted);
  const completeTask = useTaskStore(s => s.completeTask);
  const toggleToday = useTaskStore(s => s.toggleToday);

  const syncStatus = useSyncStore(s => s.status);
  const syncDotColor =
    syncStatus === 'synced' ? colors.success :
    syncStatus === 'syncing' ? colors.accent :
    syncStatus === 'error' ? colors.quadrantRed :
    'transparent';

  const activeTodayTasks = useMemo(() =>
    tasks.filter(t => t.is_today === 1 && t.status === 'active').slice(0, 3),
    [tasks]
  );

  const completedTodayTasks = useMemo(() =>
    todayCompleted.filter(t => t.is_today === 1),
    [todayCompleted]
  );

  const allTodayItems = useMemo(() =>
    [...completedTodayTasks, ...activeTodayTasks].slice(0, 3),
    [completedTodayTasks, activeTodayTasks]
  );

  const completedCount = Math.min(3, completedTodayTasks.length);
  const emptySlots = Math.max(0, 3 - allTodayItems.length);

  const quoteIndex = (new Date().getDate() + completedCount * 3) % TIM_FERRISS_QUOTES.length;
  const currentQuote = TIM_FERRISS_QUOTES[quoteIndex];

  return (
    <View style={[styles.container, { paddingBottom: bottomPad }]}>
      <SharedHeader />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Date row with clock + settings */}
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <Text style={styles.date}>{getDayName()}</Text>
            <Text style={styles.greeting}>{getGreeting()}</Text>
          </View>
          <View style={styles.headerButtons}>
            {syncDotColor !== 'transparent' && (
              <View style={[styles.syncDot, { backgroundColor: syncDotColor }]} />
            )}
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={() => setWrapUpVisible(true)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="clock" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={() => setSettingsVisible(true)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="settings" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Progress bars */}
        <View style={styles.progressBar}>
          {[0, 1, 2].map(i => (
            <View
              key={i}
              style={[
                styles.progressSegment,
                { backgroundColor: i < completedCount ? colors.accent : colors.border },
              ]}
            />
          ))}
        </View>

        <Text style={styles.headline}>Focus on 3 things today.</Text>

        {/* Active + completed task slots */}
        {allTodayItems.map(task => {
          const isCompleted = task.status === 'completed';
          const dotColor = QUADRANT_COLORS[task.quadrant];
          return (
            <View key={task.id} style={[
              styles.taskCard,
              { borderLeftColor: dotColor },
              isCompleted && styles.taskCardCompleted,
            ]}>
              <TouchableOpacity
                style={styles.taskCircleBtn}
                onPress={() => !isCompleted && completeTask(task.id)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                disabled={isCompleted}
              >
                <Feather
                  name={isCompleted ? 'check-circle' : 'circle'}
                  size={22}
                  color={isCompleted ? colors.accent : colors.border}
                />
              </TouchableOpacity>
              <Text style={[styles.taskText, isCompleted && styles.taskTextDone]}>
                {task.text}
              </Text>
              {!isCompleted && (
                <TouchableOpacity
                  style={styles.removeBtn}
                  onPress={() => toggleToday(task.id)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Feather name="x" size={14} color={colors.textDisabled} />
                </TouchableOpacity>
              )}
            </View>
          );
        })}

        {/* Empty slots */}
        {Array.from({ length: emptySlots }).map((_, i) => (
          <TouchableOpacity
            key={`empty-${i}`}
            style={styles.emptySlot}
            activeOpacity={0.7}
            onPress={() => router.push('/(tabs)/matrix')}
          >
            <Feather name="plus" size={16} color={colors.textDisabled} />
            <Text style={styles.emptySlotText}>Add from Matrix</Text>
          </TouchableOpacity>
        ))}

        {/* Empty state */}
        {allTodayItems.length === 0 && emptySlots === 0 && (
          <Text style={styles.emptyState}>Nothing here. Good.</Text>
        )}

        {/* Motivational quote */}
        <View style={styles.quoteCard}>
          <Text style={styles.quoteText}>"{currentQuote}"</Text>
          <Text style={styles.quoteAuthor}>— Tim Ferriss</Text>
        </View>

        {/* Hint card */}
        <TouchableOpacity style={styles.hintCard} onPress={() => router.push('/(tabs)/matrix')}>
          <Text style={styles.hintCardText}>
            Need to reprioritise? Head to your Matrix
          </Text>
          <Feather name="arrow-right" size={14} color={colors.textSecondary} />
        </TouchableOpacity>
      </ScrollView>

      <WrapUpModal visible={wrapUpVisible} onClose={() => setWrapUpVisible(false)} />
      <SettingsModal visible={settingsVisible} onClose={() => setSettingsVisible(false)} />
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
    paddingBottom: spacing.xl,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    marginTop: spacing.xs,
  },
  headerLeft: {
    flex: 1,
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: -4,
  },
  syncDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 4,
  },
  iconBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  date: {
    fontSize: fontSize.h2,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  greeting: {
    fontSize: fontSize.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  progressBar: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: spacing.md,
  },
  progressSegment: {
    flex: 1,
    height: 4,
    borderRadius: 4,
  },
  headline: {
    fontSize: fontSize.h2,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  taskCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderLeftWidth: 3,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  taskCardCompleted: {
    opacity: 0.6,
  },
  taskCircleBtn: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskText: {
    flex: 1,
    fontSize: 15,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  taskTextDone: {
    textDecorationLine: 'line-through',
    color: colors.textSecondary,
    fontWeight: '400',
  },
  removeBtn: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptySlot: {
    backgroundColor: 'transparent',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: 'dashed',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    marginBottom: spacing.sm,
    gap: spacing.xs,
  },
  emptySlotText: {
    fontSize: 14,
    color: colors.textDisabled,
  },
  emptyState: {
    textAlign: 'center',
    color: colors.textDisabled,
    fontSize: fontSize.body,
    paddingVertical: spacing.xl,
    fontStyle: 'italic',
  },
  quoteCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: `${colors.accent}33`,
    paddingHorizontal: 18,
    paddingVertical: 16,
    marginTop: spacing.lg,
  },
  quoteText: {
    fontSize: fontSize.body,
    color: colors.textSecondary,
    lineHeight: 22,
    fontStyle: 'italic',
    marginBottom: 8,
  },
  quoteAuthor: {
    fontSize: fontSize.caption,
    color: colors.accent,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  hintCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginTop: spacing.lg,
    gap: spacing.xs,
  },
  hintCardText: {
    flex: 1,
    fontSize: fontSize.caption,
    color: colors.textSecondary,
    lineHeight: 18,
  },
});
