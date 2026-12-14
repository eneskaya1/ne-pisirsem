import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { INGREDIENTS_BY_ID, PRODUCE, RECIPES } from '@data/index';

import { RecipeCard } from '@/components/RecipeCard';
import { Chip, Screen, SectionTitle } from '@/components/ui';
import { monthOf, produceArriving, produceInSeason, seasonalMatch } from '@/engine/season';
import { useLang } from '@/hooks/useLang';
import { ingredientName, produceList } from '@/i18n/format';
import { colors, font, radius, spacing } from '@/theme';

const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export default function SeasonScreen() {
  const { t } = useTranslation();
  const lang = useLang();
  const [month, setMonth] = useState(() => monthOf(Date.now()));

  const fresh = produceInSeason(PRODUCE, month);
  const arriving = new Set(produceArriving(PRODUCE, month));
  // Dishes whose fresh ingredients are all in season this month, most seasonal first.
  const dishes = RECIPES.map((r) => ({ r, m: seasonalMatch(r, month, PRODUCE) }))
    .filter(({ m }) => m.inSeason.length > 0 && m.outOfSeason.length === 0)
    .sort(
      (a, b) =>
        b.m.inSeason.length - a.m.inSeason.length || a.r.name_tr.localeCompare(b.r.name_tr, 'tr'),
    );

  return (
    <Screen testID="season-screen">
      <Text style={[font.body, { color: colors.textMuted }]}>{t('seasonCal.subtitle')}</Text>
      {/* Six by two, like a wall calendar, at every width. */}
      <View style={styles.months}>
        {MONTHS.map((m) => (
          <View key={m} style={styles.month}>
            <Chip
              fill
              label={t(`planner.months.${m - 1}`)}
              selected={m === month}
              onPress={() => setMonth(m)}
              testID={`month-${m}`}
            />
          </View>
        ))}
      </View>

      <SectionTitle>
        {t('seasonCal.freshIn', { month: t(`seasonCal.monthsIn.${month - 1}`) })}
      </SectionTitle>
      <View style={styles.pills}>
        {fresh.map((id) => (
          <View
            key={id}
            style={[styles.pill, arriving.has(id) && styles.pillNew]}
            testID={`produce-${id}`}
          >
            <Text style={[font.bodyStrong, { color: colors.text }]}>
              {ingredientName(INGREDIENTS_BY_ID.get(id), lang, id)}
            </Text>
            {arriving.has(id) ? (
              <Text style={[font.caption, styles.newLabel]}>{t('seasonCal.arriving')}</Text>
            ) : null}
          </View>
        ))}
      </View>
      <Text style={[font.small, { color: colors.textMuted }]}>{t('seasonCal.note')}</Text>

      <View style={styles.section}>
        <SectionTitle>{t('seasonCal.dishes')}</SectionTitle>
        <Text style={[font.small, { color: colors.textMuted }]}>{t('seasonCal.dishesHint')}</Text>
        {dishes.length === 0 ? (
          <Text style={[font.body, { color: colors.textMuted }]}>{t('seasonCal.noDishes')}</Text>
        ) : (
          dishes.map(({ r, m }) => (
            <RecipeCard
              key={r.id}
              recipe={r}
              subtitle={t('reasons.inSeasonWith', { items: produceList(m.inSeason, lang) })}
              onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: r.id } })}
              testID={`season-dish-${r.id}`}
            />
          ))
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  months: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  month: { flexBasis: '14%', flexGrow: 1 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillNew: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  newLabel: { color: colors.accent },
  section: { gap: spacing.sm },
});
