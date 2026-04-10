import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing, fontSize } from '@/constants/theme';

export type PersonCategory = 'Family' | 'Friends' | 'Warm Contact' | 'Cold Contact' | 'Interviewer';

export const CATEGORY_COLORS: Record<string, string> = {
  Family: '#FFC857',
  Friends: '#2EC4B6',
  'Warm Contact': '#FF8C42',
  'Cold Contact': '#3A86FF',
  Interviewer: '#7B61FF',
};

const CATEGORIES: PersonCategory[] = ['Family', 'Friends', 'Warm Contact', 'Cold Contact', 'Interviewer'];

interface Props {
  visible: boolean;
  onClose: () => void;
  onAdd?: (name: string, category: string, notes?: string, date?: number, company?: string) => void;
  defaultDate?: number;
}

export default function AddPersonModal({ visible, onClose, onAdd, defaultDate }: Props) {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<PersonCategory | null>(null);
  const [notes, setNotes] = useState('');

  const canAdd = name.trim().length > 0;

  const handleClose = () => {
    setName('');
    setCompany('');
    setSelectedCategory(null);
    setNotes('');
    onClose();
  };

  const handleAdd = () => {
    if (!canAdd) return;
    onAdd?.(
      name.trim(),
      selectedCategory ?? 'Other',
      notes.trim() || undefined,
      defaultDate,
      company.trim() || undefined,
    );
    handleClose();
  };

  const dateLabel = defaultDate
    ? new Date(defaultDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })
    : null;

  return (
    <Modal visible={visible} transparent animationType="slide">
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={handleClose} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.md }]}>
          <View style={styles.handle} />
          <View style={styles.titleRow}>
            <Text style={styles.title}>Add Person</Text>
            {dateLabel && (
              <View style={styles.datePill}>
                <Text style={styles.datePillText}>{dateLabel}</Text>
              </View>
            )}
          </View>

          <TextInput
            style={styles.input}
            placeholder="Name"
            placeholderTextColor={colors.textDisabled}
            value={name}
            onChangeText={setName}
            autoFocus
            color={colors.textPrimary}
          />
          <TextInput
            style={styles.input}
            placeholder="Company (optional)"
            placeholderTextColor={colors.textDisabled}
            value={company}
            onChangeText={setCompany}
            color={colors.textPrimary}
          />
          <TextInput
            style={[styles.input, styles.notesInput]}
            placeholder="Notes (optional)"
            placeholderTextColor={colors.textDisabled}
            value={notes}
            onChangeText={setNotes}
            multiline
            color={colors.textPrimary}
          />

          <Text style={styles.categoryLabel}>CATEGORY</Text>
          <View style={styles.categoriesGrid}>
            {CATEGORIES.map(cat => {
              const isActive = selectedCategory === cat;
              const catColor = CATEGORY_COLORS[cat];
              return (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.categoryBtn,
                    {
                      borderColor: isActive ? catColor : colors.border,
                      backgroundColor: isActive ? `${catColor}22` : colors.elevated,
                    },
                  ]}
                  onPress={() => setSelectedCategory(cat)}
                >
                  <Text style={[styles.categoryBtnText, { color: isActive ? catColor : colors.textSecondary }]}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            style={[styles.addBtn, !canAdd && styles.addBtnDisabled]}
            onPress={handleAdd}
            disabled={!canAdd}
          >
            <Text style={styles.addBtnText}>Add Person</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sheet: {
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
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  title: {
    fontSize: fontSize.h3,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  datePill: {
    backgroundColor: `${colors.accent}22`,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: `${colors.accent}55`,
  },
  datePillText: {
    fontSize: 12,
    color: colors.accent,
    fontWeight: '600',
  },
  input: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    fontSize: fontSize.body,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
    color: colors.textPrimary,
  },
  notesInput: {
    minHeight: 56,
    textAlignVertical: 'top',
  },
  categoryLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
    letterSpacing: 1,
    marginBottom: spacing.sm,
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  categoryBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  categoryBtnText: {
    fontSize: 13,
    fontWeight: '500',
  },
  addBtn: {
    backgroundColor: colors.accent,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  addBtnDisabled: {
    opacity: 0.4,
  },
  addBtnText: {
    color: '#fff',
    fontSize: fontSize.body,
    fontWeight: '600',
  },
});
