import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, FlatList, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { findPokemon, getPokemonPage, Pokemon } from '../api/pokeapi';
import { useHas3D } from '../api/models3d';
import Model3DModal from '../components/Model3DView';
import PokemonSheet from '../components/PokemonSheet';
import PreviewPanel from '../components/PreviewPanel';
import WheelRow, { ITEM_H } from '../components/WheelRow';
import { colors, FONT } from '../theme';
import { Stripes } from '../ui/Backgrounds';
import Header from '../ui/Header';
import { Txt } from '../ui/Txt';

const LIMIT = 20;
const OVERLAP = 24; // a roleta cobre um pedaço do painel da esquerda, como na Pokédex de Unova

export default function Catalog({ identified }: { identified: Set<number> }) {
  const { width } = useWindowDimensions();
  const wheelW = Math.round(width * 0.6);
  const panelW = width - wheelW + OVERLAP;

  const [items, setItems] = useState<Pokemon[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [remote, setRemote] = useState<Pokemon | null>(null);
  const [sel, setSel] = useState(0); // índice da linha no centro da roleta
  const [viewH, setViewH] = useState(0);
  const [sheet, setSheet] = useState<Pokemon | null>(null);
  const [view3d, setView3d] = useState<Pokemon | null>(null);

  // refs evitam "offset" velho dentro do closure e chamadas duplicadas
  const offset = useRef(0);
  const busy = useRef(false);
  const done = useRef(false);
  const selRef = useRef(0);
  const listRef = useRef<FlatList<Pokemon>>(null);
  const scrollY = useRef(new Animated.Value(0)).current;

  // rola a roleta até um ponto (a ref do Animated.FlatList é a própria FlatList)
  const scrollTo = useCallback((y: number, animated: boolean) => {
    (listRef.current as unknown as { scrollToOffset?: (o: { offset: number; animated: boolean }) => void } | null)?.scrollToOffset?.({ offset: y, animated });
  }, []);

  const loadMore = useCallback(async () => {
    if (busy.current || done.current) return;
    busy.current = true;
    setLoading(true);
    setError(null);
    try {
      const page = await getPokemonPage(offset.current, LIMIT);
      if (page.length < LIMIT) done.current = true;
      offset.current += LIMIT;
      setItems((prev) => [...prev, ...page]);
    } catch {
      setError('Não consegui carregar os Pokémon. Verifique a internet.');
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMore();
  }, [loadMore]);

  const q = query.trim().toLowerCase().replace(/^#/, '').replace(/\s+/g, '-');
  const local = useMemo(() => (q ? items.filter((p) => p.name.includes(q) || String(p.id) === q) : items), [items, q]);

  // Se nada carregado bate com a busca, tenta nome/número exato direto na PokeAPI.
  useEffect(() => {
    setRemote(null);
    if (q.length < 1 || local.length > 0) return;
    let alive = true;
    const id = setTimeout(() => {
      findPokemon(q).then((p) => alive && setRemote(p));
    }, 400);
    return () => {
      alive = false;
      clearTimeout(id);
    };
  }, [q, local.length]);

  const data = local.length > 0 ? local : remote ? [remote] : [];
  const searching = q.length > 0;

  // A cada nova busca, a roleta volta para o começo.
  useEffect(() => {
    selRef.current = 0;
    setSel(0);
    scrollTo(0, false);
  }, [q, scrollTo]);

  const current = data[Math.min(sel, Math.max(data.length - 1, 0))] ?? null;
  const has3D = useHas3D(current?.id);

  // Linha selecionada = a que está mais perto do centro.
  const onScroll = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
        useNativeDriver: true,
        listener: (e: unknown) => {
          const y = (e as { nativeEvent: { contentOffset: { y: number } } }).nativeEvent.contentOffset.y;
          const i = Math.max(0, Math.round(y / ITEM_H));
          if (i !== selRef.current) {
            selRef.current = i;
            setSel(i);
          }
        },
      }),
    [scrollY],
  );

  const onRowPress = useCallback(
    (index: number) => {
      if (index === selRef.current) {
        const p = data[index];
        if (p) setSheet(p);
      } else {
        scrollTo(index * ITEM_H, true);
      }
    },
    [data, scrollTo],
  );

  const pad = Math.max(0, (viewH - ITEM_H) / 2);

  return (
    <Stripes style={s.flex}>
      <Header title="POKéDEX" />
      <View style={s.counters}>
        <Txt size={22}>
          VISTOS <Txt size={22} color={colors.green}>{items.length}</Txt>
        </Txt>
        <Txt size={22}>
          IDENTIFICADOS <Txt size={22} color={colors.green}>{identified.size}</Txt>
        </Txt>
      </View>

      <View style={s.searchBox}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="BUSCAR NOME OU NÚMERO"
          placeholderTextColor={colors.gray}
          autoCapitalize="none"
          autoCorrect={false}
          style={s.search}
        />
      </View>

      <View style={s.main} onLayout={(e) => setViewH(e.nativeEvent.layout.height)}>
        <PreviewPanel pokemon={current} has3D={has3D} onInfo={() => current && setSheet(current)} on3D={() => current && setView3d(current)} width={panelW} />

        <View style={[s.wheel, { width: wheelW }]}>
          {viewH > 0 && (
            <Animated.FlatList
              ref={listRef as never}
              data={data}
              keyExtractor={(p: Pokemon) => String(p.id)}
              renderItem={({ item, index }: { item: Pokemon; index: number }) => (
                <WheelRow pokemon={item} index={index} selected={index === sel} caught={identified.has(item.id)} scrollY={scrollY} width={wheelW - 6} onPress={onRowPress} />
              )}
              extraData={sel}
              getItemLayout={(_: unknown, index: number) => ({ length: ITEM_H, offset: ITEM_H * index, index })}
              contentContainerStyle={{ paddingVertical: pad }}
              showsVerticalScrollIndicator={false}
              snapToInterval={ITEM_H}
              snapToAlignment="start"
              decelerationRate="fast"
              scrollEventThrottle={16}
              onScroll={onScroll}
              onEndReached={searching ? undefined : loadMore}
              onEndReachedThreshold={1.5}
              initialNumToRender={14}
              windowSize={9}
              keyboardShouldPersistTaps="handled"
              ListFooterComponent={loading ? <ActivityIndicator style={s.footer} color={colors.textLight} /> : null}
            />
          )}
          {!loading && data.length === 0 && (
            <View style={s.empty} pointerEvents="none">
              <Txt size={24}>{error ?? (searching ? 'NENHUM POKéMON ENCONTRADO.' : 'NADA POR AQUI AINDA.')}</Txt>
            </View>
          )}
        </View>
      </View>

      <PokemonSheet pokemon={sheet} onClose={() => setSheet(null)} />
      <Model3DModal pokemon={view3d} onClose={() => setView3d(null)} />
    </Stripes>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  counters: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: colors.black, borderBottomWidth: 2, borderColor: colors.greenMid, paddingHorizontal: 14, paddingVertical: 4 },
  searchBox: { paddingHorizontal: 10, paddingTop: 8, paddingBottom: 6 },
  search: { backgroundColor: colors.black, borderWidth: 2, borderColor: colors.green, color: colors.textLight, fontFamily: FONT, fontSize: 22, paddingHorizontal: 12, paddingVertical: 4 },
  main: { flex: 1, flexDirection: 'row' },
  wheel: { position: 'absolute', right: 0, top: 0, bottom: 0, overflow: 'hidden' },
  footer: { marginVertical: 14 },
  empty: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', padding: 16 },
});
