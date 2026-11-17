import Ionicons from '@expo/vector-icons/Ionicons';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import type { EntryWithSubject } from '@/features/entries/repository';
import { addMonths, formatMonthYear, monthGrid, startOfMonth, WEEKDAYS_SHORT_MON_FIRST } from '@/lib/day';
import { Radius, Spacing, useTheme } from '@/theme';

const MAX_DOTS = 3;

type Props = {
  /** Pierwszy dzień pokazywanego miesiąca ("RRRR-MM-01"). */
  month: string;
  selected: string;
  today: string;
  /** Wpisy pogrupowane po dniu. */
  byDay: ReadonlyMap<string, EntryWithSubject[]>;
  onMonthChange: (month: string) => void;
  onSelect: (day: string) => void;
};

/** Siatka miesiąca z kropkami w kolorach przedmiotów (wyblakłe = zrobione). */
export function MonthCalendar({ month, selected, today, byDay, onMonthChange, onSelect }: Props) {
  const theme = useTheme();
  const days = monthGrid(month);
  const isTodayMonth = startOfMonth(today) === month;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          accessibilityLabel="Poprzedni miesiąc"
          hitSlop={10}
          onPress={() => onMonthChange(addMonths(month, -1))}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </Pressable>
        <AppText variant="heading" style={styles.title}>
          {formatMonthYear(month)}
        </AppText>
        {isTodayMonth && selected === today ? null : (
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => {
              onMonthChange(startOfMonth(today));
              onSelect(today);
            }}
            style={[styles.todayButton, { borderColor: theme.primary }]}>
            <AppText variant="caption" color="primary" style={styles.bold}>
              Dziś
            </AppText>
          </Pressable>
        )}
        <Pressable
          accessibilityLabel="Następny miesiąc"
          hitSlop={10}
          onPress={() => onMonthChange(addMonths(month, 1))}>
          <Ionicons name="chevron-forward" size={24} color={theme.text} />
        </Pressable>
      </View>

      <View style={styles.row}>
        {WEEKDAYS_SHORT_MON_FIRST.map((d) => (
          <AppText key={d} variant="caption" color="textSecondary" style={styles.weekday}>
            {d}
          </AppText>
        ))}
      </View>

      {Array.from({ length: days.length / 7 }, (_, w) => (
        <View key={w} style={styles.row}>
          {days.slice(w * 7, w * 7 + 7).map((day) => (
            <DayCell
              key={day}
              day={day}
              inMonth={startOfMonth(day) === month}
              isToday={day === today}
              isSelected={day === selected}
              entries={byDay.get(day)}
              onSelect={onSelect}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

type CellProps = {
  day: string;
  inMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  entries: EntryWithSubject[] | undefined;
  onSelect: (day: string) => void;
};

const DayCell = memo(function DayCell({ day, inMonth, isToday, isSelected, entries, onSelect }: CellProps) {
  const theme = useTheme();
  const list = entries ?? [];
  const extra = list.length - MAX_DOTS;
  const textColor = isSelected ? theme.primaryText : inMonth ? theme.text : theme.textSecondary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${day}, wpisów: ${list.length}`}
      accessibilityState={{ selected: isSelected }}
      onPress={() => onSelect(day)}
      style={styles.cell}>
      <View
        style={[
          styles.day,
          isSelected && { backgroundColor: theme.primary },
          isToday && !isSelected && { borderWidth: 1.5, borderColor: theme.primary },
        ]}>
        <AppText
          variant="body"
          style={{ color: textColor, fontWeight: isToday || isSelected ? '700' : '400', opacity: inMonth ? 1 : 0.5 }}>
          {Number(day.slice(8))}
        </AppText>
      </View>
      <View style={styles.dots}>
        {list.slice(0, MAX_DOTS).map((e) => (
          <View key={e.id} style={[styles.dot, { backgroundColor: e.subjectColor, opacity: e.done ? 0.3 : 1 }]} />
        ))}
        {extra > 0 ? (
          <AppText variant="caption" color="textSecondary" style={styles.more}>
            +{extra}
          </AppText>
        ) : null}
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  container: { gap: Spacing.xs },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.sm },
  title: { flex: 1, textAlign: 'center' },
  todayButton: { borderWidth: 1.5, borderRadius: Radius.pill, paddingHorizontal: Spacing.sm, paddingVertical: 2 },
  bold: { fontWeight: '700' },
  row: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center' },
  cell: { flex: 1, alignItems: 'center', paddingVertical: 2, gap: 2 },
  day: { width: 36, height: 36, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 3, height: 10 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  more: { fontSize: 9, lineHeight: 10 },
});
