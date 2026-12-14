import { Link, router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { CiniTile } from '@/components/Cini';
import { Chip, ChipRow, NavGroup, NavRow, Screen, SectionTitle } from '@/components/ui';
import { activeFilterKeys } from '@/engine/filters';
import { useUserStore } from '@/store/user';
import { TOUCH, colors, font, spacing } from '@/theme';
import type { Filters, MealType } from '@/types';

const QUICK_MEALS: MealType[] = ['kahvalti', 'corba', 'ana-yemek', 'zeytinyagli', 'tatli'];

export default function Home() {
  const { t } = useTranslation();
  const filters = useUserStore((s) => s.filters);
  const setFilters = useUserStore((s) => s.setFilters);
  const favCount = useUserStore((s) => s.favorites.length);
  const activeCount = activeFilterKeys(filters).length;

  const toggleMeal = (m: MealType) =>
    setFilters({
      ...filters,
      mealTypes: filters.mealTypes.includes(m)
        ? filters.mealTypes.filter((x) => x !== m)
        : [...filters.mealTypes, m],
    });
  const toggle = (patch: Partial<Filters>, on: boolean) =>
    setFilters({ ...filters, ...(on ? patch : clearOf(patch)) });

  return (
    <Screen testID="home-screen">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('home.suggestButton')}
        accessibilityHint={t('home.suggestHint')}
        onPress={() => router.push('/suggest')}
        testID="suggest-button"
      >
        {({ pressed }) => (
          <CiniTile pressed={pressed} style={styles.hero}>
            <Text style={styles.heroIcon} aria-hidden>
              🍲
            </Text>
            <Text style={[font.display, styles.heroTitle]}>{t('home.suggestButton')}</Text>
            <Text style={[font.body, styles.heroSub]}>{t('home.suggestHint')}</Text>
          </CiniTile>
        )}
      </Pressable>

      <View style={styles.filterHeader}>
        <SectionTitle>{t('home.quickFilters')}</SectionTitle>
        <Link href="/filters" asChild>
          <Pressable accessibilityRole="button" hitSlop={8} style={styles.link}>
            <Text style={[font.bodyStrong, { color: colors.primary }]}>
              {t('home.allFilters')}
              {activeCount ? ` (${activeCount})` : ''} ›
            </Text>
          </Pressable>
        </Link>
      </View>
      <ChipRow>
        {QUICK_MEALS.map((m) => (
          <Chip
            key={m}
            label={t(`mealType.${m}`)}
            selected={filters.mealTypes.includes(m)}
            onPress={() => toggleMeal(m)}
            testID={`quick-${m}`}
          />
        ))}
        <Chip
          label={t('quick.under30')}
          selected={filters.maxTime === 30}
          onPress={() => toggle({ maxTime: 30 }, filters.maxTime !== 30)}
          testID="quick-under30"
        />
        <Chip
          label={t('quick.vegetarian')}
          selected={filters.diet === 'vegetarian'}
          onPress={() => toggle({ diet: 'vegetarian' }, filters.diet !== 'vegetarian')}
          testID="quick-vegetarian"
        />
      </ChipRow>

      <NavGroup>
        <NavRow
          icon="🧺"
          title={t('home.pantryTitle')}
          sub={t('home.pantrySub')}
          onPress={() => router.push('/pantry')}
          testID="tile-pantry"
        />
        <NavRow
          icon="🍽️"
          title={t('home.menuTitle')}
          sub={t('home.menuSub')}
          onPress={() => router.push('/menu')}
          testID="tile-menu"
        />
        <NavRow
          icon="🗓️"
          title={t('home.plannerTitle')}
          sub={t('home.plannerSub')}
          onPress={() => router.push('/planner')}
          testID="tile-planner"
        />
        <NavRow
          icon="🌿"
          title={t('home.seasonTitle')}
          sub={t('home.seasonSub')}
          onPress={() => router.push('/season')}
          testID="tile-season"
        />
        <NavRow
          icon="❤️"
          title={favCount ? `${t('home.favorites')} (${favCount})` : t('home.favorites')}
          onPress={() => router.push('/favorites')}
          testID="nav-favorites"
        />
        <NavRow
          icon="🛒"
          title={t('home.shopping')}
          onPress={() => router.push('/shopping')}
          testID="nav-shopping"
          last
        />
      </NavGroup>
    </Screen>
  );
}

function clearOf(patch: Partial<Filters>): Partial<Filters> {
  return Object.fromEntries(
    Object.entries(patch).map(([k, v]) => [k, Array.isArray(v) ? [] : null]),
  );
}

const styles = StyleSheet.create({
  hero: { minHeight: 196, justifyContent: 'flex-end' },
  heroIcon: { fontSize: 36, marginBottom: spacing.sm },
  heroTitle: { color: colors.onPrimary },
  heroSub: { color: colors.onTileMuted },
  filterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: -spacing.sm,
    marginTop: spacing.sm,
  },
  link: { minHeight: TOUCH, justifyContent: 'center' },
});
