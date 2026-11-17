// Oceny w polskiej skali i liczenie średnich.

export const GRADES = [2, 3, 3.5, 4, 4.5, 5] as const;

/** "4,5" – przecinek dziesiętny. */
export function formatGrade(g: number): string {
  return g.toString().replace('.', ',');
}

/** Średnia z dwoma miejscami po przecinku: "4,25". */
export function formatAverage(avg: number): string {
  return (Math.round(avg * 100) / 100).toFixed(2).replace('.', ',');
}

/** Średnia ważona; wpisy bez oceny są pomijane. null, gdy nie ma żadnej oceny. */
export function weightedAverage(items: { grade: number | null; weight: number }[]): number | null {
  let sum = 0;
  let weights = 0;
  for (const { grade, weight } of items) {
    if (grade == null || !(weight > 0)) continue;
    sum += grade * weight;
    weights += weight;
  }
  return weights > 0 ? sum / weights : null;
}

/** Waga wpisana przez użytkownika ("2", "0,5") albo null, gdy niepoprawna. */
export function parseWeight(text: string): number | null {
  const n = Number(text.trim().replace(',', '.'));
  return Number.isFinite(n) && n > 0 && n <= 100 ? n : null;
}

/** "oceny" w poprawnej formie: 1 ocena, 2 oceny, 5 ocen, 22 oceny. */
export function gradesWord(n: number): string {
  if (n === 1) return 'ocena';
  const last = n % 10;
  const lastTwo = n % 100;
  return last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14) ? 'oceny' : 'ocen';
}
