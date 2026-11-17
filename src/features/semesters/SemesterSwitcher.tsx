import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { ActionSheet } from '@/components/ui/ActionSheet';
import { AppText } from '@/components/ui/AppText';
import { PromptDialog } from '@/components/ui/PromptDialog';
import { useSettings } from '@/features/settings/store';
import { Spacing, useTheme } from '@/theme';

import { createSemester, useActiveSemester, useSemesters } from './repository';

/** Tytuł w nagłówku: nazwa aktywnego semestru; dotknięcie pozwala przełączyć lub dodać semestr. */
export function SemesterSwitcher({ fallback }: { fallback: string }) {
  const theme = useTheme();
  const list = useSemesters();
  const active = useActiveSemester();
  const update = useSettings((s) => s.update);
  const [menuOpen, setMenuOpen] = useState(false);
  const [adding, setAdding] = useState(false);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Zmień semestr"
        onPress={() => setMenuOpen(true)}
        hitSlop={8}
        style={styles.row}>
        <AppText variant="heading" numberOfLines={1} style={styles.title}>
          {active?.name ?? fallback}
        </AppText>
        <Ionicons name="chevron-down" size={18} color={theme.textSecondary} />
      </Pressable>
      <ActionSheet
        visible={menuOpen}
        title="Semestr"
        onClose={() => setMenuOpen(false)}
        options={[
          ...[...list].reverse().map((s) => ({
            label: s.name,
            selected: s.id === active?.id,
            onPress: () => update('activeSemesterId', s.id),
          })),
          { label: '+ Nowy semestr', onPress: () => setAdding(true) },
        ]}
      />
      <PromptDialog
        visible={adding}
        title="Nowy semestr"
        placeholder="np. Semestr 3 – zima 2026/27"
        confirmLabel="Dodaj"
        onClose={() => setAdding(false)}
        onConfirm={(name) => createSemester(name)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, maxWidth: 260 },
  title: { flexShrink: 1 },
});
