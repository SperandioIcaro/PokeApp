import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, FlatList, Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { applyFilters, countFilters, Filters, NO_FILTERS } from '../api/filters';
import { findPokemon, Pokemon, searchPokemon } from '../api/pokeapi';
import { useHas3D } from '../api/models3d';
import FilterSheet from '../components/FilterSheet';
import Model3DModal from '../components/Model3DView';
import PokemonSheet from '../components/PokemonSheet';
import PreviewPanel from '../components/PreviewPanel';
import WheelRow, { ITEM_H } from '../components/WheelRow';
import { createStyles, useAccent } from '../settings';
import { colors, FONT } from '../theme';
import { Stripes } from '../ui/Backgrounds';
import Header from '../ui/Header';
import { FilterIcon } from '../ui/Icons';
import { Txt } from '../ui/Txt';

const OVERLAP = 24; // a roleta cobre um pedaço do painel da esquerda, como na Pokédex de Unova

export default function Catalog({ identified }: { identified: Set<number> }) {
  const s = useStyles();
  const accent = useAccent();
  const { width } = useWindowDimensions();
  const wheelW = Math.round(width * 0.6);
  const panelW = width - wheelW + OVERLAP;

  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [filtering, setFiltering] = useState(false); // gaveta de filtros aberta
  const [remote, setRemote] = useState<Pokemon | null>(null);
  const [sel, setSel] = useState(0); // índice da linha no centro da roleta
  const [viewH, setViewH] = useState(0);
  const [sheet, setSheet] = useState<Pokemon | null>(null);
  const [view3d, setView3d] = useState<Pokemon | null>(null);

  const selRef = useRef(0);
  const listRef = useRef<FlatList<Pokemon>>(null);
  const scrollY = useRef(new Animated.Value(0)).current;

  // rola a roleta até um ponto (a ref do Animated.FlatList é a própria FlatList)
  const scrollTo = useCallback((y: number, animated: boolean) => {
    (listRef.current as unknown as { scrollToOffset?: (o: { offset: number; animated: boolean }) => void } | null)?.scrollToOffset?.({ offset: y, animated });
  }, []);

  // A Pokédex inteira já está no app: a pesquisa não depende do que apareceu na lista nem da internet.
  const q = query.trim();
  const searching = q.length > 0;
  const local = useMemo(() => searchPokemon(q), [q]);

  // Nada encontrado: pode ser uma forma alternativa ("charizard-mega-x"), que só existe na PokeAPI.
  useEffect(() => {
    setRemote(null);
    if (!q || local.length > 0) return;
    let alive = true;
    const id = setTimeout(() => {
      findPokemon(q).then((p) => alive && setRemote(p));
    }, 400);
    return () => {
      alive = false;
      clearTimeout(id);
    };
  }, [q, local.length]);

  const active = countFilters(filters);
  const data = useMemo(() => applyFilters(local.length > 0 ? local : remote ? [remote] : [], filters, identified), [local, remote, filters, identified]);

  // A cada nova busca ou filtro, a roleta volta para o começo.
  useEffect(() => {
    selRef.current = 0;
    setSel(0);
    scrollTo(0, false);
  }, [q, filters, scrollTo]);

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
          {searching || active ? 'ENCONTRADOS' : 'POKéMON'} <Txt size={22} color={accent.main}>{data.length}</Txt>
        </Txt>
        <Txt size={22}>
          IDENTIFICADOS <Txt size={22} color={accent.main}>{identified.size}</Txt>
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
        <Pressable onPress={() => setFiltering(true)} hitSlop={6} accessibilityRole="button" accessibilityLabel={active ? `Filtros, ${active} ligados` : 'Filtros'} style={({ pressed }) => [s.filter, pressed && { opacity: 0.6 }]}>
          <FilterIcon size={20} color={active ? accent.main : colors.gray} filled={active > 0} />
          {active > 0 && (
            <Txt size={20} color={accent.main}>
              {active}
            </Txt>
          )}
        </Pressable>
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
              initialNumToRender={14}
              windowSize={9}
              keyboardShouldPersistTaps="handled"
            />
          )}
          {data.length === 0 && (
            <View style={s.empty} pointerEvents="none">
              <Txt size={24}>{active ? 'NENHUM POKéMON COM ESSES FILTROS.' : 'NENHUM POKéMON ENCONTRADO.'}</Txt>
            </View>
          )}
        </View>
      </View>

      <FilterSheet visible={filtering} filters={filters} found={data.length} onChange={setFilters} onClose={() => setFiltering(false)} />
      <PokemonSheet pokemon={sheet} onClose={() => setSheet(null)} />
      <Model3DModal pokemon={view3d} onClose={() => setView3d(null)} />
    </Stripes>
  );
}

const useStyles = createStyles((accent) =>
  StyleSheet.create({
    flex: { flex: 1 },
    counters: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: colors.black, borderBottomWidth: 2, borderColor: accent.mid, paddingHorizontal: 14, paddingVertical: 4 },
    searchBox: { flexDirection: 'row', gap: 6, paddingHorizontal: 10, paddingTop: 8, paddingBottom: 6 },
    search: { flex: 1, minWidth: 0, backgroundColor: colors.black, borderWidth: 2, borderColor: accent.main, color: colors.textLight, fontFamily: FONT, fontSize: 22, paddingHorizontal: 12, paddingVertical: 4 },
    filter: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, backgroundColor: colors.black, borderWidth: 2, borderColor: accent.mid },
    main: { flex: 1, flexDirection: 'row' },
    wheel: { position: 'absolute', right: 0, top: 0, bottom: 0, overflow: 'hidden' },
    empty: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', padding: 16 },
  }),
);
