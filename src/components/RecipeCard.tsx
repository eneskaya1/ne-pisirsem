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
        style={{ width: size, height: size, borderRadius: radius.md }}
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

export function RecipeMeta({ recipe }: { recipe: Recipe }) {
  const { t } = useTranslation();
  return (
    <Text style={[font.small, styles.meta]}>
      ⏱ {t('common.minutes', { count: totalMinutes(recipe) })} ·{' '}
      {t(`difficulty.${recipe.difficulty}`)} · {t(`region.${recipe.region}`)}
    </Text>
  );
}

export function RecipeCard({
  recipe,
  subtitle,
  onPress,
  right,
  testID,
}: {
  recipe: Recipe;
  subtitle?: string;
  onPress: () => void;
  right?: ReactNode;
  testID?: string;
}) {
  const lang = useLang();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${recipe.name_tr}. ${subtitle ?? recipeDescription(recipe, lang)}`}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [styles.card, pressed && { backgroundColor: colors.surfaceAlt }]}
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
  thumb: { borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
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
  body: { flex: 1, gap: 2 },
  name: { color: colors.text },
  meta: { color: colors.textMuted },
  subtitle: { color: colors.text },
});
