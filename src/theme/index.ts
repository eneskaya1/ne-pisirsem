/**
 * "Çini" palette: glazed white, İznik cobalt and turquoise, coral used sparingly. See DESIGN.md.
 * Text colours meet WCAG AA (≥ 4.5:1) on both `bg` and `surface`.
 */
export const colors = {
  bg: '#F2F4F1', // sır: glazed white
  surface: '#FFFFFF',
  surfaceAlt: '#E7ECEF',
  border: '#D7DEE3',
  text: '#16213A', // mürekkep, 14:1 on bg
  textMuted: '#4A5568', // 7:1 on bg
  primary: '#1C3D8C', // kobalt, 10:1 with white text
  primaryPressed: '#142D6A',
  primarySoft: '#DCE5F5',
  accent: '#0B6E6E', // firuze: selected, running, "why this dish"; 6:1 with white
  accentPressed: '#085656',
  accentSoft: '#D5ECEA',
  danger: '#B8322A', // mercan: time's up, favourite, destructive
  dangerSoft: '#F7DDDA',
  star: '#C98A12', // rating stars only, decorative
  onPrimary: '#FFFFFF',
  /** Star-and-cross tiling on the çini tile: cobalt stars, deep turquoise crosses. Tile only. */
  tileLine: '#4469BF',
  tileCross: '#0B5470', // white text 8:1
  tileInlay: '#5CC5BB', // firuze glaze, as thin lines on cobalt only
  tileFrame: 'rgba(255,255,255,0.28)',
  onTileMuted: '#D4DDF2', // 7.5:1 on primary
} as const;

/** Reading column for every screen, and the wider two-column home on desktop browsers. */
export const LAYOUT = { content: 720, wide: 1120, twoColumnAt: 960 } as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

/** Radius follows hierarchy: thumbnails sm, buttons md, tiles lg. */
export const radius = { sm: 12, md: 14, lg: 20, pill: 999 } as const;

/** Minimum touch target (Apple HIG 44pt, Material 48dp). We use 48 to satisfy both. */
export const TOUCH = 48;

/** Loaded in app/_layout.tsx. Each weight is its own face; never combine with fontWeight. */
export const FONT_FAMILY = {
  regular: 'BricolageGrotesque_400Regular',
  semibold: 'BricolageGrotesque_600SemiBold',
  extrabold: 'BricolageGrotesque_800ExtraBold',
} as const;

const F = FONT_FAMILY;

/** Type scale ≈ 1.25: 13 / 16 / 20 / 25 / 32 / 40. */
export const font = {
  hero: { fontFamily: F.extrabold, fontSize: 40, lineHeight: 44, letterSpacing: -0.8 },
  /** The home question, the one oversized line in the app. Desktop uses `questionWide`. */
  question: { fontFamily: F.extrabold, fontSize: 44, lineHeight: 46, letterSpacing: -1.2 },
  questionWide: { fontFamily: F.extrabold, fontSize: 64, lineHeight: 64, letterSpacing: -2 },
  display: { fontFamily: F.extrabold, fontSize: 32, lineHeight: 36, letterSpacing: -0.5 },
  title: { fontFamily: F.extrabold, fontSize: 25, lineHeight: 30, letterSpacing: -0.3 },
  heading: { fontFamily: F.semibold, fontSize: 20, lineHeight: 26 },
  body: { fontFamily: F.regular, fontSize: 16, lineHeight: 23 },
  bodyStrong: { fontFamily: F.semibold, fontSize: 16, lineHeight: 23 },
  small: { fontFamily: F.regular, fontSize: 14, lineHeight: 20 },
  smallStrong: { fontFamily: F.semibold, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: F.regular, fontSize: 13, lineHeight: 18 },
  cook: { fontFamily: F.regular, fontSize: 26, lineHeight: 36 },
  clock: { fontFamily: F.extrabold, fontSize: 64, lineHeight: 70, letterSpacing: -1 },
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

/** Glaze tint per meal type for image placeholders: a cool çini family, distinct but quiet. */
export const MEAL_TINT: Record<string, string> = {
  kahvalti: '#F6EBCF',
  corba: '#F5DED6',
  'ana-yemek': '#DCE5F5',
  zeytinyagli: '#DDEBDD',
  'pilav-makarna': '#ECE8DD',
  'meze-salata': '#D5ECEA',
  'hamur-isi': '#EFE3D3',
  tatli: '#F1DEE6',
};
