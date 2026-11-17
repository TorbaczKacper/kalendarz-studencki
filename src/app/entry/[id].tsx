import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { EmptyState } from '@/components/ui/EmptyState';
import type { Entry } from '@/db/schema';
import { EntryForm } from '@/features/entries/EntryForm';
import { deleteEntry, getEntry, updateEntry } from '@/features/entries/repository';
import { useActiveSemester } from '@/features/semesters/repository';
import { useSubjects } from '@/features/subjects/repository';
import { Spacing } from '@/theme';

export default function EditEntryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const semester = useActiveSemester();
  const subjects = useSubjects(semester?.id ?? null);
  const [entry, setEntry] = useState<Entry | null | undefined>(undefined);

  useEffect(() => {
    getEntry(id).then(setEntry);
  }, [id]);

  if (entry === undefined || subjects === undefined) return null;
  if (entry === null) return <EmptyState icon="alert-circle-outline" title="Ten wpis już nie istnieje" />;

  const remove = () =>
    Alert.alert('Usunąć wpis?', 'Tej operacji nie można cofnąć.', [
      { text: 'Anuluj', style: 'cancel' },
      {
        text: 'Usuń',
        style: 'destructive',
        onPress: async () => {
          await deleteEntry(id);
          router.back();
        },
      },
    ]);

  return (
    <EntryForm
      isNew={false}
      subjects={subjects}
      submitLabel="Zapisz"
      initial={{
        subjectId: entry.subjectId,
        moduleId: entry.moduleId,
        type: entry.type,
        title: entry.title,
        date: entry.date,
        time: entry.time,
        priority: entry.priority,
        note: entry.note,
        done: entry.done,
        reminders: entry.reminders,
        grade: entry.grade,
        weight: entry.weight,
      }}
      onSubmit={async (input) => {
        await updateEntry(id, input);
        router.back();
      }}
      footer={
        <Pressable onPress={remove} hitSlop={8} style={styles.delete}>
          <AppText variant="bodyBold" color="danger">
            Usuń wpis
          </AppText>
        </Pressable>
      }
    />
  );
}

const styles = StyleSheet.create({
  delete: { alignSelf: 'center', paddingVertical: Spacing.sm },
});
