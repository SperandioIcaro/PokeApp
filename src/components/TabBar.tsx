import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createStyles, useAccent } from '../settings';
import { colors } from '../theme';
import { HomeIcon, ListIcon, Pokeball } from '../ui/Icons';
import { Txt } from '../ui/Txt';

export type TabKey = 'home' | 'scan' | 'catalog' | 'settings';

// Ajustes não entra na barra: abre pelo menu do Início.
const TABS: { key: TabKey; label: string }[] = [
  { key: 'home', label: 'INÍCIO' },
  { key: 'scan', label: 'QUEM É?' },
  { key: 'catalog', label: 'POKéDEX' },
];

/** Barra inferior no estilo do aparelho: cinza escuro, com o item ativo em preto e verde. */
export default function TabBar({ active, onChange }: { active: TabKey; onChange: (k: TabKey) => void }) {
  const s = useStyles();
  const accent = useAccent();
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.bar, { paddingBottom: Math.max(insets.bottom, 6) }]}>
      {TABS.map((t) => {
        const on = t.key === active;
        const c = on ? accent.main : colors.grayLight;
        return (
          <Pressable key={t.key} onPress={() => onChange(t.key)} style={[s.item, on && s.itemOn]} accessibilityRole="tab" accessibilityState={{ selected: on }}>
            {t.key === 'home' ? <HomeIcon color={c} /> : t.key === 'scan' ? <Pokeball size={22} color={c} /> : <ListIcon color={c} />}
            <Txt size={20} color={c}>
              {t.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = createStyles((accent) =>
  StyleSheet.create({
    bar: { flexDirection: 'row', gap: 6, backgroundColor: colors.grayDark, borderTopWidth: 3, borderTopColor: colors.grayLight, paddingTop: 6, paddingHorizontal: 6 },
    item: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 4, backgroundColor: colors.gray, borderWidth: 2, borderColor: 'transparent' },
    itemOn: { backgroundColor: colors.black, borderColor: accent.main },
  }),
);
