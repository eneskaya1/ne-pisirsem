import { Link, router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button, Chip, ChipRow, Screen, SectionTitle } from '@/components/ui';
import { activeFilterKeys } from '@/engine/filters';
import { useUserStore } from '@/store/user';
import { TOUCH, colors, font, radius, spacing } from '@/theme';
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
      <Text style={[font.display, styles.greeting]}>{t('home.greeting')}</Text>

      <Button
        large
        icon="🍲"
        label={t('home.suggestButton')}
        accessibilityHint={t('home.suggestHint')}
        onPress={() => router.push('/suggest')}
        testID="suggest-button"
      />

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

      <View style={styles.tiles}>
        <Tile
          icon="🧺"
          title={t('home.pantryTitle')}
          sub={t('home.pantrySub')}
          onPress={() => router.push('/pantry')}
          testID="tile-pantry"
        />
        <Tile
          icon="🍽️"
          title={t('home.menuTitle')}
          sub={t('home.menuSub')}
          onPress={() => router.push('/menu')}
          testID="tile-menu"
        />
      </View>

      <View style={styles.row}>
        <Button
          variant="secondary"
          icon="♡"
          label={favCount ? `${t('home.favorites')} (${favCount})` : t('home.favorites')}
          onPress={() => router.push('/favorites')}
          style={styles.flex}
        />
        <Button
          variant="secondary"
          icon="🛒"
          label={t('home.shopping')}
          onPress={() => router.push('/shopping')}
          style={styles.flex}
        />
      </View>
    </Screen>
  );
}

function clearOf(patch: Partial<Filters>): Partial<Filters> {
  return Object.fromEntries(
    Object.entries(patch).map(([k, v]) => [k, Array.isArray(v) ? [] : null]),
  );
}

function Tile({
  icon,
  title,
  sub,
  onPress,
  testID,
}: {
  icon: string;
  title: string;
  sub: string;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${sub}`}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [styles.tile, pressed && { backgroundColor: colors.surfaceAlt }]}
    >
      <Text style={styles.tileIcon} aria-hidden>
        {icon}
      </Text>
      <Text style={[font.heading, { color: colors.text }]}>{title}</Text>
      <Text style={[font.small, { color: colors.textMuted }]}>{sub}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  greeting: { color: colors.text, marginTop: spacing.sm },
  filterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: -spacing.sm,
  },
  link: { minHeight: TOUCH, justifyContent: 'center' },
  tiles: { flexDirection: 'row', gap: spacing.md },
  tile: {
    flex: 1,
    minHeight: 140,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.xs,
  },
  tileIcon: { fontSize: 32, marginBottom: spacing.xs },
  row: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
});
