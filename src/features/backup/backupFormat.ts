import type { entries, semesters, settings, subjectModules, subjects } from '../../db/schema';

/** Kopia zapasowa całej bazy w jednym pliku JSON. */
export const APP_ID = 'kalendarz-studencki';
export const BACKUP_VERSION = 1;

export type BackupData = {
  semesters: (typeof semesters.$inferSelect)[];
  subjects: (typeof subjects.$inferSelect)[];
  subjectModules: (typeof subjectModules.$inferSelect)[];
  entries: (typeof entries.$inferSelect)[];
  settings: (typeof settings.$inferSelect)[];
};

export type BackupFile = { app: string; version: number; exportedAt: number; data: BackupData };

const TABLE_KEYS: (keyof BackupData)[] = ['semesters', 'subjects', 'subjectModules', 'entries', 'settings'];

/** Sprawdza strukturę pliku, zanim cokolwiek zmienimy w bazie. */
export function parseBackup(text: string): BackupFile {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Plik nie jest prawidłowym plikiem JSON.');
  }
  const b = parsed as Partial<BackupFile>;
  if (!b || b.app !== APP_ID || typeof b.data !== 'object' || b.data == null) {
    throw new Error('To nie jest kopia zapasowa Kalendarza Studenckiego.');
  }
  if (typeof b.version !== 'number' || b.version > BACKUP_VERSION) {
    throw new Error('Kopia pochodzi z nowszej wersji aplikacji. Zaktualizuj aplikację.');
  }
  const data = b.data as Record<string, unknown>;
  for (const key of TABLE_KEYS) {
    if (!Array.isArray(data[key])) {
      throw new Error(`Kopia jest uszkodzona (brak danych: ${key}).`);
    }
  }
  return b as BackupFile;
}
