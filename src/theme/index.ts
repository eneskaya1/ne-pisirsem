/**
 * Warm "Anatolian kitchen" palette: cream paper, paprika, olive, saffron.
 * Text colours meet WCAG AA (≥ 4.5:1) on both `bg` and `surface`.
 */
export const colors = {
  bg: '#FBF5EC',
  surface: '#FFFFFF',
  surfaceAlt: '#F4E9DA',
  border: '#E6D5C0',
  text: '#2B1A12', // 15.6:1 on bg
  textMuted: '#6A5244', // 6.6:1 on bg
  primary: '#B23A12', // paprika, 5.9:1 with white text
  primaryPressed: '#8F2E0E',
  primarySoft: '#F8E1D6',
  olive: '#4F5D1F', // 7.0:1 on bg
  oliveSoft: '#E7EBD3',
  saffron: '#E3A33B', // decorative only, never for text
  danger: '#A12622',
  onPrimary: '#FFFFFF',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 8, md: 14, lg: 22, pill: 999 } as const;

/** Minimum touch target (Apple HIG 44pt, Material 48dp). We use 48 to satisfy both. */
export const TOUCH = 48;

export const font = {
  display: { fontSize: 30, fontWeight: '800' as const, lineHeight: 36 },
  title: { fontSize: 22, fontWeight: '700' as const, lineHeight: 28 },
  heading: { fontSize: 18, fontWeight: '700' as const, lineHeight: 24 },
  body: { fontSize: 16, fontWeight: '400' as const, lineHeight: 23 },
  bodyStrong: { fontSize: 16, fontWeight: '600' as const, lineHeight: 23 },
  small: { fontSize: 14, fontWeight: '400' as const, lineHeight: 20 },
  cook: { fontSize: 26, fontWeight: '500' as const, lineHeight: 36 },
};

export const MEAL_EMOJI: Record<string, string> = {
  kahvalti: '🍳',
  corba: '🥣',
  'ana-yemek': '🍲',
  zeytinyagli: '🫒',
  'pilav-makarna': '🍚',
  'meze-salata': '🥗',
  'hamur-isi': '🥟',
  tatli: '🍮',
};

/** Soft background per meal type for image placeholders. */
export const MEAL_TINT: Record<string, string> = {
  kahvalti: '#FCEBC6',
  corba: '#F9DCC8',
  'ana-yemek': '#F3D2C4',
  zeytinyagli: '#E2E8C9',
  'pilav-makarna': '#F3E7CF',
  'meze-salata': '#DCEBD0',
  'hamur-isi': '#F1DFC2',
  tatli: '#F6DDE3',
};
