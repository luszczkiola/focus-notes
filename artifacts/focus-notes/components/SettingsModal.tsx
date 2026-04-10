import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { colors, spacing, fontSize } from '@/constants/theme';
import { useSettingsStore } from '@/store/useSettingsStore';
import { testNotionConnection } from '@/lib/notionSync';
import { AppSettings } from '@/lib/types';

interface Props {
  visible: boolean;
  onClose: () => void;
}

type TestStatus = 'idle' | 'loading' | 'ok' | 'error';

export default function SettingsModal({ visible, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const { settings, updateSetting } = useSettingsStore();
  const [testStatus, setTestStatus] = useState<TestStatus>('idle');
  const [testMessage, setTestMessage] = useState('');

  const handleTest = async () => {
    if (!settings.notion_token) {
      setTestStatus('error');
      setTestMessage('Enter your Notion integration token first.');
      return;
    }
    setTestStatus('loading');
    const result = await testNotionConnection(settings.notion_token);
    setTestStatus(result.ok ? 'ok' : 'error');
    setTestMessage(result.message);
  };

  const Field = ({
    label,
    fieldKey,
    placeholder,
    secure = false,
  }: {
    label: string;
    fieldKey: keyof AppSettings;
    placeholder: string;
    secure?: boolean;
  }) => (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TextInput
        style={styles.input}
        placeholderTextColor={colors.textDisabled}
        placeholder={placeholder}
        secureTextEntry={secure}
        value={settings[fieldKey]}
        onChangeText={v => updateSetting(fieldKey, v)}
        autoCapitalize="none"
        autoCorrect={false}
        color={colors.textPrimary}
      />
    </View>
  );

  return (
    <Modal visible={visible} transparent={false} animationType="slide">
      <View style={[styles.container, { paddingTop: Platform.OS === 'web' ? 52 : insets.top, paddingBottom: insets.bottom + spacing.md }]}>
        <View style={styles.header}>
          <Text style={styles.title}>Settings</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Text style={styles.closeX}>✕</Text>
          </TouchableOpacity>
        </View>
        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>NOTION INTEGRATION</Text>
            <Text style={styles.sectionHint}>
              Connect your Notion workspace to automatically sync completed tasks, brain dumps, and daily wrap-ups.
            </Text>
            <Field label="Integration Token" fieldKey="notion_token" placeholder="secret_..." secure />
            <Field label="Tasks Database ID" fieldKey="tasks_database_id" placeholder="32-character Notion database ID" />
            <Field label="Brain Dumps Page ID" fieldKey="brain_dumps_page_id" placeholder="32-character Notion page ID" />
            <Field label="Daily Wrap-Up Page ID" fieldKey="daily_wrapup_page_id" placeholder="32-character Notion page ID" />

            <TouchableOpacity style={styles.testBtn} onPress={handleTest} disabled={testStatus === 'loading'}>
              {testStatus === 'loading' ? (
                <ActivityIndicator size="small" color={colors.textSecondary} />
              ) : (
                <Text style={styles.testBtnText}>Test Connection</Text>
              )}
            </TouchableOpacity>

            {testStatus !== 'idle' && testStatus !== 'loading' && (
              <View style={[styles.testResult, { backgroundColor: testStatus === 'ok' ? `${colors.success}22` : `${colors.quadrantRed}22` }]}>
                <Feather
                  name={testStatus === 'ok' ? 'check-circle' : 'x-circle'}
                  size={14}
                  color={testStatus === 'ok' ? colors.success : colors.quadrantRed}
                />
                <Text style={[styles.testResultText, { color: testStatus === 'ok' ? colors.success : colors.quadrantRed }]}>
                  {testMessage}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionLabel}>TASK AGING</Text>
            <View style={styles.agingRow}>
              <Text style={styles.agingLabel}>Mark as aging after</Text>
              <View style={styles.agingInputRow}>
                <TextInput
                  style={styles.agingInput}
                  value={settings.aging_days}
                  onChangeText={v => updateSetting('aging_days', v.replace(/[^0-9]/g, ''))}
                  keyboardType="numeric"
                  color={colors.accent}
                />
                <Text style={styles.agingDaysLabel}>days</Text>
              </View>
            </View>
            <View style={styles.agingRow}>
              <Text style={styles.agingLabel}>Mark as faded after</Text>
              <View style={styles.agingInputRow}>
                <TextInput
                  style={styles.agingInput}
                  value={settings.faded_days}
                  onChangeText={v => updateSetting('faded_days', v.replace(/[^0-9]/g, ''))}
                  keyboardType="numeric"
                  color={colors.accent}
                />
                <Text style={styles.agingDaysLabel}>days</Text>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionLabel}>ABOUT</Text>
            <View style={styles.aboutRow}>
              <Text style={styles.aboutLabel}>Focus Notes</Text>
              <Text style={styles.aboutValue}>Phase 3</Text>
            </View>
            <View style={styles.aboutRow}>
              <Text style={styles.aboutLabel}>Storage</Text>
              <Text style={styles.aboutValue}>Local SQLite</Text>
            </View>
          </View>
        </ScrollView>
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
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    marginBottom: spacing.md,
  },
  title: {
    fontSize: fontSize.h2,
    fontWeight: '600',
    color: colors.textPrimary,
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
  section: {
    marginBottom: spacing.lg,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
    letterSpacing: 1,
    marginBottom: spacing.xs,
    textTransform: 'uppercase',
  },
  sectionHint: {
    fontSize: 12,
    color: colors.textDisabled,
    lineHeight: 18,
    marginBottom: spacing.md,
  },
  inputGroup: {
    marginBottom: spacing.sm,
  },
  inputLabel: {
    fontSize: fontSize.caption,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  input: {
    backgroundColor: colors.elevated,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    color: colors.textPrimary,
    fontSize: fontSize.body,
    borderWidth: 1,
    borderColor: colors.border,
  },
  testBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: spacing.sm,
    height: 46,
    justifyContent: 'center',
  },
  testBtnText: {
    color: colors.textSecondary,
    fontSize: fontSize.body,
  },
  testResult: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: spacing.sm,
  },
  testResultText: {
    fontSize: 13,
    flex: 1,
  },
  agingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.xs,
  },
  agingLabel: {
    fontSize: fontSize.body,
    color: colors.textPrimary,
  },
  agingInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  agingInput: {
    fontSize: fontSize.body,
    fontWeight: '600',
    color: colors.accent,
    minWidth: 32,
    textAlign: 'right',
    padding: 0,
  },
  agingDaysLabel: {
    fontSize: fontSize.body,
    color: colors.accent,
  },
  aboutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.xs,
  },
  aboutLabel: {
    fontSize: fontSize.body,
    color: colors.textPrimary,
  },
  aboutValue: {
    fontSize: fontSize.body,
    color: colors.textSecondary,
  },
});
