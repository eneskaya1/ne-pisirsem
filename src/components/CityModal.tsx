import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { City } from '@/engine/ramadan';
import { TOUCH, colors, font, radius, spacing } from '@/theme';

import { Button } from './ui';

/** Pick the city whose imsak and iftar times to use. */
export function CityModal({
  visible,
  cities,
  selected,
  onPick,
  onCancel,
}: {
  visible: boolean;
  cities: City[];
  selected: string;
  onPick: (id: string) => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={styles.sheet} accessibilityViewIsModal testID="city-modal">
          <Text style={[font.title, styles.title]} accessibilityRole="header">
            {t('ramadan.pickCity')}
          </Text>
          <ScrollView contentContainerStyle={styles.list}>
            {cities.map((c) => {
              const isSelected = c.id === selected;
              return (
                <Pressable
                  key={c.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => onPick(c.id)}
                  testID={`city-${c.id}`}
                  style={({ pressed }) => [
                    styles.row,
                    isSelected && styles.rowSelected,
                    pressed && { backgroundColor: colors.primarySoft },
                  ]}
                >
                  <Text
                    style={[
                      isSelected ? font.bodyStrong : font.body,
                      { color: isSelected ? colors.accent : colors.text },
                    ]}
                  >
                    {isSelected ? `✓ ${c.name}` : c.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <Button variant="ghost" label={t('common.close')} onPress={onCancel} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(22,33,58,0.45)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  sheet: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '85%',
    alignSelf: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  title: { color: colors.text },
  list: { gap: 2 },
  row: {
    minHeight: TOUCH,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
  },
  rowSelected: { backgroundColor: colors.accentSoft },
});
