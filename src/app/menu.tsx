import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { INGREDIENTS_BY_ID, RECIPES } from '@data/index';

import { RecipeCard } from '@/components/RecipeCard';
import { Button, EmptyState, Screen } from '@/components/ui';
import { COURSES, buildMenu, menuMinutes, type Course, type Menu } from '@/engine/menu';
import { recipeToShopping } from '@/engine/shopping';
import { useUserStore } from '@/store/user';
import { TOUCH, colors, font, radius, spacing } from '@/theme';
import type { Recipe } from '@/types';

export default function MenuScreen() {
  const { t } = useTranslation();
  const diet = useUserStore((s) => s.filters.diet);
  const history = useUserStore((s) => s.history);
  const setFilters = useUserStore((s) => s.setFilters);
  const filters = useUserStore((s) => s.filters);
  const addToShopping = useUserStore((s) => s.addToShopping);
  const [locked, setLocked] = useState<Course[]>([]);
  const [menu, setMenu] = useState<Menu>(() => buildMenu(RECIPES, { diet, history }));
  const [toast, setToast] = useState<string | null>(null);

  const lockedRecipes = (keep: Course[]) =>
    Object.fromEntries(keep.map((c) => [c, menu[c]]).filter(([, r]) => r)) as Partial<
      Record<Course, Recipe>
    >;

  const rebuild = () =>
    setMenu(buildMenu(RECIPES, { diet, history, locked: lockedRecipes(locked) }));
  const swap = (course: Course) => {
    const current = menu[course];
    setMenu(
      buildMenu(RECIPES, {
        diet,
        history,
        locked: lockedRecipes(COURSES.filter((c) => c !== course)),
        exclude: current ? { [course]: [current.id] } : {},
      }),
    );
  };
  const toggleLock = (course: Course) =>
    setLocked((l) => (l.includes(course) ? l.filter((c) => c !== course) : [...l, course]));

  const picked = COURSES.map((c) => menu[c]).filter((r): r is Recipe => !!r);

  if (picked.length === 0) {
    return (
      <Screen>
        <EmptyState icon="🍽️" title={t('menu.empty')}>
          <Button
            label={t('menu.emptyAction')}
            onPress={() => {
              setFilters({ ...filters, diet: null });
              setMenu(buildMenu(RECIPES, { history }));
            }}
          />
        </EmptyState>
      </Screen>
    );
  }

  const addAll = () => {
    const inputs = picked.flatMap((r) => recipeToShopping(r, INGREDIENTS_BY_ID));
    addToShopping(inputs);
    setToast(t('recipe.addedToList', { count: inputs.length }));
  };

  return (
    <Screen
      testID="menu-screen"
      footer={
        <>
          {toast ? (
            <Text style={[font.bodyStrong, styles.toast]} accessibilityLiveRegion="polite">
              {toast}
            </Text>
          ) : null}
          <View style={styles.row}>
            <Button
              variant="secondary"
              icon="🔄"
              label={t('menu.rebuild')}
              onPress={rebuild}
              style={styles.flex}
              testID="menu-rebuild"
            />
            <Button
              icon="🛒"
              label={t('home.shopping')}
              accessibilityHint={t('menu.addAll')}
              onPress={addAll}
              style={styles.flex}
              testID="menu-add-all"
            />
          </View>
        </>
      }
    >
      <Text style={[font.body, { color: colors.textMuted }]}>{t('menu.subtitle')}</Text>
      <Text style={[font.bodyStrong, { color: colors.olive }]}>
        ⏱ {t('menu.totalTime', { minutes: menuMinutes(menu) })} ·{' '}
        {t('menu.balance', { weights: picked.map((r) => t(`weight.${r.weight}`)).join(' · ') })}
      </Text>

      {COURSES.map((course) => {
        const r = menu[course];
        const isLocked = locked.includes(course);
        return (
          <View key={course} style={styles.course} testID={`course-${course}`}>
            <View style={styles.courseHeader}>
              <Text style={[font.heading, { color: colors.primary }]} accessibilityRole="header">
                {t(`menu.courses.${course}`)}
              </Text>
              <View style={styles.row}>
                <SmallButton
                  label={isLocked ? `🔒 ${t('menu.unlock')}` : t('menu.lock')}
                  onPress={() => toggleLock(course)}
                  selected={isLocked}
                  disabled={!r}
                />
                <SmallButton
                  label={`↻ ${t('menu.swap')}`}
                  onPress={() => swap(course)}
                  disabled={isLocked}
                  testID={`swap-${course}`}
                />
              </View>
            </View>
            {r ? (
              <RecipeCard
                recipe={r}
                subtitle={t(`weight.${r.weight}`)}
                onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: r.id } })}
                testID={`menu-${course}-${r.id}`}
              />
            ) : (
              <Text style={[font.small, { color: colors.textMuted }]}>
                {t('menu.missingCourse')}
              </Text>
            )}
          </View>
        );
      })}
    </Screen>
  );
}

function SmallButton({
  label,
  onPress,
  disabled,
  selected,
  testID,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  selected?: boolean;
  testID?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, selected: !!selected }}
      disabled={disabled}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.small,
        selected && { backgroundColor: colors.oliveSoft, borderColor: colors.olive },
        pressed && { backgroundColor: colors.surfaceAlt },
        disabled && { opacity: 0.4 },
      ]}
    >
      <Text style={[font.small, { color: colors.text, fontWeight: '600' }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  course: { gap: spacing.xs },
  courseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  small: {
    minHeight: TOUCH - 4,
    minWidth: TOUCH,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  toast: { color: colors.olive, textAlign: 'center' },
});
