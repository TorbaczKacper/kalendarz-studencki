import type { EntryWithSubject } from '@/features/entries/repository';
import { compareEntries } from '@/features/entries/repository';
import { groupUpcoming } from '@/features/entries/sections';
import {
  addDays,
  addMonths,
  daysBetween,
  endOfWeek,
  formatMonthYear,
  formatRelativeDay,
  formatShortDay,
  monthGrid,
} from '@/lib/day';

jest.mock('@/db/client', () => ({ db: {} }));
jest.mock('expo-sqlite', () => ({ addDatabaseChangeListener: jest.fn() }));
jest.mock('expo-crypto', () => ({ randomUUID: () => 'id' }));

const entry = (p: Partial<EntryWithSubject>): EntryWithSubject => ({
  id: Math.random().toString(),
  subjectId: 's',
  moduleId: null,
  type: 'zadanie',
  title: '',
  date: '2026-11-17',
  time: null,
  priority: 'medium',
  note: '',
  done: false,
  grade: null,
  weight: 1,
  reminders: [],
  createdAt: 0,
  updatedAt: 0,
  subjectName: 'Analiza',
  subjectColor: '#000',
  moduleKind: null,
  ...p,
});

describe('day', () => {
  test('addDays przez koniec miesiąca i roku', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
  test('daysBetween przez zmianę czasu', () => {
    expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2);
    expect(daysBetween('2026-11-20', '2026-11-17')).toBe(-3);
  });
  test('endOfWeek = niedziela', () => {
    expect(endOfWeek('2026-11-17')).toBe('2026-11-22'); // wtorek → niedziela
    expect(endOfWeek('2026-11-22')).toBe('2026-11-22');
  });
  test('formatowanie', () => {
    expect(formatShortDay('2026-11-20')).toBe('pt, 20 lis');
    expect(formatRelativeDay('2026-11-22', '2026-11-17')).toBe('za 5 dni');
    expect(formatRelativeDay('2026-11-18', '2026-11-17')).toBe('jutro');
    expect(formatRelativeDay('2026-11-14', '2026-11-17')).toBe('3 dni temu');
  });
});

describe('groupUpcoming', () => {
  const today = '2026-11-17'; // wtorek
  test('przydziela do sekcji i pomija zrobione z przeszłości', () => {
    const list = [
      entry({ date: '2026-11-10' }),
      entry({ date: '2026-11-10', done: true }),
      entry({ date: today, done: true }),
      entry({ date: '2026-11-18' }),
      entry({ date: '2026-11-22' }),
      entry({ date: '2026-11-25' }),
      entry({ date: '2026-12-10' }),
    ];
    const sections = groupUpcoming(list, today);
    expect(sections.map((s) => [s.key, s.entries.length])).toEqual([
      ['overdue', 1],
      ['today', 1],
      ['tomorrow', 1],
      ['week', 1],
      ['nextWeek', 1],
      ['later', 1],
    ]);
  });
});

describe('compareEntries', () => {
  test('data, potem priorytet, potem godzina (bez godziny na końcu)', () => {
    const a = entry({ date: '2026-11-18', priority: 'low', time: '08:00' });
    const b = entry({ date: '2026-11-18', priority: 'high' });
    const c = entry({ date: '2026-11-18', priority: 'high', time: '12:00' });
    const d = entry({ date: '2026-11-17', priority: 'low' });
    expect([a, b, c, d].sort(compareEntries)).toEqual([d, c, b, a]);
  });
});

describe('monthGrid', () => {
  test('listopad 2026: od pon 26 paź do nd 6 gru, pełne tygodnie', () => {
    const grid = monthGrid('2026-11-01');
    expect(grid.length % 7).toBe(0);
    expect(grid[0]).toBe('2026-10-26');
    expect(grid.at(-1)).toBe('2026-12-06');
  });
  test('luty 2027 zaczyna się w poniedziałek', () => {
    const grid = monthGrid('2027-02-01');
    expect(grid[0]).toBe('2027-02-01');
    expect(grid.length).toBe(28);
  });
  test('addMonths przez rok', () => {
    expect(addMonths('2026-12-01', 1)).toBe('2027-01-01');
    expect(addMonths('2026-01-01', -1)).toBe('2025-12-01');
    expect(formatMonthYear('2026-11-01')).toBe('Listopad 2026');
  });
});
