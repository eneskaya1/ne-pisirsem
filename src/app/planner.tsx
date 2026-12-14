import { router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { INGREDIENTS_BY_ID, PRODUCE, RECIPES, RECIPES_BY_ID } from '@data/index';

import { RecipeCard } from '@/components/RecipeCard';
import { Button, CloseIcon, Screen, SwapIcon } from '@/components/ui';
import { fillPlan, prunePlan, swapDay, upcomingDays, type FillOptions } from '@/engine/planner';
import { recipeToShopping } from '@/engine/shopping';
import { formatPlanDay } from '@/i18n/format';
import { useUserStore } from '@/store/user';
import { TOUCH, colors, font, radius, spacing } from '@/theme';
import type { Recipe } from '@/types';

export default function PlannerScreen() {
  const { t } = useTranslation();
  const plan = useUserStore((s) => s.plan);
  const setPlan = useUserStore((s) => s.setPlan);
  const removePlanDay = useUserStore((s) => s.removePlanDay);
  const diet = useUserStore((s) => s.filters.diet);
  const history = useUserStore((s) => s.history);
  const favorites = useUserStore((s) => s.favorites);
  const addToShopping = useUserStore((s) => s.addToShopping);

  // "Today" is fixed when the screen opens, so the days on screen and the days filled always match.
  const [now] = useState(() => Date.now());
  const days = upcomingDays(now);
  const opts = (): FillOptions => ({ now, diet, history, favorites, produce: PRODUCE });

  // Forget days that have passed.
  useEffect(() => {
    const pruned = prunePlan(plan, now);
    if (Object.keys(pruned).length !== Object.keys(plan).length) setPlan(pruned);
  }, [plan, setPlan, now]);

  const planned = days
    .map((d) => (plan[d.key] ? RECIPES_BY_ID.get(plan[d.key]!) : undefined))
    .filter((r): r is Recipe => !!r);
  const emptyDays = days.length - planned.length;

  const fill = () => setPlan(fillPlan(RECIPES, prunePlan(plan, now), opts()));
  const addAll = () =>
    addToShopping(planned.flatMap((r) => recipeToShopping(r, INGREDIENTS_BY_ID)));

  return (
    <Screen
      testID="planner-screen"
      footer={
        <View style={styles.row}>
          <Button
            variant="secondary"
            icon="✨"
            label={t('planner.fill')}
            onPress={fill}
            disabled={emptyDays === 0}
            style={styles.flex}
            testID="planner-fill"
          />
          <Button
            icon="🛒"
            label={t('home.shopping')}
            accessibilityHint={t('planner.addAll')}
            onPress={() => {
              addAll();
              router.push('/shopping');
            }}
            disabled={planned.length === 0}
            style={styles.flex}
            testID="planner-add-all"
          />
        </View>
      }
    >
      <Text style={[font.body, { color: colors.textMuted }]}>{t('planner.subtitle')}</Text>

      {days.map((day, i) => {
        const r = plan[day.key] ? RECIPES_BY_ID.get(plan[day.key]!) : undefined;
        return (
          <View key={day.key} style={styles.day} testID={`plan-day-${i}`}>
            <View style={styles.dayHeader}>
              <Text
                style={[
                  font.heading,
                  styles.dayLabel,
                  { color: i === 0 ? colors.accent : colors.primary },
                ]}
                accessibilityRole="header"
              >
                {formatPlanDay(day, i, t)}
              </Text>
              {r ? (
                <View style={styles.row}>
                  <IconButton
                    icon={<SwapIcon />}
                    label={t('planner.swap')}
                    onPress={() => setPlan(swapDay(RECIPES, plan, day.key, opts()))}
                    testID={`plan-swap-${i}`}
                  />
                  <IconButton
                    icon={<CloseIcon />}
                    label={t('planner.remove')}
                    onPress={() => removePlanDay(day.key)}
                    testID={`plan-remove-${i}`}
                  />
                </View>
              ) : null}
            </View>
            {r ? (
              <RecipeCard
                recipe={r}
                onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: r.id } })}
                testID={`plan-recipe-${i}`}
              />
            ) : (
              <Text style={[font.small, styles.empty]} testID={`plan-empty-${i}`}>
                {t('planner.empty')}
              </Text>
            )}
          </View>
        );
      })}

      {planned.length > 0 ? (
        <Button
          variant="ghost"
          label={t('planner.clearWeek')}
          onPress={() => setPlan({})}
          testID="planner-clear"
        />
      ) : null}
    </Screen>
  );
}

/** Round icon button; the label is spoken by screen readers. */
function IconButton({
  icon,
  label,
  onPress,
  testID,
}: {
  icon: ReactNode;
  label: string;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [styles.icon, pressed && { backgroundColor: colors.surfaceAlt }]}
    >
      {icon}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  day: { gap: spacing.xs },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dayLabel: { flexShrink: 1 },
  empty: {
    color: colors.textMuted,
    minHeight: TOUCH,
    textAlignVertical: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
  },
  icon: {
    width: TOUCH,
    height: TOUCH,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
});
