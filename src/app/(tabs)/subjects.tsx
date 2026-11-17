import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Fab } from '@/components/ui/Fab';
import { NoSubjects } from '@/features/entries/NoSubjects';
import { useSemesterEntries } from '@/features/entries/repository';
import { NoSemester } from '@/features/semesters/NoSemester';
import { useActiveSemester } from '@/features/semesters/repository';
import { useSubjects } from '@/features/subjects/repository';
import { formatAverage, formatGrade } from '@/lib/grades';
import { Radius, Spacing, useTheme, type ThemeColors } from '@/theme';
import { MODULE_LABELS, type ModuleStatus } from '@/types/domain';

const STATUS_COLOR: Record<ModuleStatus, keyof ThemeColors> = {
  w_trakcie: 'textSecondary',
  zaliczony: 'success',
  niezaliczony: 'danger',
};
const STATUS_MARK: Record<ModuleStatus, string> = { w_trakcie: '', zaliczony: ' ✓', niezaliczony: ' ✗' };

export default function SubjectsTab() {
  const theme = useTheme();
  const router = useRouter();
  const semester = useActiveSemester();
  const subjects = useSubjects(semester?.id ?? null);
  const entries = useSemesterEntries(semester?.id ?? null);

  const openCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of entries) if (!e.done) counts.set(e.subjectId, (counts.get(e.subjectId) ?? 0) + 1);
    return counts;
  }, [entries]);

  const finalGrades = useMemo(
    () => (subjects ?? []).flatMap((s) => s.modules.flatMap((m) => (m.finalGrade == null ? [] : [m.finalGrade]))),
    [subjects],
  );
  const semesterAverage = finalGrades.length > 0 ? finalGrades.reduce((a, b) => a + b, 0) / finalGrades.length : null;

  if (!semester) return <NoSemester />;
  if (subjects === undefined) return null;

  return (
    <View style={styles.flex}>
      {subjects.length === 0 ? (
        <NoSubjects />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {semesterAverage != null ? (
            <Card style={styles.average}>
              <AppText variant="label" color="textSecondary">
                Średnia semestru
              </AppText>
              <AppText variant="title" color="primary">
                {formatAverage(semesterAverage)}
              </AppText>
              <AppText variant="caption" color="textSecondary">
                z ocen końcowych modułów ({finalGrades.length})
              </AppText>
            </Card>
          ) : null}
          {subjects.map((s) => {
            const open = openCounts.get(s.id) ?? 0;
            return (
              <Pressable key={s.id} onPress={() => router.push(`/subject/${s.id}`)}>
                {({ pressed }) => (
                  <Card style={[styles.card, pressed && styles.pressed]}>
                    <View style={[styles.dot, { backgroundColor: s.color }]} />
                    <View style={styles.flex}>
                      <AppText variant="bodyBold" numberOfLines={1}>
                        {s.name}
                      </AppText>
                      <View style={styles.modules}>
                        {s.modules.map((m) => (
                          <View key={m.id} style={[styles.module, { backgroundColor: theme.cardElevated }]}>
                            <AppText variant="caption" color={STATUS_COLOR[m.status]}>
                              {MODULE_LABELS[m.kind]}
                              {m.finalGrade != null ? ` ${formatGrade(m.finalGrade)}` : ''}
                              {STATUS_MARK[m.status]}
                            </AppText>
                          </View>
                        ))}
                      </View>
                    </View>
                    <AppText variant="caption" color="textSecondary">
                      {open > 0 ? `${open} do zrobienia` : ''}
                    </AppText>
                  </Card>
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      )}
      <Fab label="Dodaj przedmiot" onPress={() => router.push('/subject/new')} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: Spacing.lg, gap: Spacing.sm, paddingBottom: 100 },
  card: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  average: { alignItems: 'center', gap: 2, marginBottom: Spacing.sm },
  pressed: { opacity: 0.8 },
  dot: { width: 14, height: 14, borderRadius: Radius.pill },
  modules: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs, marginTop: Spacing.xs },
  module: { borderRadius: Radius.sm, paddingHorizontal: Spacing.sm, paddingVertical: 2 },
});
