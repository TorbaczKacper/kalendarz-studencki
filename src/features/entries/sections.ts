import { addDays, endOfWeek } from '@/lib/day';

import type { EntryWithSubject } from './repository';

export type EntrySection = { key: string; title: string; entries: EntryWithSubject[] };

/**
 * Grupy na ekranie „Nadchodzące”: zaległe, dziś, jutro, reszta tygodnia, następny tydzień, później.
 * Zrobione wpisy z przeszłości są pomijane; zrobione od dziś wzwyż zostają (przekreślone),
 * żeby odhaczenie nie powodowało natychmiastowego zniknięcia wiersza.
 */
export function groupUpcoming(list: EntryWithSubject[], today: string): EntrySection[] {
  const tomorrow = addDays(today, 1);
  const weekEnd = endOfWeek(today);
  const nextWeekEnd = addDays(weekEnd, 7);

  const sections: EntrySection[] = [
    { key: 'overdue', title: 'Zaległe', entries: [] },
    { key: 'today', title: 'Dziś', entries: [] },
    { key: 'tomorrow', title: 'Jutro', entries: [] },
    { key: 'week', title: 'W tym tygodniu', entries: [] },
    { key: 'nextWeek', title: 'W przyszłym tygodniu', entries: [] },
    { key: 'later', title: 'Później', entries: [] },
  ];
  const [overdue, todayS, tomorrowS, week, nextWeek, later] = sections;

  for (const e of list) {
    if (e.date < today) {
      if (!e.done) overdue.entries.push(e);
    } else if (e.date === today) todayS.entries.push(e);
    else if (e.date === tomorrow) tomorrowS.entries.push(e);
    else if (e.date <= weekEnd) week.entries.push(e);
    else if (e.date <= nextWeekEnd) nextWeek.entries.push(e);
    else later.entries.push(e);
  }
  return sections.filter((s) => s.entries.length > 0);
}
