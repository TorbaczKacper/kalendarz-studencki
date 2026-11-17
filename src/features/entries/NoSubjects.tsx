import { useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Spacing } from '@/theme';

/** Wpis musi należeć do przedmiotu – zachęta do dodania pierwszego. */
export function NoSubjects({ replace = false }: { replace?: boolean }) {
  const router = useRouter();
  return (
    <EmptyState
      icon="book-outline"
      title="Brak przedmiotów"
      description="Dodaj przedmiot i zaznacz jego moduły – potem przypiszesz do nich terminy.">
      <Button
        title="Dodaj przedmiot"
        style={styles.button}
        onPress={() => (replace ? router.replace('/subject/new') : router.push('/subject/new'))}
      />
    </EmptyState>
  );
}

const styles = StyleSheet.create({
  button: { marginTop: Spacing.md, alignSelf: 'stretch' },
});
