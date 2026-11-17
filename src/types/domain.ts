// Typy i etykiety dziedziny: semestry, przedmioty, moduły, wpisy.

export type ThemePreference = 'system' | 'light' | 'dark';

export const MODULE_KINDS = ['wyklad', 'cwiczenia', 'laby', 'projekt'] as const;
export type ModuleKind = (typeof MODULE_KINDS)[number];

export const MODULE_LABELS: Record<ModuleKind, string> = {
  wyklad: 'Wykład',
  cwiczenia: 'Ćwiczenia',
  laby: 'Laby',
  projekt: 'Projekt',
};

export const MODULE_STATUSES = ['w_trakcie', 'zaliczony', 'niezaliczony'] as const;
export type ModuleStatus = (typeof MODULE_STATUSES)[number];

export const MODULE_STATUS_LABELS: Record<ModuleStatus, string> = {
  w_trakcie: 'W trakcie',
  zaliczony: 'Zaliczony',
  niezaliczony: 'Niezaliczony',
};

export const ENTRY_TYPES = ['egzamin', 'kolokwium', 'oddanie', 'zaliczenie', 'zadanie'] as const;
export type EntryType = (typeof ENTRY_TYPES)[number];

export const ENTRY_TYPE_LABELS: Record<EntryType, string> = {
  egzamin: 'Egzamin',
  kolokwium: 'Kolokwium',
  oddanie: 'Oddanie',
  zaliczenie: 'Zaliczenie',
  zadanie: 'Zadanie',
};

/** Typy, przy których moduł jest wymagany (zadanie może być „ogólne” dla przedmiotu). */
export function entryTypeNeedsModule(type: EntryType): boolean {
  return type !== 'zadanie';
}

export const PRIORITIES = ['high', 'medium', 'low'] as const;
export type Priority = (typeof PRIORITIES)[number];

export const PRIORITY_LABELS: Record<Priority, string> = {
  high: 'Wysoki',
  medium: 'Średni',
  low: 'Niski',
};

/** Do sortowania: wyższy priorytet = mniejsza liczba. */
export const PRIORITY_ORDER: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

export function defaultPriority(type: EntryType): Priority {
  return type === 'egzamin' ? 'high' : 'medium';
}

/** Kolory do wyboru dla przedmiotów (czytelne w jasnym i ciemnym motywie). */
export const SUBJECT_COLORS = [
  '#E5484D',
  '#F76B15',
  '#E59B00',
  '#2BA84A',
  '#12A594',
  '#0A9BD8',
  '#0A6CFF',
  '#9B59D0',
  '#D6409F',
  '#8D7B68',
] as const;
