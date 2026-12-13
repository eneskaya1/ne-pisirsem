import { Pressable, StyleSheet, Text } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useLang } from '@/hooks/useLang';
import { useUserStore } from '@/store/user';
import { FONT_FAMILY, colors, radius } from '@/theme';

/** Header button that flips the UI between Turkish and English. */
export function LanguageToggle() {
  const lang = useLang();
  const { t } = useTranslation();
  const setLanguage = useUserStore((s) => s.setLanguage);
  const next = lang === 'tr' ? 'en' : 'tr';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t('settings.language')}: ${t(`settings.${next}`)}`}
      onPress={() => setLanguage(next)}
      hitSlop={8}
      style={styles.btn}
      testID="language-toggle"
    >
      <Text style={styles.text}>{lang === 'tr' ? 'EN' : 'TR'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
  text: { color: colors.primary, fontFamily: FONT_FAMILY.extrabold, fontSize: 15 },
});
