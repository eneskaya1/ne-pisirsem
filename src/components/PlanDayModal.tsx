import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { RECIPES_BY_ID } from '@data/index';

import type { Plan, PlanDay } from '@/engine/planner';
import { formatPlanDay } from '@/i18n/format';
import { TOUCH, colors, font, radius, spacing } from '@/theme';

import { Button } from './ui';

/** Pick the evening to plan a dish for. Shows what each evening already has. */
export function PlanDayModal({
  visible,
  days,
  plan,
  recipeId,
  onPick,
  onRemove,
  onCancel,
}: {
  visible: boolean;
  days: PlanDay[];
  plan: Plan;
  recipeId: string;
  onPick: (day: PlanDay, index: number) => void;
  onRemove: () => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const isPlanned = days.some((d) => plan[d.key] === recipeId);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={styles.sheet} accessibilityViewIsModal testID="plan-day-modal">
          <Text style={[font.title, styles.title]} accessibilityRole="header">
            {t('planner.pickDay')}
          </Text>
          <ScrollView contentContainerStyle={styles.list}>
            {days.map((day, i) => {
              const current = plan[day.key] ? RECIPES_BY_ID.get(plan[day.key]!) : undefined;
              const selected = plan[day.key] === recipeId;
              const label = formatPlanDay(day, i, t);
              const sub = current ? current.name_tr : t('planner.free');
              return (
                <Pressable
                  key={day.key}
                  accessibilityRole="button"
                  accessibilityLabel={`${label}: ${sub}`}
                  accessibilityState={{ selected }}
                  onPress={() => onPick(day, i)}
                  testID={`pick-day-${i}`}
                  style={({ pressed }) => [
                    styles.row,
                    selected && styles.rowSelected,
                    pressed && { backgroundColor: colors.primarySoft },
                  ]}
                >
                  <Text style={[font.bodyStrong, { color: colors.text }]}>{label}</Text>
                  <Text
                    style={[font.small, { color: current ? colors.textMuted : colors.accent }]}
                    numberOfLines={1}
                  >
                    {selected ? `✓ ${sub}` : sub}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          {isPlanned ? (
            <Button
              variant="secondary"
              label={t('planner.removeFromPlan')}
              onPress={onRemove}
              testID="unplan"
            />
          ) : null}
          <Button variant="ghost" label={t('common.cancel')} onPress={onCancel} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(43,26,18,0.45)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
    maxHeight: '90%',
  },
  title: { color: colors.text, textAlign: 'center' },
  list: { gap: spacing.xs },
  row: {
    minHeight: TOUCH + 8,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowSelected: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
});
