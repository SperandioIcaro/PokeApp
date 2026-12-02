import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { colors } from '../theme';
import { Txt } from './Txt';

/** Botão no estilo das linhas da Pokédex: barra preta com borda verde e seta. */
export default function MenuButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => [s.btn, pressed && s.on, disabled && { opacity: 0.5 }]}>
      {({ pressed }) => (
        <>
          <Txt size={22} color={pressed ? colors.textDark : colors.green}>▶</Txt>
          <Txt size={24} color={pressed ? colors.textDark : colors.textLight} style={{ flex: 1 }}>
            {label}
          </Txt>
        </>
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  btn: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.black, borderWidth: 2, borderColor: colors.green, borderLeftWidth: 6, paddingVertical: 12, paddingHorizontal: 12 },
  on: { backgroundColor: colors.paper },
});
