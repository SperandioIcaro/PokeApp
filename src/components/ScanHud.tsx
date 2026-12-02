import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { colors } from '../theme';
import { Txt } from '../ui/Txt';

export type HudPhase = 'searching' | 'locking' | 'capturing' | 'offline';

interface Props {
  phase: HudPhase;
  streak: number; // análises seguidas apontando o mesmo Pokémon
  total: number; // análises necessárias para disparar
  auto: boolean;
  flash: number; // muda a cada foto, para disparar o "flash"
  width: number; // medidas da área da câmera (para centralizar o quadro)
  height: number;
}

/** Camada animada sobre a câmera: quadro com cantos pulsando, linha de varredura e painel de status. */
export default function ScanHud({ phase, streak, total, auto, flash, width, height }: Props) {
  // quadro quadrado, centralizado por medidas reais (não depende de centralização por flex)
  const FRAME = Math.round(Math.max(190, Math.min(300, Math.min(width, height) * 0.72)));
  const CORNER = Math.round(FRAME * 0.14);
  const frameLeft = Math.round((width - FRAME) / 2);
  const frameTop = Math.round((height - FRAME) / 2);
  const scan = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const flashV = useRef(new Animated.Value(0)).current;
  const [dots, setDots] = useState(0);

  useEffect(() => {
    const sweep = Animated.loop(
      Animated.sequence([
        Animated.timing(scan, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(scan, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    const beat = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 550, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 550, useNativeDriver: true }),
      ]),
    );
    sweep.start();
    beat.start();
    const id = setInterval(() => setDots((d) => (d + 1) % 4), 380);
    return () => {
      sweep.stop();
      beat.stop();
      clearInterval(id);
    };
  }, [scan, pulse]);

  useEffect(() => {
    if (flash === 0) return;
    Animated.sequence([
      Animated.timing(flashV, { toValue: 1, duration: 70, useNativeDriver: true }),
      Animated.timing(flashV, { toValue: 0, duration: 260, useNativeDriver: true }),
    ]).start();
  }, [flash, flashV]);

  const color = phase === 'locking' ? colors.amber : phase === 'capturing' ? '#FFFFFF' : phase === 'offline' ? colors.red : colors.green;
  const message = !auto
    ? 'MODO MANUAL: TOQUE NA POKéBOLA'
    : phase === 'offline'
      ? 'SEM RESPOSTA DA IA. TENTANDO DE NOVO'
      : phase === 'capturing'
        ? 'POKéMON DETECTADO! CAPTURANDO'
        : phase === 'locking'
          ? 'POSSÍVEL POKéMON! MANTENHA A IMAGEM'
          : 'PROCURANDO POKéMON';
  const animateDots = auto && phase !== 'capturing';

  const lineY = scan.interpolate({ inputRange: [0, 1], outputRange: [0, FRAME - 4] });
  const cornerOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] });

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

      {/* quadro de mira */}
      {width > 0 && height > 0 && (
        <View style={{ position: 'absolute', left: frameLeft, top: frameTop, width: FRAME, height: FRAME }}>
          <Animated.View style={[StyleSheet.absoluteFill, { opacity: cornerOpacity }]}>
            <View style={[s.corner, s.tl, { width: CORNER, height: CORNER, borderColor: color }]} />
            <View style={[s.corner, s.tr, { width: CORNER, height: CORNER, borderColor: color }]} />
            <View style={[s.corner, s.bl, { width: CORNER, height: CORNER, borderColor: color }]} />
            <View style={[s.corner, s.br, { width: CORNER, height: CORNER, borderColor: color }]} />
          </Animated.View>
          {auto && phase !== 'offline' && (
            <Animated.View style={[s.line, { backgroundColor: color, shadowColor: color, transform: [{ translateY: lineY }] }]} />
          )}
        </View>
      )}

      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#FFFFFF', opacity: flashV }]} />
    </View>
  );
}

/** Barra "indo e voltando" enquanto a IA analisa a foto final. */
export function Indeterminate({ label }: { label: string }) {
  const x = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(x, { toValue: 1, duration: 1100, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [x]);
  const tx = x.interpolate({ inputRange: [0, 1], outputRange: [-90, 300] });
  return (
    <View style={s.ind}>
      <Txt size={22} color={colors.green}>
        {label}
      </Txt>
      <View style={s.indTrack}>
        <Animated.View style={[s.indBar, { transform: [{ translateX: tx }] }]} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  status: { position: 'absolute', top: 10, left: 10, right: 10, backgroundColor: 'rgba(0,0,0,0.78)', borderWidth: 2, borderColor: colors.green, paddingHorizontal: 10, paddingVertical: 6, gap: 6 },
  segs: { flexDirection: 'row', gap: 6 },
  seg: { flex: 1, height: 8, backgroundColor: 'rgba(255,255,255,0.18)' },
  corner: { position: 'absolute' },
  tl: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4 },
  tr: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4 },
  bl: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4 },
  br: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4 },
  line: { position: 'absolute', left: 6, right: 6, top: 0, height: 3, shadowOpacity: 0.9, shadowRadius: 8, shadowOffset: { width: 0, height: 0 }, elevation: 6 },
  ind: { gap: 6 },
  indTrack: { height: 12, backgroundColor: colors.black, borderWidth: 2, borderColor: colors.green, overflow: 'hidden' },
  indBar: { width: 90, height: '100%', backgroundColor: colors.green },
});
