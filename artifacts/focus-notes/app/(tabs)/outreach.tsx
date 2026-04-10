import React, { useState, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Platform,
  Modal,
  Share,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing, fontSize } from '@/constants/theme';
import SharedHeader from '@/components/SharedHeader';
import AddPersonModal, { CATEGORY_COLORS, PersonCategory } from '@/components/AddPersonModal';
import { useOutreachStore } from '@/store/useOutreachStore';
import { OutreachEntry } from '@/lib/types';
import { formatDaysSince, todayMidnight } from '@/lib/formatTime';

const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function getCalendarData() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const monthName = now.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  return { daysInMonth, firstDayOfWeek, monthName, today: now.getDate() };
}

interface ContactDetailProps {
  entry: OutreachEntry;
  visible: boolean;
  onClose: () => void;
  onLogContact: () => void;
}

function ContactDetailModal({ entry, visible, onClose, onLogContact }: ContactDetailProps) {
  const insets = useSafeAreaInsets();
  const catColor = CATEGORY_COLORS[entry.category as PersonCategory] ?? colors.accent;
  const daysSince = Math.floor((Date.now() - entry.date_contacted) / 86400000);

  return (
    <Modal visible={visible} transparent animationType="slide">
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />
      <View style={[styles.detailSheet, { paddingBottom: insets.bottom + spacing.md }]}>
        <View style={styles.handle} />
        <View style={styles.detailHeader}>
          <View style={[styles.detailAvatar, { backgroundColor: `${catColor}33` }]}>
            <Text style={[styles.detailAvatarLetter, { color: catColor }]}>
              {entry.person_name[0].toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.detailName}>{entry.person_name}</Text>
            {entry.company ? (
              <Text style={styles.detailCompany}>{entry.company}</Text>
            ) : null}
            <View style={[styles.categoryPill, { backgroundColor: `${catColor}22`, borderColor: catColor }]}>
              <Text style={[styles.categoryPillText, { color: catColor }]}>{entry.category}</Text>
            </View>
          </View>
        </View>
        <View style={styles.detailRow}>
          <Feather name="clock" size={14} color={colors.textSecondary} />
          <Text style={styles.detailRowText}>
            Last contact: {daysSince === 0 ? 'Today' : `${daysSince} days ago`}
          </Text>
        </View>
        {entry.notes ? (
          <View style={styles.notesBox}>
            <Text style={styles.notesText}>{entry.notes}</Text>
          </View>
        ) : null}
        <TouchableOpacity style={styles.logBtn} onPress={() => { onLogContact(); onClose(); }}>
          <Feather name="check" size={16} color="#fff" />
          <Text style={styles.logBtnText}>Log contact today</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

export default function OutreachScreen() {
  const insets = useSafeAreaInsets();
  const [searchText, setSearchText] = useState('');
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [addPersonVisible, setAddPersonVisible] = useState(false);
  const [detailEntry, setDetailEntry] = useState<OutreachEntry | null>(null);
  const lastTapDay = useRef<number | null>(null);
  const lastTapTime = useRef(0);
  const bottomPad = Platform.OS === 'web' ? 84 : insets.bottom + 88;

  const entries = useOutreachStore(s => s.entries);
  const logContactToday = useOutreachStore(s => s.logContactToday);
  const addEntry = useOutreachStore(s => s.addEntry);

  const { daysInMonth, firstDayOfWeek, monthName, today } = getCalendarData();

  const calendarCells: (number | null)[] = [];
  for (let i = 0; i < firstDayOfWeek; i++) calendarCells.push(null);
  for (let d = 1; d <= daysInMonth; d++) calendarCells.push(d);
  while (calendarCells.length % 7 !== 0) calendarCells.push(null);

  const handleDayTap = (day: number) => {
    const now = Date.now();
    const isDoubleTap = lastTapDay.current === day && now - lastTapTime.current < 400;
    lastTapDay.current = day;
    lastTapTime.current = now;
    if (isDoubleTap || selectedDay === day) setSelectedDay(null);
    else setSelectedDay(day);
  };

  const handleExportCSV = () => {
    const header = 'Name,Company,Note,Date';
    const rows = entries.map(e => {
      const date = new Date(e.date_contacted).toLocaleDateString('en-GB');
      const name = `"${e.person_name.replace(/"/g, '""')}"`;
      const company = `"${(e.company ?? '').replace(/"/g, '""')}"`;
      const note = `"${(e.notes ?? '').replace(/"/g, '""')}"`;
      return `${name},${company},${note},${date}`;
    });
    const csv = [header, ...rows].join('\n');
    if (Platform.OS === 'web') {
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a') as any;
      a.href = url;
      a.download = 'people.csv';
      a.click();
      URL.revokeObjectURL(url);
    } else {
      Share.share({ message: csv, title: 'people.csv' });
    }
  };

  const getSelectedDayTimestamp = (): number | undefined => {
    if (!selectedDay) return undefined;
    const now = new Date();
    const d = new Date(now.getFullYear(), now.getMonth(), selectedDay, 12, 0, 0);
    return d.getTime();
  };

  const entriesByDay = useMemo(() => {
    const nowDate = new Date();
    const map: Record<number, OutreachEntry[]> = {};
    for (const e of entries) {
      const d = new Date(e.date_contacted);
      if (d.getFullYear() === nowDate.getFullYear() && d.getMonth() === nowDate.getMonth()) {
        const day = d.getDate();
        if (!map[day]) map[day] = [];
        map[day].push(e);
      }
    }
    return map;
  }, [entries]);

  const dotsForDay = (day: number) =>
    (entriesByDay[day] ?? []).slice(0, 3).map(e => CATEGORY_COLORS[e.category as PersonCategory] ?? colors.accent);

  const filteredEntries = useMemo(() => {
    return entries.filter(e => {
      const searchMatch = !searchText || e.person_name.toLowerCase().includes(searchText.toLowerCase());
      if (!searchMatch) return false;
      if (selectedDay !== null) {
        const d = new Date(e.date_contacted);
        const nowDate = new Date();
        return d.getDate() === selectedDay && d.getMonth() === nowDate.getMonth() && d.getFullYear() === nowDate.getFullYear();
      }
      return true;
    });
  }, [entries, searchText, selectedDay]);

  const groupedEntries = useMemo(() => {
    const map: Record<number, OutreachEntry[]> = {};
    for (const e of filteredEntries) {
      const day = new Date(e.date_contacted).getDate();
      if (!map[day]) map[day] = [];
      map[day].push(e);
    }
    return map;
  }, [filteredEntries]);

  const sortedDays = Object.keys(groupedEntries).map(Number).sort((a, b) => b - a);

  const todayCount = (entriesByDay[today] ?? []).length;
  const monthCount = entries.filter(e => {
    const d = new Date(e.date_contacted);
    const now = new Date();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;

  return (
    <View style={[styles.container, { paddingBottom: bottomPad }]}>
      <SharedHeader />

      <View style={styles.topBar}>
        <View style={styles.searchBox}>
          <Feather name="search" size={16} color={colors.textSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search people..."
            placeholderTextColor={colors.textDisabled}
            value={searchText}
            onChangeText={setSearchText}
            color={colors.textPrimary}
          />
          {searchText.length > 0 && (
            <TouchableOpacity onPress={() => setSearchText('')}>
              <Feather name="x" size={16} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity
          style={styles.exportBtn}
          onPress={handleExportCSV}
          disabled={entries.length === 0}
          activeOpacity={0.7}
        >
          <Feather name="download" size={16} color={entries.length > 0 ? colors.textSecondary : colors.textDisabled} />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.addBtn, selectedDay && styles.addBtnDated]}
          onPress={() => setAddPersonVisible(true)}
        >
          <Feather name="plus" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Stats bar */}
        <View style={styles.statsCard}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{todayCount}</Text>
            <Text style={styles.statLabel}>Today</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{monthCount}</Text>
            <Text style={styles.statLabel}>This month</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{entries.length}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
        </View>

        {/* Calendar */}
        <View style={styles.calendar}>
          <Text style={styles.calendarMonth}>{monthName}</Text>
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
              const hasTasks = !!(entriesByDay[day]?.length);
              const dots = dotsForDay(day);

              return (
                <TouchableOpacity
                  key={day}
                  style={[
                    styles.dayCell,
                    isToday && !isSelected && styles.todayCell,
                    isSelected && styles.selectedCell,
                  ]}
                  onPress={() => handleDayTap(day)}
                  activeOpacity={0.7}
                >
                  <Text style={[
                    styles.dayNumber,
                    isToday && !isSelected && styles.todayNumber,
                    isSelected && styles.selectedNumber,
                    !hasTasks && !isToday && !isSelected && styles.disabledNumber,
                  ]}>
                    {day}
                  </Text>
                  <View style={styles.dotsRow}>
                    {dots.map((color, di) => (
                      <View key={di} style={[styles.taskDot, { backgroundColor: color }]} />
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
            {selectedDay
              ? `${selectedDay} selected · tap + to add here · tap again to clear`
              : 'Tap any day to select it · then + to add a contact to that date'}
          </Text>
        </TouchableOpacity>

        {/* Contact list */}
        {sortedDays.length === 0 ? (
          <Text style={styles.emptyText}>
            {entries.length === 0
              ? 'Add the people you want to stay in touch with.'
              : 'No contacts match.'}
          </Text>
        ) : (
          sortedDays.map(day => {
            const dayContacts = groupedEntries[day];
            const showCongrats = dayContacts.length >= 5;
            return (
              <View key={day} style={styles.dayGroup}>
                <View style={styles.groupHeaderRow}>
                  <Text style={styles.groupHeader}>{day}</Text>
                  {showCongrats ? (
                    <View style={styles.congratsBadge}>
                      <Text style={styles.congratsText}>Congrats! {dayContacts.length} contacts</Text>
                    </View>
                  ) : (
                    <View style={styles.countBadge}>
                      <Text style={styles.countBadgeText}>{dayContacts.length} contacts</Text>
                    </View>
                  )}
                </View>
                {dayContacts.map(contact => {
                  const catColor = CATEGORY_COLORS[contact.category as PersonCategory] ?? colors.accent;
                  const initial = contact.person_name[0].toUpperCase();
                  return (
                    <TouchableOpacity
                      key={contact.id}
                      style={styles.contactCard}
                      onPress={() => setDetailEntry(contact)}
                      activeOpacity={0.8}
                    >
                      <View style={[styles.contactColorBar, { backgroundColor: catColor }]} />
                      <View style={[styles.avatar, { backgroundColor: `${catColor}33` }]}>
                        <Text style={[styles.avatarLetter, { color: catColor }]}>{initial}</Text>
                      </View>
                      <View style={styles.contactInfo}>
                        <Text style={styles.contactName}>{contact.person_name}</Text>
                        {contact.company ? (
                          <Text style={styles.contactCompany}>{contact.company}</Text>
                        ) : null}
                      </View>
                      <View style={[styles.categoryPill, { backgroundColor: `${catColor}22`, borderColor: catColor }]}>
                        <Text style={[styles.categoryPillText, { color: catColor }]}>{contact.category}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            );
          })
        )}
        <View style={{ height: 20 }} />
      </ScrollView>

      <AddPersonModal
        visible={addPersonVisible}
        onClose={() => setAddPersonVisible(false)}
        onAdd={(name, cat, notes, date, company) => addEntry(name, cat, notes, date, company)}
        defaultDate={getSelectedDayTimestamp()}
      />

      {detailEntry && (
        <ContactDetailModal
          entry={detailEntry}
          visible={!!detailEntry}
          onClose={() => setDetailEntry(null)}
          onLogContact={() => logContactToday(detailEntry.id)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  topBar: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.elevated,
    borderRadius: 12,
    paddingHorizontal: 12,
    gap: spacing.xs,
    height: 40,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: { flex: 1, fontSize: fontSize.body, height: 40 },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnDated: {
    backgroundColor: colors.quadrantTeal,
  },
  exportBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { flex: 1 },
  statsCard: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
    paddingVertical: spacing.sm,
    overflow: 'hidden',
  },
  statItem: { flex: 1, alignItems: 'center', paddingVertical: spacing.xs },
  statValue: { fontSize: fontSize.h3, fontWeight: '700', color: colors.textPrimary },
  statLabel: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  statDivider: { width: 1, backgroundColor: colors.border },
  calendar: { marginHorizontal: spacing.md, marginTop: spacing.md },
  calendarMonth: { fontSize: 13, fontWeight: '600', color: colors.textSecondary, marginBottom: spacing.sm },
  dayLabelsRow: { flexDirection: 'row', marginBottom: spacing.xs },
  dayLabelCell: { flex: 1, alignItems: 'center' },
  dayLabelText: { fontSize: 12, color: colors.textSecondary, fontWeight: '600' },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 4, minHeight: 44 },
  todayCell: { backgroundColor: `${colors.accent}20`, borderRadius: 8, borderWidth: 1, borderColor: colors.accent },
  selectedCell: { backgroundColor: colors.accent, borderRadius: 8 },
  dayNumber: { fontSize: 14, color: colors.textPrimary, fontWeight: '500' },
  todayNumber: { color: colors.accent, fontWeight: '700' },
  selectedNumber: { color: '#fff', fontWeight: '700' },
  disabledNumber: { color: colors.textDisabled },
  dotsRow: { flexDirection: 'row', gap: 2, marginTop: 2, height: 6 },
  taskDot: { width: 4, height: 4, borderRadius: 2 },
  hintRow: { alignItems: 'center', paddingVertical: spacing.sm, marginHorizontal: spacing.md },
  hintText: { fontSize: fontSize.caption },
  dayGroup: { marginBottom: spacing.md, paddingHorizontal: spacing.md },
  groupHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs },
  groupHeader: { fontSize: 11, fontWeight: '600', color: colors.textSecondary, letterSpacing: 1, textTransform: 'uppercase' },
  congratsBadge: { backgroundColor: `${colors.success}22`, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2, borderWidth: 1, borderColor: colors.success },
  congratsText: { fontSize: 11, color: colors.success, fontWeight: '600' },
  countBadge: { backgroundColor: colors.elevated, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  countBadgeText: { fontSize: 11, color: colors.textSecondary },
  contactCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 12,
    paddingVertical: 10,
    marginBottom: spacing.xs,
    overflow: 'hidden',
  },
  contactColorBar: { width: 3, alignSelf: 'stretch', marginRight: 10 },
  avatar: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginRight: spacing.sm },
  avatarLetter: { fontSize: 14, fontWeight: '700' },
  contactInfo: { flex: 1 },
  contactName: { fontSize: 14, fontWeight: '500', color: colors.textPrimary },
  contactCompany: { fontSize: 11, color: colors.textSecondary, marginTop: 1 },
  categoryPill: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1 },
  categoryPillText: { fontSize: 11, fontWeight: '600' },
  emptyText: { textAlign: 'center', color: colors.textDisabled, fontSize: fontSize.body, paddingVertical: spacing.xl * 2, paddingHorizontal: spacing.md, lineHeight: 22 },
  // Contact detail modal
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  detailSheet: {
    backgroundColor: colors.elevated,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: colors.border, alignSelf: 'center', marginBottom: spacing.md },
  detailHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md },
  detailAvatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  detailAvatarLetter: { fontSize: 20, fontWeight: '700' },
  detailName: { fontSize: fontSize.h3, fontWeight: '700', color: colors.textPrimary, marginBottom: 2 },
  detailCompany: { fontSize: 13, color: colors.textSecondary, marginBottom: 4 },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  detailRowText: { fontSize: fontSize.caption, color: colors.textSecondary },
  notesBox: { backgroundColor: colors.surface, borderRadius: 10, padding: spacing.sm, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.border },
  notesText: { fontSize: fontSize.caption, color: colors.textSecondary, lineHeight: 18 },
  logBtn: { backgroundColor: colors.accent, borderRadius: 12, paddingVertical: 14, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: spacing.sm },
  logBtnText: { color: '#fff', fontSize: fontSize.body, fontWeight: '600' },
});
