import Ionicons from '@expo/vector-icons/Ionicons';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useEffect, type ComponentProps } from 'react';
import type { ColorValue } from 'react-native';

import { SemesterSwitcher } from '@/features/semesters/SemesterSwitcher';

type IconName = ComponentProps<typeof Ionicons>['name'];
type TabIconProps = { name: IconName; color: ColorValue | null; size: number };

function TabIcon({ name, color, size }: TabIconProps) {
  // Pasek zakładek zawsze przekazuje kolor jako string (tabBarActiveTintColor itp.).
  return <Ionicons name={name} color={color as string} size={size} />;
}

/** Dotknięcie przypomnienia otwiera jego wpis (także gdy aplikacja była zamknięta). */
function useOpenEntryFromNotification() {
  const router = useRouter();
  const response = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const entryId = response.notification.request.content.data?.entryId;
    if (typeof entryId === 'string') {
      router.push(`/entry/${entryId}`);
      Notifications.clearLastNotificationResponse();
    }
  }, [response, router]);
}

export default function TabsLayout() {
  useOpenEntryFromNotification();
  return (
    <Tabs screenOptions={{ headerTitleAlign: 'left' }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Nadchodzące',
          headerTitle: () => <SemesterSwitcher fallback="Nadchodzące" />,
          tabBarIcon: (p) => <TabIcon name="today" {...p} />,
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: 'Kalendarz',
          headerTitle: () => <SemesterSwitcher fallback="Kalendarz" />,
          tabBarIcon: (p) => <TabIcon name="calendar" {...p} />,
        }}
      />
      <Tabs.Screen
        name="subjects"
        options={{
          title: 'Przedmioty',
          headerTitle: () => <SemesterSwitcher fallback="Przedmioty" />,
          tabBarIcon: (p) => <TabIcon name="book" {...p} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{ title: 'Ustawienia', tabBarIcon: (p) => <TabIcon name="settings" {...p} /> }}
      />
    </Tabs>
  );
}
