import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { LanguageToggle } from '@/components/LanguageToggle';
import { deviceLanguage } from '@/i18n'; // importing also initialises i18next
import { useUserStore } from '@/store/user';
import { colors } from '@/theme';

/** Deep links (e.g. a timer notification or a shared recipe) keep Home underneath, so Back works. */
export const unstable_settings = { anchor: 'index' };

export default function RootLayout() {
  const { t, i18n } = useTranslation();
  const language = useUserStore((s) => s.language);

  useEffect(() => {
    const lang = language ?? deviceLanguage();
    if (i18n.language !== lang) void i18n.changeLanguage(lang);
  }, [language, i18n]);

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.primary,
          headerTitleStyle: { color: colors.text, fontWeight: '700' },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.bg },
          headerBackButtonDisplayMode: 'minimal',
          headerRight: () => <LanguageToggle />,
        }}
      >
        <Stack.Screen name="index" options={{ title: t('appName') }} />
        <Stack.Screen name="suggest" options={{ title: t('suggest.title') }} />
        <Stack.Screen
          name="filters"
          options={{ title: t('filters.title'), presentation: 'modal' }}
        />
        <Stack.Screen name="recipe/[id]" options={{ title: '' }} />
        <Stack.Screen name="pantry" options={{ title: t('pantry.title') }} />
        <Stack.Screen name="favorites" options={{ title: t('favorites.title') }} />
        <Stack.Screen name="menu" options={{ title: t('menu.title') }} />
        <Stack.Screen name="shopping" options={{ title: t('shopping.title') }} />
        <Stack.Screen
          name="cook/[id]"
          options={{ headerShown: false, presentation: 'fullScreenModal' }}
        />
      </Stack>
    </>
  );
}
