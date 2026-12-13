import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { RECIPES } from '@data/index';

import { Button, Chip, ChipRow, Screen, SectionTitle } from '@/components/ui';
import { applyFilters } from '@/engine/filters';
import { useUserStore } from '@/store/user';
import { spacing } from '@/theme';
import {
  EMPTY_FILTERS,
  MEAL_TYPES,
  MEAT_TYPES,
  REGIONS,
  SEASONS,
  type Difficulty,
  type Filters,
  type TimeFilter,
} from '@/types';

const TIMES: TimeFilter[] = [15, 30, 60, 'over60'];
const DIFFICULTIES: Difficulty[] = [1, 2, 3];

function toggleIn<T>(list: T[], v: T): T[] {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
}

export default function FiltersScreen() {
  const { t } = useTranslation();
  const saved = useUserStore((s) => s.filters);
  const setFilters = useUserStore((s) => s.setFilters);
  const [f, setF] = useState<Filters>(saved);
  const count = applyFilters(RECIPES, f).length;

  const apply = () => {
    setFilters(f);
    router.back();
  };

  return (
    <Screen
      testID="filters-screen"
      footer={
        <View style={styles.footer}>
          <Button
            variant="secondary"
            label={t('common.clear')}
            onPress={() => setF(EMPTY_FILTERS)}
            style={styles.clear}
          />
          <Button
            label={count ? t('filters.showResults', { count }) : t('filters.noResults')}
            onPress={apply}
            style={styles.apply}
            testID="apply-filters"
          />
        </View>
      }
    >
      <SectionTitle>{t('filters.mealType')}</SectionTitle>
      <ChipRow>
        {MEAL_TYPES.map((m) => (
          <Chip
            key={m}
            label={t(`mealType.${m}`)}
            selected={f.mealTypes.includes(m)}
            onPress={() => setF({ ...f, mealTypes: toggleIn(f.mealTypes, m) })}
          />
        ))}
      </ChipRow>

      <SectionTitle>{t('filters.time')}</SectionTitle>
      <ChipRow>
        {TIMES.map((v) => (
          <Chip
            key={v}
            label={t(`time.${v}`)}
            selected={f.maxTime === v}
            onPress={() => setF({ ...f, maxTime: f.maxTime === v ? null : v })}
          />
        ))}
      </ChipRow>

      <SectionTitle>{t('filters.difficulty')}</SectionTitle>
      <ChipRow>
        {DIFFICULTIES.map((v) => (
          <Chip
            key={v}
            label={t(`difficulty.${v}`)}
            selected={f.difficulty === v}
            onPress={() => setF({ ...f, difficulty: f.difficulty === v ? null : v })}
          />
        ))}
      </ChipRow>

      <SectionTitle>{t('filters.diet')}</SectionTitle>
      <ChipRow>
        {(['vegetarian', 'vegan'] as const).map((v) => (
          <Chip
            key={v}
            label={t(`diet.${v}`)}
            selected={f.diet === v}
            onPress={() => setF({ ...f, diet: f.diet === v ? null : v })}
            testID={`filter-diet-${v}`}
          />
        ))}
      </ChipRow>

      <SectionTitle>{t('filters.meat')}</SectionTitle>
      <ChipRow>
        {MEAT_TYPES.map((v) => (
          <Chip
            key={v}
            label={t(`meat.${v}`)}
            selected={f.meatTypes.includes(v)}
            onPress={() => setF({ ...f, meatTypes: toggleIn(f.meatTypes, v) })}
          />
        ))}
      </ChipRow>

      <SectionTitle>{t('filters.region')}</SectionTitle>
      <ChipRow>
        {REGIONS.map((v) => (
          <Chip
            key={v}
            label={t(`region.${v}`)}
            selected={f.regions.includes(v)}
            onPress={() => setF({ ...f, regions: toggleIn(f.regions, v) })}
          />
        ))}
      </ChipRow>

      <SectionTitle>{t('filters.season')}</SectionTitle>
      <ChipRow>
        {SEASONS.map((v) => (
          <Chip
            key={v}
            label={t(`season.${v}`)}
            selected={f.seasons.includes(v)}
            onPress={() => setF({ ...f, seasons: toggleIn(f.seasons, v) })}
          />
        ))}
      </ChipRow>
    </Screen>
  );
}

const styles = StyleSheet.create({
  footer: { flexDirection: 'row', gap: spacing.md },
  clear: { flex: 1 },
  apply: { flex: 2 },
});
