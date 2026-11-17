import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { db } from '@/db/client';
import { entries, semesters, settings, subjectModules, subjects } from '@/db/schema';
import { ensureActiveSemester } from '@/features/semesters/repository';
import { useSettings } from '@/features/settings/store';
import { todayKey } from '@/lib/day';

import { APP_ID, BACKUP_VERSION, parseBackup, type BackupData, type BackupFile } from './backupFormat';

async function readAll(): Promise<BackupData> {
  return {
    semesters: await db.select().from(semesters),
    subjects: await db.select().from(subjects),
    subjectModules: await db.select().from(subjectModules),
    entries: await db.select().from(entries),
    settings: await db.select().from(settings),
  };
}

export type BackupSummary = { semesters: number; subjects: number; entries: number };

function summarize(data: BackupData): BackupSummary {
  return { semesters: data.semesters.length, subjects: data.subjects.length, entries: data.entries.length };
}

/** Tworzy plik kopii i otwiera systemowe okno udostępniania (Dysk Google, e-mail, Pliki…). */
export async function exportBackup(): Promise<BackupSummary> {
  const data = await readAll();
  const backup: BackupFile = { app: APP_ID, version: BACKUP_VERSION, exportedAt: Date.now(), data };

  const file = new File(Paths.cache, `kalendarz-studencki-${todayKey()}.json`);
  if (file.exists) file.delete();
  file.create();
  await file.write(JSON.stringify(backup));

  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Udostępnianie plików nie jest dostępne na tym urządzeniu.');
  }
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Zapisz kopię zapasową' });
  return summarize(data);
}

export type PickedBackup = { backup: BackupFile; summary: BackupSummary };

/**
 * Wybór pliku kopii; null, gdy użytkownik anulował.
 * Picker z expo-file-system daje plik od razu z prawem odczytu
 * (z expo-document-picker w Expo Go był błąd „Missing 'READ' permission”).
 */
export async function pickBackup(): Promise<PickedBackup | null> {
  const picked = await File.pickFileAsync();
  if (picked.canceled || !picked.result) return null;
  const backup = parseBackup(await picked.result.text());
  return { backup, summary: summarize(backup.data) };
}

// SQLite ma limit parametrów w jednym zapytaniu – wstawiamy partiami.
const CHUNK = 50;

/**
 * Zastępuje wszystkie dane danymi z kopii w jednej transakcji
 * (błąd w połowie nie zostawi bazy w stanie pośrednim).
 */
export async function restoreBackup(backup: BackupFile): Promise<void> {
  const d = backup.data;
  // Transakcja synchroniczna – patrz uwaga w features/subjects/repository.ts.
  db.transaction((tx) => {
    // Usuwanie od „liści” do „korzeni” (klucze obce).
    tx.delete(entries).run();
    tx.delete(subjectModules).run();
    tx.delete(subjects).run();
    tx.delete(semesters).run();
    tx.delete(settings).run();

    const insertAll = <T extends Record<string, unknown>>(table: Parameters<typeof tx.insert>[0], rows: T[]) => {
      for (let i = 0; i < rows.length; i += CHUNK) {
        tx.insert(table)
          .values(rows.slice(i, i + CHUNK) as never)
          .run();
      }
    };
    insertAll(semesters, d.semesters);
    insertAll(subjects, d.subjects);
    insertAll(subjectModules, d.subjectModules);
    insertAll(entries, d.entries);
    insertAll(settings, d.settings);
  });
  // Ustawienia są trzymane w pamięci – wczytujemy je ponownie z bazy.
  await useSettings.getState().load();
  await ensureActiveSemester();
}
