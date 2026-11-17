import Ionicons from '@expo/vector-icons/Ionicons';
import Constants from 'expo-constants';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet } from 'react-native';

import { ActionSheet } from '@/components/ui/ActionSheet';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { PromptDialog } from '@/components/ui/PromptDialog';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import type { Semester } from '@/db/schema';
import { BackupCard } from '@/features/backup/BackupCard';
import { ReminderSettings } from '@/features/reminders/ReminderSettings';
import { createSemester, deleteSemester, renameSemester, useSemesters } from '@/features/semesters/repository';
import { useSettings } from '@/features/settings/store';
import { Spacing, useTheme } from '@/theme';
import type { ThemePreference } from '@/types/domain';

export default function SettingsTab() {
  const theme = useTheme();
  const themePref = useSettings((s) => s.theme);
  const activeId = useSettings((s) => s.activeSemesterId);
  const update = useSettings((s) => s.update);
  const semesters = useSemesters();
  const [menuFor, setMenuFor] = useState<Semester | null>(null);
  const [renaming, setRenaming] = useState<Semester | null>(null);
  const [adding, setAdding] = useState(false);

  const confirmDelete = (s: Semester) =>
    Alert.alert('Usunąć semestr?', `„${s.name}” zostanie usunięty razem ze wszystkimi przedmiotami i wpisami.`, [
      { text: 'Anuluj', style: 'cancel' },
      { text: 'Usuń', style: 'destructive', onPress: () => deleteSemester(s.id) },
    ]);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <AppText variant="label" color="textSecondary">
        Semestry
      </AppText>
      <Card style={styles.list}>
        {[...semesters].reverse().map((s, i) => {
          const active = s.id === activeId;
          return (
            <Pressable
              key={s.id}
              onPress={() => update('activeSemesterId', s.id)}
              onLongPress={() => setMenuFor(s)}
              style={({ pressed }) => [
                styles.row,
                i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border },
                pressed && { backgroundColor: theme.cardElevated },
              ]}>
              <Ionicons
                name={active ? 'radio-button-on' : 'radio-button-off'}
                size={22}
                color={active ? theme.primary : theme.textSecondary}
              />
              <AppText variant={active ? 'bodyBold' : 'body'} style={styles.flex} numberOfLines={1}>
                {s.name}
              </AppText>
              <Pressable accessibilityLabel={`Opcje: ${s.name}`} hitSlop={10} onPress={() => setMenuFor(s)}>
                <Ionicons name="ellipsis-horizontal" size={20} color={theme.textSecondary} />
              </Pressable>
            </Pressable>
          );
        })}
        <Pressable
          onPress={() => setAdding(true)}
          style={({ pressed }) => [
            styles.row,
            semesters.length > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border },
            pressed && { backgroundColor: theme.cardElevated },
          ]}>
          <Ionicons name="add" size={22} color={theme.primary} />
          <AppText variant="bodyBold" color="primary">
            Nowy semestr
          </AppText>
        </Pressable>
      </Card>
      <AppText variant="caption" color="textSecondary">
        Dotknij semestru, aby go wybrać. Przedmioty i terminy innych semestrów są ukryte, ale zostają zapisane.
      </AppText>

      <AppText variant="label" color="textSecondary" style={styles.section}>
        Powiadomienia
      </AppText>
      <ReminderSettings />

      <AppText variant="label" color="textSecondary" style={styles.section}>
        Kopia zapasowa
      </AppText>
      <BackupCard />

      <AppText variant="label" color="textSecondary" style={styles.section}>
        Wygląd
      </AppText>
      <SegmentedControl<ThemePreference>
        value={themePref}
        onChange={(v) => update('theme', v)}
        options={[
          { value: 'system', label: 'System' },
          { value: 'light', label: 'Jasny' },
          { value: 'dark', label: 'Ciemny' },
        ]}
      />

      <AppText variant="caption" color="textSecondary" style={styles.version}>
        Kalendarz Studencki {Constants.expoConfig?.version ?? ''}
      </AppText>

      <ActionSheet
        visible={menuFor != null}
        title={menuFor?.name}
        onClose={() => setMenuFor(null)}
        options={
          menuFor
            ? [
                { label: 'Zmień nazwę', onPress: () => setRenaming(menuFor) },
                { label: 'Usuń semestr', destructive: true, onPress: () => confirmDelete(menuFor) },
              ]
            : []
        }
      />
      <PromptDialog
        visible={renaming != null}
        title="Nazwa semestru"
        initialValue={renaming?.name}
        onClose={() => setRenaming(null)}
        onConfirm={(name) => renaming && renameSemester(renaming.id, name)}
      />
      <PromptDialog
        visible={adding}
        title="Nowy semestr"
        placeholder="np. Semestr 3 – zima 2026/27"
        confirmLabel="Dodaj"
        onClose={() => setAdding(false)}
        onConfirm={(name) => createSemester(name)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg, gap: Spacing.sm },
  list: { padding: 0, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md + 2,
  },
  flex: { flex: 1 },
  section: { marginTop: Spacing.xl },
  version: { textAlign: 'center', marginTop: Spacing.xxl },
});
