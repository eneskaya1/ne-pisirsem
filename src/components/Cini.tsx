import { useState, type ReactNode } from 'react';
import {
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Polygon, Rect } from 'react-native-svg';

import { colors, radius, spacing } from '@/theme';

/** Points of an eight-pointed Seljuk star (two overlapping squares), centred on (cx, cy). */
export function starPoints(cx: number, cy: number, r: number): string {
  // Inner radius where the two squares' edges cross: r · cos45° / cos22.5°.
  const inner = (r * Math.SQRT1_2) / Math.cos(Math.PI / 8);
  const pts: string[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (Math.PI / 8) * i - Math.PI / 2;
    const rr = i % 2 === 0 ? r : inner;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

/** Grid step of the tiling. Stars sit on the grid points with radius CELL/2, so their tips touch. */
const CELL = 56;

/**
 * Star-and-cross tiling, as on Seljuk palace tiles (Kubadabad, Konya): eight-pointed cobalt stars
 * whose tips touch, leaving four-armed crosses between them. The crosses are the turquoise ground
 * showing through; each star carries a thin inlaid star of its own.
 */
function StarAndCross({
  width,
  height,
  pressed,
}: {
  width: number;
  height: number;
  pressed?: boolean;
}) {
  const stars: ReactNode[] = [];
  const cols = Math.ceil(width / CELL) + 1;
  const rows = Math.ceil(height / CELL) + 1;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const cx = col * CELL;
      const cy = row * CELL;
      stars.push(
        <Polygon
          key={`s${row}-${col}`}
          points={starPoints(cx, cy, CELL / 2)}
          fill={pressed ? colors.primaryPressed : colors.primary}
          stroke={colors.tileLine}
          strokeWidth={1.25}
        />,
        <Polygon
          key={`i${row}-${col}`}
          points={starPoints(cx, cy, CELL * 0.2)}
          fill="none"
          stroke={colors.tileInlay}
          strokeWidth={1}
          strokeOpacity={0.55}
        />,
      );
    }
  }
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} aria-hidden>
      <Rect x={0} y={0} width={width} height={height} fill={colors.tileCross} />
      {stars}
    </Svg>
  );
}

/**
 * The çini tile: a star-and-cross field above a solid cobalt inscription band that holds the
 * words, the way tile panels carry their text in a cartouche. Reserved for the "question" and
 * "answer" moments (DESIGN.md, principle 1).
 */
export function CiniTile({
  children,
  style,
  bandStyle,
  pressed,
  patternHeight = 72,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  bandStyle?: StyleProp<ViewStyle>;
  pressed?: boolean;
  /** Minimum height of the patterned field above the band; it grows to fill a taller tile. */
  patternHeight?: number;
}) {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (!size || size.width !== width || size.height !== height) setSize({ width, height });
  };
  return (
    <View onLayout={onLayout} style={[styles.tile, style]}>
      {size ? <StarAndCross width={size.width} height={size.height} pressed={pressed} /> : null}
      <View style={[styles.field, { minHeight: patternHeight }]} />
      <View style={[styles.band, pressed && { backgroundColor: colors.primaryPressed }, bandStyle]}>
        {children}
      </View>
      <View style={styles.frame} pointerEvents="none" />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    backgroundColor: colors.tileCross,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  field: { flexGrow: 1 },
  band: {
    backgroundColor: colors.primary,
    borderTopWidth: 2,
    borderTopColor: colors.tileInlay,
    padding: spacing.xl,
    gap: spacing.sm,
  },
  frame: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    margin: 6,
    borderRadius: radius.lg - 6,
    borderWidth: 1.5,
    borderColor: colors.tileFrame,
  },
});
