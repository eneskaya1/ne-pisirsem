import { Link, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { INGREDIENTS, INGREDIENTS_BY_ID, RECIPES } from '@data/index';

import { RecipeCard } from '@/components/RecipeCard';
import { Chip, ChipRow, EmptyState, Muted, NavGroup, Screen, SectionTitle } from '@/components/ui';
import { SUGGESTION_WEIGHTS } from '@/config/suggestion';
import { activeFilterKeys, applyFilters } from '@/engine/filters';
import { rankByPantry, searchIngredients } from '@/engine/pantry';
import { useLang } from '@/hooks/useLang';
import { ingredientName } from '@/i18n/format';
import { useUserStore } from '@/store/user';
import { TOUCH, colors, font, radius, spacing } from '@/theme';

export default function PantryScreen() {
  const { t } = useTranslation();
  const lang = useLang();
  const pantry = useUserStore((s) => s.pantry);
  const toggle = useUserStore((s) => s.togglePantry);
  const clear = useUserStore((s) => s.clearPantry);
  const filters = useUserStore((s) => s.filters);
  const [query, setQuery] = useState('');

  const matches = useMemo(() => searchIngredients(query, INGREDIENTS, 24), [query]);
  const results = useMemo(
    () =>
      rankByPantry(
        applyFilters(RECIPES, filters),
        new Set(pantry),
        INGREDIENTS_BY_ID,
        SUGGESTION_WEIGHTS.maxMissingForPantry,
      ),
    [filters, pantry],
  );
  const activeFilters = activeFilterKeys(filters).length;
  const name = (id: string) => ingredientName(INGREDIENTS_BY_ID.get(id), lang, id);

  return (
    <Screen testID="pantry-screen">
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder={t('pantry.search')}
        placeholderTextColor={colors.textMuted}
        style={[font.body, styles.input]}
        accessibilityLabel={t('pantry.search')}
        autoCorrect={false}
        clearButtonMode="while-editing"
        testID="pantry-search"
      />

      {matches.length ? (
        <ChipRow>
          {matches.map((ing) => (
            <Chip
              key={ing.id}
              label={ingredientName(ing, lang)}
              selected={pantry.includes(ing.id)}
              onPress={() => toggle(ing.id)}
              testID={`ing-${ing.id}`}
            />
          ))}
        </ChipRow>
      ) : (
        <Muted>{t('pantry.noSearch', { q: query })}</Muted>
      )}

      {pantry.length ? (
        <View style={styles.selected}>
          <View style={styles.selectedHeader}>
            <Text style={[font.bodyStrong, { color: colors.text }]}>
              {t('pantry.selected', { count: pantry.length })}
            </Text>
            <Pressable accessibilityRole="button" onPress={clear} hitSlop={8} style={styles.link}>
              <Text style={[font.bodyStrong, { color: colors.primary }]}>{t('pantry.clear')}</Text>
            </Pressable>
          </View>
          <Text style={[font.small, { color: colors.text }]}>{pantry.map(name).join(', ')}</Text>
        </View>
      ) : null}

      <Muted>{t('pantry.staplesNote')}</Muted>
      {activeFilters ? (
        <Link href="/filters" asChild>
          <Pressable accessibilityRole="button" style={styles.link}>
            <Text style={[font.small, { color: colors.primary }]}>
              {t('home.activeFilters', { count: activeFilters })} ›
            </Text>
          </Pressable>
        </Link>
      ) : null}

      {pantry.length === 0 ? (
        <EmptyState icon="🧺" title={t('pantry.emptyPick')} />
      ) : results.length === 0 ? (
        <EmptyState
          icon="🤷"
          title={t('pantry.noMatch')}
          body={t('pantry.noMatchAction')}
          testID="pantry-no-match"
        />
      ) : (
        <View style={styles.results}>
          <SectionTitle>{t('pantry.results')}</SectionTitle>
          <NavGroup>
            {results.map(({ recipe, match }, i) => (
              <RecipeCard
                key={recipe.id}
                grouped
                last={i === results.length - 1}
                recipe={recipe}
                testID={`pantry-result-${recipe.id}`}
                subtitle={`${t('pantry.matched', {
                  have: match.have.length,
                  total: match.have.length + match.missing.length,
                })} · ${
                  match.missing.length
                    ? t('pantry.missing', { items: match.missing.map(name).join(', ') })
                    : t('pantry.allThere')
                }`}
                onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: recipe.id } })}
              />
            ))}
          </NavGroup>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: TOUCH + 4,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    color: colors.text,
  },
  selected: {
    backgroundColor: colors.accentSoft,
    padding: spacing.md,
    borderRadius: radius.md,
    gap: spacing.xs,
  },
  selectedHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  link: { minHeight: TOUCH, justifyContent: 'center' },
  results: { gap: spacing.sm },
});
