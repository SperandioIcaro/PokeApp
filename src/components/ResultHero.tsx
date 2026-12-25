import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Pokemon, prettyName } from '../api/pokeapi';
import { createStyles } from '../settings';
import { colors } from '../theme';
import { Stripes } from '../ui/Backgrounds';
import { Txt } from '../ui/Txt';
import ScanOutline from './ScanOutline';

const HEIGHT = 260;

interface Props {
  photo: string;
  pokemon: Pokemon | null; // null: ainda analisando, incerto ou erro. Mostra só a foto.
  scanning: boolean;
  color: string; // cor do efeito de análise
}

/** Topo do resultado: arte do Pokémon em destaque e a foto em miniatura ao lado. Tocar na miniatura troca as duas. */
export default function ResultHero({ photo, pokemon, scanning, color }: Props) {
  const s = useStyles();
  const [swapped, setSwapped] = useState(false);
  const [box, setBox] = useState(0); // largura da área grande
  const [ratio, setRatio] = useState(1); // largura / altura da foto
  const pop = useRef(new Animated.Value(1)).current;

  useEffect(() => setSwapped(false), [photo, pokemon]);

  // o que acabou de ir para o destaque dá um "pulo"
  useEffect(() => {
    if (!pokemon) return;
    pop.setValue(0.8);
    Animated.spring(pop, { toValue: 1, friction: 5, tension: 90, useNativeDriver: true }).start();
  }, [pokemon, swapped, pop]);

  const photoImage = (
    <Image source={{ uri: photo }} style={s.fill} contentFit="contain" onLoad={(e) => setRatio(e.source.width / e.source.height || 1)} />
  );
  const art = pokemon && <Image source={{ uri: pokemon.image }} placeholder={{ uri: pokemon.thumb }} placeholderContentFit="contain" style={s.fill} contentFit="contain" cachePolicy="memory-disk" />;

  // a foto aparece inteira dentro da área: o efeito precisa ficar exatamente em cima dela
  const inner = HEIGHT - 6;
  const w = Math.min(box, inner * ratio);
  const h = w / ratio;

  const showPhoto = !pokemon || swapped;
  return (
    <View style={s.row}>
      <Stripes style={s.main} base={showPhoto ? colors.black : '#8D8E8D'} stripe={showPhoto ? colors.black : '#838483'} gap={46} width={14}>
        <Animated.View style={[s.fill, { transform: [{ scale: pop }] }]} onLayout={(e) => setBox(e.nativeEvent.layout.width)}>
          {showPhoto ? photoImage : <View style={s.art}>{art}</View>}
        </Animated.View>
        {scanning && box > 0 && (
          <View style={{ position: 'absolute', left: (box - w) / 2, top: (inner - h) / 2, width: w, height: h }} pointerEvents="none">
            <ScanOutline outline={null} color={color} width={w} height={h} />
          </View>
        )}
      </Stripes>
      {pokemon && (
        <Pressable
          onPress={() => setSwapped((v) => !v)}
          accessibilityRole="button"
          accessibilityLabel={swapped ? `Ampliar ${prettyName(pokemon.name)}` : 'Ampliar a sua foto'}
          style={({ pressed }) => [s.side, pressed && { opacity: 0.7 }]}
        >
          <View style={[s.mini, { backgroundColor: swapped ? '#8D8E8D' : colors.black }]}>{swapped ? art : photoImage}</View>
          <Txt size={18} style={s.caption}>
            {swapped ? 'POKéDEX' : 'SUA FOTO'}
          </Txt>
          <Txt size={18} color={colors.grayLight} style={s.caption}>
            TROCAR
          </Txt>
        </Pressable>
      )}
    </View>
  );
}

const useStyles = createStyles((accent) =>
  StyleSheet.create({
    row: { flexDirection: 'row', gap: 8 },
    main: { flex: 1, height: HEIGHT, borderWidth: 3, borderColor: colors.grayDark },
    fill: { width: '100%', height: '100%' },
    art: { flex: 1, padding: 10 },
    side: { width: 92, alignSelf: 'flex-end', backgroundColor: colors.black, borderWidth: 2, borderColor: accent.main, paddingBottom: 4 },
    mini: { height: 88, padding: 3, marginBottom: 2 },
    caption: { textAlign: 'center' },
  }),
);
