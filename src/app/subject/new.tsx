import { useRouter } from 'expo-router';

import { useActiveSemester } from '@/features/semesters/repository';
import { createSubject } from '@/features/subjects/repository';
import { SubjectForm } from '@/features/subjects/SubjectForm';
import { SUBJECT_COLORS } from '@/types/domain';

export default function NewSubjectScreen() {
  const router = useRouter();
  const semester = useActiveSemester();

  return (
    <SubjectForm
      initial={{ name: '', color: SUBJECT_COLORS[6], modules: ['wyklad'] }}
      submitLabel="Dodaj przedmiot"
      onSubmit={async (input) => {
        if (!semester) return;
        const id = await createSubject(semester.id, input);
        router.replace(`/subject/${id}`);
      }}
    />
  );
}
