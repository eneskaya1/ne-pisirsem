import {
  BricolageGrotesque_400Regular,
  BricolageGrotesque_600SemiBold,
  BricolageGrotesque_800ExtraBold,
} from '@expo-google-fonts/bricolage-grotesque';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useTranslation } from 'react-i18next';

import { BrandTitle, WebHeader } from '@/components/AppHeader';
import { LanguageToggle } from '@/components/LanguageToggle';
import { deviceLanguage } from '@/i18n'; // importing also initialises i18next
import { useUserStore } from '@/store/user';
import { FONT_FAMILY, colors } from '@/theme';

// Keep the splash up until the typeface is ready, so text never re-flows on first paint.
void SplashScreen.preventAutoHideAsync();

/** Deep links (e.g. a timer notification or a shared recipe) keep Home underneath, so Back works. */
export const unstable_settings = { anchor: 'index' };

export default function RootLayout() {
  const { t, i18n } = useTranslation();
  const language = useUserStore((s) => s.language);
  const [fontsLoaded, fontError] = useFonts({
    BricolageGrotesque_400Regular,
    BricolageGrotesque_600SemiBold,
    BricolageGrotesque_800ExtraBold,
  });
  const ready = fontsLoaded || !!fontError; // on error, fall back to the system font

  useEffect(() => {
    const lang = language ?? deviceLanguage();
    if (i18n.language !== lang) void i18n.changeLanguage(lang);
  }, [language, i18n]);

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.primary,
          headerTitleStyle: { color: colors.text, fontFamily: FONT_FAMILY.extrabold, fontSize: 20 },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.bg },
          headerBackButtonDisplayMode: 'minimal',
          headerRight: () => <LanguageToggle />,
          // On the web, a header that lines up with the centred content column.
          ...(Platform.OS === 'web' ? { header: (props) => <WebHeader {...props} /> } : {}),
        }}
      >
        <Stack.Screen
          name="index"
          options={{
            title: t('appName'),
            headerTitle: ({ children }) => <BrandTitle>{children}</BrandTitle>,
          }}
        />
        <Stack.Screen name="suggest" options={{ title: t('suggest.title') }} />
        <Stack.Screen
          name="filters"
          options={{ title: t('filters.title'), presentation: 'modal' }}
        />
        <Stack.Screen name="recipe/[id]" options={{ title: '' }} />
        <Stack.Screen name="pantry" options={{ title: t('pantry.title') }} />
        <Stack.Screen name="favorites" options={{ title: t('favorites.title') }} />
        <Stack.Screen name="menu" options={{ title: t('menu.title') }} />
        <Stack.Screen name="planner" options={{ title: t('planner.title') }} />
        <Stack.Screen name="season" options={{ title: t('seasonCal.title') }} />
        <Stack.Screen name="ramadan" options={{ title: t('ramadan.title') }} />
        <Stack.Screen name="shopping" options={{ title: t('shopping.title') }} />
        <Stack.Screen
          name="cook/[id]"
          options={{ headerShown: false, presentation: 'fullScreenModal' }}
        />
      </Stack>
    </>
  );
}
