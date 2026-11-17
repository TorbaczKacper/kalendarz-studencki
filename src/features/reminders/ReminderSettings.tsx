import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Switch, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { pickTime } from '@/components/ui/pickers';
import { useSettings } from '@/features/settings/store';
import { Spacing, useTheme } from '@/theme';

import {
  countScheduled,
  getReminderPermission,
  requestReminderPermission,
  requestResync,
  sendTestReminder,
  type ReminderPermission,
} from './scheduler';

export function ReminderSettings() {
  const theme = useTheme();
  const enabled = useSettings((s) => s.remindersEnabled);
  const time = useSettings((s) => s.reminderTime);
  const update = useSettings((s) => s.update);
  const [permission, setPermission] = useState<ReminderPermission | null>(null);
  const [scheduled, setScheduled] = useState<number | null>(null);

  const refresh = useCallback(() => {
    getReminderPermission().then(setPermission).catch(() => setPermission(null));
    countScheduled().then(setScheduled).catch(() => setScheduled(null));
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
      // Liczba zaplanowanych zmienia się chwilę po zmianach (przeplanowanie jest opóźnione).
      const t = setTimeout(refresh, 1500);
      return () => clearTimeout(t);
    }, [refresh]),
  );

  const allow = async () => {
    const granted = await requestReminderPermission();
    if (granted) requestResync();
    else
      Alert.alert(
        'Powiadomienia zablokowane',
        'Włącz powiadomienia dla aplikacji w ustawieniach telefonu.',
        [
          { text: 'Anuluj', style: 'cancel' },
          { text: 'Otwórz ustawienia', onPress: () => Linking.openSettings() },
        ],
      );
    refresh();
    setTimeout(refresh, 1500);
  };

  const test = async () => {
    const ok = await sendTestReminder();
    if (ok) Alert.alert('Wysłano', 'Powiadomienie przyjdzie za ok. 5 sekund. Możesz zablokować telefon.');
    else allow();
  };

  const border = { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border };

  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <Ionicons name="notifications-outline" size={22} color={theme.text} />
        <AppText variant="bodyBold" style={styles.flex}>
          Przypomnienia
        </AppText>
        <Switch value={enabled} onValueChange={(v) => update('remindersEnabled', v)} />
      </View>

      {enabled ? (
        <>
          <Pressable
            onPress={() => pickTime(time, (t) => update('reminderTime', t))}
            style={({ pressed }) => [styles.row, border, pressed && { backgroundColor: theme.cardElevated }]}>
            <Ionicons name="time-outline" size={22} color={theme.text} />
            <View style={styles.flex}>
              <AppText>Godzina przypomnień</AppText>
              <AppText variant="caption" color="textSecondary">
                Dla „X dni przed” i „w dniu terminu”
              </AppText>
            </View>
            <AppText variant="bodyBold" color="primary">
              {time}
            </AppText>
          </Pressable>

          {permission && permission !== 'granted' ? (
            <Pressable
              onPress={permission === 'denied' ? () => Linking.openSettings() : allow}
              style={({ pressed }) => [styles.row, border, pressed && { backgroundColor: theme.cardElevated }]}>
              <Ionicons name="warning-outline" size={22} color={theme.warning} />
              <View style={styles.flex}>
                <AppText>
                  {permission === 'denied' ? 'Powiadomienia są zablokowane' : 'Brak zgody na powiadomienia'}
                </AppText>
                <AppText variant="caption" color="primary">
                  {permission === 'denied' ? 'Otwórz ustawienia telefonu' : 'Zezwól na powiadomienia'}
                </AppText>
              </View>
            </Pressable>
          ) : null}

          <Pressable
            onPress={test}
            style={({ pressed }) => [styles.row, border, pressed && { backgroundColor: theme.cardElevated }]}>
            <Ionicons name="paper-plane-outline" size={22} color={theme.text} />
            <View style={styles.flex}>
              <AppText>Wyślij testowe przypomnienie</AppText>
              {scheduled != null ? (
                <AppText variant="caption" color="textSecondary">
                  Zaplanowane przypomnienia: {scheduled}
                </AppText>
              ) : null}
            </View>
          </Pressable>
        </>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: 0, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  flex: { flex: 1 },
});
