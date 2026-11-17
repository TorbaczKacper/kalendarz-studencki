import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Fab } from '@/components/ui/Fab';
import { MonthCalendar } from '@/features/calendar/MonthCalendar';
import { EntryRow } from '@/features/entries/EntryRow';
import { NoSubjects } from '@/features/entries/NoSubjects';
import { useSemesterEntries, type EntryWithSubject } from '@/features/entries/repository';
import { NoSemester } from '@/features/semesters/NoSemester';
import { useActiveSemester } from '@/features/semesters/repository';
import { useSubjects } from '@/features/subjects/repository';
import { formatLongDay, formatRelativeDay, startOfMonth, todayKey } from '@/lib/day';
import { Spacing } from '@/theme';

export default function CalendarTab() {
  const router = useRouter();
  const semester = useActiveSemester();
  const subjects = useSubjects(semester?.id ?? null);
  const entries = useSemesterEntries(semester?.id ?? null);
  const [today, setToday] = useState(todayKey);
  const [selected, setSelected] = useState(today);
  const [month, setMonth] = useState(() => startOfMonth(today));
  /** null = wszystkie przedmioty. */
  const [subjectFilter, setSubjectFilter] = useState<string | null>(null);

  useFocusEffect(useCallback(() => setToday(todayKey()), []));

  // Filtr wskazujący na usunięty przedmiot (lub z innego semestru) traktujemy jak „wszystkie”.
  const activeFilter = subjects?.some((s) => s.id === subjectFilter) ? subjectFilter : null;

  const byDay = useMemo(() => {
    const map = new Map<string, EntryWithSubject[]>();
    for (const e of entries) {
      if (activeFilter && e.subjectId !== activeFilter) continue;
      const list = map.get(e.date);
      if (list) list.push(e);
      else map.set(e.date, [e]);
    }
    return map;
  }, [entries, activeFilter]);

  if (!semester) return <NoSemester />;
  if (subjects === undefined) return null;
  if (subjects.length === 0) return <NoSubjects />;

  const dayEntries = byDay.get(selected) ?? [];

  const selectDay = (day: string) => {
    setSelected(day);
    // Dotknięcie dnia z sąsiedniego miesiąca przełącza widok na jego miesiąc.
    if (startOfMonth(day) !== month) setMonth(startOfMonth(day));
  };

  const changeMonth = (next: string) => {
    setMonth(next);
    // Zaznaczony dzień przechodzi do nowego miesiąca: dziś, jeśli w nim leży, inaczej pierwszy dzień.
    setSelected(startOfMonth(today) === next ? today : next);
  };

  return (
    <View style={styles.flex}>
      <ScrollView contentContainerStyle={styles.content}>
        {subjects.length > 1 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
            <Chip label="Wszystkie" selected={activeFilter == null} onPress={() => setSubjectFilter(null)} />
            {subjects.map((s) => (
              <Chip
                key={s.id}
                label={s.name}
                selected={activeFilter === s.id}
                onPress={() => setSubjectFilter(activeFilter === s.id ? null : s.id)}
              />
            ))}
          </ScrollView>
        ) : null}

        <Card>
          <MonthCalendar
            month={month}
            selected={selected}
            today={today}
            byDay={byDay}
            onMonthChange={changeMonth}
            onSelect={selectDay}
          />
        </Card>

        <View style={styles.section}>
          <View style={styles.dayHeader}>
            <AppText variant="label" color="textSecondary" style={styles.flex}>
              {formatLongDay(selected)}
            </AppText>
            <AppText variant="caption" color="textSecondary">
              {formatRelativeDay(selected, today)}
            </AppText>
          </View>
          {dayEntries.length === 0 ? (
            <AppText color="textSecondary" style={styles.empty}>
              Brak wpisów tego dnia.
            </AppText>
          ) : (
            dayEntries.map((e) => <EntryRow key={e.id} entry={e} today={today} />)
          )}
        </View>
      </ScrollView>
      <Fab
        label="Dodaj wpis na wybrany dzień"
        onPress={() =>
          router.push({
            pathname: '/entry/new',
            params: { date: selected, ...(activeFilter ? { subjectId: activeFilter } : {}) },
          })
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: Spacing.lg, gap: Spacing.lg, paddingBottom: 100 },
  filters: { gap: Spacing.sm },
  section: { gap: Spacing.sm },
  dayHeader: { flexDirection: 'row', alignItems: 'center' },
  empty: { paddingVertical: Spacing.md, textAlign: 'center' },
});
