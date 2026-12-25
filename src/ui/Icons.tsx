import React from 'react';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

/** Pokébola: `caught` pinta a metade de cima de vermelho (Pokémon já identificado). */
export function Pokeball({ size = 20, caught = false, color = '#FFFFFF' }: { size?: number; caught?: boolean; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {caught && <Path d="M2 12a10 10 0 0 1 20 0z" fill="#E5484D" />}
      <Circle cx={12} cy={12} r={10} fill="none" stroke={caught ? '#FFFFFF' : color} strokeWidth={2} />
      <Line x1={2} y1={12} x2={9} y2={12} stroke={caught ? '#FFFFFF' : color} strokeWidth={2} />
      <Line x1={15} y1={12} x2={22} y2={12} stroke={caught ? '#FFFFFF' : color} strokeWidth={2} />
      <Circle cx={12} cy={12} r={3} fill={caught ? '#FFFFFF' : 'none'} stroke={caught ? '#FFFFFF' : color} strokeWidth={2} />
    </Svg>
  );
}

/** Pokébola grande e cheia, usada no botão do obturador. */
export function ShutterBall({ size = 76 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={11} fill="#FFFFFF" />
      <Path d="M1 12a11 11 0 0 1 22 0z" fill="#E5484D" />
      <Line x1={1} y1={12} x2={23} y2={12} stroke="#111111" strokeWidth={1.6} />
      <Circle cx={12} cy={12} r={11} fill="none" stroke="#111111" strokeWidth={1.2} />
      <Circle cx={12} cy={12} r={3.4} fill="#FFFFFF" stroke="#111111" strokeWidth={1.6} />
    </Svg>
  );
}

export function HomeIcon({ size = 22, color = '#FFFFFF' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M3 11 12 3l9 8v10h-6v-6H9v6H3z" fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" />
    </Svg>
  );
}

export function ListIcon({ size = 22, color = '#FFFFFF' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={3} y={4} width={4} height={4} fill={color} />
      <Rect x={10} y={5} width={11} height={2} fill={color} />
      <Rect x={3} y={10} width={4} height={4} fill={color} />
      <Rect x={10} y={11} width={11} height={2} fill={color} />
      <Rect x={3} y={16} width={4} height={4} fill={color} />
      <Rect x={10} y={17} width={11} height={2} fill={color} />
    </Svg>
  );
}

/** Engrenagem (Ajustes). */
export function GearIcon({ size = 22, color = '#FFFFFF' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {[0, 45, 90, 135].map((a) => (
        <Line key={a} x1={12} y1={1.5} x2={12} y2={22.5} stroke={color} strokeWidth={4} transform={`rotate(${a} 12 12)`} />
      ))}
      <Circle cx={12} cy={12} r={7.5} fill={color} />
      <Circle cx={12} cy={12} r={3} fill="#050706" />
    </Svg>
  );
}

/** Funil (filtros do catálogo). */
export function FilterIcon({ size = 22, color = '#FFFFFF', filled = false }: { size?: number; color?: string; filled?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M3 4h18l-7 9v7l-4-2v-5z" fill={filled ? color : 'none'} stroke={color} strokeWidth={2} strokeLinejoin="round" />
    </Svg>
  );
}

/** Cubo (ícone do botão 3-D). */
export function CubeIcon({ size = 20, color = '#FFFFFF' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 2 21 7v10l-9 5-9-5V7z" fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" />
      <Path d="M3 7l9 5 9-5M12 12v10" fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" />
    </Svg>
  );
}
