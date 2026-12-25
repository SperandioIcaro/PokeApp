import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Pokemon, prettyName } from '../api/pokeapi';
import { createStyles } from '../settings';
import { colors } from '../theme';
import { Stripes } from '../ui/Backgrounds';
import Badge3D from '../ui/Badge3D';
import TypeBadge from '../ui/TypeBadge';
import { Txt } from '../ui/Txt';

interface Props {
  pokemon: Pokemon | null;
  has3D: boolean;
  onInfo: () => void;
  on3D: () => void;
  width: number;
  title?: string; // no lugar do número
}

/** Painel cinza à esquerda da roleta e do menu: arte grande e detalhada do Pokémon selecionado. */
export default function PreviewPanel({ pokemon, has3D, onInfo, on3D, width, title }: Props) {
  const s = useStyles();
  const art = Math.max(120, width - 50);
  return (
    <Stripes style={[s.panel, { width }]} base="#8D8E8D" stripe="#838483" gap={46} width={14}>
      {pokemon ? (
        <>
          <View style={s.top}>
            <Txt size={22} color={colors.textDark}>
              {title ?? String(pokemon.id).padStart(3, '0')}
            </Txt>
            {has3D && <Badge3D onPress={on3D} />}
          </View>
          <View style={s.artBox}>
            <Image source={{ uri: pokemon.image }} placeholder={{ uri: pokemon.thumb }} placeholderContentFit="contain" style={{ width: art, height: art }} contentFit="contain" cachePolicy="memory-disk" transition={150} recyclingKey={String(pokemon.id)} />
          </View>
          <Txt size={26} color={colors.textDark} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={s.name}>
            {prettyName(pokemon.name)}
          </Txt>
          <View style={s.types}>
            {pokemon.types.map((t) => (
              <TypeBadge key={t} type={t} />
            ))}
          </View>
        </>
      ) : null}
      <Pressable onPress={onInfo} disabled={!pokemon} style={({ pressed }) => [s.info, pressed && s.infoOn]}>
        <View style={s.a}>
          <Txt size={20} color={colors.black}>
            A
          </Txt>
        </View>
        <Txt size={24}>INFO</Txt>
      </Pressable>
    </Stripes>
  );
}

const useStyles = createStyles((accent) =>
  StyleSheet.create({
    panel: { paddingHorizontal: 10, paddingTop: 8, paddingBottom: 10, borderRightWidth: 3, borderColor: colors.grayDark },
    top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 30 },
    artBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    name: { textAlign: 'center' },
    types: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 6, marginTop: 4, marginBottom: 10 },
    info: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.black, borderWidth: 2, borderColor: accent.main, paddingVertical: 6 },
    infoOn: { backgroundColor: accent.dark },
    a: { width: 26, height: 26, borderRadius: 13, backgroundColor: accent.main, alignItems: 'center', justifyContent: 'center' },
  }),
);
