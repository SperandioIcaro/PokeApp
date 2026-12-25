import React from 'react';
import { StyleSheet, View } from 'react-native';
import { createStyles, useAccent } from '../settings';
import { colors } from '../theme';
import { Txt } from './Txt';

/** Barra preta com linhas coloridas e o texto "<<STATUS>>" à direita, como no topo da Pokédex. */
export default function Header({ title, right, rightColor }: { title: string; right?: string; rightColor?: string }) {
  const s = useStyles();
  const accent = useAccent();
  return (
    <View style={s.bar}>
      <View style={s.slash} />
      <Txt size={26} style={s.title}>
        {title}
      </Txt>
      {right ? (
        <Txt size={22} color={rightColor ?? accent.main}>
          {right}
        </Txt>
      ) : null}
    </View>
  );
}

const useStyles = createStyles((accent) =>
  StyleSheet.create({
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: colors.black,
      borderTopWidth: 2,
      borderBottomWidth: 2,
      borderColor: accent.main,
      paddingHorizontal: 14,
      paddingVertical: 6,
      overflow: 'hidden',
    },
    title: { letterSpacing: 1 },
    slash: { position: 'absolute', right: 120, top: -30, width: 3, height: 120, backgroundColor: accent.main, transform: [{ rotate: '32deg' }], opacity: 0.8 },
  }),
);
