import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';

import { Radius, Spacing, useTheme } from '@/theme';

import { ActionSheet } from './ActionSheet';
import { AppText } from './AppText';

export type SelectOption<T extends string> = { value: T; label: string; description?: string };

type Props<T extends string> = {
  label: string;
  value: T;
  options: readonly SelectOption<T>[];
  onChange: (value: T) => void;
  /** Pole tylko do odczytu (np. typ ćwiczenia z historią). */
  disabled?: boolean;
  hint?: string;
};

/**
 * Pole wyboru jednej opcji: pokazuje bieżącą wartość, a po dotknięciu otwiera listę od dołu ekranu.
 * Otwarcie chowa klawiaturę, więc nic nie zasłania opcji.
 */
export function SelectField<T extends string>({ label, value, options, onChange, disabled, hint }: Props<T>) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);

  return (
    <View style={styles.wrapper}>
      <AppText variant="bodyBold">{label}</AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${current?.label ?? ''}`}
        disabled={disabled}
        onPress={() => {
          Keyboard.dismiss();
          setOpen(true);
        }}
        style={({ pressed }) => [
          styles.field,
          { backgroundColor: theme.cardElevated, opacity: disabled ? 0.6 : pressed ? 0.8 : 1 },
        ]}>
        <AppText style={styles.flex} numberOfLines={1}>
          {current?.label ?? '—'}
        </AppText>
        {disabled ? null : <Ionicons name="chevron-down" size={18} color={theme.textSecondary} />}
      </Pressable>
      {hint ? (
        <AppText variant="caption" color="textSecondary">
          {hint}
        </AppText>
      ) : null}
      <ActionSheet
        visible={open}
        title={label}
        onClose={() => setOpen(false)}
        options={options.map((o) => ({
          label: o.label,
          description: o.description,
          selected: o.value === value,
          onPress: () => onChange(o.value),
        }))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: Spacing.xs },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 4,
  },
  flex: { flex: 1 },
});
