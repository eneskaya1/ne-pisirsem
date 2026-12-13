import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { RECIPES_BY_ID } from '@data/index';

import { RecipeCard } from '@/components/RecipeCard';
import { Button, EmptyState, NavGroup, Screen } from '@/components/ui';
import { useLang } from '@/hooks/useLang';
import { useUserStore } from '@/store/user';
import { TOUCH, colors, font, radius, spacing } from '@/theme';

type Tab = 'fav' | 'history';

export default function FavoritesScreen() {
  const { t } = useTranslation();
  const lang = useLang();
  const [tab, setTab] = useState<Tab>('fav');
  const favorites = useUserStore((s) => s.favorites);
  const history = useUserStore((s) => s.history);
  const removeEntry = useUserStore((s) => s.removeHistoryEntry);
  const open = (id: string) => router.push({ pathname: '/recipe/[id]', params: { id } });
  const dateFmt = new Intl.DateTimeFormat(lang === 'tr' ? 'tr-TR' : 'en-GB', {
    day: 'numeric',
    month: 'long',
    weekday: 'short',
  });

  return (
    <Screen testID="favorites-screen">
      <View style={styles.tabs} accessibilityRole="tablist">
        {(['fav', 'history'] as const).map((k) => (
          <Pressable
            key={k}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === k }}
            onPress={() => setTab(k)}
            style={[styles.tab, tab === k && styles.tabActive]}
            testID={`tab-${k}`}
          >
            <Text style={[font.bodyStrong, { color: tab === k ? colors.onPrimary : colors.text }]}>
              {k === 'fav'
                ? `${t('favorites.favTab')} (${favorites.length})`
                : `${t('favorites.historyTab')} (${history.length})`}
            </Text>
          </Pressable>
        ))}
      </View>

      {tab === 'fav' ? (
        favorites.length === 0 ? (
          <EmptyState icon="♡" title={t('favorites.emptyFav')}>
            <Button label={t('favorites.findSomething')} onPress={() => router.push('/suggest')} />
          </EmptyState>
        ) : (
          <NavGroup>
            {favorites
              .map((id) => RECIPES_BY_ID.get(id))
              .filter((r) => r !== undefined)
              .map((r, i, all) => (
                <RecipeCard
                  key={r.id}
                  grouped
                  last={i === all.length - 1}
                  recipe={r}
                  onPress={() => open(r.id)}
                />
              ))}
          </NavGroup>
        )
      ) : history.length === 0 ? (
        <EmptyState icon="📖" title={t('favorites.emptyHistory')}>
          <Button label={t('favorites.findSomething')} onPress={() => router.push('/suggest')} />
        </EmptyState>
      ) : (
        <NavGroup>
          {history.map((h, i) => {
            const r = RECIPES_BY_ID.get(h.recipeId);
            if (!r) return null;
            const stars = h.rating ? ` · ${'★'.repeat(h.rating)}${'☆'.repeat(5 - h.rating)}` : '';
            return (
              <RecipeCard
                key={h.at}
                grouped
                last={i === history.length - 1}
                recipe={r}
                subtitle={`${dateFmt.format(new Date(h.at))}${stars}`}
                onPress={() => open(r.id)}
                testID={`history-${r.id}`}
                right={
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${t('favorites.remove')}: ${r.name_tr}`}
                    onPress={() => removeEntry(h.at)}
                    style={styles.remove}
                    hitSlop={4}
                  >
                    <Text style={[font.heading, { color: colors.textMuted }]}>✕</Text>
                  </Pressable>
                }
              />
            );
          })}
        </NavGroup>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: spacing.xs,
    gap: spacing.xs,
  },
  tab: {
    flex: 1,
    minHeight: TOUCH,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
  },
  tabActive: { backgroundColor: colors.primary },
  remove: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
});
