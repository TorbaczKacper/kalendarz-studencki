import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { Fab } from '@/components/ui/Fab';
import { EntryRow } from '@/features/entries/EntryRow';
import { NoSubjects } from '@/features/entries/NoSubjects';
import { useSemesterEntries } from '@/features/entries/repository';
import { groupUpcoming } from '@/features/entries/sections';
import { NoSemester } from '@/features/semesters/NoSemester';
import { useActiveSemester } from '@/features/semesters/repository';
import { useSubjects } from '@/features/subjects/repository';
import { todayKey } from '@/lib/day';
import { Spacing } from '@/theme';

type Filter = 'all' | 'high';

export default function UpcomingTab() {
  const router = useRouter();
  const semester = useActiveSemester();
  const subjects = useSubjects(semester?.id ?? null);
  const entries = useSemesterEntries(semester?.id ?? null);
  const [filter, setFilter] = useState<Filter>('all');
  const [today, setToday] = useState(todayKey);

  // Po powrocie do aplikacji następnego dnia „dziś” musi się przesunąć.
  useFocusEffect(useCallback(() => setToday(todayKey()), []));

  const sections = useMemo(
    () => groupUpcoming(filter === 'high' ? entries.filter((e) => e.priority === 'high') : entries, today),
    [entries, filter, today],
  );

  if (!semester) return <NoSemester />;
  if (subjects === undefined) return null;
  if (subjects.length === 0) return <NoSubjects />;

  return (
    <View style={styles.flex}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.filters}>
          <Chip label="Wszystkie" selected={filter === 'all'} onPress={() => setFilter('all')} />
          <Chip label="Wysoki priorytet" selected={filter === 'high'} onPress={() => setFilter('high')} />
        </View>

        {sections.length === 0 ? (
          <EmptyState
            icon="checkmark-done-outline"
            title={filter === 'high' ? 'Brak pilnych terminów' : 'Nic w planach'}
            description="Dodaj kolokwium, egzamin albo zadanie przyciskiem +."
          />
        ) : (
          sections.map((s) => (
            <View key={s.key} style={styles.section}>
              <AppText variant="label" color={s.key === 'overdue' ? 'danger' : 'textSecondary'}>
                {s.title} · {s.entries.length}
              </AppText>
              {s.entries.map((e) => (
                <EntryRow key={e.id} entry={e} today={today} />
              ))}
            </View>
          ))
        )}
      </ScrollView>
      <Fab label="Dodaj wpis" onPress={() => router.push('/entry/new')} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: Spacing.lg, gap: Spacing.xl, paddingBottom: 100 },
  filters: { flexDirection: 'row', gap: Spacing.sm },
  section: { gap: Spacing.sm },
});
