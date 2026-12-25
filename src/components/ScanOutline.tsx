import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Box } from '../vision/framing';
import { alignTo, CONTOUR_POINTS, Outline, Point, resample } from '../vision/outline';

const DOTS = 16; // pontos que correm pelo contorno
const TAIL = 3; // rastro de cada um
const LAP_MS = 5200; // tempo de uma volta
const MORPH_MS = 420; // tempo para ir de um contorno ao próximo
const FRAME_MS = 33; // ~30 quadros por segundo bastam e pesam menos no celular

/** Retângulo com a mesma quantidade de pontos do contorno, para um virar o outro. */
function rectangle({ x, y, w, h }: Box): Point[] {
  return resample([{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }], CONTOUR_POINTS);
}

const EDGE: Box = { x: 0.03, y: 0.03, w: 0.94, h: 0.94 };

interface Props {
  outline: Outline | null; // null: fica no quadrado `rest`
  color: string;
  width: number; // tamanho, na tela, da imagem analisada
  height: number;
  rest?: Box; // em 0..1 da imagem
}

/** Efeito de análise: o quadrado se molda ao contorno do Pokémon, com pontos correndo em volta e nos detalhes dele. */
export default function ScanOutline({ outline, color, width, height, rest = EDGE }: Props) {
  const { x, y, w, h } = rest;
  const frame = useMemo(() => rectangle({ x, y, w, h }), [x, y, w, h]);
  const from = useRef(frame);
  const to = useRef(frame);
  const since = useRef(0);
  const [now, setNow] = useState(() => Date.now());

  const progress = Math.min(1, (now - since.current) / MORPH_MS);
  const eased = 1 - (1 - progress) ** 3;
  const shape = from.current.map((p, i) => ({ x: p.x + (to.current[i].x - p.x) * eased, y: p.y + (to.current[i].y - p.y) * eased }));
  const shapeRef = useRef(shape);
  shapeRef.current = shape;

  // contorno novo: parte da forma que está na tela agora
  useEffect(() => {
    from.current = shapeRef.current;
    to.current = alignTo(shapeRef.current, outline?.contour ?? frame);
    since.current = Date.now();
  }, [outline, frame]);

  useEffect(() => {
    let id = 0;
    let last = 0;
    const tick = (t: number) => {
      if (t - last >= FRAME_MS) {
        last = t;
        setNow(Date.now());
      }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, []);

  if (!width || !height) return null;

  const xy = (p: Point) => `${(p.x * width).toFixed(1)} ${(p.y * height).toFixed(1)}`;
  const dot = (p: Point) => `M${xy(p)}l0.01 0`; // traço de tamanho zero com ponta redonda = um ponto
  const along = (pos: number) => {
    const u = ((pos % 1) + 1) % 1 * CONTOUR_POINTS;
    const i = Math.floor(u) % CONTOUR_POINTS;
    const a = shape[i];
    const b = shape[(i + 1) % CONTOUR_POINTS];
    const t = u - Math.floor(u);
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  };

  const lap = (now % LAP_MS) / LAP_MS;
  let heads = '';
  let tails = '';
  for (let k = 0; k < DOTS; k++) {
    heads += dot(along(lap + k / DOTS));
    for (let j = 1; j <= TAIL; j++) tails += dot(along(lap + k / DOTS - j * 0.009));
  }

  const line = `M${shape.map(xy).join('L')}Z`;
  const details = outline?.details ?? [];
  const beat = (phase: number) => eased * (0.35 + 0.65 * Math.abs(Math.sin(now / 420 + phase)));

  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Path d={line} fill={color} fillOpacity={outline ? 0.1 * eased : 0} stroke={color} strokeOpacity={0.55} strokeWidth={1.5} strokeLinejoin="round" />
      <Path d={tails} stroke={color} strokeOpacity={0.55} strokeWidth={3} strokeLinecap="round" />
      <Path d={heads} stroke={color} strokeOpacity={0.3} strokeWidth={13} strokeLinecap="round" />
      <Path d={heads} stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" />
      {/* metade dos detalhes pisca enquanto a outra metade apaga */}
      {[0, 1].map((half) => {
        const d = details.filter((_, i) => i % 2 === half).map(dot).join('');
        return d ? <Path key={half} d={d} stroke={color} strokeOpacity={beat((half * Math.PI) / 2)} strokeWidth={6} strokeLinecap="round" /> : null;
      })}
    </Svg>
  );
}
