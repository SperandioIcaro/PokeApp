import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { has3D } from '../api/models3d';
import { pokemonOfTheDay } from '../api/pokeapi';
import { checkHealth } from '../api/recognition';
import { createStyles } from '../settings';
import { colors } from '../theme';
import { Stripes } from '../ui/Backgrounds';
import { Txt } from '../ui/Txt';

const BALL = 150; // igual ao imageWidth do expo-splash-screen no app.json: a troca da tela do sistema para esta não aparece
const SHAKE_MS = 520;
const MIN_SHAKES = 2; // com tudo já pronto, balança pelo menos isso
const OPEN_MS = 480;
const MAX_WAIT_MS = 8000; // depois disso o app abre, e o que faltou continua carregando atrás

// Cada balanço vai para um lado, para o outro e descansa um instante no meio.
const SWING = { inputRange: [0, 0.18, 0.5, 0.75, 1], outputRange: ['0deg', '-17deg', '14deg', '0deg', '0deg'] };

// O que é carregado de verdade, tudo ao mesmo tempo. Cada item é um pedaço da barra e devolve se deu certo. Para
// carregar mais alguma coisa na abertura, acrescente aqui.
const STEPS: { label: string; failed: string; run: () => Promise<boolean> }[] = [
  { label: 'BUSCANDO O POKéMON DO DIA', failed: 'SEM INTERNET', run: loadToday },
  { label: 'ACORDANDO A IA', failed: 'IA FORA DO AR', run: () => checkHealth().then((h) => h.ok) },
];

async function loadToday(): Promise<boolean> {
  const today = pokemonOfTheDay();
  const [art] = await Promise.all([Image.prefetch(today.image, 'memory-disk'), has3D(today.id)]);
  return art;
}

type StepState = 'loading' | 'ok' | 'failed';

interface Props {
  onReady: () => void; // já dá para esconder a tela do sistema
  onDone: () => void; // terminou de abrir: pode ser removida
}

/** Tela de carregamento: a Pokébola balança enquanto o app carrega e se abre ao meio, revelando o menu já montado atrás. */
export default function Loading({ onReady, onDone }: Props) {
  const s = useStyles();
  const { height } = useWindowDimensions();
  const [steps, setSteps] = useState<StepState[]>(() => STEPS.map(() => 'loading'));
  const [opening, setOpening] = useState(false);
  const intro = useRef(new Animated.Value(0)).current;
  const shake = useRef(new Animated.Value(0)).current;
  const open = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;
  const started = useRef(false);
  const loaded = useRef(false);
  const shownHalves = useRef(0);

  useEffect(() => {
    let alive = true;
    const finish = (i: number, state: StepState) => alive && setSteps((prev) => prev.map((old, k) => (k === i ? state : old)));
    const all = STEPS.map((step, i) =>
      step
        .run()
        .then((ok) => finish(i, ok ? 'ok' : 'failed'))
        .catch(() => finish(i, 'failed')),
    );
    const limit = setTimeout(() => (loaded.current = true), MAX_WAIT_MS);
    Promise.all(all).then(() => (loaded.current = true));
    return () => {
      alive = false;
      clearTimeout(limit);
    };
  }, []);

  const start = useCallback(async () => {
    if (started.current) return;
    started.current = true;
    onReady();
    const calm = await AccessibilityInfo.isReduceMotionEnabled().catch(() => false);

    const reveal = () => {
      setOpening(true);
      // "Remover animações" ligado no celular: a tela só some
      const exit = calm
        ? Animated.timing(fade, { toValue: 0, duration: 250, useNativeDriver: true })
        : Animated.timing(open, { toValue: 1, duration: OPEN_MS, easing: Easing.in(Easing.cubic), useNativeDriver: true });
      exit.start(onDone);
    };
    // Só abre no fim de um balanço, com a bola reta.
    const wait = (count: number) => {
      if (loaded.current && count >= MIN_SHAKES) return reveal();
      shake.setValue(0);
      const beat = calm ? Animated.delay(SHAKE_MS) : Animated.timing(shake, { toValue: 1, duration: SHAKE_MS, easing: Easing.linear, useNativeDriver: true });
      beat.start(() => wait(count + 1));
    };
    Animated.timing(intro, { toValue: 1, duration: 320, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(() => wait(0));
  }, [fade, intro, onDone, onReady, open, shake]);

  // Garantia: se a imagem da bola demorar ou falhar, o app abre do mesmo jeito.
  useEffect(() => {
    const id = setTimeout(start, 1000);
    return () => clearTimeout(id);
  }, [start]);

  const halfShown = () => {
    shownHalves.current += 1;
    if (shownHalves.current === 2) start();
  };

  const pending = steps.indexOf('loading');
  const failed = steps.indexOf('failed');
  const message = pending >= 0 ? STEPS[pending].label : failed >= 0 ? STEPS[failed].failed : 'TUDO PRONTO!';

  const rotate = shake.interpolate(SWING);
  const travel = height / 2 + BALL / 2; // o suficiente para a metade da bola também sair da tela
  const up = open.interpolate({ inputRange: [0, 1], outputRange: [0, -travel] });
  const down = open.interpolate({ inputRange: [0, 1], outputRange: [0, travel] });

  const half = (top: boolean) => (
    <Animated.View style={[s.ball, { transform: [{ translateY: top ? up : down }, { rotate }] }]}>
      <View style={[s.half, top ? s.halfTop : s.halfBottom]}>
        <Image source={require('../../assets/splash-icon.png')} style={[s.ballImage, top ? s.halfTop : s.halfBottom]} onDisplay={halfShown} />
      </View>
    </Animated.View>
  );

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: fade }]} pointerEvents={opening ? 'none' : 'auto'} accessible accessibilityLabel="Abrindo o PokeApp">
      <Animated.View style={[s.panel, s.panelTop, { transform: [{ translateY: up }] }]}>
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: intro }]}>
          <Stripes style={s.flex} />
          <View style={[s.belt, s.beltTop]} />
          <Image source={require('../../assets/logo-nome.png')} style={s.name} contentFit="contain" />
        </Animated.View>
      </Animated.View>

      <Animated.View style={[s.panel, s.panelBottom, { transform: [{ translateY: down }] }]}>
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: intro }]}>
          <Stripes style={s.flex} />
          <View style={[s.belt, s.beltBottom]} />
          <View style={s.status}>
            <View style={s.bar}>
              {steps.map((state, i) => (
                <View key={STEPS[i].label} style={[s.step, state === 'ok' && s.stepOk, state === 'failed' && s.stepFailed]} />
              ))}
            </View>
            <Txt size={26}>{message}</Txt>
          </View>
        </Animated.View>
      </Animated.View>

      {half(false)}
      {half(true)}
    </Animated.View>
  );
}

const useStyles = createStyles((accent) =>
  StyleSheet.create({
    flex: { flex: 1 },
    panel: { position: 'absolute', left: 0, right: 0, height: '50%', backgroundColor: colors.black, overflow: 'hidden' },
    panelTop: { top: 0 },
    panelBottom: { bottom: 0 },
    // faixa preta no meio, como a da Pokébola, com um fio na cor de destaque
    belt: { position: 'absolute', left: 0, right: 0, height: 9, backgroundColor: colors.black, borderColor: accent.main },
    beltTop: { bottom: 0, borderTopWidth: 3 },
    beltBottom: { top: 0, borderBottomWidth: 3 },
    name: { position: 'absolute', left: 0, right: 0, bottom: BALL / 2 + 44, height: 104 },
    status: { position: 'absolute', left: 0, right: 0, top: BALL / 2 + 40, alignItems: 'center', gap: 14 },
    bar: { flexDirection: 'row', gap: 4, padding: 4, width: 220, height: 24, backgroundColor: colors.black, transform: [{ skewX: '-12deg' }] },
    step: { flex: 1, backgroundColor: accent.dark },
    stepOk: { backgroundColor: colors.paper },
    stepFailed: { backgroundColor: colors.red },
    ball: { position: 'absolute', left: '50%', top: '50%', width: BALL, height: BALL, marginLeft: -BALL / 2, marginTop: -BALL / 2 },
    half: { position: 'absolute', left: 0, width: BALL, height: BALL / 2, overflow: 'hidden' },
    ballImage: { position: 'absolute', left: 0, width: BALL, height: BALL },
    halfTop: { top: 0 },
    halfBottom: { bottom: 0 },
  }),
);
