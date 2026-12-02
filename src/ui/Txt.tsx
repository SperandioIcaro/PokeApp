import React from 'react';
import { Text, TextProps } from 'react-native';
import { colors, FONT } from '../theme';

interface Props extends TextProps {
  size?: number;
  color?: string;
}

/** Texto com a fonte pixelada da Pokédex (VT323). Se a fonte não carregar, cai no padrão do sistema. */
export function Txt({ size = 20, color = colors.textLight, style, ...rest }: Props) {
  return <Text {...rest} style={[{ fontFamily: FONT, fontSize: size, color, includeFontPadding: false }, style]} />;
}
