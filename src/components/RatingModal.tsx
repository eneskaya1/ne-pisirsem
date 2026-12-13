import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { TOUCH, colors, font, radius, spacing } from '@/theme';
import type { CookedEntry } from '@/types';

import { Button } from './ui';

type Rating = NonNullable<CookedEntry['rating']>;

/** Asks for an optional 1–5 rating after "Pişirdim". */
export function RatingModal({
  visible,
  onSubmit,
  onCancel,
}: {
  visible: boolean;
  onSubmit: (rating?: Rating) => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={styles.sheet} accessibilityViewIsModal>
          <Text style={[font.title, styles.center]} accessibilityRole="header">
            {t('recipe.rateTitle')}
          </Text>
          <Text style={[font.body, styles.center, { color: colors.textMuted }]}>
            {t('recipe.rateBody')}
          </Text>
          <View style={styles.stars}>
            {([1, 2, 3, 4, 5] as const).map((n) => (
              <Pressable
                key={n}
                accessibilityRole="button"
                accessibilityLabel={t('recipe.stars', { count: n })}
                onPress={() => onSubmit(n)}
                style={({ pressed }) => [styles.star, pressed && styles.starPressed]}
                testID={`star-${n}`}
              >
                <Text style={styles.starText}>★</Text>
                <Text style={[font.small, { color: colors.textMuted }]}>{n}</Text>
              </Pressable>
            ))}
          </View>
          <Button
            variant="secondary"
            label={t('recipe.skipRating')}
            onPress={() => onSubmit(undefined)}
            testID="skip-rating"
          />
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
    padding: spacing.xl,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.md,
  },
  center: { textAlign: 'center', color: colors.text },
  stars: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: spacing.sm },
  star: {
    minWidth: TOUCH,
    minHeight: TOUCH + 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
  },
  starPressed: { backgroundColor: colors.primarySoft },
  starText: { fontSize: 32, color: colors.saffron },
});
