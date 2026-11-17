import { formatAverage, formatGrade, gradesWord, parseWeight, weightedAverage } from '@/lib/grades';

describe('grades', () => {
  test('średnia ważona pomija brak oceny', () => {
    expect(
      weightedAverage([
        { grade: 4, weight: 1 },
        { grade: 5, weight: 3 },
        { grade: null, weight: 2 },
      ]),
    ).toBe(4.75);
    expect(weightedAverage([{ grade: null, weight: 1 }])).toBeNull();
  });
  test('formatowanie po polsku', () => {
    expect(formatGrade(3.5)).toBe('3,5');
    expect(formatAverage(4.256)).toBe('4,26');
    expect(formatAverage(4)).toBe('4,00');
  });
  test('waga z przecinkiem i odrzucanie błędnych', () => {
    expect(parseWeight('0,5')).toBe(0.5);
    expect(parseWeight('2')).toBe(2);
    expect(parseWeight('0')).toBeNull();
    expect(parseWeight('abc')).toBeNull();
  });
  test('odmiana słowa ocena', () => {
    expect([1, 2, 5, 12, 22, 25].map(gradesWord)).toEqual(['ocena', 'oceny', 'ocen', 'ocen', 'oceny', 'ocen']);
  });
});
