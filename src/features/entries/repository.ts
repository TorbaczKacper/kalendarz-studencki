import { eq } from 'drizzle-orm';

import { db } from '@/db/client';
import { entries, subjectModules, subjects, type Entry } from '@/db/schema';
import { useLive } from '@/db/useLive';
import { newId } from '@/lib/id';
import { PRIORITY_ORDER, type EntryType, type ModuleKind, type Priority, type ReminderKey } from '@/types/domain';

export type EntryWithSubject = Entry & {
  subjectName: string;
  subjectColor: string;
  moduleKind: ModuleKind | null;
};

export type EntryInput = {
  subjectId: string;
  moduleId: string | null;
  type: EntryType;
  title: string;
  date: string;
  time: string | null;
  priority: Priority;
  note: string;
  done: boolean;
  reminders: ReminderKey[];
  grade: number | null;
  weight: number;
};

const TABLES = ['entries', 'subjects', 'subject_modules'];

const baseQuery = () =>
  db
    .select({
      entry: entries,
      subjectName: subjects.name,
      subjectColor: subjects.color,
      moduleKind: subjectModules.kind,
    })
    .from(entries)
    .innerJoin(subjects, eq(entries.subjectId, subjects.id))
    .leftJoin(subjectModules, eq(entries.moduleId, subjectModules.id));

type Row = Awaited<ReturnType<ReturnType<typeof baseQuery>['execute']>>[number];

const toEntry = (r: Row): EntryWithSubject => ({
  ...r.entry,
  subjectName: r.subjectName,
  subjectColor: r.subjectColor,
  moduleKind: r.moduleKind ?? null,
});

/** Kolejność: data, potem priorytet (wysoki pierwszy), potem godzina (bez godziny na końcu). */
export function compareEntries(a: Entry, b: Entry): number {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  const p = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
  if (p !== 0) return p;
  if (a.time !== b.time) {
    if (a.time == null) return 1;
    if (b.time == null) return -1;
    return a.time < b.time ? -1 : 1;
  }
  return a.createdAt - b.createdAt;
}

/** Wszystkie wpisy przedmiotów z danego semestru. */
export function useSemesterEntries(semesterId: string | null): EntryWithSubject[] {
  return useLive(
    async () => {
      if (!semesterId) return [];
      const rows = await baseQuery().where(eq(subjects.semesterId, semesterId));
      return rows.map(toEntry).sort(compareEntries);
    },
    TABLES,
    [semesterId],
    [],
  );
}

export function useSubjectEntries(subjectId: string): EntryWithSubject[] {
  return useLive(
    async () => {
      const rows = await baseQuery().where(eq(entries.subjectId, subjectId));
      return rows.map(toEntry).sort(compareEntries);
    },
    TABLES,
    [subjectId],
    [],
  );
}

export async function getEntry(id: string): Promise<Entry | null> {
  const [row] = await db.select().from(entries).where(eq(entries.id, id));
  return row ?? null;
}

export async function createEntry(input: EntryInput): Promise<string> {
  const id = newId();
  const now = Date.now();
  await db.insert(entries).values({ id, ...input, createdAt: now, updatedAt: now });
  return id;
}

export async function updateEntry(id: string, input: EntryInput): Promise<void> {
  await db
    .update(entries)
    .set({ ...input, updatedAt: Date.now() })
    .where(eq(entries.id, id));
}

export async function setEntryDone(id: string, done: boolean): Promise<void> {
  await db.update(entries).set({ done, updatedAt: Date.now() }).where(eq(entries.id, id));
}

export async function deleteEntry(id: string): Promise<void> {
  await db.delete(entries).where(eq(entries.id, id));
}
