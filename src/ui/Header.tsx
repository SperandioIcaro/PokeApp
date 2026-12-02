import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../theme';
import { Txt } from './Txt';

/** Barra preta com linhas verdes e o texto "<<STATUS>>" à direita, como no topo da Pokédex. */
export default function Header({ title, right, rightColor = colors.green }: { title: string; right?: string; rightColor?: string }) {
  return (
    <View style={s.bar}>
      <View style={s.slash} />
      <Txt size={26} style={s.title}>
        {title}
      </Txt>
      {right ? (
        <Txt size={22} color={rightColor}>
          {right}
        </Txt>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.black,
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: colors.green,
    paddingHorizontal: 14,
    paddingVertical: 6,
    overflow: 'hidden',
  },
  title: { letterSpacing: 1 },
  slash: { position: 'absolute', right: 120, top: -30, width: 3, height: 120, backgroundColor: colors.green, transform: [{ rotate: '32deg' }], opacity: 0.8 },
});
