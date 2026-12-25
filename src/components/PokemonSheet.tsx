import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Modal, ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useHas3D } from '../api/models3d';
import { getDescription, Pokemon, prettyName } from '../api/pokeapi';
import { createStyles, useAccent } from '../settings';
import { colors, statLabels } from '../theme';
import { GridPanel, Stripes } from '../ui/Backgrounds';
import Badge3D from '../ui/Badge3D';
import Header from '../ui/Header';
import InfoTable from '../ui/InfoTable';
import MenuButton from '../ui/MenuButton';
import TypeBadge from '../ui/TypeBadge';
import { Txt } from '../ui/Txt';
import { Model3DView } from './Model3DView';

interface Props {
  pokemon: Pokemon | null;
  onClose: () => void;
}

/** Ficha em duas "telas" como no console. O Pokémon estoura a moldura, como se quisesse fugir. */
export default function PokemonSheet({ pokemon, onClose }: Props) {
  const s = useStyles();
  const accent = useAccent();
  const insets = useSafeAreaInsets();
  const [desc, setDesc] = useState<string | null>(null);
  const [show3d, setShow3d] = useState(false);
  const has3D = useHas3D(pokemon?.id, 0);
  const pop = useRef(new Animated.Value(0)).current;
  const struggle = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    setDesc(null);
    setShow3d(false);
    if (!pokemon) return;
    let alive = true;
    getDescription(pokemon)
      .then((d) => alive && setDesc(d || 'Sem descrição disponível.'))
      .catch(() => alive && setDesc('Não foi possível carregar a descrição.'));
    return () => {
      alive = false;
    };
  }, [pokemon]);

  // Entrada: o Pokémon "pula" para fora da moldura. Depois fica se debatendo, tentando escapar.
  const id = pokemon?.id;
  useEffect(() => {
    if (id === undefined) return;
    pop.setValue(0);
    Animated.spring(pop, { toValue: 1, friction: 4, tension: 70, useNativeDriver: true }).start();
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(struggle, { toValue: 1, duration: 650, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(struggle, { toValue: 0, duration: 650, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [id, pop, struggle]);

  const escape = {
    transform: [
      { translateX: struggle.interpolate({ inputRange: [0, 1], outputRange: [0, 12] }) },
      { translateY: struggle.interpolate({ inputRange: [0, 1], outputRange: [0, -7] }) },
      { rotate: struggle.interpolate({ inputRange: [0, 1], outputRange: ['-3deg', '5deg'] }) },
      { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) },
    ],
  };

  return (
    <Modal visible={pokemon !== null} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={[s.root, { paddingTop: insets.top }]}>
        <Header title="POKéMON INFO" right="<<FICHA>>" />
        {pokemon && (
          <ScrollView contentContainerStyle={s.scroll}>
            {/* tela de cima */}
            <GridPanel style={s.top}>
              <Txt size={22} color={colors.blue}>
                {prettyName(pokemon.name)}
              </Txt>
              {desc === null ? (
                <ActivityIndicator color={accent.mid} style={{ alignSelf: 'flex-start', marginVertical: 8 }} />
              ) : (
                <Txt size={24} color={colors.textDark} style={s.desc}>
                  {desc}
                </Txt>
              )}
              <Txt size={22} color={colors.blue} style={{ marginTop: 10 }}>
                Habilidades
              </Txt>
              <Txt size={22} color={colors.textDark} style={{ textTransform: 'capitalize' }}>
                {pokemon.abilities.map((a) => a.replace('-', ' ')).join(' · ')}
              </Txt>
            </GridPanel>

            {/* tela de baixo: a arte é maior que a moldura e passa por cima dela */}
            <View style={s.bottom}>
              <View style={s.table}>
                <InfoTable
                  rows={[
                    { label: 'Nº', value: String(pokemon.id).padStart(3, '0') },
                    { label: 'Nome', value: prettyName(pokemon.name) },
                    { label: 'Tipo', node: pokemon.types.map((t) => <TypeBadge key={t} type={t} />) },
                    { label: 'Altura', value: `${pokemon.height.toFixed(1)} m`, blue: true },
                    { label: 'Peso', value: `${pokemon.weight.toFixed(1)} kg`, blue: true },
                  ]}
                />
              </View>
              <View style={s.spriteWrap}>
                <Stripes style={StyleSheet.absoluteFill} base={colors.black} stripe={accent.dark} gap={44} width={12} />
                <Animated.View style={[s.escapee, escape]} pointerEvents="none">
                  <Image source={{ uri: pokemon.image }} placeholder={{ uri: pokemon.thumb }} placeholderContentFit="contain" style={s.escapeeImg} contentFit="contain" cachePolicy="memory-disk" />
                </Animated.View>
              </View>
            </View>

            {/* atributos */}
            <View style={s.stats}>
              <View style={s.statsHead}>
                <Txt size={22}>ATRIBUTOS BASE</Txt>
              </View>
              {pokemon.stats.map((st) => (
                <View key={st.name} style={s.statRow}>
                  <Txt size={20} style={s.statLabel}>
                    {statLabels[st.name] ?? st.name}
                  </Txt>
                  <Txt size={22} style={s.statValue}>
                    {st.value}
                  </Txt>
                  <View style={s.track}>
                    <View style={[s.fill, { width: `${Math.min(100, (st.value / 180) * 100)}%` }]} />
                  </View>
                </View>
              ))}
            </View>

            <View style={{ padding: 10 }}>
              <MenuButton label="VOLTAR" onPress={onClose} />
            </View>
          </ScrollView>
        )}

        {/* botão 3-D no canto da tela: só aparece se existir modelo 3D */}
        {pokemon && has3D && !show3d && <Badge3D onPress={() => setShow3d(true)} style={s.fab} />}
        {pokemon && show3d && (
          <View style={StyleSheet.absoluteFill}>
            <Model3DView pokemon={pokemon} onClose={() => setShow3d(false)} />
          </View>
        )}
      </View>
    </Modal>
  );
}

const useStyles = createStyles((accent) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.black },
    scroll: { paddingBottom: 90 },
    top: { margin: 10, padding: 14, paddingBottom: 50, borderWidth: 3, borderColor: colors.grayDark },
    desc: { marginTop: 6, lineHeight: 24 },
    bottom: { zIndex: 5, flexDirection: 'row', gap: 8, marginHorizontal: 10, marginTop: -40, padding: 8, backgroundColor: colors.gray, borderWidth: 3, borderColor: colors.grayDark },
    table: { flex: 1, paddingTop: 36 },
    spriteWrap: { flex: 1.1, minHeight: 210, borderWidth: 2, borderColor: colors.grayDark, marginTop: 36 },
    escapee: { position: 'absolute', right: -16, top: -64, width: 210, height: 210 },
    escapeeImg: { width: 210, height: 210 },
    stats: { margin: 10, borderWidth: 3, borderColor: colors.grayDark, backgroundColor: colors.gray },
    statsHead: { backgroundColor: colors.black, paddingHorizontal: 10, paddingVertical: 4, borderBottomWidth: 2, borderColor: accent.main },
    statRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, paddingVertical: 3 },
    statLabel: { width: 78 },
    statValue: { width: 36 },
    track: { flex: 1, height: 12, backgroundColor: colors.paper, borderWidth: 2, borderColor: colors.black },
    fill: { height: '100%', backgroundColor: accent.main },
    fab: { position: 'absolute', right: 12, bottom: 18 },
  }),
);
