import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../theme';
import { Txt } from './Txt';

export interface InfoRow {
  label: string;
  value?: string;
  node?: React.ReactNode;
  blue?: boolean; // destaca o valor em azul, como "SPR2012" na Pokédex
}

/** Tabela "Dex No. / Name / Type": rótulo cinza escuro à esquerda, valor em fundo branco à direita. */
export default function InfoTable({ rows }: { rows: InfoRow[] }) {
  return (
    <View>
      {rows.map((r) => (
        <View key={r.label} style={s.row}>
          <View style={s.label}>
            <Txt size={20}>{r.label}</Txt>
          </View>
          <View style={s.value}>
            {r.node ?? (
              <Txt size={22} color={r.blue ? colors.blue : colors.textDark}>
                {r.value}
              </Txt>
            )}
          </View>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', marginBottom: 2 },
  label: { width: 86, backgroundColor: colors.grayDark, paddingHorizontal: 8, paddingVertical: 4, justifyContent: 'center' },
  value: { flex: 1, backgroundColor: colors.paper, paddingHorizontal: 8, paddingVertical: 4, justifyContent: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' },
});
