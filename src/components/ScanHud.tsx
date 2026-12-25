import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { createStyles, useAccent } from '../settings';
import { colors } from '../theme';
import { Txt } from '../ui/Txt';
import { Box, centerBox, inside, Size, viewOnScreen, WHOLE } from '../vision/framing';
import { Outline } from '../vision/outline';
import ScanOutline from './ScanOutline';

export type HudPhase = 'searching' | 'locking' | 'capturing' | 'offline';

interface Props {
  phase: HudPhase;
  streak: number; // análises seguidas apontando o mesmo Pokémon
  total: number; // análises necessárias para disparar
  auto: boolean;
  flash: number; // muda a cada foto, para disparar o "flash"
  screen: Size; // medidas da área da câmera
  crop: Box | null; // onde a IA achou o Pokémon, em 0..1 da parte da imagem que ela viu
  outline: Outline | null; // contorno dele, nas mesmas medidas
}

const FOLLOW_MS = 260; // tempo para a mira chegar no Pokémon

/** Camada animada sobre a câmera: mira que acompanha o Pokémon, contorno dele e painel de status. */
export default function ScanHud({ phase, streak, total, auto, flash, screen, crop, outline }: Props) {
  const s = useStyles();
  const accent = useAccent();
  const view = viewOnScreen(screen);
  const shown = screen.width > 0 && screen.height > 0;
  const center = shown ? centerBox({ width: view.w, height: view.h }) : WHOLE;
  const frame = inside(view, crop ?? center);
  const corner = Math.round(Math.min(frame.w, frame.h) * 0.14);
  const pulse = useRef(new Animated.Value(0)).current;
  const flashV = useRef(new Animated.Value(0)).current;
  const [dots, setDots] = useState(0);
  const moving = useFrame(frame);

  useEffect(() => {
    const beat = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 550, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 550, useNativeDriver: true }),
      ]),
    );
    beat.start();
    const id = setInterval(() => setDots((d) => (d + 1) % 4), 380);
    return () => {
      beat.stop();
      clearInterval(id);
    };
  }, [pulse]);

  useEffect(() => {
    if (flash === 0) return;
    Animated.sequence([
      Animated.timing(flashV, { toValue: 1, duration: 70, useNativeDriver: true }),
      Animated.timing(flashV, { toValue: 0, duration: 260, useNativeDriver: true }),
    ]).start();
  }, [flash, flashV]);

  const color = phase === 'locking' ? colors.amber : phase === 'capturing' ? '#FFFFFF' : phase === 'offline' ? colors.red : accent.main;
  const message = !auto
    ? 'APONTE PARA O POKéMON E TOQUE NA POKéBOLA'
    : phase === 'offline'
      ? 'SEM RESPOSTA DA IA. TENTANDO DE NOVO'
      : phase === 'capturing'
        ? 'POKéMON DETECTADO! CAPTURANDO'
        : phase === 'locking'
          ? 'POSSÍVEL POKéMON! MANTENHA A IMAGEM'
          : crop
            ? 'ACHEI! VENDO QUAL É'
            : 'APONTE PARA O POKéMON';
  const animateDots = auto && phase !== 'capturing';

  const cornerOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: outline ? [0.2, 0.35] : [0.5, 1] }); // o contorno vira o destaque

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* painel de status */}
      <View style={s.status}>
        <Txt size={22} color={color}>
          {message}
          {animateDots ? '.'.repeat(dots) : ''}
        </Txt>
        {auto && (
          <View style={s.segs}>
            {Array.from({ length: total }).map((_, i) => (
              <View key={i} style={[s.seg, i < streak && { backgroundColor: color }]} />
            ))}
          </View>
        )}
      </View>

      {/* contorno animado: cobre a mesma parte da imagem que vai para a IA */}
      {auto && phase !== 'offline' && shown && (
        <View style={{ position: 'absolute', left: view.x, top: view.y, width: view.w, height: view.h }}>
          <ScanOutline outline={outline} color={color} width={view.w} height={view.h} rest={center} />
        </View>
      )}

      {/* mira */}
      {shown && (
        <Animated.View style={[s.frame, moving]}>
          {/* separado: a posição anima no JS e o brilho no lado nativo, e os dois não podem ficar na mesma View */}
          <Animated.View style={[StyleSheet.absoluteFill, { opacity: cornerOpacity }]}>
            {[s.tl, s.tr, s.bl, s.br].map((place, i) => (
              <View key={i} style={[s.corner, place, { width: corner, height: corner, borderColor: color }]} />
            ))}
          </Animated.View>
        </Animated.View>
      )}

      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#FFFFFF', opacity: flashV }]} />
    </View>
  );
}

/** Leva a mira de onde ela está na tela até `frame`, sem pulo. */
function useFrame({ x, y, w, h }: Box) {
  const left = useRef(new Animated.Value(x)).current;
  const top = useRef(new Animated.Value(y)).current;
  const width = useRef(new Animated.Value(w)).current;
  const height = useRef(new Animated.Value(h)).current;
  useEffect(() => {
    const to = (value: Animated.Value, toValue: number) => Animated.timing(value, { toValue, duration: FOLLOW_MS, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    const move = Animated.parallel([to(left, x), to(top, y), to(width, w), to(height, h)]);
    move.start();
    return () => move.stop();
  }, [x, y, w, h, left, top, width, height]);
  return { left, top, width, height };
}

/** Barra "indo e voltando" enquanto a IA analisa a foto final. */
export function Indeterminate({ label }: { label: string }) {
  const s = useStyles();
  const accent = useAccent();
  const x = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(x, { toValue: 1, duration: 1100, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [x]);
  const tx = x.interpolate({ inputRange: [0, 1], outputRange: [-90, 300] });
  return (
    <View style={s.ind}>
      <Txt size={22} color={accent.main}>
        {label}
      </Txt>
      <View style={s.indTrack}>
        <Animated.View style={[s.indBar, { transform: [{ translateX: tx }] }]} />
      </View>
    </View>
  );
}

const useStyles = createStyles((accent) =>
  StyleSheet.create({
    status: { position: 'absolute', top: 10, left: 10, right: 10, backgroundColor: 'rgba(0,0,0,0.78)', borderWidth: 2, borderColor: accent.main, paddingHorizontal: 10, paddingVertical: 6, gap: 6 },
    segs: { flexDirection: 'row', gap: 6 },
    seg: { flex: 1, height: 8, backgroundColor: 'rgba(255,255,255,0.18)' },
    frame: { position: 'absolute' },
    corner: { position: 'absolute' },
    tl: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4 },
    tr: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4 },
    bl: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4 },
    br: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4 },
    ind: { gap: 6 },
    indTrack: { height: 12, backgroundColor: colors.black, borderWidth: 2, borderColor: accent.main, overflow: 'hidden' },
    indBar: { width: 90, height: '100%', backgroundColor: accent.main },
  }),
);
