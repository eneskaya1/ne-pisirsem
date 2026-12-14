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

import Svg, { Path } from 'react-native-svg';

import { LAYOUT, TOUCH, colors, font, radius, spacing } from '@/theme';

/** Drawn rather than typed: the "›" glyph varies by font. */
export function Chevron({ color = colors.primary }: { color?: string }) {
  return (
    <Svg width={10} height={16} viewBox="0 0 10 16" aria-hidden>
      <Path d="M2 2l6 6-6 6" stroke={color} strokeWidth={2.2} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

/** Circular "swap" arrow, drawn so it looks the same in every font. */
export function SwapIcon({ color = colors.primary }: { color?: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" aria-hidden>
      <Path
        d="M20 12a8 8 0 1 1-2.34-5.66M20 4v4.5h-4.5"
        stroke={color}
        strokeWidth={2.2}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function CloseIcon({ color = colors.primary }: { color?: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 18 18" aria-hidden>
      <Path d="M3 3l12 12M15 3L3 15" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
    </Svg>
  );
}

/**
 * A screen: scrolling content in a centred reading column, with an optional fixed footer aligned to
 * the same column. `wide` is for the two-column home on desktop browsers.
 */
export function Screen({
  children,
  footer,
  testID,
  wide,
}: {
  children: ReactNode;
  footer?: ReactNode;
  testID?: string;
  wide?: boolean;
}) {
  const column = { maxWidth: wide ? LAYOUT.wide : LAYOUT.content };
  return (
    <View style={styles.screen} testID={testID}>
      <ScrollView
        contentContainerStyle={[styles.scroll, styles.column, column]}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
      {footer ? (
        <View style={styles.footer}>
          <View style={[styles.footerInner, styles.column, column]}>{footer}</View>
        </View>
      ) : null}
    </View>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'accent';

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
    accent: {
      bg: colors.accent,
      pressed: colors.accentPressed,
      fg: colors.onPrimary,
      border: colors.accent,
    },
    secondary: {
      bg: colors.surface,
      pressed: colors.primarySoft,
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
  fill,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  testID?: string;
  /** Stretch to the parent's width with the label centred, for chips laid out as a grid. */
  fill?: boolean;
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
        fill && styles.chipFill,
        selected && styles.chipSelected,
        pressed && !selected && { backgroundColor: colors.surfaceAlt },
      ]}
    >
      <Text
        style={[
          selected ? font.smallStrong : font.small,
          styles.chipText,
          selected && styles.chipTextSelected,
        ]}
      >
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

/** A grouped list of destinations: one surface, hairline separators (not a grid of cards). */
export function NavGroup({ children }: { children: ReactNode }) {
  return <View style={styles.navGroup}>{children}</View>;
}

export function NavRow({
  icon,
  title,
  sub,
  onPress,
  last,
  testID,
}: {
  icon: string;
  title: string;
  sub?: string;
  onPress: () => void;
  last?: boolean;
  testID?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={sub ? `${title}. ${sub}` : title}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.navRow,
        !last && styles.navRowDivider,
        pressed && { backgroundColor: colors.surfaceAlt },
      ]}
    >
      <Text style={styles.navIcon} aria-hidden>
        {icon}
      </Text>
      <View style={styles.navBody}>
        <Text style={[font.bodyStrong, { color: colors.text }]}>{title}</Text>
        {sub ? <Text style={[font.small, styles.muted]}>{sub}</Text> : null}
      </View>
      <Chevron />
    </Pressable>
  );
}

export function Muted({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={style}>
      <Text style={[font.small, styles.muted]}>{children}</Text>
    </View>
  );
}

/** Round icon button; the label is spoken by screen readers. */
export function IconButton({
  icon,
  label,
  onPress,
  testID,
}: {
  icon: ReactNode;
  label: string;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.iconButton,
        pressed && { backgroundColor: colors.surfaceAlt },
      ]}
    >
      {icon}
    </Pressable>
  );
}

export const styles = StyleSheet.create({
  iconButton: {
    width: TOUCH,
    height: TOUCH,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  screen: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.lg },
  column: { width: '100%', alignSelf: 'center' },
  footer: {
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    backgroundColor: colors.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  footerInner: { gap: spacing.sm, paddingHorizontal: spacing.lg },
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
  chipFill: { alignItems: 'center', paddingHorizontal: spacing.xs },
  chipSelected: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { color: colors.text },
  chipTextSelected: { color: colors.onPrimary },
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
  navGroup: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  navRow: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  navRowDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  navIcon: { fontSize: 24, width: 32, textAlign: 'center' },
  navBody: { flex: 1, gap: 2 },
  empty: { alignItems: 'center', paddingVertical: spacing.xxl, gap: spacing.sm },
  emptyIcon: { fontSize: 48 },
  emptyActions: { alignSelf: 'stretch', gap: spacing.sm, marginTop: spacing.md },
  muted: { color: colors.textMuted },
  center: { textAlign: 'center' },
});
