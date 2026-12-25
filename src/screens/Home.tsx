import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useHas3D } from '../api/models3d';
import { POKEDEX, Pokemon, pokemonOfTheDay } from '../api/pokeapi';
import { checkHealth } from '../api/recognition';
import Model3DModal from '../components/Model3DView';
import PokemonSheet from '../components/PokemonSheet';
import PreviewPanel from '../components/PreviewPanel';
import { TabKey } from '../components/TabBar';
import { createStyles, useAccent } from '../settings';
import { colors } from '../theme';
import { GridPanel, Stripes } from '../ui/Backgrounds';
import Header from '../ui/Header';
import { GearIcon, ListIcon, Pokeball } from '../ui/Icons';
import { Txt } from '../ui/Txt';

const OVERLAP = 30; // o menu cobre um pedaço do painel, como a roleta do catálogo

export default function Home({ onNavigate, identified }: { onNavigate: (k: TabKey) => void; identified: number }) {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [offline, setOffline] = useState(false);
  const [sheet, setSheet] = useState<Pokemon | null>(null);
  const [view3d, setView3d] = useState<Pokemon | null>(null);
  const today = useMemo(pokemonOfTheDay, []);
  const has3D = useHas3D(today.id);

  // Conferência silenciosa: só aparece alguma coisa se a IA estiver fora. Os detalhes ficam em Configurações.
  useEffect(() => {
    let alive = true;
    checkHealth()
      .then((h) => alive && setOffline(!h.ok))
      .catch(() => alive && setOffline(true));
    return () => {
      alive = false;
    };
  }, []);

  const menuW = Math.round(width * 0.58);
  return (
    <Stripes style={s.flex}>
      <Header title="POKéAPP" right={offline ? '<<IA OFFLINE>>' : undefined} rightColor={colors.red} />
      <ScrollView contentContainerStyle={s.scroll}>
        <GridPanel style={s.logoBox}>
          <Image source={require('../../assets/logo.png')} style={s.logo} contentFit="contain" />
        </GridPanel>

        <View style={s.main}>
          <PreviewPanel pokemon={today} title={`HOJE ${today.id}`} has3D={has3D} onInfo={() => setSheet(today)} on3D={() => setView3d(today)} width={width - menuW + OVERLAP} />
          <View style={[s.menu, { width: menuW }]} pointerEvents="box-none">
            <MenuRow title="QUEM É?" hint="Usar a câmera" icon={(c) => <Pokeball size={30} color={c} />} main onPress={() => onNavigate('scan')} />
            <MenuRow title="POKéDEX" hint={`${POKEDEX.length} Pokémon`} icon={(c) => <ListIcon size={30} color={c} />} onPress={() => onNavigate('catalog')} />
            <MenuRow title="AJUSTES" hint="Cor, IA e sobre" icon={(c) => <GearIcon size={30} color={c} />} onPress={() => onNavigate('settings')} />
          </View>
        </View>
      </ScrollView>

      <View style={[s.footer, { paddingBottom: Math.max(insets.bottom, 8) }]}>
        <Txt size={20} color={colors.grayLight}>
          IDENTIFICADOS NESTA SESSÃO <Txt size={20} color={s.count.color}>{identified}</Txt>
        </Txt>
      </View>

      <PokemonSheet pokemon={sheet} onClose={() => setSheet(null)} />
      <Model3DModal pokemon={view3d} onClose={() => setView3d(null)} />
    </Stripes>
  );
}

interface RowProps {
  title: string;
  hint: string;
  icon: (color: string) => React.ReactNode;
  main?: boolean; // opção principal: branca e saltada, como a linha escolhida na roleta
  onPress: () => void;
}

/** Linha inclinada, igual às da roleta do catálogo, só que maior. */
function MenuRow({ title, hint, icon, main, onPress }: RowProps) {
  const s = useStyles();
  const accent = useAccent();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title} style={[s.row, { marginLeft: main ? 0 : 26 }]}>
      {({ pressed }) => {
        const light = !!main !== pressed;
        return (
          <>
            <View style={[s.rowBg, light ? s.rowOn : s.rowOff]} />
            <View style={s.rowIcon}>{icon(light ? accent.dark : accent.main)}</View>
            <View style={s.flex}>
              <Txt size={30} color={light ? colors.textDark : colors.textLight} numberOfLines={1}>
                {title}
              </Txt>
              <Txt size={18} color={light ? colors.grayDark : colors.grayLight} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                {hint}
              </Txt>
            </View>
          </>
        );
      }}
    </Pressable>
  );
}

const useStyles = createStyles((accent) =>
  StyleSheet.create({
    flex: { flex: 1 },
    scroll: { flexGrow: 1 },
    logoBox: { margin: 12, borderWidth: 3, borderColor: colors.grayDark, paddingVertical: 10 },
    logo: { width: '100%', height: 96 },
    main: { flex: 1, minHeight: 360, flexDirection: 'row', borderTopWidth: 3, borderColor: colors.grayDark },
    menu: { position: 'absolute', right: 0, top: 0, bottom: 0, justifyContent: 'center', gap: 16 },
    row: { height: 82, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 26, paddingRight: 8 },
    rowBg: { ...StyleSheet.absoluteFill, left: 10, right: -20, borderWidth: 2, borderLeftWidth: 7, transform: [{ skewX: '-12deg' }] },
    rowOff: { backgroundColor: colors.black, borderColor: accent.mid, borderLeftColor: accent.main },
    rowOn: { backgroundColor: colors.paper, borderColor: accent.main, borderLeftColor: accent.dark },
    rowIcon: { width: 32, alignItems: 'center' },
    footer: { alignItems: 'center', backgroundColor: colors.black, borderTopWidth: 2, borderColor: accent.main, paddingTop: 8 },
    count: { color: accent.main },
  }),
);
