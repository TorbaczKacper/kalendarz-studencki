import { useState } from 'react';
import { Alert, StyleSheet } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { formatShortDay, toDayKey } from '@/lib/day';
import { Spacing } from '@/theme';

import { exportBackup, pickBackup, restoreBackup } from './backup';

function plural(n: number, one: string, few: string, many: string): string {
  if (n === 1) return `${n} ${one}`;
  const last = n % 10;
  const lastTwo = n % 100;
  return `${n} ${last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14) ? few : many}`;
}

export function BackupCard() {
  const [busy, setBusy] = useState(false);

  const run = async (task: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try {
      await task();
    } catch (e) {
      Alert.alert('Coś poszło nie tak', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const onExport = () =>
    run(async () => {
      await exportBackup();
    });

  const onImport = () =>
    run(async () => {
      const picked = await pickBackup();
      if (!picked) return;
      const { backup, summary } = picked;
      Alert.alert(
        'Przywrócić kopię?',
        `Kopia z ${formatShortDay(toDayKey(new Date(backup.exportedAt)))}: ` +
          `${plural(summary.semesters, 'semestr', 'semestry', 'semestrów')}, ` +
          `${plural(summary.subjects, 'przedmiot', 'przedmioty', 'przedmiotów')}, ` +
          `${plural(summary.entries, 'wpis', 'wpisy', 'wpisów')}.\n\n` +
          'Wszystkie obecne semestry, przedmioty, wpisy i ustawienia zostaną ZASTĄPIONE danymi z kopii.',
        [
          { text: 'Anuluj', style: 'cancel' },
          {
            text: 'Przywróć',
            style: 'destructive',
            onPress: () =>
              run(async () => {
                await restoreBackup(backup);
                Alert.alert('Gotowe', 'Dane zostały przywrócone z kopii zapasowej.');
              }),
          },
        ],
      );
    });

  return (
    <Card style={styles.card}>
      <AppText variant="caption" color="textSecondary">
        Dane są zapisane tylko na tym telefonie. Zrób kopię np. na Dysk Google – przyda się przy zmianie telefonu albo
        po odinstalowaniu aplikacji.
      </AppText>
      <Button title={busy ? 'Proszę czekać…' : 'Eksportuj kopię zapasową'} onPress={onExport} disabled={busy} />
      <Button title="Przywróć z kopii" variant="secondary" onPress={onImport} disabled={busy} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.md },
});
