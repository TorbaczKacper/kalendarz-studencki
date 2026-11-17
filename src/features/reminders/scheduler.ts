import { and, eq, gte } from 'drizzle-orm';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { addDatabaseChangeListener } from 'expo-sqlite';
import { AppState } from 'react-native';

import { db } from '@/db/client';
import { entries, subjectModules, subjects } from '@/db/schema';
import { useSettings } from '@/features/settings/store';
import { todayKey } from '@/lib/day';

import { planReminders, type PlannedReminder } from './plan';

const CHANNEL_ID = 'przypomnienia';
/** Android ogranicza liczbę alarmów aplikacji – planujemy tylko najbliższe. */
const MAX_SCHEDULED = 200;
const WATCHED_TABLES = ['entries', 'subjects', 'subject_modules', 'semesters'];

let initialized = false;
/** Czy udało się utworzyć własny kanał (w Expo Go tworzenie kanału rzuca NullPointerException). */
let channelReady: boolean | null = null;
/** O zgodę pytamy najwyżej raz na uruchomienie aplikacji. */
let askedThisSession = false;

/**
 * Przypomnienia są zawsze odtwarzane od zera z bazy: po każdej zmianie wpisów, przedmiotów
 * lub ustawień kasujemy zaplanowane powiadomienia i planujemy aktualne. Proste i odporne na
 * rozjazdy (np. po usunięciu przedmiotu razem z wpisami).
 */
export function initReminders() {
  if (initialized) return;
  initialized = true;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });

  addDatabaseChangeListener(({ tableName }) => {
    if (WATCHED_TABLES.includes(tableName)) requestResync();
  });
  useSettings.subscribe((s, prev) => {
    if (s.remindersEnabled !== prev.remindersEnabled || s.reminderTime !== prev.reminderTime) requestResync();
  });
  // Powrót do aplikacji: mogła się zmienić data albo zgoda w ustawieniach systemu.
  AppState.addEventListener('change', (state) => {
    if (state === 'active') requestResync();
  });
  requestResync();
}

let timer: ReturnType<typeof setTimeout> | null = null;

/** Wiele zmian pod rząd (np. usunięcie przedmiotu) = jedno przeplanowanie. */
export function requestResync() {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    resync().catch((e: unknown) => logError('planowanie przypomnień', e));
  }, 600);
}

async function createChannel() {
  if (channelReady != null) return;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Przypomnienia o terminach',
      importance: AndroidImportance.HIGH,
      enableVibrate: true,
    });
    channelReady = true;
  } catch (e) {
    channelReady = false;
    logError('tworzenie kanału (używam domyślnego)', e);
  }
}

export type ReminderPermission = 'granted' | 'denied' | 'undetermined';

export async function getReminderPermission(): Promise<ReminderPermission> {
  const p = await Notifications.getPermissionsAsync();
  return p.granted ? 'granted' : p.canAskAgain ? 'undetermined' : 'denied';
}

/** Prosi o zgodę na powiadomienia (na Androidzie 13+ okno pojawia się dopiero po utworzeniu kanału). */
export async function requestReminderPermission(): Promise<boolean> {
  await createChannel();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const result = await Notifications.requestPermissionsAsync();
  return result.granted;
}

async function loadPlan(): Promise<PlannedReminder[]> {
  const { reminderTime } = useSettings.getState();
  const rows = await db
    .select({
      id: entries.id,
      type: entries.type,
      title: entries.title,
      date: entries.date,
      time: entries.time,
      reminders: entries.reminders,
      subjectName: subjects.name,
      moduleKind: subjectModules.kind,
    })
    .from(entries)
    .innerJoin(subjects, eq(entries.subjectId, subjects.id))
    .leftJoin(subjectModules, eq(entries.moduleId, subjectModules.id))
    .where(and(eq(entries.done, false), gte(entries.date, todayKey())));

  const now = Date.now();
  return rows
    .flatMap((r) => planReminders({ ...r, moduleKind: r.moduleKind ?? null }, reminderTime, now))
    .sort((a, b) => a.at - b.at)
    .slice(0, MAX_SCHEDULED);
}

/** Kasuje przypomnienia o wpisach (identyfikator "idWpisu:klucz"); np. testowe zostaje. */
async function cancelEntryReminders() {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const n of scheduled) {
    if (n.identifier.includes(':')) await Notifications.cancelScheduledNotificationAsync(n.identifier);
  }
}

/** Numer ostatniego przeplanowania – starsze, wolniejsze wywołania nie nadpisują nowszych. */
let generation = 0;

async function resync() {
  const mine = ++generation;
  const { remindersEnabled } = useSettings.getState();
  const plan = remindersEnabled ? await loadPlan() : [];

  if (plan.length > 0) {
    await createChannel();
    const permission = await Notifications.getPermissionsAsync();
    let granted = permission.granted;
    if (!granted && permission.canAskAgain && !askedThisSession) {
      askedThisSession = true;
      granted = (await Notifications.requestPermissionsAsync()).granted;
    }
    if (!granted) {
      await cancelEntryReminders();
      return;
    }
  }
  if (mine !== generation) return;

  await cancelEntryReminders();
  for (const r of plan) {
    if (mine !== generation) return; // w międzyczasie przyszła nowsza zmiana
    await Notifications.scheduleNotificationAsync({
      identifier: r.id,
      content: { title: r.title, body: r.body, sound: true, data: { entryId: r.entryId } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: r.at,
        ...(channelReady ? { channelId: CHANNEL_ID } : {}),
      },
    });
  }
}

/** Ile przypomnień o wpisach jest teraz zaplanowanych w systemie. */
export async function countScheduled(): Promise<number> {
  return (await Notifications.getAllScheduledNotificationsAsync()).filter((n) => n.identifier.includes(':')).length;
}

/** Testowe powiadomienie za 5 sekund (można zablokować telefon, żeby sprawdzić). */
export async function sendTestReminder(): Promise<boolean> {
  if (!(await requestReminderPermission())) return false;
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Test przypomnienia', body: 'Tak będą wyglądać przypomnienia o terminach 📚', sound: true },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: Date.now() + 5000,
      ...(channelReady ? { channelId: CHANNEL_ID } : {}),
    },
  });
  return true;
}

function logError(step: string, e: unknown) {
  const err = e as { code?: string; message?: string };
  console.warn(`[Przypomnienia] ${step} nie powiodło się: ${err?.code ?? ''} ${err?.message ?? String(e)}`);
}
