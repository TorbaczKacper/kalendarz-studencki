import { useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, Pressable, StyleSheet } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import {
  countEntriesInModules,
  deleteSubject,
  updateSubject,
  useSubject,
  type SubjectInput,
} from '@/features/subjects/repository';
import { SubjectForm } from '@/features/subjects/SubjectForm';
import { Spacing } from '@/theme';
import { MODULE_LABELS } from '@/types/domain';

function confirm(title: string, message: string, action: string): Promise<boolean> {
  return new Promise((resolve) =>
    Alert.alert(
      title,
      message,
      [
        { text: 'Anuluj', style: 'cancel', onPress: () => resolve(false) },
        { text: action, style: 'destructive', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    ),
  );
}

export default function EditSubjectScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const subject = useSubject(id);

  if (!subject) return null;

  const save = async (input: SubjectInput) => {
    const removed = subject.modules.map((m) => m.kind).filter((k) => !input.modules.includes(k));
    const lost = await countEntriesInModules(id, removed);
    if (lost > 0) {
      const names = removed.map((k) => MODULE_LABELS[k]).join(', ');
      const ok = await confirm(
        'Usunąć moduły?',
        `Odznaczone moduły (${names}) mają ${lost} ${lost === 1 ? 'wpis' : 'wpisów'}. Zostaną usunięte.`,
        'Usuń',
      );
      if (!ok) return;
    }
    await updateSubject(id, input);
    router.back();
  };

  const remove = async () => {
    const ok = await confirm(
      'Usunąć przedmiot?',
      `„${subject.name}” zostanie usunięty razem ze wszystkimi wpisami.`,
      'Usuń',
    );
    if (!ok) return;
    await deleteSubject(id);
    router.dismissTo('/subjects');
  };

  return (
    <SubjectForm
      initial={{ name: subject.name, color: subject.color, modules: subject.modules.map((m) => m.kind) }}
      submitLabel="Zapisz"
      onSubmit={save}
      footer={
        <Pressable onPress={remove} hitSlop={8} style={styles.delete}>
          <AppText variant="bodyBold" color="danger">
            Usuń przedmiot
          </AppText>
        </Pressable>
      }
    />
  );
}

const styles = StyleSheet.create({
  delete: { alignSelf: 'center', paddingVertical: Spacing.sm },
});
