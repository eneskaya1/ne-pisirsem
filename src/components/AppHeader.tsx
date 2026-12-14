import type { NativeStackHeaderProps } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Svg, { Path, Polygon } from 'react-native-svg';

import { starPoints } from '@/components/Cini';
import { LanguageToggle } from '@/components/LanguageToggle';
import { FONT_FAMILY, LAYOUT, TOUCH, colors, spacing } from '@/theme';

/** The app's mark: one cobalt star from the tile, with its turquoise inlay. */
export function BrandMark({ size = 26 }: { size?: number }) {
  const c = size / 2;
  return (
    <Svg width={size} height={size} aria-hidden>
      <Polygon points={starPoints(c, c, c)} fill={colors.primary} />
      <Polygon
        points={starPoints(c, c, c * 0.42)}
        fill="none"
        stroke={colors.tileInlay}
        strokeWidth={1.4}
      />
    </Svg>
  );
}

/** Home's header title: the mark and the app name. */
export function BrandTitle({ children }: { children?: string }) {
  return (
    <View style={styles.brand}>
      <BrandMark />
      <Text style={styles.title} accessibilityRole="header">
        {children}
      </Text>
    </View>
  );
}

function BackArrow() {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" aria-hidden>
      <Path
        d="M19 12H5m6-6-6 6 6 6"
        stroke={colors.primary}
        strokeWidth={2.2}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/**
 * Header for the web build. The native header spans the whole window, which on a desktop browser
 * puts the title and the language toggle far from the centred content; this one lines up with it.
 */
export function WebHeader({ navigation, route, options, back }: NativeStackHeaderProps) {
  const { t } = useTranslation();
  const isHome = route.name === 'index';
  const title = typeof options.title === 'string' ? options.title : '';
  return (
    <View style={styles.bar}>
      <View style={[styles.row, { maxWidth: isHome ? LAYOUT.wide : LAYOUT.content }]}>
        {back ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            onPress={() => navigation.goBack()}
            hitSlop={8}
            style={styles.back}
            testID="header-back"
          >
            <BackArrow />
          </Pressable>
        ) : null}
        {isHome ? (
          <BrandTitle>{title}</BrandTitle>
        ) : (
          <Text style={[styles.title, styles.shrink]} numberOfLines={1} accessibilityRole="header">
            {title}
          </Text>
        )}
        <View style={styles.spacer} />
        <LanguageToggle />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.bg },
  row: {
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  back: {
    minWidth: TOUCH,
    minHeight: TOUCH,
    marginLeft: -spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { color: colors.text, fontFamily: FONT_FAMILY.extrabold, fontSize: 20 },
  shrink: { flexShrink: 1 },
  spacer: { flex: 1 },
});
