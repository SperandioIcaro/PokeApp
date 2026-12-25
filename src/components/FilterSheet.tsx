import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { countFilters, Filters, GROUPS, MAX_TYPES, NO_FILTERS, REGIONS, toggle } from '../api/filters';
import { createStyles, useAccent } from '../settings';
import { colors, readableOn, typeColors, typeNamesPt } from '../theme';
import { Txt } from '../ui/Txt';

interface Props {
  visible: boolean;
  filters: Filters;
  found: number; // quantos Pokémon passam nos filtros de agora
  onChange: (f: Filters) => void;
  onClose: () => void;
}

/** Gaveta de filtros do catálogo. Cada toque já vale: a lista atrás muda na hora. */
export default function FilterSheet({ visible, filters, found, onChange, onClose }: Props) {
  const s = useStyles();
  const accent = useAccent();
  const insets = useSafeAreaInsets();
  const active = countFilters(filters) > 0;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <Pressable style={s.backdrop} onPress={onClose} accessibilityLabel="Fechar filtros" />
      <View style={[s.sheet, { paddingBottom: 10 + insets.bottom }]}>
        <ScrollView contentContainerStyle={s.body}>
          <Group title="GERAÇÃO E REGIÃO">
            {REGIONS.map((r) => (
              <Chip key={r.key} label={r.label} on={filters.regions.includes(r.key)} color={accent.main} onPress={() => onChange({ ...filters, regions: toggle(filters.regions, r.key) })} />
            ))}
          </Group>
          <Group title="TIPO" hint="com 2, só quem tem os dois">
            {Object.keys(typeNamesPt).map((t) => (
              <Chip key={t} label={typeNamesPt[t].toUpperCase()} on={filters.types.includes(t)} color={typeColors[t]} onPress={() => onChange({ ...filters, types: toggle(filters.types, t, MAX_TYPES) })} />
            ))}
          </Group>
          <Group title="MAIS">
            {GROUPS.map((g) => (
              <Chip key={g.key} label={g.label} on={filters.groups.includes(g.key)} color={accent.main} onPress={() => onChange({ ...filters, groups: toggle(filters.groups, g.key) })} />
            ))}
            <Chip label="JÁ IDENTIFICADOS" on={filters.identified} color={accent.main} onPress={() => onChange({ ...filters, identified: !filters.identified })} />
          </Group>
        </ScrollView>
        <View style={s.actions}>
          <Pressable onPress={() => onChange(NO_FILTERS)} disabled={!active} accessibilityRole="button" style={[s.action, !active && { opacity: 0.4 }]}>
            <Txt size={22}>LIMPAR</Txt>
          </Pressable>
          <Pressable onPress={onClose} accessibilityRole="button" style={[s.action, s.actionMain]}>
            <Txt size={22} color={colors.textDark}>
              VER {found} POKéMON
            </Txt>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function Group({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  const s = useStyles();
  return (
    <View style={s.group}>
      <Txt size={18} color={colors.grayLight}>
        {title}
        {hint ? <Txt size={18} color={colors.gray}>{`  ${hint}`}</Txt> : null}
      </Txt>
      <View style={s.chips}>{children}</View>
    </View>
  );
}

/** Desligado: só o contorno. Ligado: preenchido com a cor. */
function Chip({ label, on, color, onPress }: { label: string; on: boolean; color: string; onPress: () => void }) {
  const s = useStyles();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={4}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      accessibilityLabel={label}
      style={[s.chip, { borderColor: color }, on && { backgroundColor: color }]}
    >
      <Txt size={19} color={on ? readableOn(color) : colors.textLight}>
        {label}
      </Txt>
    </Pressable>
  );
}

const useStyles = createStyles((accent) =>
  StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
    sheet: { maxHeight: '75%', backgroundColor: colors.ink, borderTopWidth: 3, borderColor: accent.main },
    body: { padding: 12, gap: 14 },
    group: { gap: 8 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { borderWidth: 1, paddingHorizontal: 9, paddingVertical: 4 },
    actions: { flexDirection: 'row', gap: 10, paddingHorizontal: 12, paddingTop: 6 },
    action: { alignItems: 'center', justifyContent: 'center', paddingVertical: 8, paddingHorizontal: 16, borderWidth: 2, borderColor: colors.grayDark },
    actionMain: { flex: 1, backgroundColor: accent.main, borderColor: accent.main },
  }),
);
