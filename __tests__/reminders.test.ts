import { planReminders, reminderTime, type ReminderSource } from '@/features/reminders/plan';

const at = (y: number, mo: number, d: number, h: number, mi = 0) => new Date(y, mo - 1, d, h, mi).getTime();

const exam = (p: Partial<ReminderSource> = {}): ReminderSource => ({
  id: 'e1',
  type: 'egzamin',
  title: '',
  date: '2026-11-27',
  time: '10:15',
  reminders: ['d7', 'd1', 'd0', 'h1'],
  subjectName: 'Analiza',
  moduleKind: 'wyklad',
  ...p,
});

describe('reminderTime', () => {
  test('dni przed o godzinie z ustawień', () => {
    expect(reminderTime('d7', '2026-11-27', null, '08:00')).toBe(at(2026, 11, 20, 8));
    expect(reminderTime('d1', '2026-12-01', null, '18:30')).toBe(at(2026, 11, 30, 18, 30));
  });
  test('godziny przed wymagają godziny wpisu', () => {
    expect(reminderTime('h1', '2026-11-27', null, '08:00')).toBeNull();
    expect(reminderTime('h2', '2026-11-27', '10:15', '08:00')).toBe(at(2026, 11, 27, 8, 15));
  });
  test('w dniu terminu: wczesny termin → godzinę przed nim', () => {
    expect(reminderTime('d0', '2026-11-27', '07:30', '08:00')).toBe(at(2026, 11, 27, 6, 30));
    expect(reminderTime('d0', '2026-11-27', '12:00', '08:00')).toBe(at(2026, 11, 27, 8));
  });
});

describe('planReminders', () => {
  const now = at(2026, 11, 17, 12);

  test('kolejność, treść i tytuł', () => {
    const plan = planReminders(exam(), '08:00', now);
    expect(plan.map((p) => p.id)).toEqual(['e1:d7', 'e1:d1', 'e1:d0', 'e1:h1']);
    expect(plan[0].title).toBe('Egzamin – Analiza · Wykład');
    expect(plan[0].body).toBe('Za 7 dni – pt, 27 lis o 10:15');
    expect(plan[1].body).toBe('Jutro o 10:15');
    expect(plan[2].body).toBe('Dziś o 10:15');
    expect(plan[3].body).toBe('Za 1 godz. (10:15)');
  });

  test('pomija przeszłe i duplikaty tej samej chwili', () => {
    // Termin o 9:00 przy przypomnieniach o 8:00: d0 i h1 wypadają o 8:00 → jedno powiadomienie.
    const plan = planReminders(exam({ date: '2026-11-18', time: '09:00', title: 'Kolos 1' }), '08:00', now);
    expect(plan.map((p) => p.id)).toEqual(['e1:d0']);
    expect(plan[0].title).toBe('Kolos 1 – Analiza · Wykład');
    expect(plan[0].body).toBe('Za 1 godz. (09:00)');
  });

  test('wpis bez godziny i bez modułu', () => {
    const plan = planReminders(
      exam({ type: 'zadanie', time: null, moduleKind: null, reminders: ['d0', 'h1'] }),
      '08:00',
      now,
    );
    expect(plan).toHaveLength(1);
    expect(plan[0].title).toBe('Zadanie – Analiza');
    expect(plan[0].body).toBe('Dziś');
  });
});
