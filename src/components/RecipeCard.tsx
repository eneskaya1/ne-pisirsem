import type { ReactNode } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { totalMinutes } from '@/engine/filters';
import { recipeDescription } from '@/i18n/format';
import { useLang } from '@/hooks/useLang';
import { MEAL_EMOJI, MEAL_TINT, colors, font, radius, spacing } from '@/theme';
import type { Recipe } from '@/types';

export function RecipeThumb({ recipe, size = 72 }: { recipe: Recipe; size?: number }) {
  const meal = recipe.mealType[0] ?? 'ana-yemek';
  if (recipe.imageUrl) {
    return (
      <Image
        source={{ uri: recipe.imageUrl }}
        style={{ width: size, height: size, borderRadius: radius.sm }}
        accessibilityIgnoresInvertColors
      />
    );
  }
  return (
    <View
      style={[
        styles.thumb,
        { width: size, height: size, backgroundColor: MEAL_TINT[meal] ?? colors.surfaceAlt },
      ]}
      aria-hidden
    >
      <Text style={{ fontSize: size * 0.48 }}>{MEAL_EMOJI[meal] ?? '🍽️'}</Text>
    </View>
  );
}

/** Time, difficulty and region as separate items: no "A · B · C" strings (DESIGN.md). */
export function RecipeMeta({ recipe, onTile }: { recipe: Recipe; onTile?: boolean }) {
  const { t } = useTranslation();
  const color = onTile ? colors.onTileMuted : colors.textMuted;
  const items = [
    `⏱ ${t('common.minutes', { count: totalMinutes(recipe) })}`,
    t(`difficulty.${recipe.difficulty}`),
    t(`region.${recipe.region}`),
  ];
  return (
    <View style={styles.metaRow}>
      {items.map((item) => (
        <Text key={item} style={[font.small, { color }]}>
          {item}
        </Text>
      ))}
    </View>
  );
}

export function RecipeCard({
  recipe,
  subtitle,
  onPress,
  right,
  testID,
  grouped,
  last,
}: {
  recipe: Recipe;
  subtitle?: string;
  onPress: () => void;
  right?: ReactNode;
  testID?: string;
  /** Row inside a `NavGroup` (one surface, hairline dividers) instead of a standalone card. */
  grouped?: boolean;
  last?: boolean;
}) {
  const lang = useLang();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${recipe.name_tr}. ${subtitle ?? recipeDescription(recipe, lang)}`}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.card,
        grouped && styles.grouped,
        grouped && !last && styles.divider,
        pressed && { backgroundColor: colors.surfaceAlt },
      ]}
    >
      <RecipeThumb recipe={recipe} />
      <View style={styles.body}>
        <Text style={[font.bodyStrong, styles.name]}>{recipe.name_tr}</Text>
        <RecipeMeta recipe={recipe} />
        <Text style={[font.small, styles.subtitle]} numberOfLines={2}>
          {subtitle ?? recipeDescription(recipe, lang)}
        </Text>
      </View>
      {right}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  thumb: { borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  card: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    alignItems: 'center',
    minHeight: 88,
  },
  grouped: { borderWidth: 0, borderRadius: 0, paddingHorizontal: spacing.lg },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  body: { flex: 1, gap: 2 },
  name: { color: colors.text },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.md },
  subtitle: { color: colors.text, marginTop: 2 },
});
