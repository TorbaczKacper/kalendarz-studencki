import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PromptDialog } from '@/components/ui/PromptDialog';
import { Spacing } from '@/theme';

import { createSemester } from './repository';

/** Ekran powitalny, gdy nie ma jeszcze żadnego semestru. */
export function NoSemester() {
  const [adding, setAdding] = useState(false);
  return (
    <View style={styles.container}>
      <EmptyState
        icon="school-outline"
        title="Zacznij od semestru"
        description="Przedmioty i terminy są grupowane w semestry, żeby po sesji zacząć od czystej karty.">
        <Button title="Dodaj semestr" onPress={() => setAdding(true)} style={styles.button} />
      </EmptyState>
      <PromptDialog
        visible={adding}
        title="Nowy semestr"
        placeholder="np. Semestr 3 – zima 2026/27"
        confirmLabel="Dodaj"
        onClose={() => setAdding(false)}
        onConfirm={(name) => createSemester(name)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center' },
  button: { marginTop: Spacing.md, alignSelf: 'stretch' },
});
