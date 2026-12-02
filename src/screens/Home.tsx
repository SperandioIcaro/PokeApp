import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { API_URL } from '../config';
import { checkHealth } from '../api/recognition';
import { TabKey } from '../components/TabBar';
import { colors } from '../theme';
import { GridPanel, Stripes } from '../ui/Backgrounds';
import Header from '../ui/Header';
import MenuButton from '../ui/MenuButton';
import { Txt } from '../ui/Txt';

type Status = { state: 'loading' } | { state: 'online'; classes: number } | { state: 'offline' };

export default function Home({ onNavigate, identified }: { onNavigate: (k: TabKey) => void; identified: number }) {
  const [status, setStatus] = useState<Status>({ state: 'loading' });

  // Verifica a comunicação com a API de IA sempre que a tela abre (e ao tocar em "verificar").
  const check = useCallback(() => {
    setStatus({ state: 'loading' });
    checkHealth()
      .then((h) => setStatus(h.ok ? { state: 'online', classes: h.classes } : { state: 'offline' }))
      .catch(() => setStatus({ state: 'offline' }));
  }, []);

  useEffect(() => {
    check();
  }, [check]);

  const right = status.state === 'online' ? '<<IA ONLINE>>' : status.state === 'offline' ? '<<IA OFFLINE>>' : '<<CONECTANDO>>';
  const rightColor = status.state === 'online' ? colors.green : status.state === 'offline' ? colors.red : colors.amber;

  return (
    <Stripes style={s.flex}>
      <Header title="POKéAPP" right={right} rightColor={rightColor} />
      <ScrollView contentContainerStyle={s.scroll}>
        <GridPanel style={s.logoBox}>
          <Image source={require('../../assets/logo.png')} style={s.logo} contentFit="contain" />
        </GridPanel>

        <GridPanel style={s.dialog}>
          <Txt size={26} color={colors.textDark}>
            Aponte a câmera para um <Txt size={26} color={colors.blue}>Pokémon</Txt> e descubra quem ele é!
          </Txt>
          <Txt size={24} color={colors.textDark} style={{ marginTop: 10 }}>
            {status.state === 'online' ? (
              <>
                A IA conhece <Txt size={24} color={colors.blue}>{status.classes} Pokémon</Txt>.
              </>
            ) : status.state === 'offline' ? (
              <>
                <Txt size={24} color={colors.red}>IA offline.</Txt> Sem resposta de {API_URL}. Inicie a API no PC e verifique de novo.
              </>
            ) : (
              'Conectando à IA...'
            )}
          </Txt>
          <Txt size={22} color={colors.textDark} style={{ marginTop: 6 }}>
            Identificados nesta sessão: <Txt size={22} color={colors.blue}>{identified}</Txt>
          </Txt>
        </GridPanel>

        <View style={s.menu}>
          <MenuButton label="QUEM É ESSE POKéMON?" onPress={() => onNavigate('scan')} />
          <MenuButton label="POKéDEX (CATÁLOGO)" onPress={() => onNavigate('catalog')} />
          <MenuButton label="VERIFICAR CONEXÃO COM A IA" onPress={check} />
        </View>
      </ScrollView>
    </Stripes>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { padding: 12, gap: 12 },
  logoBox: { borderWidth: 3, borderColor: colors.grayDark, paddingVertical: 10 },
  logo: { width: '100%', height: 110 },
  dialog: { borderWidth: 3, borderColor: colors.grayDark, padding: 14 },
  menu: { gap: 10 },
});
