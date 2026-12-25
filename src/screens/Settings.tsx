import React, { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import app from '../../app.json';
import { API_NA_NUVEM, API_URL } from '../config';
import { POKEDEX } from '../api/pokeapi';
import { checkHealth } from '../api/recognition';
import { createStyles, useAccent, useSettings } from '../settings';
import { AccentKey, ACCENTS, colors } from '../theme';
import { Stripes } from '../ui/Backgrounds';
import Header from '../ui/Header';
import InfoTable from '../ui/InfoTable';
import MenuButton from '../ui/MenuButton';
import { Txt } from '../ui/Txt';

type Status = { state: 'loading' } | { state: 'online'; classes: number } | { state: 'offline' };

const DEVELOPER = { name: 'Icaro Sperandio', github: 'https://github.com/SperandioIcaro' };

export default function Settings() {
  const s = useStyles();
  const accent = useAccent();
  const { settings, update } = useSettings();
  const [status, setStatus] = useState<Status>({ state: 'loading' });

  const check = useCallback(() => {
    setStatus({ state: 'loading' });
    checkHealth()
      .then((h) => setStatus(h.ok ? { state: 'online', classes: h.classes } : { state: 'offline' }))
      .catch(() => setStatus({ state: 'offline' }));
  }, []);

  useEffect(check, [check]);

  return (
    <Stripes style={s.flex}>
      <Header title="AJUSTES" right="<<CONFIG>>" />
      <ScrollView contentContainerStyle={s.scroll}>
        <Section title="COR DE DESTAQUE">
          <View style={s.swatches}>
            {(Object.keys(ACCENTS) as AccentKey[]).map((key) => {
              const on = key === settings.accent;
              return (
                <Pressable
                  key={key}
                  onPress={() => update({ accent: key })}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={ACCENTS[key].label}
                  style={[s.swatch, { backgroundColor: ACCENTS[key].main, borderColor: on ? colors.textLight : colors.black }]}
                >
                  {on && (
                    <View style={s.mark}>
                      <View style={s.markDot} />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
          <Txt size={22} color={accent.main}>
            {accent.label}
          </Txt>
        </Section>

        <Section title="CONEXÃO COM A IA">
          <InfoTable
            rows={[
              {
                label: 'Estado',
                node: (
                  <Txt size={22} color={status.state === 'offline' ? colors.red : status.state === 'online' ? colors.ok : colors.gray}>
                    {status.state === 'online' ? 'Online' : status.state === 'offline' ? 'Offline' : 'Conectando...'}
                  </Txt>
                ),
              },
              { label: 'Conhece', value: status.state === 'online' ? `${status.classes} Pokémon` : '-' },
              { label: 'Endereço', value: API_URL.replace(/^https?:\/\//, '') },
            ]}
          />
          {status.state === 'offline' && (
            <Txt size={20}>{API_NA_NUVEM ? 'Confira a internet do celular e verifique de novo.' : 'Inicie a API no PC e confira se o celular está no mesmo Wi-Fi.'}</Txt>
          )}
          <MenuButton label="VERIFICAR CONEXÃO" onPress={check} disabled={status.state === 'loading'} />
        </Section>

        <Section title="SOBRE O APP">
          <InfoTable
            rows={[
              { label: 'App', value: app.expo.name },
              { label: 'Versão', value: app.expo.version },
              { label: 'Pokédex', value: `${POKEDEX.length} Pokémon` },
              { label: 'Dados', value: 'PokeAPI' },
              { label: '3-D', value: 'Pokémon 3D API' },
            ]}
          />
          <Txt size={18} color={colors.grayLight}>
            Projeto de estudo, sem fins comerciais. Pokémon é marca da Nintendo, Game Freak e Creatures.
          </Txt>
        </Section>

        <Section title="DESENVOLVEDOR">
          <InfoTable rows={[{ label: 'Nome', value: DEVELOPER.name }]} />
          <MenuButton label="VER NO GITHUB" onPress={() => Linking.openURL(DEVELOPER.github).catch(() => undefined)} />
        </Section>
      </ScrollView>
    </Stripes>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const s = useStyles();
  return (
    <View style={s.section}>
      <View style={s.sectionHead}>
        <Txt size={24}>{title}</Txt>
      </View>
      <View style={s.sectionBody}>{children}</View>
    </View>
  );
}

const useStyles = createStyles((accent) =>
  StyleSheet.create({
    flex: { flex: 1 },
    scroll: { padding: 12, gap: 14 },
    section: { borderWidth: 3, borderColor: colors.grayDark, backgroundColor: colors.gray },
    sectionHead: { backgroundColor: colors.black, paddingHorizontal: 10, paddingVertical: 4, borderBottomWidth: 2, borderColor: accent.main },
    sectionBody: { padding: 10, gap: 8, backgroundColor: colors.ink },
    swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 6, paddingVertical: 4 },
    swatch: { width: 60, height: 44, borderWidth: 3, alignItems: 'center', justifyContent: 'center', transform: [{ skewX: '-12deg' }] },
    mark: { width: 18, height: 18, borderRadius: 9, backgroundColor: colors.black, alignItems: 'center', justifyContent: 'center' },
    markDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.paper },
  }),
);
