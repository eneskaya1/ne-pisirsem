import type { ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { TOUCH, colors, font, radius, spacing } from '@/theme';

export function Screen({
  children,
  footer,
  testID,
}: {
  children: ReactNode;
  footer?: ReactNode;
  testID?: string;
}) {
  return (
    <View style={styles.screen} testID={testID}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </View>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'olive';

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  style,
  accessibilityHint,
  testID,
  large,
}: {
  label: string;
  onPress: PressableProps['onPress'];
  variant?: ButtonVariant;
  icon?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
  testID?: string;
  large?: boolean;
}) {
  const v = VARIANTS[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.button,
        large && styles.buttonLarge,
        { backgroundColor: pressed ? v.pressed : v.bg, borderColor: v.border },
        disabled && styles.disabled,
        style,
      ]}
    >
      {icon ? (
        <Text style={[styles.buttonIcon, large && styles.buttonIconLarge]} aria-hidden>
          {icon}
        </Text>
      ) : null}
      <Text style={[large ? font.title : font.bodyStrong, { color: v.fg }, styles.buttonText]}>
        {label}
      </Text>
    </Pressable>
  );
}

const VARIANTS: Record<ButtonVariant, { bg: string; pressed: string; fg: string; border: string }> =
  {
    primary: {
      bg: colors.primary,
      pressed: colors.primaryPressed,
      fg: colors.onPrimary,
      border: colors.primary,
    },
    olive: { bg: colors.olive, pressed: '#3D4818', fg: colors.onPrimary, border: colors.olive },
    secondary: {
      bg: colors.surface,
      pressed: colors.surfaceAlt,
      fg: colors.primary,
      border: colors.primary,
    },
    ghost: {
      bg: 'transparent',
      pressed: colors.surfaceAlt,
      fg: colors.text,
      border: 'transparent',
    },
  };

export function Chip({
  label,
  selected,
  onPress,
  testID,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
      onPress={onPress}
      testID={testID}
      hitSlop={4}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.chipSelected,
        pressed && !selected && { backgroundColor: colors.surfaceAlt },
      ]}
    >
      <Text style={[font.small, styles.chipText, selected && styles.chipTextSelected]}>
        {selected ? '✓ ' : ''}
        {label}
      </Text>
    </Pressable>
  );
}

export function ChipRow({ children }: { children: ReactNode }) {
  return <View style={styles.chipRow}>{children}</View>;
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <Text accessibilityRole="header" style={[font.heading, styles.sectionTitle]}>
      {children}
    </Text>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function EmptyState({
  icon,
  title,
  body,
  children,
  testID,
}: {
  icon: string;
  title: string;
  body?: string;
  children?: ReactNode;
  testID?: string;
}) {
  return (
    <View style={styles.empty} testID={testID}>
      <Text style={styles.emptyIcon} aria-hidden>
        {icon}
      </Text>
      <Text style={[font.heading, styles.center]}>{title}</Text>
      {body ? <Text style={[font.body, styles.muted, styles.center]}>{body}</Text> : null}
      <View style={styles.emptyActions}>{children}</View>
    </View>
  );
}

export function Muted({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={style}>
      <Text style={[font.small, styles.muted]}>{children}</Text>
    </View>
  );
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.lg },
  footer: {
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    backgroundColor: colors.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    gap: spacing.sm,
  },
  button: {
    minHeight: TOUCH,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  buttonLarge: { minHeight: 88, borderRadius: radius.lg, paddingVertical: spacing.lg },
  buttonText: { textAlign: 'center', flexShrink: 1 },
  buttonIcon: { fontSize: 20 },
  buttonIconLarge: { fontSize: 30 },
  disabled: { opacity: 0.45 },
  chip: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipSelected: { backgroundColor: colors.olive, borderColor: colors.olive },
  chipText: { color: colors.text },
  chipTextSelected: { color: colors.onPrimary, fontWeight: '600' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  sectionTitle: { color: colors.text, marginBottom: spacing.xs },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  empty: { alignItems: 'center', paddingVertical: spacing.xxl, gap: spacing.sm },
  emptyIcon: { fontSize: 48 },
  emptyActions: { alignSelf: 'stretch', gap: spacing.sm, marginTop: spacing.md },
  muted: { color: colors.textMuted },
  center: { textAlign: 'center' },
});
