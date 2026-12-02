import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { CameraPictureOptions, CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { AUTO } from '../config';
import { getPokemon, Pokemon, prettyName } from '../api/pokeapi';
import { describeError, isApiError, Prediction, recognize } from '../api/recognition';
import PokemonSheet from '../components/PokemonSheet';
import ScanHud, { HudPhase, Indeterminate } from '../components/ScanHud';
import { colors } from '../theme';
import { GridPanel, Stripes } from '../ui/Backgrounds';
import Header from '../ui/Header';
import { ShutterBall } from '../ui/Icons';
import InfoTable from '../ui/InfoTable';
import MenuButton from '../ui/MenuButton';
import TypeBadge from '../ui/TypeBadge';
import { Txt } from '../ui/Txt';

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Reduz a foto antes de enviar: o modelo usa 160 px, não precisa de uma foto de 12 MP. */
async function prepareImage(uri: string, width: number, compress: number): Promise<string> {
  const ctx = ImageManipulator.manipulate(uri);
  ctx.resize({ width });
  const ref = await ctx.renderAsync();
  const out = await ref.saveAsync({ format: SaveFormat.JPEG, compress, base64: true });
  if (!out.base64) throw new Error('Não consegui preparar a imagem.');
  return out.base64;
}

export default function Scan({ onIdentified }: { onIdentified: (id: number) => void }) {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [auto, setAuto] = useState(true);
  const [hud, setHud] = useState<{ phase: HudPhase; streak: number }>({ phase: 'searching', streak: 0 });
  const [flash, setFlash] = useState(0);
  const [box, setBox] = useState({ w: 0, h: 0 }); // tamanho da área da câmera

  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const [match, setMatch] = useState<Pokemon | null>(null);
  const [selected, setSelected] = useState<Pokemon | null>(null);
  const [opening, setOpening] = useState<string | null>(null);

  const finalizing = useRef(false); // true enquanto a foto final está sendo tirada/analisada
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  // takePictureAsync não pode rodar em paralelo: todas as fotos entram numa fila.
  const shoot = useCallback((opts: CameraPictureOptions) => {
    const run = queue.current.catch(() => undefined).then(() => cameraRef.current?.takePictureAsync(opts));
    queue.current = run;
    return run;
  }, []);

  const reset = () => {
    finalizing.current = false;
    setReady(false); // a câmera é montada de novo e avisa com onCameraReady
    setPhotoUri(null);
    setPrediction(null);
    setMatch(null);
    setError(null);
    setSelected(null);
    setHud({ phase: 'searching', streak: 0 });
  };

  // Análise final: manda a foto para a IA e mostra o resultado (câmera, galeria e modo automático).
  const identify = useCallback(async (uri: string) => {
    finalizing.current = true;
    setPhotoUri(uri);
    setBusy(true);
    setError(null);
    setPrediction(null);
    setMatch(null);
    try {
      setPrediction(await recognize(await prepareImage(uri, 384, 0.7)));
    } catch (e) {
      setError(describeError(e));
    } finally {
      setBusy(false);
    }
  }, []);

  // Tira a foto final (com som de obturador e "flash") e analisa.
  const captureFinal = useCallback(async () => {
    if (finalizing.current) return;
    finalizing.current = true;
    setHud({ phase: 'capturing', streak: AUTO.streak });
    setFlash((n) => n + 1);
    try {
      const photo = await shoot({ quality: 0.85 });
      if (photo) {
        await identify(photo.uri);
      } else {
        finalizing.current = false;
      }
    } catch {
      finalizing.current = false;
      setHud({ phase: 'searching', streak: 0 });
    }
  }, [shoot, identify]);

  // Modo automático: analisa a imagem da câmera o tempo todo e, quando tem certeza, tira a foto sozinho.
  useEffect(() => {
    if (!permission?.granted || !ready || !auto || photoUri) return;
    let alive = true;
    let streak = 0;
    let last: string | null = null;

    const loop = async () => {
      while (alive && !finalizing.current) {
        try {
          const frame = await shoot({ quality: AUTO.frameQuality, shutterSound: false });
          if (!alive || finalizing.current) break;
          if (!frame) {
            await sleep(500);
            continue;
          }
          const pred = await recognize(await prepareImage(frame.uri, AUTO.frameWidth, 0.6));
          if (!alive || finalizing.current) break;

          const best = pred.top[0];
          const second = pred.top[1];
          const sure = !!best && best.confidence >= AUTO.minConfidence && best.confidence - (second?.confidence ?? 0) >= AUTO.minMargin;
          streak = sure && best.pokemon === last ? streak + 1 : sure ? 1 : 0;
          last = sure ? best.pokemon : null;
          setHud({ phase: streak > 0 ? 'locking' : 'searching', streak });

          if (streak >= AUTO.streak) {
            await captureFinal();
            break;
          }
        } catch (e) {
          if (!alive) break;
          streak = 0;
          last = null;
          setHud({ phase: isApiError(e) ? 'offline' : 'searching', streak: 0 });
          await sleep(1500);
        }
        await sleep(AUTO.intervalMs);
      }
    };
    loop();
    return () => {
      alive = false;
    };
  }, [permission?.granted, ready, auto, photoUri, shoot, captureFinal]);

  // Depois do resultado: busca a ficha e registra o Pokémon como identificado.
  useEffect(() => {
    if (prediction?.status !== 'sucesso' || !prediction.pokemon) return;
    let alive = true;
    getPokemon(prediction.pokemon)
      .then((p) => {
        if (!alive) return;
        setMatch(p);
        onIdentified(p.id);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [prediction, onIdentified]);

  const pickFromGallery = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (!res.canceled) await identify(res.assets[0].uri);
  };

  const openDetails = async (slug: string) => {
    setOpening(slug);
    try {
      setSelected(await getPokemon(slug));
    } catch {
      setError(`"${prettyName(slug)}" não foi encontrado na PokeAPI.`);
    } finally {
      setOpening(null);
    }
  };

  // ---------- permissão ----------
  if (!permission) return <Stripes style={s.flex} />;
  if (!permission.granted && !photoUri) {
    return (
      <Stripes style={s.flex}>
        <Header title="QUEM É?" right="<<CÂMERA>>" rightColor={colors.amber} />
        <View style={s.pad}>
          <GridPanel style={s.dialog}>
            <Txt size={26} color={colors.textDark}>
              Preciso da <Txt size={26} color={colors.blue}>câmera</Txt> para identificar o Pokémon. Você também pode escolher uma foto da galeria.
            </Txt>
          </GridPanel>
          <MenuButton label="PERMITIR CÂMERA" onPress={requestPermission} />
          <MenuButton label="ESCOLHER DA GALERIA" onPress={pickFromGallery} />
        </View>
      </Stripes>
    );
  }

  // ---------- resultado ----------
  if (photoUri) {
    const ok = prediction?.status === 'sucesso' && !!prediction.pokemon;
    const right = busy ? '<<ANALISANDO>>' : error ? '<<ERRO>>' : ok ? '<<IDENTIFICADO>>' : '<<INCERTO>>';
    const rightColor = busy ? colors.amber : error ? colors.red : ok ? colors.green : colors.amber;
    return (
      <Stripes style={s.flex}>
        <Header title="POKéMON INFO" right={right} rightColor={rightColor} />
        <ScrollView contentContainerStyle={s.pad}>
          <View style={s.photoBox}>
            <Image source={{ uri: photoUri }} style={s.photo} contentFit="contain" />
          </View>

          {busy && (
            <View style={s.panelDark}>
              <Indeterminate label="ANALISANDO IMAGEM" />
            </View>
          )}

          {error && (
            <GridPanel style={s.dialog}>
              <Txt size={24} color={colors.red}>
                {error}
              </Txt>
            </GridPanel>
          )}
          {error && <MenuButton label="TENTAR DE NOVO" onPress={() => identify(photoUri)} />}

          {prediction && ok && prediction.pokemon && (
            <GridPanel style={s.dialog}>
              <InfoTable
                rows={[
                  { label: 'Nº', value: match ? String(match.id).padStart(3, '0') : '...' },
                  { label: 'Nome', value: prettyName(prediction.pokemon), blue: true },
                  { label: 'Tipo', node: match ? match.types.map((t) => <TypeBadge key={t} type={t} />) : <Txt size={22} color={colors.gray}>...</Txt> },
                  { label: 'Confiança', node: <ConfidenceBar value={prediction.confidence} /> },
                ]}
              />
            </GridPanel>
          )}

          {prediction && (
            <GridPanel style={s.dialog}>
              <Txt size={24} color={colors.textDark}>
                {ok ? 'Outros palpites da IA:' : 'Não tenho certeza. Talvez seja um destes:'}
              </Txt>
              {prediction.top.map((g) => (
                <Pressable key={g.pokemon} onPress={() => openDetails(g.pokemon)} style={s.guess}>
                  <Txt size={24} color={colors.blue} style={{ flex: 1 }}>
                    {prettyName(g.pokemon)}
                  </Txt>
                  <Txt size={24} color={colors.textDark}>
                    {opening === g.pokemon ? '...' : `${Math.round(g.confidence * 100)}%`}
                  </Txt>
                </Pressable>
              ))}
              <Txt size={20} color={colors.gray}>
                Toque em um nome para ver a ficha.
              </Txt>
            </GridPanel>
          )}

          {ok && match && <MenuButton label="VER FICHA COMPLETA" onPress={() => setSelected(match)} />}
          <MenuButton label="NOVA FOTO" onPress={reset} />
        </ScrollView>
        <PokemonSheet pokemon={selected} onClose={() => setSelected(null)} />
      </Stripes>
    );
  }

  // ---------- câmera ----------
  return (
    <View style={[s.flex, { backgroundColor: colors.black }]}>
      <Header title="QUEM É?" right={auto ? '<<AUTO>>' : '<<MANUAL>>'} />
      <View style={s.flex} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" animateShutter={false} onCameraReady={() => setReady(true)} />
        <ScanHud phase={hud.phase} streak={hud.streak} total={AUTO.streak} auto={auto} flash={flash} width={box.w} height={box.h} />
        <View style={s.controls}>
          <Pressable style={s.side} onPress={pickFromGallery}>
            <Txt size={22}>GALERIA</Txt>
          </Pressable>
          <Pressable onPress={captureFinal} disabled={!ready} style={{ opacity: ready ? 1 : 0.5 }} accessibilityLabel="Tirar foto">
            <ShutterBall size={78} />
          </Pressable>
          <Pressable style={[s.side, auto && s.sideOn]} onPress={() => setAuto((a) => !a)}>
            <Txt size={22} color={auto ? colors.green : colors.textLight}>
              AUTO {auto ? 'ON' : 'OFF'}
            </Txt>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function ConfidenceBar({ value }: { value: number }) {
  return (
    <View style={s.confRow}>
      <View style={s.confTrack}>
        <View style={[s.confFill, { width: `${Math.max(2, value * 100)}%` }]} />
      </View>
      <Txt size={22} color={colors.textDark}>
        {Math.round(value * 100)}%
      </Txt>
    </View>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  pad: { padding: 12, gap: 12 },
  dialog: { borderWidth: 3, borderColor: colors.grayDark, padding: 12, gap: 6 },
  photoBox: { height: 260, backgroundColor: colors.black, borderWidth: 3, borderColor: colors.grayDark, overflow: 'hidden' },
  photo: { width: '100%', height: '100%' },
  panelDark: { backgroundColor: colors.black, borderWidth: 2, borderColor: colors.green, padding: 10 },
  guess: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4, borderBottomWidth: 1, borderColor: colors.grid },
  confRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  confTrack: { flex: 1, height: 14, backgroundColor: colors.paper, borderWidth: 2, borderColor: colors.black },
  confFill: { height: '100%', backgroundColor: colors.green },
  controls: { position: 'absolute', left: 0, right: 0, bottom: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
  side: { width: 104, alignItems: 'center', paddingVertical: 8, backgroundColor: 'rgba(0,0,0,0.7)', borderWidth: 2, borderColor: colors.grayDark },
  sideOn: { borderColor: colors.green },
});
