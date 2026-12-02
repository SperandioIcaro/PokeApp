import React from 'react';
import { StyleSheet, View } from 'react-native';
import { readableOn, typeColors, typeNamesPt } from '../theme';
import { Txt } from './Txt';

/** Etiqueta de tipo no estilo "DRAGON / ELECTR" da Pokédex. */
export default function TypeBadge({ type }: { type: string }) {
  const bg = typeColors[type] ?? '#777777';
  return (
    <View style={[s.b, { backgroundColor: bg }]}>
      <Txt size={17} color={readableOn(bg)}>
        {(typeNamesPt[type] ?? type).toUpperCase()}
      </Txt>
    </View>
  );
}

const s = StyleSheet.create({
  b: { paddingHorizontal: 7, paddingVertical: 1, borderRadius: 4, borderWidth: 1, borderColor: 'rgba(0,0,0,0.45)' },
});
