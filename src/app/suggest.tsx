import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { RECIPES } from '@data/index';

import { RecipeCard, RecipeMeta, RecipeThumb } from '@/components/RecipeCard';
import { CiniTile } from '@/components/Cini';
import { Button, EmptyState, NavGroup, Screen, SectionTitle } from '@/components/ui';
import { clearFilter, suggestRelaxations } from '@/engine/filters';
import { useLang } from '@/hooks/useLang';
import { useSuggestions } from '@/hooks/useSuggestions';
import { formatReasons, recipeDescription } from '@/i18n/format';
import { useSessionStore } from '@/store/session';
import { useUserStore } from '@/store/user';
import { EMPTY_FILTERS } from '@/types';
import { colors, font, radius, spacing } from '@/theme';

export default function SuggestScreen() {
  const { t } = useTranslation();
  const lang = useLang();
  const list = useSuggestions();
  const filters = useUserStore((s) => s.filters);
  const setFilters = useUserStore((s) => s.setFilters);
  const reject = useSessionStore((s) => s.reject);
  const shuffle = useSessionStore((s) => s.shuffle);
  // The dish shown before the last Shuffle / Not-this-one; skipped so the user always sees a change.
  const [skipId, setSkipId] = useState<string | null>(null);

  if (list.length === 0) {
    const relax = suggestRelaxations(RECIPES, filters);
    return (
      <Screen testID="suggest-empty">
        <EmptyState icon="🤔" title={t('suggest.emptyTitle')} body={t('suggest.emptyBody')}>
          {relax.slice(0, 3).map((r) => (
            <Button
              key={r.key}
              variant="secondary"
              label={t('suggest.removeFilter', {
                name: t(`filterNames.${r.key}`),
                count: r.count,
              })}
              onPress={() => setFilters(clearFilter(filters, r.key))}
              testID={`relax-${r.key}`}
            />
          ))}
          <Button label={t('suggest.clearAll')} onPress={() => setFilters(EMPTY_FILTERS)} />
        </EmptyState>
      </Screen>
    );
  }

  const current = list.find((s) => s.recipe.id !== skipId) ?? list[0]!;
  const others = list.filter((s) => s !== current).slice(0, 3);
  const onlyRecent = list.every((s) => s.reasons.some((r) => r.code === 'recentlyCooked'));
  const r = current.recipe;

  return (
    <Screen
      testID="suggest-screen"
      footer={
        <>
          <Button
            label={t('suggest.goToRecipe')}
            icon="📖"
            onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: r.id } })}
            testID="go-to-recipe"
          />
          <View style={styles.row}>
            <Button
              variant="secondary"
              icon="🔀"
              label={t('suggest.shuffle')}
              onPress={() => {
                setSkipId(r.id);
                shuffle();
              }}
              style={styles.flex}
              testID="shuffle"
            />
            <Button
              variant="secondary"
              icon="✕"
              label={t('suggest.notThis')}
              accessibilityHint={t('suggest.notThisHint')}
              onPress={() => {
                setSkipId(r.id);
                reject(r.id);
              }}
              style={styles.flex}
              testID="not-this"
            />
          </View>
        </>
      }
    >
      {onlyRecent ? (
        <Text style={[font.small, styles.notice]}>{t('suggest.onlyRecent')}</Text>
      ) : null}
      <CiniTile>
        <RecipeThumb recipe={r} size={64} />
        <Text style={[font.hero, styles.name]} testID="suggestion-name">
          {r.name_tr}
        </Text>
        <RecipeMeta recipe={r} onTile />
        <View style={styles.reason}>
          <Text style={[font.smallStrong, { color: colors.accent }]} testID="suggestion-reason">
            ✓ {formatReasons(current.reasons, t, lang)}
          </Text>
        </View>
      </CiniTile>
      <Text style={[font.body, styles.desc]}>{recipeDescription(r, lang)}</Text>

      {others.length ? (
        <View style={styles.others}>
          <SectionTitle>{t('suggest.alternatives')}</SectionTitle>
          <NavGroup>
            {others.map((s, i) => (
              <RecipeCard
                key={s.recipe.id}
                grouped
                last={i === others.length - 1}
                recipe={s.recipe}
                subtitle={formatReasons(s.reasons, t, lang)}
                onPress={() =>
                  router.push({ pathname: '/recipe/[id]', params: { id: s.recipe.id } })
                }
              />
            ))}
          </NavGroup>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
  name: { color: colors.onPrimary, marginTop: spacing.sm },
  desc: { color: colors.text, maxWidth: 560 },
  reason: {
    alignSelf: 'flex-start',
    marginTop: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  notice: {
    color: colors.text,
    backgroundColor: colors.primarySoft,
    padding: spacing.md,
    borderRadius: radius.sm,
  },
  others: { gap: spacing.sm },
});
