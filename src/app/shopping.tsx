import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { INGREDIENTS_BY_ID, RECIPES_BY_ID } from '@data/index';

import { Button, EmptyState, Screen, SectionTitle } from '@/components/ui';
import { groupShoppingList } from '@/engine/shopping';
import { useLang } from '@/hooks/useLang';
import { formatQuantity, ingredientName } from '@/i18n/format';
import { useUserStore } from '@/store/user';
import { colors, font, radius, spacing } from '@/theme';

const CATEGORY_LABEL: Record<string, [string, string]> = {
  sebze: ['🥬 Sebze', '🥬 Vegetables'],
  meyve: ['🍋 Meyve', '🍋 Fruit'],
  et: ['🥩 Et & tavuk', '🥩 Meat & poultry'],
  balik: ['🐟 Balık', '🐟 Fish'],
  'sut-urunleri': ['🧀 Süt ürünleri', '🧀 Dairy'],
  bakliyat: ['🫘 Bakliyat', '🫘 Pulses'],
  tahil: ['🌾 Tahıl & un', '🌾 Grains & flour'],
  baharat: ['🌶️ Baharat', '🌶️ Spices'],
  yag: ['🫒 Yağ', '🫒 Oils'],
  kuruyemis: ['🥜 Kuruyemiş', '🥜 Nuts & dried fruit'],
  diger: ['🛒 Diğer', '🛒 Other'],
};

export default function ShoppingScreen() {
  const { t } = useTranslation();
  const lang = useLang();
  const list = useUserStore((s) => s.shopping);
  const toggle = useUserStore((s) => s.toggleShoppingItem);
  const removeChecked = useUserStore((s) => s.removeCheckedShopping);
  const clear = useUserStore((s) => s.clearShopping);

  if (list.length === 0) {
    return (
      <Screen testID="shopping-empty">
        <EmptyState icon="🛒" title={t('shopping.empty')}>
          <Button label={t('home.menuTitle')} onPress={() => router.push('/menu')} />
        </EmptyState>
      </Screen>
    );
  }

  const toBuy = list.filter((i) => !i.checked).length;

  return (
    <Screen
      testID="shopping-screen"
      footer={
        <View style={styles.row}>
          <Button
            variant="secondary"
            label={t('shopping.clearChecked')}
            onPress={removeChecked}
            disabled={toBuy === list.length}
            style={styles.flex}
            testID="remove-checked"
          />
          <Button
            variant="ghost"
            label={t('shopping.clearAll')}
            onPress={clear}
            style={styles.flex}
          />
        </View>
      }
    >
      <Text style={[font.bodyStrong, { color: colors.text }]}>
        {t('shopping.toBuy', { count: toBuy })}
      </Text>
      {groupShoppingList(list, INGREDIENTS_BY_ID).map((g) => (
        <View key={g.category} style={styles.group}>
          <SectionTitle>
            {(CATEGORY_LABEL[g.category] ?? CATEGORY_LABEL.diger!)[lang === 'tr' ? 0 : 1]}
          </SectionTitle>
          {g.items.map((item) => {
            const name = ingredientName(
              INGREDIENTS_BY_ID.get(item.ingredientId),
              lang,
              item.ingredientId,
            );
            const qty =
              item.amount !== null && item.unit
                ? formatQuantity(item.amount, item.unit, t, { metric: false })
                : '';
            const sources = item.sources
              .map((id) => RECIPES_BY_ID.get(id)?.name_tr)
              .filter(Boolean)
              .join(', ');
            return (
              <Pressable
                key={item.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: item.checked }}
                accessibilityLabel={`${qty} ${name}`}
                accessibilityHint={
                  item.checked ? t('shopping.uncheck', { name }) : t('shopping.check', { name })
                }
                onPress={() => toggle(item.id)}
                style={({ pressed }) => [
                  styles.item,
                  pressed && { backgroundColor: colors.surfaceAlt },
                ]}
                testID={`shop-${item.ingredientId}`}
              >
                <View style={[styles.box, item.checked && styles.boxChecked]}>
                  {item.checked ? <Text style={styles.tick}>✓</Text> : null}
                </View>
                <View style={styles.flex}>
                  <Text
                    style={[font.body, { color: colors.text }, item.checked && styles.checkedText]}
                  >
                    {qty ? <Text style={{ fontWeight: '700' }}>{qty} </Text> : null}
                    {name}
                  </Text>
                  {sources ? (
                    <Text style={[font.small, { color: colors.textMuted }]}>
                      {t('shopping.from', { names: sources })}
                    </Text>
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
  group: { gap: spacing.xs },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 56,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  box: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.olive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxChecked: { backgroundColor: colors.olive },
  tick: { color: colors.onPrimary, fontWeight: '800', fontSize: 16 },
  checkedText: { textDecorationLine: 'line-through', color: colors.textMuted },
});
