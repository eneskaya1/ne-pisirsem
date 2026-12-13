import { useState, type ReactNode } from 'react';
import {
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Polygon } from 'react-native-svg';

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

const CELL = 44;

/** Star lattice covering w × h: stars on a square grid with half-offset rows, like tile repeats. */
function StarField({ width, height }: { width: number; height: number }) {
  const stars: ReactNode[] = [];
  const rows = Math.ceil(height / (CELL / 2)) + 1;
  const cols = Math.ceil(width / CELL) + 1;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const cx = col * CELL + (row % 2 ? CELL / 2 : 0);
      const cy = row * (CELL / 2);
      stars.push(
        <Polygon
          key={`${row}-${col}`}
          points={starPoints(cx, cy, CELL * 0.34)}
          fill="none"
          stroke={colors.tileLine}
          strokeWidth={1.5}
        />,
      );
    }
  }
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} aria-hidden>
      {stars}
    </Svg>
  );
}

/**
 * The çini tile: cobalt glaze, star lattice, a thin white inner frame.
 * Reserved for the "question" and "answer" moments (see DESIGN.md, principle 1).
 */
export function CiniTile({
  children,
  style,
  pressed,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  pressed?: boolean;
}) {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (!size || size.width !== width || size.height !== height) setSize({ width, height });
  };
  return (
    <View
      onLayout={onLayout}
      style={[styles.tile, pressed && { backgroundColor: colors.primaryPressed }, style]}
    >
      {size ? <StarField width={size.width} height={size.height} /> : null}
      <View style={styles.frame} pointerEvents="none" />
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    overflow: 'hidden',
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
  content: { padding: spacing.xl, gap: spacing.sm },
});
