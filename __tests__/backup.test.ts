import { APP_ID, BACKUP_VERSION, parseBackup } from '@/features/backup/backupFormat';

const valid = () => ({
  app: APP_ID,
  version: BACKUP_VERSION,
  exportedAt: 0,
  data: { semesters: [], subjects: [], subjectModules: [], entries: [], settings: [] },
});

describe('parseBackup', () => {
  test('poprawny plik', () => {
    expect(parseBackup(JSON.stringify(valid())).app).toBe(APP_ID);
  });
  test('odrzuca nie-JSON, obcą aplikację, nowszą wersję i brak tabeli', () => {
    expect(() => parseBackup('{')).toThrow('JSON');
    expect(() => parseBackup(JSON.stringify({ ...valid(), app: 'progress-tracker' }))).toThrow('nie jest kopia');
    expect(() => parseBackup(JSON.stringify({ ...valid(), version: BACKUP_VERSION + 1 }))).toThrow('nowszej');
    const broken = valid() as { data: Record<string, unknown> };
    delete broken.data.entries;
    expect(() => parseBackup(JSON.stringify(broken))).toThrow('entries');
  });
});
