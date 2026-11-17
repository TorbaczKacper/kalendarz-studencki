// Wyliczanie momentów przypomnień (czysta logika, bez API powiadomień – łatwa do testowania).

import { daysBetween, formatShortDay, fromDayKey, toDayKey } from '@/lib/day';
import {
  ENTRY_TYPE_LABELS,
  MODULE_LABELS,
  REMINDER_KEYS,
  type EntryType,
  type ModuleKind,
  type ReminderKey,
} from '@/types/domain';

export type ReminderSource = {
  id: string;
  type: EntryType;
  title: string;
  date: string;
  time: string | null;
  reminders: ReminderKey[];
  subjectName: string;
  moduleKind: ModuleKind | null;
};

export type PlannedReminder = {
  /** Stały identyfikator: id wpisu + klucz przypomnienia. */
  id: string;
  entryId: string;
  at: number;
  title: string;
  body: string;
};

function at(day: string, time: string): number {
  const [h, m] = time.split(':').map(Number);
  const d = fromDayKey(day);
  d.setHours(h, m, 0, 0);
  return d.getTime();
}

function minusDays(day: string, n: number): string {
  const d = fromDayKey(day);
  d.setDate(d.getDate() - n);
  return toDayKey(d);
}

const HOUR = 3_600_000;

/** Moment przypomnienia albo null, gdy nie ma sensu (np. „godzinę przed” bez godziny). */
export function reminderTime(
  key: ReminderKey,
  date: string,
  time: string | null,
  reminderClock: string,
): number | null {
  switch (key) {
    case 'd7':
      return at(minusDays(date, 7), reminderClock);
    case 'd3':
      return at(minusDays(date, 3), reminderClock);
    case 'd1':
      return at(minusDays(date, 1), reminderClock);
    case 'd0':
      // Termin wcześniej niż godzina przypomnień (np. egzamin o 8:00) – przypominamy godzinę przed nim.
      if (time && time <= reminderClock) return at(date, time) - HOUR;
      return at(date, reminderClock);
    case 'h2':
      return time ? at(date, time) - 2 * HOUR : null;
    case 'h1':
      return time ? at(date, time) - HOUR : null;
  }
}

/** Treść powiadomienia: "Za 2 godz. (10:15)", "Dziś o 10:15", "Jutro", "Za 7 dni – pt, 21 lis o 10:15". */
function describe(date: string, time: string | null, fireAt: number): string {
  const clock = time ? ` o ${time}` : '';
  if (time) {
    const diffMs = at(date, time) - fireAt;
    if (diffMs === HOUR || diffMs === 2 * HOUR) return `Za ${diffMs / HOUR} godz. (${time})`;
  }
  const diff = daysBetween(toDayKey(new Date(fireAt)), date);
  if (diff === 0) return `Dziś${clock}`;
  if (diff === 1) return `Jutro${clock}`;
  return `Za ${diff} dni – ${formatShortDay(date)}${clock}`;
}

/** Wszystkie przyszłe przypomnienia jednego wpisu, od najwcześniejszego. */
export function planReminders(e: ReminderSource, reminderClock: string, now: number): PlannedReminder[] {
  const name = e.title.trim() || ENTRY_TYPE_LABELS[e.type];
  const where = e.moduleKind ? `${e.subjectName} · ${MODULE_LABELS[e.moduleKind]}` : e.subjectName;
  const result: PlannedReminder[] = [];
  const seen = new Set<number>();

  for (const key of REMINDER_KEYS) {
    if (!e.reminders.includes(key)) continue;
    const fireAt = reminderTime(key, e.date, e.time, reminderClock);
    // Dwa klucze trafiające w tę samą chwilę (np. d0 i h1 dla wpisu o 8:00) – jedno powiadomienie.
    if (fireAt == null || fireAt <= now || seen.has(fireAt)) continue;
    seen.add(fireAt);
    result.push({
      id: `${e.id}:${key}`,
      entryId: e.id,
      at: fireAt,
      title: `${name} – ${where}`,
      body: describe(e.date, e.time, fireAt),
    });
  }
  return result.sort((a, b) => a.at - b.at);
}
