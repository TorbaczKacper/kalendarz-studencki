import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { pickDay, pickTime } from '@/components/ui/pickers';
import { SelectField } from '@/components/ui/SelectField';
import { TextField } from '@/components/ui/TextField';
import type { SubjectWithModules } from '@/features/subjects/repository';
import { formatLongDay, formatRelativeDay } from '@/lib/day';
import { formatGrade, GRADES, parseWeight } from '@/lib/grades';
import { Radius, Spacing, useTheme } from '@/theme';
import {
  DEFAULT_REMINDERS,
  defaultPriority,
  ENTRY_TYPE_LABELS,
  ENTRY_TYPES,
  entryTypeNeedsModule,
  MODULE_LABELS,
  PRIORITIES,
  PRIORITY_LABELS,
  REMINDER_KEYS,
  REMINDER_LABELS,
  reminderNeedsTime,
  type EntryType,
  type ReminderKey,
} from '@/types/domain';

import { PRIORITY_COLOR } from './labels';
import type { EntryInput } from './repository';

const GENERAL = '__general__';

type Props = {
  initial: EntryInput;
  subjects: SubjectWithModules[];
  submitLabel: string;
  /** Nowy wpis: priorytet podąża za typem, dopóki użytkownik go nie zmieni. */
  isNew: boolean;
  onSubmit: (input: EntryInput) => Promise<void>;
  footer?: React.ReactNode;
};

/** Pierwszy moduł przedmiotu albo „ogólne” (null), jeśli typ na to pozwala. */
function defaultModuleId(subject: SubjectWithModules | undefined, type: EntryType): string | null {
  if (!subject) return null;
  return entryTypeNeedsModule(type) ? (subject.modules[0]?.id ?? null) : null;
}

export function EntryForm({ initial, subjects, submitLabel, isNew, onSubmit, footer }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [form, setForm] = useState<EntryInput>(initial);
  const [priorityTouched, setPriorityTouched] = useState(!isNew);
  const [remindersTouched, setRemindersTouched] = useState(!isNew);
  const [weightText, setWeightText] = useState(formatGrade(initial.weight));
  const weight = parseWeight(weightText);
  const [saving, setSaving] = useState(false);

  const subject = subjects.find((s) => s.id === form.subjectId);
  const set = (patch: Partial<EntryInput>) => setForm((f) => ({ ...f, ...patch }));

  const changeType = (type: EntryType) => {
    const patch: Partial<EntryInput> = { type };
    if (!priorityTouched) patch.priority = defaultPriority(type);
    if (!remindersTouched) patch.reminders = DEFAULT_REMINDERS[type];
    // Egzamin, kolokwium itd. muszą mieć moduł – „ogólne” jest tylko dla zadań.
    if (entryTypeNeedsModule(type) && form.moduleId == null) patch.moduleId = defaultModuleId(subject, type);
    set(patch);
  };

  const changeSubject = (subjectId: string) => {
    const next = subjects.find((s) => s.id === subjectId);
    // Zachowaj ten sam rodzaj modułu (np. ćwiczenia), jeśli nowy przedmiot go ma.
    const kind = subject?.modules.find((m) => m.id === form.moduleId)?.kind;
    const same = next?.modules.find((m) => m.kind === kind);
    set({ subjectId, moduleId: same?.id ?? defaultModuleId(next, form.type) });
  };

  const moduleOptions = [
    ...(entryTypeNeedsModule(form.type) ? [] : [{ value: GENERAL, label: 'Ogólne (cały przedmiot)' }]),
    ...(subject?.modules.map((m) => ({ value: m.id, label: MODULE_LABELS[m.kind] })) ?? []),
  ];

  const toggleReminder = (key: ReminderKey) => {
    setRemindersTouched(true);
    set({
      reminders: form.reminders.includes(key)
        ? form.reminders.filter((k) => k !== key)
        : REMINDER_KEYS.filter((k) => k === key || form.reminders.includes(k)),
    });
  };

  const valid =
    subject != null &&
    (form.moduleId != null || !entryTypeNeedsModule(form.type)) &&
    (form.grade == null || weight != null);

  const submit = async () => {
    if (!valid) return;
    setSaving(true);
    try {
      await onSubmit({ ...form, title: form.title.trim(), note: form.note.trim(), weight: weight ?? 1 });
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.xl }]}>
      <View style={styles.group}>
        <AppText variant="bodyBold">Typ</AppText>
        <View style={styles.chips}>
          {ENTRY_TYPES.map((t) => (
            <Chip key={t} label={ENTRY_TYPE_LABELS[t]} selected={form.type === t} onPress={() => changeType(t)} />
          ))}
        </View>
      </View>

      <SelectField
        label="Przedmiot"
        value={form.subjectId}
        options={subjects.map((s) => ({ value: s.id, label: s.name }))}
        onChange={changeSubject}
      />

      <SelectField
        label="Moduł"
        value={form.moduleId ?? GENERAL}
        options={moduleOptions}
        onChange={(v) => set({ moduleId: v === GENERAL ? null : v })}
      />

      <TextField
        label="Tytuł (opcjonalnie)"
        value={form.title}
        onChangeText={(title) => set({ title })}
        placeholder={ENTRY_TYPE_LABELS[form.type]}
        maxLength={80}
      />

      <View style={styles.row}>
        <View style={[styles.group, styles.flex]}>
          <AppText variant="bodyBold">Data</AppText>
          <FieldButton
            icon="calendar-outline"
            label={formatLongDay(form.date)}
            hint={formatRelativeDay(form.date)}
            onPress={() => pickDay(form.date, (date) => set({ date }))}
          />
        </View>
      </View>

      <View style={styles.group}>
        <AppText variant="bodyBold">Godzina</AppText>
        <View style={styles.row}>
          <View style={styles.flex}>
            <FieldButton
              icon="time-outline"
              label={form.time ?? 'Bez godziny'}
              muted={form.time == null}
              onPress={() => pickTime(form.time, (time) => set({ time }))}
            />
          </View>
          {form.time ? (
            <Pressable accessibilityLabel="Usuń godzinę" hitSlop={8} onPress={() => set({ time: null })}>
              <Ionicons name="close-circle" size={26} color={theme.textSecondary} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <View style={styles.group}>
        <AppText variant="bodyBold">Priorytet</AppText>
        <View style={[styles.priorities, { backgroundColor: theme.cardElevated }]}>
          {PRIORITIES.map((p) => {
            const selected = form.priority === p;
            const color = theme[PRIORITY_COLOR[p]];
            return (
              <Pressable
                key={p}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => {
                  setPriorityTouched(true);
                  set({ priority: p });
                }}
                style={[styles.priority, selected && { backgroundColor: theme.card, borderColor: color }]}>
                <Ionicons name={selected ? 'flag' : 'flag-outline'} size={16} color={color} />
                <AppText variant="bodyBold" color={selected ? 'text' : 'textSecondary'}>
                  {PRIORITY_LABELS[p]}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.group}>
        <AppText variant="bodyBold">Przypomnienia</AppText>
        <View style={styles.chips}>
          {REMINDER_KEYS.filter((k) => form.time != null || !reminderNeedsTime(k)).map((k) => (
            <Chip
              key={k}
              label={REMINDER_LABELS[k]}
              selected={form.reminders.includes(k)}
              onPress={() => toggleReminder(k)}
            />
          ))}
        </View>
        <AppText variant="caption" color="textSecondary">
          {form.time
            ? 'Przypomnienia „dni przed” przychodzą o godzinie ustawionej w Ustawieniach.'
            : 'Ustaw godzinę, żeby móc przypomnieć 1–2 godz. przed. Pozostałe przychodzą o godzinie z Ustawień.'}
        </AppText>
      </View>

      <View style={styles.group}>
        <AppText variant="bodyBold">Ocena</AppText>
        <View style={styles.chips}>
          <Chip label="Brak" selected={form.grade == null} onPress={() => set({ grade: null })} />
          {GRADES.map((g) => (
            <Chip key={g} label={formatGrade(g)} selected={form.grade === g} onPress={() => set({ grade: g })} />
          ))}
        </View>
        {form.grade != null ? (
          <View style={[styles.row, styles.weightRow]}>
            <AppText style={styles.flex}>Waga oceny (do średniej)</AppText>
            <TextField
              value={weightText}
              onChangeText={setWeightText}
              keyboardType="decimal-pad"
              maxLength={5}
              selectTextOnFocus
              style={styles.weightInput}
              error={weight == null ? 'Np. 1, 2 lub 0,5' : null}
            />
          </View>
        ) : null}
      </View>

      <TextField
        label="Notatka"
        value={form.note}
        onChangeText={(note) => set({ note })}
        placeholder="np. warunki zaliczenia, co przygotować…"
        multiline
        textAlignVertical="top"
        style={styles.note}
      />

      {isNew ? null : (
        <View style={[styles.row, styles.doneRow]}>
          <AppText variant="bodyBold" style={styles.flex}>
            Zrobione
          </AppText>
          <Switch value={form.done} onValueChange={(done) => set({ done })} />
        </View>
      )}

      <Button
        title={submitLabel}
        onPress={() => {
          Keyboard.dismiss();
          submit();
        }}
        disabled={saving || !valid}
      />
      {footer}
    </ScrollView>
  );
}

function FieldButton({
  icon,
  label,
  hint,
  muted,
  onPress,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  hint?: string;
  muted?: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        Keyboard.dismiss();
        onPress();
      }}
      style={({ pressed }) => [styles.field, { backgroundColor: theme.cardElevated, opacity: pressed ? 0.8 : 1 }]}>
      <Ionicons name={icon} size={20} color={theme.primary} />
      <AppText style={styles.flex} color={muted ? 'textSecondary' : 'text'} numberOfLines={1}>
        {label}
      </AppText>
      {hint ? (
        <AppText variant="caption" color="textSecondary">
          {hint}
        </AppText>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg, gap: Spacing.xl },
  group: { gap: Spacing.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  flex: { flex: 1 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 4,
  },
  priorities: { flexDirection: 'row', borderRadius: Radius.md, padding: 3 },
  priority: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md - 2,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  note: { minHeight: 110 },
  weightRow: { marginTop: Spacing.xs },
  weightInput: { width: 80, textAlign: 'center' },
  doneRow: { paddingVertical: Spacing.xs },
});
