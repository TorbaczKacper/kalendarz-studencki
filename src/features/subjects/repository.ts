import { and, asc, count, eq, inArray } from 'drizzle-orm';

import { db } from '@/db/client';
import { entries, subjectModules, subjects, type Subject, type SubjectModule } from '@/db/schema';
import { useLive } from '@/db/useLive';
import { newId } from '@/lib/id';
import { MODULE_KINDS, type ModuleKind, type ModuleStatus } from '@/types/domain';

export type SubjectWithModules = Subject & { modules: SubjectModule[] };

export type SubjectInput = {
  name: string;
  color: string;
  modules: ModuleKind[];
};

const TABLES = ['subjects', 'subject_modules'];

/** Moduły w stałej kolejności: wykład, ćwiczenia, laby, projekt. */
function sortModules(list: SubjectModule[]): SubjectModule[] {
  return [...list].sort((a, b) => MODULE_KINDS.indexOf(a.kind) - MODULE_KINDS.indexOf(b.kind));
}

async function loadSubjects(semesterId: string): Promise<SubjectWithModules[]> {
  const rows = await db.select().from(subjects).where(eq(subjects.semesterId, semesterId)).orderBy(asc(subjects.name));
  if (rows.length === 0) return [];
  const mods = await db
    .select()
    .from(subjectModules)
    .where(
      inArray(
        subjectModules.subjectId,
        rows.map((r) => r.id),
      ),
    );
  return rows.map((s) => ({ ...s, modules: sortModules(mods.filter((m) => m.subjectId === s.id)) }));
}

/** Przedmioty semestru (alfabetycznie) z modułami; undefined = jeszcze się ładują. */
export function useSubjects(semesterId: string | null): SubjectWithModules[] | undefined {
  return useLive<SubjectWithModules[] | undefined>(
    () => (semesterId ? loadSubjects(semesterId) : Promise.resolve([])),
    TABLES,
    [semesterId],
    undefined,
  );
}

/** Jeden przedmiot z modułami; undefined = jeszcze się ładuje, null = nie istnieje. */
export function useSubject(id: string): SubjectWithModules | null | undefined {
  return useLive<SubjectWithModules | null | undefined>(
    async () => {
      const [row] = await db.select().from(subjects).where(eq(subjects.id, id));
      if (!row) return null;
      const mods = await db.select().from(subjectModules).where(eq(subjectModules.subjectId, id));
      return { ...row, modules: sortModules(mods) };
    },
    TABLES,
    [id],
    undefined,
  );
}

// Uwaga: transakcje w sterowniku expo-sqlite są synchroniczne – callback nie może być async
// (inaczej COMMIT wykona się przed zapytaniami). Stąd .run() / .all() zamiast await.

export async function createSubject(semesterId: string, input: SubjectInput): Promise<string> {
  const id = newId();
  db.transaction((tx) => {
    tx.insert(subjects).values({ id, semesterId, name: input.name, color: input.color, createdAt: Date.now() }).run();
    for (const kind of input.modules) {
      tx.insert(subjectModules).values({ id: newId(), subjectId: id, kind }).run();
    }
  });
  return id;
}

/** Zapisuje zmiany; odznaczone moduły są usuwane razem z ich wpisami. */
export async function updateSubject(id: string, input: SubjectInput): Promise<void> {
  db.transaction((tx) => {
    tx.update(subjects).set({ name: input.name, color: input.color }).where(eq(subjects.id, id)).run();
    const current = tx.select().from(subjectModules).where(eq(subjectModules.subjectId, id)).all();
    const removed = current.filter((m) => !input.modules.includes(m.kind));
    if (removed.length > 0) {
      tx.delete(subjectModules)
        .where(
          inArray(
            subjectModules.id,
            removed.map((m) => m.id),
          ),
        )
        .run();
    }
    for (const kind of input.modules) {
      if (!current.some((m) => m.kind === kind)) {
        tx.insert(subjectModules).values({ id: newId(), subjectId: id, kind }).run();
      }
    }
  });
}

/** Ile wpisów zniknie po odznaczeniu podanych modułów. */
export async function countEntriesInModules(subjectId: string, kinds: ModuleKind[]): Promise<number> {
  if (kinds.length === 0) return 0;
  const [row] = await db
    .select({ n: count() })
    .from(entries)
    .innerJoin(subjectModules, eq(entries.moduleId, subjectModules.id))
    .where(and(eq(entries.subjectId, subjectId), inArray(subjectModules.kind, kinds)));
  return row?.n ?? 0;
}

export async function deleteSubject(id: string): Promise<void> {
  await db.delete(subjects).where(eq(subjects.id, id));
}

export async function setModuleFinalGrade(moduleId: string, finalGrade: number | null): Promise<void> {
  await db.update(subjectModules).set({ finalGrade }).where(eq(subjectModules.id, moduleId));
}

export async function setModuleStatus(moduleId: string, status: ModuleStatus): Promise<void> {
  await db.update(subjectModules).set({ status }).where(eq(subjectModules.id, moduleId));
}
