import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { createStyles, useAccent } from '../settings';
import { colors } from '../theme';
import { Txt } from './Txt';

/** Botão no estilo das linhas da Pokédex: barra preta com borda colorida e seta. */
export default function MenuButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  const s = useStyles();
  const accent = useAccent();
  return (
    <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => [s.btn, pressed && s.on, disabled && { opacity: 0.5 }]}>
      {({ pressed }) => (
        <>
          <Txt size={22} color={pressed ? colors.textDark : accent.main}>▶</Txt>
          <Txt size={24} color={pressed ? colors.textDark : colors.textLight} style={{ flex: 1 }}>
            {label}
          </Txt>
        </>
      )}
    </Pressable>
  );
}

const useStyles = createStyles((accent) =>
  StyleSheet.create({
    btn: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.black, borderWidth: 2, borderColor: accent.main, borderLeftWidth: 6, paddingVertical: 12, paddingHorizontal: 12 },
    on: { backgroundColor: colors.paper },
  }),
);
