// Daty wpisów jako tekst "RRRR-MM-DD" (lokalna strefa czasowa) i ich formatowanie po polsku.

const MONTHS_GENITIVE = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
const MONTHS_SHORT = ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'];
const WEEKDAYS = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'];
const WEEKDAYS_SHORT = ['nd', 'pn', 'wt', 'śr', 'cz', 'pt', 'sb'];

const pad = (n: number) => n.toString().padStart(2, '0');

export function toDayKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Data o północy czasu lokalnego. */
export function fromDayKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function todayKey(): string {
  return toDayKey(new Date());
}

export function addDays(key: string, days: number): string {
  const d = fromDayKey(key);
  d.setDate(d.getDate() + days);
  return toDayKey(d);
}

/** Liczba dni od `from` do `to` (ujemna, gdy `to` jest wcześniej). Odporna na zmianę czasu. */
export function daysBetween(from: string, to: string): number {
  return Math.round((fromDayKey(to).getTime() - fromDayKey(from).getTime()) / 86_400_000);
}

/** Niedziela bieżącego tygodnia (tydzień od poniedziałku). */
export function endOfWeek(key: string): string {
  const day = (fromDayKey(key).getDay() + 6) % 7; // pon = 0
  return addDays(key, 6 - day);
}

/** "pt, 21 lis" */
export function formatShortDay(key: string): string {
  const d = fromDayKey(key);
  return `${WEEKDAYS_SHORT[d.getDay()]}, ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
}

/** "piątek, 21 listopada 2026" */
export function formatLongDay(key: string): string {
  const d = fromDayKey(key);
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS_GENITIVE[d.getMonth()]} ${d.getFullYear()}`;
}

/** "dziś", "jutro", "wczoraj", "za 5 dni", "3 dni temu". */
export function formatRelativeDay(key: string, today = todayKey()): string {
  const diff = daysBetween(today, key);
  if (diff === 0) return 'dziś';
  if (diff === 1) return 'jutro';
  if (diff === -1) return 'wczoraj';
  if (diff === 2) return 'pojutrze';
  return diff > 0 ? `za ${diff} dni` : `${-diff} dni temu`;
}

/** "GG:MM" z obiektu Date. */
export function toTimeString(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
