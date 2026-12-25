import React, { useMemo } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Pokemon, prettyName } from '../api/pokeapi';
import { createStyles } from '../settings';
import { colors } from '../theme';
import { Pokeball } from '../ui/Icons';
import { Txt } from '../ui/Txt';

export const ITEM_H = 58;
export const LEFT_PAD = 26; // espaço à esquerda da linha; a linha selecionada "sai" para esse espaço

// Curva da roleta: quanto mais longe do centro, mais a linha escorrega para a direita e some.
const DIST = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5];
const SHIFT = [130, 80, 42, 16, -2, -24, -2, 16, 42, 80, 130];
const FADE = [0.25, 0.45, 0.65, 0.82, 0.95, 1, 0.95, 0.82, 0.65, 0.45, 0.25];

interface Props {
  pokemon: Pokemon;
  index: number;
  selected: boolean; // linha do centro da roleta
  caught: boolean; // já identificado pela câmera nesta sessão
  scrollY: Animated.Value;
  width: number;
  onPress: (index: number) => void;
}

/** Linha da roleta da Pokédex de Unova: fundo inclinado, sprite simples, número, pokébola e nome. */
function WheelRow({ pokemon, index, selected, caught, scrollY, width, onPress }: Props) {
  const s = useStyles();
  const anim = useMemo(() => {
    const inputRange = DIST.map((d) => (index + d) * ITEM_H);
    return {
      opacity: scrollY.interpolate({ inputRange, outputRange: FADE, extrapolate: 'clamp' }),
      transform: [{ translateX: scrollY.interpolate({ inputRange, outputRange: SHIFT, extrapolate: 'clamp' }) }],
    };
  }, [index, scrollY]);

  const ink = selected ? colors.textDark : colors.textLight;
  return (
    <Animated.View style={[s.slot, { width }, anim]}>
      <Pressable onPress={() => onPress(index)} style={s.press}>
        <View style={[s.bg, selected ? s.bgOn : s.bgOff]} />
        <View style={s.content}>
          <View style={s.thumbBox}>
            {pokemon.thumb ? <Image source={{ uri: pokemon.thumb }} style={s.thumb} contentFit="contain" recyclingKey={String(pokemon.id)} /> : null}
          </View>
          <Txt size={22} color={selected ? colors.textDark : colors.grayLight} numberOfLines={1} style={{ width: pokemon.id > 999 ? 40 : 32 }}>
            {String(pokemon.id).padStart(3, '0')}
          </Txt>
          {caught ? <Pokeball size={16} caught /> : <View style={s.noBall} />}
          <Txt size={24} color={ink} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={s.name}>
            {prettyName(pokemon.name)}
          </Txt>
        </View>
      </Pressable>
    </Animated.View>
  );
}

export default React.memo(WheelRow);

const useStyles = createStyles((accent) =>
  StyleSheet.create({
    slot: { height: ITEM_H, paddingVertical: 3, marginLeft: LEFT_PAD },
    press: { flex: 1 },
    bg: { ...StyleSheet.absoluteFill, left: 8, borderWidth: 2, borderLeftWidth: 5, transform: [{ skewX: '-12deg' }] },
    bgOff: { backgroundColor: colors.black, borderColor: accent.mid, borderLeftColor: accent.main },
    bgOn: { backgroundColor: colors.paper, borderColor: accent.main, borderLeftColor: accent.dark },
    content: { ...StyleSheet.absoluteFill, flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 12, paddingRight: 8 },
    thumbBox: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: '#2A2D2B' },
    thumb: { width: 36, height: 36 },
    noBall: { width: 16 },
    name: { flex: 1 },
  }),
);
