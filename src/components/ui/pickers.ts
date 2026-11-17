import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';

import { fromDayKey, toDayKey, toTimeString } from '@/lib/day';

/** Systemowy kalendarz Androida (tydzień od poniedziałku). Zwraca wybraną datę "RRRR-MM-DD". */
export function pickDay(current: string, onPick: (key: string) => void) {
  DateTimePickerAndroid.open({
    mode: 'date',
    value: fromDayKey(current),
    firstDayOfWeek: 1,
    onValueChange: (_e, date) => onPick(toDayKey(date)),
  });
}

/** Systemowy zegar Androida w formacie 24h. Zwraca "GG:MM". */
export function pickTime(current: string | null, onPick: (time: string) => void) {
  const value = new Date();
  if (current) {
    const [h, m] = current.split(':').map(Number);
    value.setHours(h, m, 0, 0);
  } else {
    value.setHours(10, 0, 0, 0);
  }
  DateTimePickerAndroid.open({
    mode: 'time',
    value,
    is24Hour: true,
    onValueChange: (_e, date) => onPick(toTimeString(date)),
  });
}
