import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { INGREDIENTS_BY_ID, RECIPES_BY_ID } from '@data/index';

import { PlanDayModal } from '@/components/PlanDayModal';
import { RatingModal } from '@/components/RatingModal';
import { RecipeCard, RecipeThumb } from '@/components/RecipeCard';
import { Button, Card, EmptyState, Screen, SectionTitle } from '@/components/ui';
import { isDinner, placeInPlan, upcomingDays } from '@/engine/planner';
import { recipeToShopping } from '@/engine/shopping';
import { metricHint, scaleAmount } from '@/engine/units';
import { useLang } from '@/hooks/useLang';
import { formatEvening, formatQuantity, ingredientName, recipeDescription } from '@/i18n/format';
import { useUserStore } from '@/store/user';
import { TOUCH, colors, font, radius, spacing } from '@/theme';

export default function RecipeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const lang = useLang();
  const recipe = RECIPES_BY_ID.get(id ?? '');
  const isFav = useUserStore((s) => s.favorites.includes(id ?? ''));
  const toggleFavorite = useUserStore((s) => s.toggleFavorite);
  const markCooked = useUserStore((s) => s.markCooked);
  const pantry = useUserStore((s) => s.pantry);
  const addToShopping = useUserStore((s) => s.addToShopping);
  const [servings, setServings] = useState(recipe?.servings ?? 4);
  const [rating, setRating] = useState(false);
  const plan = useUserStore((s) => s.plan);
  const setPlan = useUserStore((s) => s.setPlan);
  const removePlanDay = useUserStore((s) => s.removePlanDay);
  const [now] = useState(() => Date.now());
  const [picking, setPicking] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(timer);
  }, [toast]);

  if (!recipe) {
    return (
      <Screen>
        <EmptyState icon="🍽️" title={t('recipe.notFound')}>
          <Button label={t('common.back')} onPress={() => router.back()} />
        </EmptyState>
      </Screen>
    );
  }

  const pairs = recipe.pairsWith.map((p) => RECIPES_BY_ID.get(p)).filter((r) => r !== undefined);
  const tips = lang === 'en' ? recipe.tips_en : recipe.tips_tr;
  const days = upcomingDays(now);
  const plannedIndex = days.findIndex((d) => plan[d.key] === recipe.id);
  const plannedOn = plannedIndex >= 0 ? days[plannedIndex] : undefined;

  return (
    <Screen
      testID="recipe-screen"
      footer={
        <>
          {toast ? (
            <Text style={[font.bodyStrong, styles.toast]} accessibilityLiveRegion="polite">
              {toast}
            </Text>
          ) : null}
          <Button
            icon="👩‍🍳"
            label={t('recipe.startCooking')}
            onPress={() => router.push({ pathname: '/cook/[id]', params: { id: recipe.id } })}
            testID="start-cooking"
          />
          <View style={styles.row}>
            <Button
              variant="secondary"
              icon={isFav ? '♥' : '♡'}
              label={isFav ? t('recipe.unfavorite') : t('recipe.favorite')}
              onPress={() => toggleFavorite(recipe.id)}
              style={styles.flex}
              testID="favorite-toggle"
            />
            <Button
              variant="accent"
              icon="✓"
              label={t('recipe.cooked')}
              onPress={() => setRating(true)}
              style={styles.flex}
              testID="cooked-button"
            />
          </View>
        </>
      }
    >
      {/* The dish name is the page's hero; the header stays empty to avoid saying it twice. */}
      <Stack.Screen options={{ title: '' }} />

      <View style={styles.header}>
        <RecipeThumb recipe={recipe} size={96} />
        <View style={styles.flex}>
          <Text style={[font.display, { color: colors.text }]} accessibilityRole="header">
            {recipe.name_tr}
          </Text>
          {lang === 'en' ? (
            <Text style={[font.small, { color: colors.textMuted }]}>{recipe.name_en}</Text>
          ) : null}
        </View>
      </View>
      <Text style={[font.body, { color: colors.text }]}>{recipeDescription(recipe, lang)}</Text>
      {recipe.reviewStatus === 'draft' ? (
        <Text style={[font.small, styles.draft]} accessibilityHint={t('common.draftHint')}>
          ✎ {t('common.draft')}: {t('common.draftHint')}
        </Text>
      ) : null}

      {/* One surface: time on the first row, difficulty and region on the second. */}
      <View style={styles.facts}>
        <View style={styles.factRow}>
          <Fact label={t('recipe.prep')} value={t('common.minutes', { count: recipe.prepMin })} />
          <Fact label={t('recipe.cook')} value={t('common.minutes', { count: recipe.cookMin })} />
          <Fact
            label={t('recipe.total')}
            value={t('common.minutes', { count: recipe.prepMin + recipe.cookMin })}
            last
          />
        </View>
        <View style={[styles.factRow, styles.factRowLast]}>
          <Fact label={t('recipe.difficulty')} value={t(`difficulty.${recipe.difficulty}`)} />
          <Fact label={t('recipe.region')} value={t(`region.${recipe.region}`)} last />
        </View>
      </View>

      {isDinner(recipe) ? (
        <Button
          variant={plannedOn ? 'accent' : 'secondary'}
          icon="🗓️"
          label={
            plannedOn
              ? t('planner.plannedFor', { when: formatEvening(plannedOn, plannedIndex, t) })
              : t('planner.addToPlan')
          }
          onPress={() => setPicking(true)}
          testID="add-to-plan"
        />
      ) : null}

      <Card>
        <View style={styles.ingHeader}>
          <SectionTitle>{t('recipe.ingredients')}</SectionTitle>
          <View style={styles.scaler} accessibilityLabel={t('recipe.servingsLabel')}>
            <StepperButton
              label="−"
              a11y={t('recipe.decrease')}
              disabled={servings <= 1}
              onPress={() => setServings((s) => Math.max(1, s - 1))}
              testID="servings-dec"
            />
            <Text style={[font.bodyStrong, styles.servings]} testID="servings-value">
              {t('common.servings', { count: servings })}
            </Text>
            <StepperButton
              label="+"
              a11y={t('recipe.increase')}
              disabled={servings >= 20}
              onPress={() => setServings((s) => Math.min(20, s + 1))}
              testID="servings-inc"
            />
          </View>
        </View>
        {recipe.ingredients.map((ri, i) => {
          const ing = INGREDIENTS_BY_ID.get(ri.ingredientId);
          const amount = scaleAmount(ri.amount, recipe.servings, servings);
          const extras = [
            lang === 'tr' ? ri.note : undefined,
            ri.optional ? t('recipe.optional') : undefined,
          ].filter(Boolean);
          return (
            <View key={`${ri.ingredientId}-${i}`} style={styles.ingRow}>
              <Text style={[font.bodyStrong, styles.qty]} testID={`qty-${i}`}>
                {formatQuantity(amount, ri.unit, t, { metric: false })}
              </Text>
              <View style={styles.flex}>
                <Text style={[font.body, { color: colors.text }]}>
                  {ingredientName(ing, lang, ri.ingredientId)}
                  {extras.length ? (
                    <Text style={{ color: colors.textMuted }}> ({extras.join(', ')})</Text>
                  ) : null}
                </Text>
                {metricHint(amount, ri.unit) ? (
                  <Text style={[font.small, { color: colors.textMuted }]}>
                    {metricHint(amount, ri.unit)}
                  </Text>
                ) : null}
              </View>
            </View>
          );
        })}
        <Button
          variant="secondary"
          icon="🛒"
          label={t('recipe.addToList')}
          onPress={() => {
            // Only what the user doesn't already have (per "Dolapta ne var?").
            const have = new Set(pantry);
            const only = new Set(
              recipe.ingredients.map((ri) => ri.ingredientId).filter((ingId) => !have.has(ingId)),
            );
            const inputs = recipeToShopping(recipe, INGREDIENTS_BY_ID, { servings, only });
            addToShopping(inputs);
            setToast(t('recipe.addedToList', { count: inputs.length }));
          }}
          testID="add-to-list"
        />
      </Card>

      <Card>
        <SectionTitle>{t('recipe.steps')}</SectionTitle>
        {recipe.steps.map((s) => (
          <View key={s.order} style={styles.step}>
            <View style={styles.stepNum}>
              <Text style={[font.bodyStrong, { color: colors.onPrimary }]}>{s.order}</Text>
            </View>
            <Text style={[font.body, styles.flex, { color: colors.text }]}>
              {lang === 'en' ? s.text_en : s.text_tr}
              {s.timerSec ? <Text style={{ color: colors.accent }}> ⏱</Text> : null}
            </Text>
          </View>
        ))}
      </Card>

      {tips.length ? (
        <Card style={{ backgroundColor: colors.accentSoft }}>
          <SectionTitle>💡 {t('recipe.tips')}</SectionTitle>
          {tips.map((tip, i) => (
            <Text key={i} style={[font.body, { color: colors.text }]}>
              • {tip}
            </Text>
          ))}
        </Card>
      ) : null}

      <Card style={{ backgroundColor: colors.primarySoft }}>
        <SectionTitle>🍽️ {t('recipe.serving')}</SectionTitle>
        <Text style={[font.body, { color: colors.text }]}>
          {lang === 'en' ? recipe.serving_en : recipe.serving_tr}
        </Text>
      </Card>

      {pairs.length ? (
        <View style={{ gap: spacing.sm }}>
          <SectionTitle>{t('recipe.pairsWith')}</SectionTitle>
          {pairs.map((p) => (
            <RecipeCard
              key={p.id}
              recipe={p}
              onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: p.id } })}
            />
          ))}
        </View>
      ) : null}

      <PlanDayModal
        visible={picking}
        days={days}
        plan={plan}
        recipeId={recipe.id}
        onPick={(day, i) => {
          setPlan(placeInPlan(plan, day.key, recipe.id));
          setPicking(false);
          setToast(t('planner.planned', { when: formatEvening(day, i, t) }));
        }}
        onRemove={() => {
          if (plannedOn) removePlanDay(plannedOn.key);
          setPicking(false);
          setToast(t('planner.unplanned'));
        }}
        onCancel={() => setPicking(false)}
      />

      <RatingModal
        visible={rating}
        onCancel={() => setRating(false)}
        onSubmit={(stars) => {
          markCooked(recipe.id, stars);
          setRating(false);
          setToast(t('recipe.cookedToast'));
        }}
      />
    </Screen>
  );
}

function Fact({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <View
      style={[styles.fact, !last && styles.factDivider]}
      accessible
      accessibilityLabel={`${label}: ${value}`}
    >
      <Text style={[font.small, { color: colors.textMuted }]}>{label}</Text>
      <Text style={[font.bodyStrong, { color: colors.text }]}>{value}</Text>
    </View>
  );
}

function StepperButton({
  label,
  a11y,
  onPress,
  disabled,
  testID,
}: {
  label: string;
  a11y: string;
  onPress: () => void;
  disabled?: boolean;
  testID?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.stepper,
        pressed && { backgroundColor: colors.primarySoft },
        disabled && { opacity: 0.4 },
      ]}
    >
      <Text style={[font.title, { color: colors.primary }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
  header: { flexDirection: 'row', gap: spacing.lg, alignItems: 'center' },
  draft: {
    color: colors.textMuted,
    backgroundColor: colors.surfaceAlt,
    padding: spacing.sm,
    borderRadius: radius.sm,
  },
  facts: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  factRow: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  factRowLast: { borderBottomWidth: 0 },
  fact: { flex: 1, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  factDivider: { borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: colors.border },
  ingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  scaler: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  servings: { color: colors.text, minWidth: 90, textAlign: 'center' },
  stepper: {
    width: TOUCH,
    height: TOUCH,
    borderRadius: TOUCH / 2,
    borderWidth: 1.5,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ingRow: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  qty: { color: colors.primary, width: 120 },
  step: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  stepNum: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  toast: {
    color: colors.accent,
    textAlign: 'center',
  },
});
