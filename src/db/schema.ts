import { index, integer, real, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

import type { EntryType, ModuleKind, ModuleStatus, Priority, ReminderKey } from '../types/domain';

// Konwencje:
// - id: UUID w postaci tekstu,
// - znaczniki czasu: ms od epoki (Date.now()),
// - data wpisu: tekst "RRRR-MM-DD" (sortuje się poprawnie jako tekst), godzina: "GG:MM" lub null.

export const semesters = sqliteTable('semesters', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  createdAt: integer('created_at').notNull(),
});

export const subjects = sqliteTable(
  'subjects',
  {
    id: text('id').primaryKey(),
    semesterId: text('semester_id')
      .notNull()
      .references(() => semesters.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    color: text('color').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('subjects_semester_idx').on(t.semesterId)],
);

/** Moduł przedmiotu (wykład, ćwiczenia…) – przedmiot ma tylko te, które użytkownik zaznaczył. */
export const subjectModules = sqliteTable(
  'subject_modules',
  {
    id: text('id').primaryKey(),
    subjectId: text('subject_id')
      .notNull()
      .references(() => subjects.id, { onDelete: 'cascade' }),
    kind: text('kind').$type<ModuleKind>().notNull(),
    status: text('status').$type<ModuleStatus>().notNull().default('w_trakcie'),
    /** Ocena końcowa wpisana ręcznie (np. 4.5). */
    finalGrade: real('final_grade'),
  },
  (t) => [uniqueIndex('subject_modules_subject_kind_idx').on(t.subjectId, t.kind)],
);

export const entries = sqliteTable(
  'entries',
  {
    id: text('id').primaryKey(),
    subjectId: text('subject_id')
      .notNull()
      .references(() => subjects.id, { onDelete: 'cascade' }),
    /** null = wpis ogólny dla przedmiotu (dozwolone tylko dla zadań). */
    moduleId: text('module_id').references(() => subjectModules.id, { onDelete: 'cascade' }),
    type: text('type').$type<EntryType>().notNull(),
    title: text('title').notNull().default(''),
    date: text('date').notNull(),
    time: text('time'),
    priority: text('priority').$type<Priority>().notNull().default('medium'),
    note: text('note').notNull().default(''),
    done: integer('done', { mode: 'boolean' }).notNull().default(false),
    grade: real('grade'),
    /** Waga oceny przy liczeniu średniej. */
    weight: real('weight').notNull().default(1),
    /** Klucze przypomnień (np. ["d1","h1"]) – patrz REMINDER_KEYS. */
    reminders: text('reminders', { mode: 'json' }).$type<ReminderKey[]>().notNull().default([]),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [index('entries_subject_idx').on(t.subjectId), index('entries_date_idx').on(t.date)],
);

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});

export type Semester = typeof semesters.$inferSelect;
export type Subject = typeof subjects.$inferSelect;
export type SubjectModule = typeof subjectModules.$inferSelect;
export type Entry = typeof entries.$inferSelect;
