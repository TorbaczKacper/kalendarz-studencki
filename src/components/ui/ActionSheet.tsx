import { Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Radius, Spacing, useTheme } from '@/theme';

import { AppText } from './AppText';

export type ActionSheetOption = {
  label: string;
  onPress: () => void;
  /** Krótki opis pod etykietą (np. przykład użycia). */
  description?: string;
  destructive?: boolean;
  selected?: boolean;
};

type Props = {
  visible: boolean;
  title?: string;
  options: ActionSheetOption[];
  onClose: () => void;
};

/** Proste menu wysuwane od dołu (Alert na Androidzie obsługuje maks. 3 przyciski). Długie listy się przewijają. */
export function ActionSheet({ visible, title, options, onClose }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <View
          style={[
            styles.sheet,
            { backgroundColor: theme.card, paddingBottom: insets.bottom + Spacing.sm, maxHeight: height * 0.8 },
          ]}
          onStartShouldSetResponder={() => true}>
          {title ? (
            <AppText variant="label" color="textSecondary" style={styles.title}>
              {title}
            </AppText>
          ) : null}
          <ScrollView bounces={false}>
            {options.map((o, i) => (
              <Pressable
                key={`${i}-${o.label}`}
                onPress={() => {
                  onClose();
                  o.onPress();
                }}
                style={({ pressed }) => [styles.option, pressed && { backgroundColor: theme.cardElevated }]}>
                <AppText
                  variant={o.selected ? 'bodyBold' : 'body'}
                  color={o.destructive ? 'danger' : o.selected ? 'primary' : 'text'}>
                  {o.label}
                </AppText>
                {o.description ? (
                  <AppText variant="caption" color="textSecondary">
                    {o.description}
                  </AppText>
                ) : null}
              </Pressable>
            ))}
          </ScrollView>
          <Pressable onPress={onClose} style={styles.option}>
            <AppText variant="bodyBold" color="textSecondary">
              Anuluj
            </AppText>
          </Pressable>
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { borderTopLeftRadius: Radius.lg, borderTopRightRadius: Radius.lg, paddingTop: Spacing.sm },
  title: { paddingHorizontal: Spacing.xl, paddingVertical: Spacing.sm },
  option: { paddingHorizontal: Spacing.xl, paddingVertical: Spacing.md + 2, gap: 2 },
});
