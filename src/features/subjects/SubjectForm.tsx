import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { Radius, Spacing, useTheme } from '@/theme';
import { MODULE_KINDS, MODULE_LABELS, SUBJECT_COLORS, type ModuleKind } from '@/types/domain';

import type { SubjectInput } from './repository';

type Props = {
  initial: SubjectInput;
  submitLabel: string;
  onSubmit: (input: SubjectInput) => Promise<void>;
  /** Dodatkowa treść pod przyciskiem (np. „Usuń przedmiot”). */
  footer?: React.ReactNode;
};

export function SubjectForm({ initial, submitLabel, onSubmit, footer }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState(initial.name);
  const [color, setColor] = useState(initial.color);
  const [modules, setModules] = useState<ModuleKind[]>(initial.modules);
  const [saving, setSaving] = useState(false);
  const [showErrors, setShowErrors] = useState(false);

  const nameError = name.trim() ? null : 'Podaj nazwę przedmiotu';
  const modulesError = modules.length > 0 ? null : 'Zaznacz co najmniej jeden moduł';

  const toggle = (kind: ModuleKind) =>
    setModules((prev) =>
      prev.includes(kind) ? prev.filter((k) => k !== kind) : MODULE_KINDS.filter((k) => k === kind || prev.includes(k)),
    );

  const submit = async () => {
    if (nameError || modulesError) {
      setShowErrors(true);
      return;
    }
    setSaving(true);
    try {
      await onSubmit({ name: name.trim(), color, modules });
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.xl }]}>
      <TextField
        label="Nazwa"
        value={name}
        onChangeText={setName}
        placeholder="np. Analiza matematyczna"
        maxLength={60}
        error={showErrors ? nameError : null}
      />

      <View style={styles.group}>
        <AppText variant="bodyBold">Kolor</AppText>
        <View style={styles.colors}>
          {SUBJECT_COLORS.map((c) => {
            const selected = c === color;
            return (
              <Pressable
                key={c}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={`Kolor ${c}`}
                onPress={() => setColor(c)}
                style={[styles.swatch, { backgroundColor: c, borderColor: selected ? theme.text : 'transparent' }]}>
                {selected ? <Ionicons name="checkmark" size={20} color="#FFFFFF" /> : null}
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.group}>
        <AppText variant="bodyBold">Moduły</AppText>
        <AppText variant="caption" color="textSecondary">
          Przy dodawaniu wpisu będzie można wybrać tylko zaznaczone moduły.
        </AppText>
        <View style={[styles.modules, { backgroundColor: theme.card, borderColor: theme.border }]}>
          {MODULE_KINDS.map((kind, i) => {
            const checked = modules.includes(kind);
            return (
              <Pressable
                key={kind}
                accessibilityRole="checkbox"
                accessibilityState={{ checked }}
                onPress={() => toggle(kind)}
                style={({ pressed }) => [
                  styles.moduleRow,
                  i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border },
                  pressed && { backgroundColor: theme.cardElevated },
                ]}>
                <Ionicons
                  name={checked ? 'checkbox' : 'square-outline'}
                  size={24}
                  color={checked ? theme.primary : theme.textSecondary}
                />
                <AppText>{MODULE_LABELS[kind]}</AppText>
              </Pressable>
            );
          })}
        </View>
        {showErrors && modulesError ? (
          <AppText variant="caption" color="danger">
            {modulesError}
          </AppText>
        ) : null}
      </View>

      <Button title={submitLabel} onPress={submit} disabled={saving} />
      {footer}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg, gap: Spacing.xl },
  group: { gap: Spacing.sm },
  colors: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  swatch: {
    width: 44,
    height: 44,
    borderRadius: Radius.pill,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modules: { borderRadius: Radius.lg, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  moduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
});
