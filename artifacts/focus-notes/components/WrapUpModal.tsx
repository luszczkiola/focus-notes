import React, { useMemo } from 'react';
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
import { QUADRANT_LABEL } from '@/lib/types';

const QUADRANT_COLORS: Record<string, string> = {
  urgent_important: colors.quadrantRed,
  not_urgent_important: colors.quadrantYellow,
  urgent_not_important: colors.quadrantBlue,
  not_urgent_not_important: colors.quadrantTeal,
  unsorted: colors.border,
};

interface Props {
  visible: boolean;
  onClose: () => void;
}

export default function WrapUpModal({ visible, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const todayCompleted = useTaskStore(s => s.todayCompleted);
  const count = todayCompleted.length;

  const subtitle = count === 0
    ? 'Nothing completed yet today.'
    : count === 1
    ? 'You cleared 1 thing today.'
    : `You cleared ${count} things today.`;

  return (
    <Modal visible={visible} transparent={false} animationType="slide">
      <View style={[styles.container, { paddingTop: Platform.OS === 'web' ? 52 : insets.top, paddingBottom: insets.bottom + spacing.md }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Text style={styles.closeX}>✕</Text>
          </TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Text style={styles.bigNumber}>{count}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
          {count > 0 && (
            <View style={styles.taskList}>
              {todayCompleted.map((task, i) => {
                const dotColor = QUADRANT_COLORS[task.quadrant] ?? colors.accent;
                return (
                  <View key={task.id} style={styles.taskRow}>
                    <View style={[styles.dot, { backgroundColor: dotColor }]} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.taskText}>{task.text}</Text>
                      <Text style={styles.taskQuadrant}>{QUADRANT_LABEL[task.quadrant]}</Text>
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
    alignItems: 'flex-end',
    paddingVertical: spacing.sm,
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
});
