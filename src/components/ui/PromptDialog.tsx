import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type KeyboardTypeOptions,
} from 'react-native';

import { Radius, Spacing, useTheme } from '@/theme';

import { AppText } from './AppText';

type Props = {
  visible: boolean;
  title: string;
  initialValue?: string;
  placeholder?: string;
  confirmLabel?: string;
  /** Np. 'decimal-pad' dla liczb. */
  keyboardType?: KeyboardTypeOptions;
  /** Tekst pod polem (np. jednostka). */
  hint?: string;
  onConfirm: (value: string) => void;
  onClose: () => void;
};

/** Okno z jednym polem tekstowym (zamiennik Alert.prompt, który działa tylko na iOS). */
export function PromptDialog(props: Props) {
  // Remount przy każdym otwarciu resetuje wpisany tekst do initialValue.
  return props.visible ? <PromptDialogInner {...props} /> : null;
}

function PromptDialogInner({
  title,
  initialValue = '',
  placeholder,
  confirmLabel = 'Zapisz',
  keyboardType,
  hint,
  onConfirm,
  onClose,
}: Props) {
  const theme = useTheme();
  const [value, setValue] = useState(initialValue);
  const trimmed = value.trim();

  const confirm = () => {
    if (!trimmed) return;
    onClose();
    onConfirm(trimmed);
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={styles.backdrop}>
        <View style={[styles.dialog, { backgroundColor: theme.card }]}>
          <AppText variant="heading">{title}</AppText>
          <TextInput
            value={value}
            onChangeText={setValue}
            placeholder={placeholder}
            placeholderTextColor={theme.textSecondary}
            autoFocus
            maxLength={60}
            onSubmitEditing={confirm}
            returnKeyType="done"
            keyboardType={keyboardType}
            selectTextOnFocus
            style={[styles.input, { color: theme.text, backgroundColor: theme.cardElevated }]}
          />
          {hint ? (
            <AppText variant="caption" color="textSecondary">
              {hint}
            </AppText>
          ) : null}
          <View style={styles.buttons}>
            <Pressable onPress={onClose} hitSlop={8}>
              <AppText variant="bodyBold" color="textSecondary">
                Anuluj
              </AppText>
            </Pressable>
            <Pressable onPress={confirm} disabled={!trimmed} hitSlop={8}>
              <AppText variant="bodyBold" color={trimmed ? 'primary' : 'textSecondary'}>
                {confirmLabel}
              </AppText>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', padding: Spacing.xl, backgroundColor: 'rgba(0,0,0,0.45)' },
  dialog: { borderRadius: Radius.lg, padding: Spacing.xl, gap: Spacing.lg },
  input: { borderRadius: Radius.md, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm + 2, fontSize: 16 },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end', gap: Spacing.xl },
});
