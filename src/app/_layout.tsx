import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AppText } from '@/components/ui/AppText';
import { db } from '@/db/client';
import migrations from '@/db/migrations/migrations';
import { initReminders } from '@/features/reminders/scheduler';
import { ensureActiveSemester } from '@/features/semesters/repository';
import { useSettings } from '@/features/settings/store';
import { Colors, Spacing, useResolvedScheme } from '@/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { success, error: migrationError } = useMigrations(db, migrations);
  const [initError, setInitError] = useState<Error | null>(null);
  const [initialized, setInitialized] = useState(false);
  const loadSettings = useSettings((s) => s.load);

  useEffect(() => {
    if (!success) return;
    loadSettings()
      .then(ensureActiveSemester)
      .then(() => {
        setInitialized(true);
        // Błąd przypomnień nie może blokować aplikacji.
        try {
          initReminders();
        } catch (e) {
          console.warn('[Przypomnienia] start nie powiódł się', e);
        }
      })
      .catch((e: unknown) => setInitError(e instanceof Error ? e : new Error(String(e))));
  }, [success, loadSettings]);

  const error = migrationError ?? initError;
  const ready = initialized || error != null;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (error) {
    return (
      <View style={styles.error}>
        <AppText variant="heading">Nie udało się uruchomić bazy danych</AppText>
        <AppText color="textSecondary">{error.message}</AppText>
      </View>
    );
  }
  if (!ready) return null;

  return <AppNavigator />;
}

function AppNavigator() {
  const scheme = useResolvedScheme();
  const navTheme = useMemo(() => {
    const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
    const c = Colors[scheme];
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: c.primary,
        background: c.background,
        card: c.card,
        text: c.text,
        border: c.border,
      },
    };
  }, [scheme]);

  return (
    <GestureHandlerRootView style={styles.flex}>
      <ThemeProvider value={navTheme}>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="subject/new" options={{ title: 'Nowy przedmiot', presentation: 'modal' }} />
          <Stack.Screen name="subject/[id]/index" options={{ title: '' }} />
          <Stack.Screen name="subject/[id]/edit" options={{ title: 'Edytuj przedmiot', presentation: 'modal' }} />
          <Stack.Screen name="entry/new" options={{ title: 'Nowy wpis', presentation: 'modal' }} />
          <Stack.Screen name="entry/[id]" options={{ title: 'Edytuj wpis', presentation: 'modal' }} />
        </Stack>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  error: { flex: 1, justifyContent: 'center', padding: Spacing.xl, gap: Spacing.sm },
});
