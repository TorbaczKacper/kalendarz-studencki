import Ionicons from '@expo/vector-icons/Ionicons';
import { Link, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActionSheet } from '@/components/ui/ActionSheet';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { type SubjectModule } from '@/db/schema';
import { EntryRow } from '@/features/entries/EntryRow';
import { useSubjectEntries, type EntryWithSubject } from '@/features/entries/repository';
import { setModuleFinalGrade, setModuleStatus, useSubject } from '@/features/subjects/repository';
import { todayKey } from '@/lib/day';
import { formatAverage, formatGrade, GRADES, gradesWord, weightedAverage } from '@/lib/grades';
import { Radius, Spacing, useTheme, type ThemeColors } from '@/theme';
import { MODULE_LABELS, MODULE_STATUSES, MODULE_STATUS_LABELS, type ModuleStatus } from '@/types/domain';

const STATUS_COLOR: Record<ModuleStatus, keyof ThemeColors> = {
  w_trakcie: 'textSecondary',
  zaliczony: 'success',
  niezaliczony: 'danger',
};

export default function SubjectScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const subject = useSubject(id);
  const entries = useSubjectEntries(id);
  const [today] = useState(todayKey);

  if (subject === undefined) return null;
  if (subject === null) {
    return <EmptyState icon="alert-circle-outline" title="Nie ma takiego przedmiotu" />;
  }

  const general = entries.filter((e) => e.moduleId == null);

  return (
    <>
      <Stack.Screen
        options={{
          title: subject.name,
          headerRight: () => (
            <Link href={`/subject/${id}/edit`} asChild>
              <Pressable accessibilityLabel="Edytuj przedmiot" hitSlop={8}>
                <Ionicons name="create-outline" size={24} color={theme.primary} />
              </Pressable>
            </Link>
          ),
        }}
      />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.xxl }]}>
        <View style={[styles.colorStrip, { backgroundColor: subject.color }]} />
        {subject.modules.map((m) => (
          <ModuleSection
            key={m.id}
            module={m}
            subjectId={id}
            entries={entries.filter((e) => e.moduleId === m.id)}
            today={today}
          />
        ))}
        {general.length > 0 ? (
          <View style={styles.section}>
            <AppText variant="label" color="textSecondary">
              Ogólne
            </AppText>
            {general.map((e) => (
              <EntryRow key={e.id} entry={e} today={today} showSubject={false} />
            ))}
          </View>
        ) : null}
      </ScrollView>
    </>
  );
}

/** Najbliższa ocena w skali (przy remisie wyższa), np. 4,25 → 4,5; poniżej 3 → 2. */
function roundToScale(avg: number): number {
  if (avg < 2.75) return 2;
  return GRADES.reduce((best, g) => (Math.abs(g - avg) <= Math.abs(best - avg) ? g : best), GRADES[0]);
}

function ModuleSection({
  module,
  subjectId,
  entries,
  today,
}: {
  module: SubjectModule;
  subjectId: string;
  entries: EntryWithSubject[];
  today: string;
}) {
  const theme = useTheme();
  const router = useRouter();
  const [statusOpen, setStatusOpen] = useState(false);
  const [gradeOpen, setGradeOpen] = useState(false);
  const statusColor = theme[STATUS_COLOR[module.status]];
  const open = entries.filter((e) => !e.done).length;
  const graded = entries.filter((e) => e.grade != null).length;
  const average = weightedAverage(entries);

  return (
    <View style={styles.section}>
      <Card style={styles.moduleCard}>
        <View style={styles.moduleTop}>
          <View style={styles.flex}>
            <AppText variant="heading">{MODULE_LABELS[module.kind]}</AppText>
            <AppText variant="caption" color="textSecondary">
              {entries.length === 0
                ? 'Brak wpisów'
                : open === 0
                  ? `Wszystko zrobione (${entries.length})`
                  : `Do zrobienia: ${open} z ${entries.length}`}
            </AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Status: ${MODULE_STATUS_LABELS[module.status]}`}
            onPress={() => setStatusOpen(true)}
            style={[styles.status, { borderColor: statusColor }]}>
            <AppText variant="caption" style={{ color: statusColor, fontWeight: '600' }}>
              {MODULE_STATUS_LABELS[module.status]}
            </AppText>
          </Pressable>
          <Pressable
            accessibilityLabel={`Dodaj wpis: ${MODULE_LABELS[module.kind]}`}
            hitSlop={8}
            onPress={() =>
              router.push({
                pathname: '/entry/new',
                params: { subjectId, moduleId: module.id },
              })
            }>
            <Ionicons name="add-circle" size={30} color={theme.primary} />
          </Pressable>
        </View>
        <View style={[styles.gradesRow, { borderTopColor: theme.border }]}>
          <AppText variant="caption" color="textSecondary" style={styles.flex}>
            {average == null ? 'Brak ocen' : `Średnia: ${formatAverage(average)} (${graded} ${gradesWord(graded)})`}
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ocena końcowa"
            hitSlop={8}
            onPress={() => setGradeOpen(true)}
            style={styles.finalGrade}>
            <AppText variant="caption" color="textSecondary">
              Ocena końcowa:
            </AppText>
            <AppText variant="bodyBold" color={module.finalGrade == null ? 'primary' : 'text'}>
              {module.finalGrade == null ? 'ustaw' : formatGrade(module.finalGrade)}
            </AppText>
          </Pressable>
        </View>
      </Card>
      {entries.map((e) => (
        <EntryRow key={e.id} entry={e} today={today} showSubject={false} />
      ))}
      <ActionSheet
        visible={gradeOpen}
        title={`Ocena końcowa: ${MODULE_LABELS[module.kind]}`}
        onClose={() => setGradeOpen(false)}
        options={[
          ...(average != null
            ? [
                {
                  label: `Jak średnia (${formatGrade(roundToScale(average))})`,
                  description: `Średnia ${formatAverage(average)} zaokrąglona do skali ocen`,
                  onPress: () => setModuleFinalGrade(module.id, roundToScale(average)),
                },
              ]
            : []),
          ...GRADES.map((g) => ({
            label: formatGrade(g),
            selected: module.finalGrade === g,
            onPress: () => setModuleFinalGrade(module.id, g),
          })),
          {
            label: 'Brak oceny końcowej',
            destructive: true,
            onPress: () => setModuleFinalGrade(module.id, null),
          },
        ]}
      />
      <ActionSheet
        visible={statusOpen}
        title={`Status: ${MODULE_LABELS[module.kind]}`}
        onClose={() => setStatusOpen(false)}
        options={MODULE_STATUSES.map((s) => ({
          label: MODULE_STATUS_LABELS[s],
          selected: s === module.status,
          onPress: () => setModuleStatus(module.id, s),
        }))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg, gap: Spacing.xl },
  colorStrip: { height: 6, borderRadius: Radius.pill },
  section: { gap: Spacing.sm },
  moduleCard: { gap: Spacing.md },
  moduleTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  gradesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: Spacing.md,
  },
  finalGrade: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  flex: { flex: 1, gap: 2 },
  status: {
    borderWidth: 1.5,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
});
