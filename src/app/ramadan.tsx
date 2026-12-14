import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { INGREDIENTS_BY_ID, RECIPES } from '@data/index';

import { CityModal } from '@/components/CityModal';
import { RecipeCard } from '@/components/RecipeCard';
import { Button, IconButton, Muted, Screen, SectionTitle, SwapIcon } from '@/components/ui';
import { COURSES, type Course, type Menu } from '@/engine/menu';
import {
  CITIES,
  SAHUR_SLOTS,
  buildIftarMenu,
  buildSahurMenu,
  cityById,
  fastDays,
  fastPhase,
  iftarTarget,
  menuStartBy,
  startBy,
  type SahurMenu,
  type SahurSlot,
} from '@/engine/ramadan';
import { recipeToShopping } from '@/engine/shopping';
import { trClock } from '@/engine/sun';
import { useNow } from '@/hooks/useNow';
import { formatLeft } from '@/i18n/format';
import { useUserStore } from '@/store/user';
import { TOUCH, colors, font, radius, spacing } from '@/theme';
import type { Recipe } from '@/types';

type Tab = 'iftar' | 'sahur';

export default function RamadanScreen() {
  const { t } = useTranslation();
  const ramadan = useUserStore((s) => s.ramadan);
  const setRamadan = useUserStore((s) => s.setRamadan);
  const diet = useUserStore((s) => s.filters.diet);
  const history = useUserStore((s) => s.history);
  const addToShopping = useUserStore((s) => s.addToShopping);
  const city = cityById(ramadan.cityId);
  const now = useNow();
  // The menu is planned against the time the screen opened, so it doesn't reshuffle by itself.
  const [openedAt] = useState(() => Date.now());
  const target = iftarTarget(openedAt, city);

  const [tab, setTab] = useState<Tab>('iftar');
  const [picking, setPicking] = useState(false);
  const [iftar, setIftar] = useState<Menu>(() =>
    buildIftarMenu(RECIPES, target, { diet, history, now: openedAt }),
  );
  const [sahur, setSahur] = useState<SahurMenu>(() =>
    buildSahurMenu(RECIPES, { diet, history, now: openedAt }),
  );

  const { today } = fastDays(now, city);
  const phase = fastPhase(now, city);

  const lockIftar = (except: Course) =>
    Object.fromEntries(
      COURSES.filter((c) => c !== except && iftar[c]).map((c) => [c, iftar[c]]),
    ) as Partial<Record<Course, Recipe>>;
  const swapIftar = (course: Course) =>
    setIftar(
      buildIftarMenu(RECIPES, target, {
        diet,
        history,
        now: openedAt,
        locked: lockIftar(course),
        exclude: iftar[course] ? { [course]: [iftar[course]!.id] } : {},
      }),
    );
  const swapSahur = (slot: SahurSlot) =>
    setSahur(
      buildSahurMenu(RECIPES, {
        diet,
        history,
        now: openedAt,
        locked: Object.fromEntries(
          SAHUR_SLOTS.filter((s) => s !== slot && sahur[s]).map((s) => [s, sahur[s]]),
        ),
        exclude: sahur[slot] ? { [slot]: [sahur[slot]!.id] } : {},
      }),
    );
  const rebuild = () =>
    tab === 'iftar'
      ? setIftar(buildIftarMenu(RECIPES, target, { diet, history, now: Date.now() }))
      : setSahur(buildSahurMenu(RECIPES, { diet, history, now: Date.now() }));

  const shown = (
    tab === 'iftar' ? COURSES.map((c) => iftar[c]) : SAHUR_SLOTS.map((s) => sahur[s])
  ).filter((r): r is Recipe => !!r);
  const open = (r: Recipe) => router.push({ pathname: '/recipe/[id]', params: { id: r.id } });

  return (
    <Screen
      testID="ramadan-screen"
      footer={
        <View style={styles.row}>
          <Button
            variant="secondary"
            label={t('ramadan.rebuild')}
            onPress={rebuild}
            style={styles.flex}
            testID="ramadan-rebuild"
          />
          <Button
            icon="🛒"
            label={t('home.shopping')}
            accessibilityHint={t('ramadan.addAll')}
            disabled={shown.length === 0}
            onPress={() => {
              addToShopping(shown.flatMap((r) => recipeToShopping(r, INGREDIENTS_BY_ID)));
              router.push('/shopping');
            }}
            style={styles.flex}
            testID="ramadan-add-all"
          />
        </View>
      }
    >
      {/* Today's times: the next one is in turquoise, with the countdown under it. */}
      <View style={styles.times} testID="ramadan-times">
        <View style={styles.timesRow}>
          <TimeCell
            label={t('ramadan.imsak')}
            time={trClock(today.imsak)}
            next={phase.kind === 'night'}
            testID="time-imsak"
          />
          <TimeCell
            label={t('ramadan.iftar')}
            time={trClock(today.iftar)}
            next={phase.kind === 'fasting'}
            testID="time-iftar"
          />
        </View>
        <Text style={[font.bodyStrong, { color: colors.accent }]} testID="ramadan-countdown">
          {t(phase.kind === 'fasting' ? 'ramadan.toIftar' : 'ramadan.toImsak', {
            left: formatLeft(now, phase.until, t),
          })}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => setPicking(true)}
          hitSlop={4}
          style={styles.cityButton}
          testID="ramadan-city"
        >
          <Text style={[font.bodyStrong, { color: colors.primary }]}>
            {t('ramadan.cityLabel', { city: city.name })} ›
          </Text>
        </Pressable>
      </View>

      <View style={styles.mode}>
        <View style={styles.flex}>
          <Text style={[font.bodyStrong, { color: colors.text }]}>{t('ramadan.modeTitle')}</Text>
          <Text style={[font.small, { color: colors.textMuted }]}>{t('ramadan.modeSub')}</Text>
        </View>
        <Switch
          value={ramadan.on}
          onValueChange={(on) => setRamadan({ on })}
          trackColor={{ true: colors.accent, false: colors.border }}
          thumbColor={colors.surface}
          accessibilityLabel={t('ramadan.modeTitle')}
          testID="ramadan-mode"
        />
      </View>

      <View style={styles.tabs} accessibilityRole="tablist">
        {(['iftar', 'sahur'] as const).map((k) => (
          <Pressable
            key={k}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === k }}
            onPress={() => setTab(k)}
            style={[styles.tab, tab === k && styles.tabOn]}
            testID={`tab-${k}`}
          >
            <Text style={[font.bodyStrong, { color: tab === k ? colors.onPrimary : colors.text }]}>
              {t(k === 'iftar' ? 'ramadan.tabIftar' : 'ramadan.tabSahur')}
            </Text>
          </Pressable>
        ))}
      </View>

      {tab === 'iftar' ? (
        <>
          <Text style={[font.body, { color: colors.text }]} testID="iftar-plan">
            {target.isToday
              ? t('ramadan.iftarToday', {
                  iftar: trClock(target.at),
                  start: trClock(menuStartBy(iftar, target.at)),
                })
              : t('ramadan.iftarTomorrow', { iftar: trClock(target.at) })}
          </Text>
          {COURSES.map((course) => (
            <Slot
              key={course}
              title={t(`mealType.${course}`)}
              recipe={iftar[course]}
              subtitle={(r) => t('ramadan.startBy', { time: trClock(startBy(r, target.at)) })}
              onOpen={open}
              onSwap={() => swapIftar(course)}
              swapLabel={t('ramadan.swap')}
              emptyLabel={t('ramadan.noDish')}
              testID={`iftar-${course}`}
            />
          ))}
          <Muted>{t('ramadan.opener')}</Muted>
        </>
      ) : (
        <>
          {SAHUR_SLOTS.map((slot) => (
            <Slot
              key={slot}
              title={t(`ramadan.slots.${slot}`)}
              hint={t(`ramadan.slotSubs.${slot}`)}
              recipe={sahur[slot]}
              onOpen={open}
              onSwap={() => swapSahur(slot)}
              swapLabel={t('ramadan.swap')}
              emptyLabel={t('ramadan.noDish')}
              testID={`sahur-${slot}`}
            />
          ))}
          <Muted>{t('ramadan.sahurNote')}</Muted>
        </>
      )}

      <Muted>{t('ramadan.timesNote')}</Muted>

      <CityModal
        visible={picking}
        cities={CITIES}
        selected={city.id}
        onPick={(cityId) => {
          setRamadan({ cityId });
          setPicking(false);
        }}
        onCancel={() => setPicking(false)}
      />
    </Screen>
  );
}

function TimeCell({
  label,
  time,
  next,
  testID,
}: {
  label: string;
  time: string;
  next: boolean;
  testID: string;
}) {
  return (
    <View style={styles.flex} testID={testID}>
      <Text style={[font.small, { color: colors.textMuted }]}>{label}</Text>
      <Text style={[font.display, { color: next ? colors.accent : colors.text }]}>{time}</Text>
    </View>
  );
}

function Slot({
  title,
  hint,
  recipe,
  subtitle,
  onOpen,
  onSwap,
  swapLabel,
  emptyLabel,
  testID,
}: {
  title: string;
  hint?: string;
  recipe: Recipe | null;
  subtitle?: (r: Recipe) => string;
  onOpen: (r: Recipe) => void;
  onSwap: () => void;
  swapLabel: string;
  emptyLabel: string;
  testID: string;
}) {
  return (
    <View style={styles.slot} testID={testID}>
      <View style={styles.slotHeader}>
        <View style={styles.flex}>
          <SectionTitle>{title}</SectionTitle>
          {hint ? <Text style={[font.small, { color: colors.textMuted }]}>{hint}</Text> : null}
        </View>
        {recipe ? (
          <IconButton
            icon={<SwapIcon />}
            label={swapLabel}
            onPress={onSwap}
            testID={`${testID}-swap`}
          />
        ) : null}
      </View>
      {recipe ? (
        <RecipeCard
          recipe={recipe}
          subtitle={subtitle?.(recipe)}
          onPress={() => onOpen(recipe)}
          testID={`${testID}-recipe`}
        />
      ) : (
        <Text style={[font.small, styles.empty]}>{emptyLabel}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  times: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  timesRow: { flexDirection: 'row', gap: spacing.lg },
  cityButton: { minHeight: TOUCH, justifyContent: 'center', alignSelf: 'flex-start' },
  mode: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  tabs: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: 4,
    gap: 4,
  },
  tab: {
    flex: 1,
    minHeight: TOUCH - 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md - 4,
  },
  tabOn: { backgroundColor: colors.primary },
  slot: { gap: spacing.xs },
  slotHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  empty: {
    color: colors.textMuted,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
  },
});
