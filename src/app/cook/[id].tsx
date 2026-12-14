import { useKeepAwake } from 'expo-keep-awake';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, Vibration, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { INGREDIENTS_BY_ID, RECIPES_BY_ID } from '@data/index';

import { RatingModal } from '@/components/RatingModal';
import { Button, EmptyState } from '@/components/ui';
import {
  clockNow,
  createTimer,
  isDone,
  isRunning,
  pauseTimer,
  remainingSec,
  resetTimer,
  startTimer,
  stepTimerSec,
  type Timer,
} from '@/engine/timers';
import { useLang } from '@/hooks/useLang';
import { cancelTimerAlert, scheduleTimerAlert } from '@/notifications/timerAlerts';
import { formatClock, formatDuration, formatQuantity, ingredientName } from '@/i18n/format';
import { useUserStore } from '@/store/user';
import { LAYOUT, TOUCH, colors, font, radius, spacing } from '@/theme';

export default function CookScreen() {
  useKeepAwake();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const lang = useLang();
  const recipe = RECIPES_BY_ID.get(id ?? '');
  const markCooked = useUserStore((s) => s.markCooked);
  const [index, setIndex] = useState(0);
  const [timers, setTimers] = useState<Record<number, Timer>>({});
  const [now, setNow] = useState(() => Date.now());
  const [showIngredients, setShowIngredients] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const notified = useRef(new Set<number>());
  /** Pending system notifications per step, so timers alert with the screen off. */
  const alerts = useRef(new Map<number, Promise<string | null>>());

  // Leaving cook mode drops the timers, so drop their notifications too.
  useEffect(() => {
    const pending = alerts.current;
    return () => {
      for (const p of pending.values()) void p.then(cancelTimerAlert);
      pending.clear();
    };
  }, []);

  const anyRunning = Object.values(timers).some(isRunning);
  useEffect(() => {
    if (!anyRunning) return;
    const interval = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(interval);
  }, [anyRunning]);

  // Buzz once when a running timer reaches zero.
  useEffect(() => {
    for (const [order, timer] of Object.entries(timers)) {
      const key = Number(order);
      if (isRunning(timer) && isDone(timer, now) && !notified.current.has(key)) {
        notified.current.add(key);
        Vibration.vibrate([0, 600, 300, 600, 300, 600]);
      }
    }
  }, [now, timers]);

  if (!recipe) {
    return (
      <SafeAreaView style={styles.safe}>
        <EmptyState icon="🍽️" title={t('recipe.notFound')}>
          <Button label={t('common.back')} onPress={() => router.back()} />
        </EmptyState>
      </SafeAreaView>
    );
  }

  const step = recipe.steps[index]!;
  const total = recipe.steps.length;
  const isLast = index === total - 1;
  const timerSec = stepTimerSec(step, lang);
  const timer = timers[step.order];

  /** `at` is read from the clock in the press handler, so render stays pure. */
  const updateTimer = (order: number, at: number, fn: (t: Timer) => Timer) => {
    setNow(at);
    setTimers((all) => {
      const existing = all[order] ?? createTimer(String(order), `${order}`, timerSec ?? 0);
      return { ...all, [order]: fn(existing) };
    });
  };

  const cancelAlert = (order: number) => {
    const pending = alerts.current.get(order);
    alerts.current.delete(order);
    if (pending) void pending.then(cancelTimerAlert);
  };

  const scheduleAlert = (order: number, seconds: number) => {
    cancelAlert(order);
    alerts.current.set(
      order,
      scheduleTimerAlert(seconds, {
        title: t('cook.notifyTitle'),
        body: t('cook.notifyBody', { dish: recipe.name_tr, step: order }),
        channelName: t('cook.notifyChannel'),
      }),
    );
  };

  const otherTimers = Object.entries(timers).filter(
    ([order, tm]) => Number(order) !== step.order && (isRunning(tm) || isDone(tm, now)),
  );

  return (
    <SafeAreaView style={styles.safe} testID="cook-screen">
      <View style={styles.top}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('cook.exit')}
          onPress={() => router.back()}
          style={styles.exit}
          testID="cook-exit"
        >
          <Text style={[font.title, { color: colors.text }]}>✕</Text>
        </Pressable>
        <View style={styles.flex}>
          <Text style={[font.bodyStrong, { color: colors.text }]} numberOfLines={1}>
            {recipe.name_tr}
          </Text>
          <Text style={[font.small, { color: colors.textMuted }]} testID="cook-progress">
            {t('cook.stepOf', { current: index + 1, total })} · 🔆 {t('cook.keepAwake')}
          </Text>
        </View>
      </View>
      <View style={styles.progressTrack} aria-hidden>
        <View style={[styles.progressFill, { width: `${((index + 1) / total) * 100}%` }]} />
      </View>

      {otherTimers.length ? (
        <View style={styles.otherTimers}>
          {otherTimers.map(([order, tm]) => (
            <Pressable
              key={order}
              accessibilityRole="button"
              onPress={() => setIndex(recipe.steps.findIndex((s) => s.order === Number(order)))}
              style={[styles.timerChip, isDone(tm, now) && styles.timerChipDone]}
            >
              <Text style={[font.smallStrong, { color: colors.text }]}>
                {t('cook.stepOf', { current: order, total })}: {formatClock(remainingSec(tm, now))}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      <ScrollView contentContainerStyle={styles.body}>
        <Text style={[font.cook, { color: colors.text }]} testID="cook-step-text">
          {lang === 'en' ? step.text_en : step.text_tr}
        </Text>

        {timerSec ? (
          <View style={styles.timerCard}>
            {timer && isDone(timer, now) && isRunning(timer) ? (
              <Text
                style={[font.title, { color: colors.danger }]}
                accessibilityLiveRegion="assertive"
                testID="timer-done"
              >
                ⏰ {t('cook.timerDone')}
              </Text>
            ) : (
              <Text style={styles.clock} testID="timer-clock">
                {formatClock(timer ? remainingSec(timer, now) : timerSec)}
              </Text>
            )}
            <View style={styles.row}>
              {!timer || (!isRunning(timer) && remainingSec(timer, now) === timerSec) ? (
                <Button
                  icon="⏱"
                  label={t('cook.startTimer', { time: formatDuration(timerSec, lang) })}
                  onPress={() => {
                    const at = clockNow();
                    updateTimer(step.order, at, (tm) => startTimer(tm, at));
                    scheduleAlert(step.order, timerSec);
                  }}
                  style={styles.flex}
                  testID="timer-start"
                />
              ) : (
                <>
                  <Button
                    variant="secondary"
                    label={isRunning(timer) ? t('cook.pause') : t('cook.resume')}
                    onPress={() => {
                      const at = clockNow();
                      if (isRunning(timer)) cancelAlert(step.order);
                      else scheduleAlert(step.order, remainingSec(timer, at));
                      updateTimer(step.order, at, (tm) =>
                        isRunning(tm) ? pauseTimer(tm, at) : startTimer(tm, at),
                      );
                    }}
                    disabled={isDone(timer, now) && isRunning(timer)}
                    style={styles.flex}
                    testID="timer-toggle"
                  />
                  <Button
                    variant="ghost"
                    label={t('cook.reset')}
                    onPress={() => {
                      notified.current.delete(step.order);
                      cancelAlert(step.order);
                      updateTimer(step.order, clockNow(), resetTimer);
                    }}
                    style={styles.flex}
                    testID="timer-reset"
                  />
                </>
              )}
            </View>
          </View>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: showIngredients }}
          onPress={() => setShowIngredients((v) => !v)}
          style={styles.ingToggle}
        >
          <Text style={[font.bodyStrong, { color: colors.primary }]}>
            {showIngredients ? '▾' : '▸'} {t('cook.ingredients')}
          </Text>
        </Pressable>
        {showIngredients
          ? recipe.ingredients.map((ri, i) => (
              <Text key={i} style={[font.body, { color: colors.text }]}>
                • {formatQuantity(ri.amount, ri.unit, t, { metric: false })}{' '}
                {ingredientName(INGREDIENTS_BY_ID.get(ri.ingredientId), lang, ri.ingredientId)}
              </Text>
            ))
          : null}
      </ScrollView>

      <View style={styles.nav}>
        <Button
          variant="secondary"
          label={t('cook.prev')}
          onPress={() => setIndex((i) => Math.max(0, i - 1))}
          disabled={index === 0}
          style={styles.flex}
          testID="cook-prev"
        />
        <Button
          label={isLast ? `✓ ${t('cook.finish')}` : t('cook.next')}
          onPress={() => (isLast ? setFinishing(true) : setIndex((i) => i + 1))}
          style={styles.flex}
          testID="cook-next"
        />
      </View>

      <RatingModal
        visible={finishing}
        onCancel={() => setFinishing(false)}
        onSubmit={(stars) => {
          markCooked(recipe.id, stars);
          setFinishing(false);
          router.back();
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  // Same reading column as every other screen, so a desktop browser doesn't stretch the steps.
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
    width: '100%',
    maxWidth: LAYOUT.content,
    alignSelf: 'center',
  },
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: spacing.md, alignSelf: 'stretch' },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  exit: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
  progressTrack: {
    height: 6,
    backgroundColor: colors.surfaceAlt,
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: { height: 6, backgroundColor: colors.primary },
  otherTimers: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  timerChip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.accentSoft,
  },
  timerChipDone: { backgroundColor: colors.primarySoft },
  body: { padding: spacing.xl, gap: spacing.xl },
  timerCard: {
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  clock: {
    ...font.clock,
    color: colors.accent,
    fontVariant: ['tabular-nums'],
  },
  ingToggle: { minHeight: TOUCH, justifyContent: 'center' },
  nav: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
