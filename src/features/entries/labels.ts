import type { ThemeColors } from '@/theme';
import { ENTRY_TYPE_LABELS, MODULE_LABELS, type Priority } from '@/types/domain';

import type { EntryWithSubject } from './repository';

/** Tytuł wpisu; pusty tytuł zastępujemy nazwą typu (np. „Kolokwium”). */
export function entryTitle(e: Pick<EntryWithSubject, 'title' | 'type'>): string {
  return e.title.trim() || ENTRY_TYPE_LABELS[e.type];
}

/** "Analiza · Ćwiczenia · Kolokwium" (typ pomijamy, gdy tytuł jest pusty – wtedy jest tytułem). */
export function entrySubtitle(e: EntryWithSubject, withSubject = true): string {
  const parts: string[] = [];
  if (withSubject) parts.push(e.subjectName);
  parts.push(e.moduleKind ? MODULE_LABELS[e.moduleKind] : 'Ogólne');
  if (e.title.trim()) parts.push(ENTRY_TYPE_LABELS[e.type]);
  return parts.join(' · ');
}

export const PRIORITY_COLOR: Record<Priority, keyof ThemeColors> = {
  high: 'danger',
  medium: 'warning',
  low: 'success',
};
