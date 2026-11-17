import { useLocalSearchParams, useRouter } from 'expo-router';

import { EntryForm } from '@/features/entries/EntryForm';
import { NoSubjects } from '@/features/entries/NoSubjects';
import { createEntry } from '@/features/entries/repository';
import { useActiveSemester } from '@/features/semesters/repository';
import { useSubjects } from '@/features/subjects/repository';
import { todayKey } from '@/lib/day';
import { DEFAULT_REMINDERS, defaultPriority, type EntryType, type ModuleKind } from '@/types/domain';

/** Typ podpowiadany przy dodawaniu z karty modułu. */
const TYPE_FOR_MODULE: Record<ModuleKind, EntryType> = {
  wyklad: 'egzamin',
  cwiczenia: 'kolokwium',
  laby: 'kolokwium',
  projekt: 'oddanie',
};

/** Parametry (opcjonalne): `subjectId`, `moduleId`, `date` ("RRRR-MM-DD"). */
export default function NewEntryScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ subjectId?: string; moduleId?: string; date?: string }>();
  const semester = useActiveSemester();
  const subjects = useSubjects(semester?.id ?? null);

  if (subjects === undefined) return null;
  if (subjects.length === 0) return <NoSubjects replace />;

  const subject = subjects.find((s) => s.id === params.subjectId) ?? subjects[0];
  const module = subject.modules.find((m) => m.id === params.moduleId);
  const type: EntryType = module ? TYPE_FOR_MODULE[module.kind] : 'zadanie';

  return (
    <EntryForm
      isNew
      subjects={subjects}
      submitLabel="Dodaj"
      initial={{
        subjectId: subject.id,
        moduleId: module?.id ?? null,
        type,
        title: '',
        date: params.date ?? todayKey(),
        time: null,
        priority: defaultPriority(type),
        note: '',
        done: false,
        reminders: DEFAULT_REMINDERS[type],
        grade: null,
        weight: 1,
      }}
      onSubmit={async (input) => {
        await createEntry(input);
        router.back();
      }}
    />
  );
}
