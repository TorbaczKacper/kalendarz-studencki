import { asc, eq } from 'drizzle-orm';

import { db } from '@/db/client';
import { semesters, type Semester } from '@/db/schema';
import { useLive } from '@/db/useLive';
import { useSettings } from '@/features/settings/store';
import { newId } from '@/lib/id';

/** Wszystkie semestry, od najstarszego. */
export function useSemesters(): Semester[] {
  return useLive(() => db.select().from(semesters).orderBy(asc(semesters.createdAt)), ['semesters'], [], []);
}

/** Aktualnie wybrany semestr (null, gdy nie ma żadnego lub wybrany został usunięty). */
export function useActiveSemester(): Semester | null {
  const activeId = useSettings((s) => s.activeSemesterId);
  const list = useSemesters();
  return list.find((s) => s.id === activeId) ?? null;
}

export async function createSemester(name: string): Promise<string> {
  const id = newId();
  await db.insert(semesters).values({ id, name, createdAt: Date.now() });
  await useSettings.getState().update('activeSemesterId', id);
  return id;
}

export async function renameSemester(id: string, name: string): Promise<void> {
  await db.update(semesters).set({ name }).where(eq(semesters.id, id));
}

/** Usuwa semestr razem z przedmiotami i wpisami. Jeśli był aktywny, wybiera najnowszy pozostały. */
export async function deleteSemester(id: string): Promise<void> {
  await db.delete(semesters).where(eq(semesters.id, id));
  const settings = useSettings.getState();
  if (settings.activeSemesterId === id) {
    const rest = await db.select().from(semesters).orderBy(asc(semesters.createdAt));
    await settings.update('activeSemesterId', rest.at(-1)?.id ?? null);
  }
}

/** Po starcie: jeśli zapisany semestr nie istnieje, wybierz najnowszy. */
export async function ensureActiveSemester(): Promise<void> {
  const settings = useSettings.getState();
  const list = await db.select().from(semesters).orderBy(asc(semesters.createdAt));
  if (!list.some((s) => s.id === settings.activeSemesterId)) {
    await settings.update('activeSemesterId', list.at(-1)?.id ?? null);
  }
}
