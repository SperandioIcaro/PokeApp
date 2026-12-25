import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { createStyles, useAccent } from '../settings';
import { colors } from '../theme';
import { CubeIcon } from './Icons';
import { Txt } from './Txt';

/** Botão "3-D": só é mostrado quando existe modelo 3D para o Pokémon. */
export default function Badge3D({ onPress, style }: { onPress: () => void; style?: object }) {
  const s = useStyles();
  const accent = useAccent();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.btn, style, pressed && s.on]} accessibilityLabel="Ver em 3D">
      {({ pressed }) => (
        <>
          <CubeIcon size={20} color={pressed ? colors.textDark : accent.main} />
          <Txt size={22} color={pressed ? colors.textDark : colors.textLight}>
            3-D
          </Txt>
        </>
      )}
    </Pressable>
  );
}

const useStyles = createStyles((accent) =>
  StyleSheet.create({
    btn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.black, borderWidth: 2, borderColor: accent.main, paddingHorizontal: 10, paddingVertical: 4 },
    on: { backgroundColor: colors.paper },
  }),
);
