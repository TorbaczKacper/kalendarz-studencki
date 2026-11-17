import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { formatRelativeDay, formatShortDay } from '@/lib/day';
import { formatGrade } from '@/lib/grades';
import { Radius, Spacing, useTheme } from '@/theme';

import { entrySubtitle, entryTitle, PRIORITY_COLOR } from './labels';
import { setEntryDone, type EntryWithSubject } from './repository';

type Props = {
  entry: EntryWithSubject;
  today: string;
  /** Na ekranie przedmiotu nazwa przedmiotu jest zbędna. */
  showSubject?: boolean;
};

/** Wiersz wpisu: kółko do odhaczania, kolor przedmiotu, tytuł, termin i flaga priorytetu. */
export function EntryRow({ entry, today, showSubject = true }: Props) {
  const theme = useTheme();
  const router = useRouter();
  const overdue = !entry.done && entry.date < today;

  return (
    <Pressable
      onPress={() => router.push(`/entry/${entry.id}`)}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: theme.card, borderColor: theme.border, opacity: pressed ? 0.8 : 1 },
      ]}>
      <View style={[styles.colorBar, { backgroundColor: entry.subjectColor }]} />
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: entry.done }}
        accessibilityLabel={entry.done ? 'Oznacz jako niezrobione' : 'Oznacz jako zrobione'}
        hitSlop={10}
        onPress={() => setEntryDone(entry.id, !entry.done)}>
        <Ionicons
          name={entry.done ? 'checkmark-circle' : 'ellipse-outline'}
          size={26}
          color={entry.done ? theme.success : theme.textSecondary}
        />
      </Pressable>
      <View style={styles.body}>
        <AppText
          variant="bodyBold"
          numberOfLines={1}
          color={entry.done ? 'textSecondary' : 'text'}
          style={entry.done && styles.doneText}>
          {entryTitle(entry)}
        </AppText>
        <AppText variant="caption" color="textSecondary" numberOfLines={1}>
          {entrySubtitle(entry, showSubject)}
        </AppText>
      </View>
      {entry.grade != null ? (
        <View style={[styles.grade, { backgroundColor: theme.cardElevated }]}>
          <AppText variant="bodyBold" color={entry.grade >= 3 ? 'text' : 'danger'}>
            {formatGrade(entry.grade)}
          </AppText>
        </View>
      ) : null}
      <View style={styles.right}>
        <AppText variant="caption" color={overdue ? 'danger' : 'textSecondary'}>
          {formatShortDay(entry.date)}
          {entry.time ? ` ${entry.time}` : ''}
        </AppText>
        <View style={styles.meta}>
          {entry.done ? null : (
            <AppText variant="caption" color={overdue ? 'danger' : 'textSecondary'}>
              {formatRelativeDay(entry.date, today)}
            </AppText>
          )}
          <Ionicons name="flag" size={14} color={theme[PRIORITY_COLOR[entry.priority]]} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: Spacing.md,
    paddingRight: Spacing.md,
    paddingLeft: Spacing.md + 4,
    overflow: 'hidden',
  },
  colorBar: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 5 },
  body: { flex: 1, gap: 2 },
  doneText: { textDecorationLine: 'line-through' },
  right: { alignItems: 'flex-end', gap: 2 },
  grade: {
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    minWidth: 36,
    alignItems: 'center',
  },
  meta: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
});
