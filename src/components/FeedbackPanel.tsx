import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { POKEDEX, prettyName, searchKey } from '../api/pokeapi';
import { describeFeedbackError, FeedbackResult, getLabels, Prediction, sendFeedback } from '../api/recognition';
import { createStyles, useAccent } from '../settings';
import { colors, FONT } from '../theme';
import { GridPanel, Stripes } from '../ui/Backgrounds';
import Header from '../ui/Header';
import MenuButton from '../ui/MenuButton';
import { Txt } from '../ui/Txt';

interface Props {
  image: string; // base64 que a IA analisou: é essa imagem que vai para o treino
  prediction: Prediction;
}

/** "Acertou / Errou" em uma linha só: guarda a foto com o nome certo, para o próximo treino da IA. */
export default function FeedbackPanel({ image, prediction }: Props) {
  const s = useStyles();
  const accent = useAccent();
  const guess = prediction.top[0];
  const [sending, setSending] = useState<string | null>(null); // nome que está sendo enviado
  const [saved, setSaved] = useState<{ name: string; result: FeedbackResult } | null>(null);
  const [failed, setFailed] = useState<{ name: string; message: string } | null>(null);
  const [picking, setPicking] = useState(false);

  if (!guess) return null;

  const send = async (name: string) => {
    setPicking(false);
    setFailed(null);
    setSending(name);
    try {
      const result = await sendFeedback(image, name, guess);
      setSaved({ name, result });
    } catch (e) {
      setFailed({ name, message: describeFeedbackError(e) });
    } finally {
      setSending(null);
    }
  };

  return (
    <View style={s.bar}>
      {sending ? (
        <>
          <ActivityIndicator size="small" color={accent.main} />
          <Txt size={19} style={s.flex}>
            Guardando a foto...
          </Txt>
        </>
      ) : failed ? (
        <>
          <Txt size={19} color={colors.red} style={s.flex}>
            {failed.message}
          </Txt>
          <Small label="REPETIR" color={accent.main} onPress={() => send(failed.name)} />
        </>
      ) : saved ? (
        <>
          <Txt size={19} style={s.flex}>
            {saved.result.known
              ? `Guardada: ${prettyName(saved.name)}. Placar ${saved.result.hits}/${saved.result.total}`
              : `${prettyName(saved.name)} é novo para a IA: foto guardada à parte.`}
          </Txt>
          <Small label="MUDAR" color={colors.grayLight} onPress={() => setSaved(null)} />
        </>
      ) : (
        <>
          <Txt size={19} color={colors.grayLight} numberOfLines={1} style={s.flex}>
            É {prettyName(guess.pokemon)}?
          </Txt>
          <Small label="ACERTOU" color={accent.main} onPress={() => send(guess.pokemon)} />
          <Small label="ERROU" color={colors.red} onPress={() => setPicking(true)} />
        </>
      )}
      <Picker visible={picking} prediction={prediction} onPick={send} onClose={() => setPicking(false)} />
    </View>
  );
}

function Small({ label, color, onPress }: { label: string; color: string; onPress: () => void }) {
  const s = useStyles();
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button" style={({ pressed }) => [s.small, { borderColor: color }, pressed && { opacity: 0.6 }]}>
      <Txt size={19} color={color}>
        {label}
      </Txt>
    </Pressable>
  );
}

interface PickerProps {
  visible: boolean;
  prediction: Prediction;
  onPick: (name: string) => void;
  onClose: () => void;
}

/** Lista dos Pokémon que a IA conhece, com os outros palpites dela em cima. A busca acha também os que ela não conhece. */
function Picker({ visible, prediction, onPick, onClose }: PickerProps) {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const [labels, setLabels] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!visible) return;
    let alive = true;
    setQuery('');
    setError(null);
    getLabels()
      .then((l) => alive && setLabels(l))
      .catch((e) => alive && setError(describeFeedbackError(e)));
    return () => {
      alive = false;
    };
  }, [visible, tries]);

  const names = useMemo(() => {
    const [wrong, ...others] = prediction.top.map((g) => g.pokemon);
    const all = [...others, ...(labels ?? []).filter((n) => n !== wrong && !others.includes(n)).sort()];
    const q = searchKey(query);
    if (!q) return all;
    const unknown = labels ? POKEDEX.map((p) => p.name).filter((n) => !labels.includes(n)) : [];
    return [...all, ...unknown].filter((n) => searchKey(n).includes(q));
  }, [labels, query, prediction]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={[s.flex, { backgroundColor: colors.black, paddingTop: insets.top }]}>
        <Header title="QUEM ERA?" right="<<CORRIGIR>>" rightColor={colors.amber} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="BUSCAR NOME"
          placeholderTextColor={colors.gray}
          autoCapitalize="none"
          autoCorrect={false}
          style={s.search}
        />
        <Stripes style={s.flex}>
          <FlatList
            data={names}
            keyExtractor={(n) => n}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={s.list}
            renderItem={({ item }) => <MenuButton label={labels && !labels.includes(item) ? `${prettyName(item)} (NOVO PARA A IA)` : prettyName(item)} onPress={() => onPick(item)} />}
            ListFooterComponent={
              error ? (
                <GridPanel style={s.panel}>
                  <Txt size={22} color={colors.red}>
                    {error}
                  </Txt>
                  <MenuButton label="TENTAR DE NOVO" onPress={() => setTries((n) => n + 1)} />
                </GridPanel>
              ) : !labels ? (
                <ActivityIndicator color={colors.textLight} style={{ margin: 16 }} />
              ) : names.length === 0 ? (
                <GridPanel style={s.panel}>
                  <Txt size={22} color={colors.textDark}>
                    Nenhum Pokémon com esse nome. Confira se está escrito como na Pokédex.
                  </Txt>
                </GridPanel>
              ) : undefined
            }
          />
        </Stripes>
        <View style={{ padding: 10, paddingBottom: 10 + insets.bottom }}>
          <MenuButton label="VOLTAR" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const useStyles = createStyles((accent) =>
  StyleSheet.create({
    flex: { flex: 1 },
    panel: { borderWidth: 3, borderColor: colors.grayDark, padding: 12, gap: 8 },
    bar: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 36, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: colors.black, borderLeftWidth: 4, borderColor: accent.mid },
    small: { borderWidth: 1, paddingHorizontal: 8, paddingVertical: 2 },
    search: { margin: 10, paddingHorizontal: 10, paddingVertical: 8, borderWidth: 2, borderColor: accent.main, color: colors.textLight, fontFamily: FONT, fontSize: 24 },
    list: { padding: 10, gap: 8 },
  }),
);
