import { Pressable, StyleSheet, type PressableProps } from 'react-native';

import { Radius, Spacing, useTheme } from '@/theme';

import { AppText } from './AppText';

type Props = Omit<PressableProps, 'children'> & {
  title: string;
  variant?: 'primary' | 'secondary';
};

export function Button({ title, variant = 'primary', disabled, style, ...rest }: Props) {
  const theme = useTheme();
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      style={(state) => [
        styles.button,
        { backgroundColor: primary ? theme.primary : theme.cardElevated },
        (state.pressed || disabled) && { opacity: disabled ? 0.4 : 0.8 },
        typeof style === 'function' ? style(state) : style,
      ]}
      {...rest}>
      <AppText variant="bodyBold" style={{ color: primary ? theme.primaryText : theme.text }}>
        {title}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
});
