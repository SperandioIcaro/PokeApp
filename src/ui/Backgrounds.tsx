import React, { useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Svg, { Defs, Line, Pattern, Rect } from 'react-native-svg';
import { useAccent } from '../settings';
import { colors } from '../theme';

interface BoxProps {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** Painel branco com grade cinza, como as telas de informação da Pokédex. */
export function GridPanel({ children, style }: BoxProps) {
  return (
    <View style={[{ overflow: 'hidden', backgroundColor: colors.paper }, style]}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
        <Defs>
          <Pattern id="grid" width={22} height={22} patternUnits="userSpaceOnUse">
            <Line x1={0} y1={1} x2={22} y2={1} stroke={colors.grid} strokeWidth={2} />
            <Line x1={1} y1={0} x2={1} y2={22} stroke={colors.grid} strokeWidth={2} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#grid)" />
      </Svg>
      {children}
    </View>
  );
}

interface StripesProps extends BoxProps {
  base?: string;
  stripe?: string;
  gap?: number;
  width?: number; // espessura da listra
}

/** Fundo na cor de destaque com listras diagonais, como a lista da Pokédex de Unova. */
export function Stripes({ children, style, base, stripe, gap = 52, width = 16 }: StripesProps) {
  const accent = useAccent();
  const [size, setSize] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    setSize((s) => (Math.abs(s.w - w) < 1 && Math.abs(s.h - h) < 1 ? s : { w, h }));
  };
  const lines = useMemo(() => {
    const out: { key: number; x: number }[] = [];
    for (let x = -size.h; x < size.w; x += gap) out.push({ key: x, x });
    return out;
  }, [size.w, size.h, gap]);

  return (
    <View style={[{ overflow: 'hidden', backgroundColor: base ?? accent.bg }, style]} onLayout={onLayout}>
      <Svg style={StyleSheet.absoluteFill} width={size.w} height={size.h} pointerEvents="none">
        {lines.map((l) => (
          <Line key={l.key} x1={l.x} y1={size.h} x2={l.x + size.h} y2={0} stroke={stripe ?? accent.stripe} strokeWidth={width} />
        ))}
      </Svg>
      {children}
    </View>
  );
}
