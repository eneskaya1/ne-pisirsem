import { Link, router } from 'expo-router';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useTranslation } from 'react-i18next';

import { CiniTile } from '@/components/Cini';
import { Chip, ChipRow, NavGroup, NavRow, Screen, SectionTitle } from '@/components/ui';
import { activeFilterKeys } from '@/engine/filters';
import { cityById, fastPhase } from '@/engine/ramadan';
import { useNow } from '@/hooks/useNow';
import { formatLeft } from '@/i18n/format';
import { useUserStore } from '@/store/user';
import { LAYOUT, TOUCH, colors, font, spacing } from '@/theme';
import type { Filters, MealType } from '@/types';

const QUICK_MEALS: MealType[] = ['kahvalti', 'corba', 'ana-yemek', 'zeytinyagli', 'tatli'];

export default function Home() {
  const { t } = useTranslation();
  const filters = useUserStore((s) => s.filters);
  const setFilters = useUserStore((s) => s.setFilters);
  const favCount = useUserStore((s) => s.favorites.length);
  const activeCount = activeFilterKeys(filters).length;
  const ramadan = useUserStore((s) => s.ramadan);
  const now = useNow(ramadan.on ? 30000 : null);
  // In Ramadan mode the row moves to the top and counts down to iftar (or to imsak at night).
  const phase = ramadan.on ? fastPhase(now, cityById(ramadan.cityId)) : null;
  const ramadanRow = (last?: boolean) => (
    <NavRow
      icon="🌙"
      title={t('ramadan.title')}
      sub={
        phase
          ? t(phase.kind === 'fasting' ? 'ramadan.toIftar' : 'ramadan.toImsak', {
              left: formatLeft(now, phase.until, t),
            })
          : t('ramadan.homeSub')
      }
      onPress={() => router.push('/ramadan')}
      testID="tile-ramadan"
      last={last}
    />
  );
  // Desktop browsers: the tile becomes a wall panel on the left, everything else on the right.
  const twoColumn = useWindowDimensions().width >= LAYOUT.twoColumnAt;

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
    <Screen testID="home-screen" wide>
      <View style={twoColumn ? styles.columns : styles.stack}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('home.suggestButton')}
          accessibilityHint={t('home.suggestHint')}
          onPress={() => router.push('/suggest')}
          testID="suggest-button"
          style={twoColumn ? styles.heroColumn : undefined}
        >
          {({ pressed }) => (
            <CiniTile
              pressed={pressed}
              patternHeight={twoColumn ? 240 : 132}
              style={styles.hero}
              bandStyle={twoColumn ? styles.heroBandWide : undefined}
            >
              <Text style={[twoColumn ? font.questionWide : font.question, styles.heroTitle]}>
                {t('home.suggestButton')}
              </Text>
              <Text style={[twoColumn ? font.heading : font.body, styles.heroSub]}>
                {t('home.suggestHint')}
              </Text>
            </CiniTile>
          )}
        </Pressable>

        <View style={twoColumn ? styles.sideColumn : styles.stack}>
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
            {ramadan.on ? ramadanRow() : null}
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
              last={ramadan.on}
            />
            {ramadan.on ? null : ramadanRow(true)}
          </NavGroup>
        </View>
      </View>
    </Screen>
  );
}

function clearOf(patch: Partial<Filters>): Partial<Filters> {
  return Object.fromEntries(
    Object.entries(patch).map(([k, v]) => [k, Array.isArray(v) ? [] : null]),
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.lg },
  columns: { flexDirection: 'row', gap: spacing.xxl, alignItems: 'stretch' },
  heroColumn: { flex: 11 },
  sideColumn: { flex: 10, gap: spacing.lg },
  hero: { flexGrow: 1 },
  heroBandWide: { padding: spacing.xxl, gap: spacing.md },
  heroTitle: { color: colors.onPrimary },
  heroSub: { color: colors.onTileMuted },
  filterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: -spacing.sm,
  },
  link: { minHeight: TOUCH, justifyContent: 'center' },
});
