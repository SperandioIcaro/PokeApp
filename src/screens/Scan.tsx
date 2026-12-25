import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { CameraView, PictureRef, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { AUTO } from '../config';
import { describeSheetError, getPokemon, Pokemon, prettyName } from '../api/pokeapi';
import { describeError, Found, isApiError, Prediction, recognize } from '../api/recognition';
import FeedbackPanel from '../components/FeedbackPanel';
import PokemonSheet from '../components/PokemonSheet';
import ResultHero from '../components/ResultHero';
import ScanHud, { HudPhase, Indeterminate } from '../components/ScanHud';
import { createStyles, useAccent } from '../settings';
import { colors } from '../theme';
import { GridPanel, Stripes } from '../ui/Backgrounds';
import Header from '../ui/Header';
import { ShutterBall } from '../ui/Icons';
import InfoTable from '../ui/InfoTable';
import MenuButton from '../ui/MenuButton';
import TypeBadge from '../ui/TypeBadge';
import { Txt } from '../ui/Txt';
import { Outline } from '../vision/outline';
import { cutOut, Frame, open, Photo, release, toFile, toFrame } from '../vision/frames';
import { Box, centerBox, inside, Size, viewInPhoto } from '../vision/framing';

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** O que a mira mostra: onde a IA achou o Pokémon na última leitura. */
type Target = Pick<Found, 'crop'> & { outline: Outline };

function toTarget({ crop, outline, details }: Found): Target {
  const point = ([x, y]: [number, number]) => ({ x, y });
  return { crop, outline: { contour: outline.map(point), details: details.map(point) } };
}

export default function Scan({ onIdentified }: { onIdentified: (id: number) => void }) {
  const s = useStyles();
  const accent = useAccent();
  const [permission, requestPermission, refreshPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [auto, setAuto] = useState(true);
  const [hud, setHud] = useState<{ phase: HudPhase; streak: number }>({ phase: 'searching', streak: 0 });
  const [flash, setFlash] = useState(0);
  const [target, setTarget] = useState<Target | null>(null);
  const [screen, setScreen] = useState<Size>({ width: 0, height: 0 }); // tamanho da área da câmera
  const screenRef = useRef(screen); // o mesmo valor, para usar dentro do modo automático

  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const [sentImage, setSentImage] = useState<string | null>(null); // base64 que a IA analisou, para o Acertou/Errou
  const [match, setMatch] = useState<Pokemon | null>(null);
  const [sheetError, setSheetError] = useState<string | null>(null); // a IA respondeu, mas a ficha não carregou
  const [selected, setSelected] = useState<Pokemon | null>(null);
  const [opening, setOpening] = useState<string | null>(null);

  const finalizing = useRef(false); // true enquanto a foto final está sendo tirada/analisada
  const run = useRef(0); // número da análise atual: resposta de uma análise antiga é ignorada
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const oldApi = useRef(false); // API sem localizador: volta a mandar só o meio da imagem

  // Quem libera a câmera nas configurações do celular volta para o app com ela já funcionando.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshPermission().catch(() => undefined);
    });
    return () => sub.remove();
  }, [refreshPermission]);

  // takePictureAsync não pode rodar em paralelo: todas as fotos entram numa fila.
  // pictureRef: a foto fica na memória, sem gravar e reler um arquivo a cada leitura.
  const shoot = useCallback((shutterSound: boolean) => {
    const next = queue.current.catch(() => undefined).then(() => cameraRef.current?.takePictureAsync({ pictureRef: true, shutterSound }));
    queue.current = next;
    return next as Promise<PictureRef | undefined>;
  }, []);

  /** Parte da foto que vai para a IA. */
  const viewOf = useCallback((photo: Photo): Box => {
    const view = viewInPhoto(photo, screenRef.current);
    return oldApi.current ? inside(view, centerBox({ width: photo.width * view.w, height: photo.height * view.h })) : view;
  }, []);

  const reset = () => {
    run.current++;
    setBusy(false);
    finalizing.current = false;
    setReady(false); // a câmera é montada de novo e avisa com onCameraReady
    setPhotoUri(null);
    setSentImage(null);
    setPrediction(null);
    setMatch(null);
    setError(null);
    setSheetError(null);
    setSelected(null);
    setTarget(null);
    setHud({ phase: 'searching', streak: 0 });
  };

  /** Abre o resultado com a própria imagem que a IA leu: não precisa de outra foto nem de outra análise. */
  const showResult = useCallback(async (frame: Frame, pred: Prediction, id: number) => {
    const { uri, image } = await cutOut(frame, pred.found && pred.found.crop);
    if (id !== run.current) return;
    setPhotoUri(uri);
    setSentImage(image);
    setPrediction(pred);
  }, []);

  // Foto escolhida pela pessoa (botão ou galeria): aparece na hora e a resposta chega em seguida.
  const identify = useCallback(async (uri: string) => {
    const id = ++run.current;
    finalizing.current = true;
    setPhotoUri(uri);
    setBusy(true);
    setError(null);
    setPrediction(null);
    setMatch(null);
    setSheetError(null);
    let photo: Photo | null = null;
    try {
      photo = await open(uri);
      const frame = await toFrame(photo);
      const pred = await recognize(frame.image);
      if (id === run.current) await showResult(frame, pred, id);
    } catch (e) {
      if (id === run.current) setError(describeError(e));
    } finally {
      if (photo) release(photo);
      if (id === run.current) setBusy(false);
    }
  }, [showResult]);

  // Botão da Pokébola: tira a foto (com som de obturador e "flash") e analisa.
  const captureNow = useCallback(async () => {
    if (finalizing.current) return;
    finalizing.current = true;
    setHud({ phase: 'capturing', streak: AUTO.streak });
    setFlash((n) => n + 1);
    let uri: string | null = null;
    try {
      const photo = await shoot(true);
      if (photo) {
        uri = await toFile(photo, viewOf(photo));
        release(photo);
      }
    } catch {
      /* a câmera falhou: volta a procurar */
    }
    if (uri) return identify(uri);
    finalizing.current = false;
    setHud({ phase: 'searching', streak: 0 });
  }, [shoot, viewOf, identify]);

  // Modo automático: lê a imagem da câmera o tempo todo, a mira acompanha o Pokémon e, com certeza, abre o resultado.
  useEffect(() => {
    if (!permission?.granted || !ready || !auto || photoUri) return;
    let alive = true;
    let streak = 0;
    let last: string | null = null;
    let misses = 0;

    // null: a câmera falhou ou está ocupada com a foto do botão ou a galeria
    const grab = async (): Promise<Frame | null> => {
      if (!alive || finalizing.current) return null;
      let photo: Photo | undefined;
      try {
        photo = await shoot(false);
        return photo ? await toFrame(photo, viewOf(photo)) : null;
      } catch {
        if (photo) release(photo);
        return null;
      }
    };

    const forget = () => {
      streak = 0;
      last = null;
    };

    // um quadro borrado não solta a mira; dois seguidos, sim
    const follow = (found: Found | null | undefined, turned: boolean) => {
      misses = found ? 0 : misses + 1;
      if (found && !turned) setTarget(toTarget(found));
      else if (turned || misses > 1) setTarget(null);
    };

    const loop = async () => {
      let next = grab();
      while (alive) {
        const frame = await next;
        if (!frame) {
          forget();
          await sleep(AUTO.intervalMs);
          next = grab();
          continue;
        }
        const pause = sleep(AUTO.intervalMs);
        next = grab(); // a próxima foto sai enquanto a IA responde esta
        try {
          const pred = await recognize(frame.image);
          if (!alive || finalizing.current) continue;
          oldApi.current = pred.found === undefined;
          follow(pred.found, frame.photo.width > frame.photo.height !== screenRef.current.width > screenRef.current.height);

          const best = pred.top[0];
          const margin = best ? best.confidence - (pred.top[1]?.confidence ?? 0) : 0;
          // sem Pokémon localizado, o palpite sobre o fundo não vale nada
          const sure = !!best && pred.found !== null && pred.status === 'sucesso' && best.confidence >= AUTO.minConfidence && margin >= AUTO.minMargin;
          streak = sure ? (best.pokemon === last ? streak + 1 : 1) : 0;
          last = sure ? best.pokemon : null;
          const enough = streak >= AUTO.streak || (sure && !!pred.found && best.confidence >= AUTO.instantConfidence);

          if (enough) {
            finalizing.current = true;
            setHud({ phase: 'capturing', streak: AUTO.streak });
            setFlash((n) => n + 1);
            try {
              await showResult(frame, pred, ++run.current);
            } catch {
              finalizing.current = false; // não deu para recortar a foto: continua procurando
            }
            forget();
          } else {
            setHud({ phase: streak > 0 ? 'locking' : 'searching', streak });
          }
        } catch (e) {
          if (!alive || finalizing.current) continue;
          forget();
          setTarget(null);
          setHud({ phase: isApiError(e) ? 'offline' : 'searching', streak: 0 });
          await sleep(1500);
          const old = next; // já ficou velha
          next = old.then((f) => (f && release(f.photo), grab()));
        } finally {
          release(frame.photo);
        }
        await pause;
      }
      const left = await next;
      if (left) release(left.photo);
    };
    loop();
    return () => {
      alive = false;
    };
  }, [permission?.granted, ready, auto, photoUri, shoot, viewOf, showResult]);

  // Depois do resultado: busca a ficha e registra o Pokémon como identificado.
  const slug = prediction?.status === 'sucesso' ? prediction.pokemon : null;
  const [sheetTry, setSheetTry] = useState(0); // muda ao tocar em "carregar ficha"
  useEffect(() => {
    if (!slug) return;
    let alive = true;
    setSheetError(null);
    getPokemon(slug)
      .then((p) => {
        if (!alive) return;
        setMatch(p);
        onIdentified(p.id);
      })
      .catch((e) => alive && setSheetError(describeSheetError(slug, e)));
    return () => {
      alive = false;
    };
  }, [slug, sheetTry, onIdentified]);

  const pickFromGallery = async () => {
    if (finalizing.current) return;
    finalizing.current = true; // pausa o modo automático enquanto a galeria está aberta
    let uri: string | undefined;
    try {
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
      uri = res.assets?.[0]?.uri;
    } finally {
      if (!uri) finalizing.current = false;
    }
    if (uri) await identify(uri);
  };

  const openDetails = async (name: string) => {
    setOpening(name);
    setSheetError(null);
    try {
      setSelected(await getPokemon(name));
    } catch (e) {
      setSheetError(describeSheetError(name, e));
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
              {permission.canAskAgain ? (
                <>
                  Preciso da <Txt size={26} color={colors.blue}>câmera</Txt> para identificar o Pokémon.
                </>
              ) : (
                <>
                  A <Txt size={26} color={colors.blue}>câmera</Txt> está bloqueada. Abra as configurações, toque em Permissões e libere a câmera para o PokeApp.
                </>
              )}{' '}
              Você também pode escolher uma foto da galeria.
            </Txt>
          </GridPanel>
          {/* depois de negar de vez, o sistema não pergunta mais: só dá para liberar nas configurações */}
          {permission.canAskAgain ? (
            <MenuButton label="PERMITIR CÂMERA" onPress={requestPermission} />
          ) : (
            <MenuButton label="ABRIR CONFIGURAÇÕES" onPress={() => Linking.openSettings()} />
          )}
          <MenuButton label="ESCOLHER DA GALERIA" onPress={pickFromGallery} />
        </View>
      </Stripes>
    );
  }

  // ---------- resultado ----------
  if (photoUri) {
    const ok = prediction?.status === 'sucesso' && !!prediction.pokemon;
    const right = busy ? '<<ANALISANDO>>' : error ? '<<ERRO>>' : ok ? '<<IDENTIFICADO>>' : '<<INCERTO>>';
    const rightColor = busy ? colors.amber : error ? colors.red : ok ? accent.main : colors.amber;
    return (
      <Stripes style={s.flex}>
        <Header title="POKéMON INFO" right={right} rightColor={rightColor} />
        <ScrollView contentContainerStyle={s.pad}>
          <ResultHero photo={photoUri} pokemon={ok ? match : null} scanning={busy} color={accent.main} />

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
                  { label: 'Nº', value: match ? String(match.id).padStart(3, '0') : sheetError ? '?' : '...' },
                  { label: 'Nome', value: prettyName(prediction.pokemon), blue: true },
                  { label: 'Tipo', node: match ? match.types.map((t) => <TypeBadge key={t} type={t} />) : <Txt size={22} color={colors.gray}>{sheetError ? '?' : '...'}</Txt> },
                  { label: 'Confiança', node: <ConfidenceBar value={prediction.confidence} /> },
                ]}
              />
            </GridPanel>
          )}

          {prediction && sentImage && <FeedbackPanel image={sentImage} prediction={prediction} />}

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

          {sheetError && (
            <GridPanel style={s.dialog}>
              <Txt size={22} color={colors.red}>
                {sheetError}
              </Txt>
            </GridPanel>
          )}
          {ok && !match && sheetError && <MenuButton label="CARREGAR FICHA DE NOVO" onPress={() => setSheetTry((n) => n + 1)} />}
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
      <View style={s.flex} onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          screenRef.current = { width, height };
          setScreen(screenRef.current);
        }}
      >
        <CameraView
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          facing="back"
          animateShutter={false}
          pictureSize={Platform.OS === 'android' ? AUTO.photoSize : undefined}
          onCameraReady={() => setReady(true)}
        />
        <ScanHud phase={hud.phase} streak={hud.streak} total={AUTO.streak} auto={auto} flash={flash} screen={screen} crop={target?.crop ?? null} outline={target?.outline ?? null} />
        <View style={s.controls}>
          <Pressable style={s.side} onPress={pickFromGallery}>
            <Txt size={22}>GALERIA</Txt>
          </Pressable>
          <Pressable onPress={captureNow} disabled={!ready} style={{ opacity: ready ? 1 : 0.5 }} accessibilityLabel="Tirar foto">
            <ShutterBall size={78} />
          </Pressable>
          <Pressable style={[s.side, auto && s.sideOn]} onPress={() => {
              setTarget(null);
              setHud({ phase: 'searching', streak: 0 });
              setAuto((a) => !a);
            }}>
            <Txt size={22} color={auto ? accent.main : colors.textLight}>
              AUTO {auto ? 'ON' : 'OFF'}
            </Txt>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function ConfidenceBar({ value }: { value: number }) {
  const s = useStyles();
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

const useStyles = createStyles((accent) =>
  StyleSheet.create({
    flex: { flex: 1 },
    pad: { padding: 12, gap: 12 },
    dialog: { borderWidth: 3, borderColor: colors.grayDark, padding: 12, gap: 6 },
    panelDark: { backgroundColor: colors.black, borderWidth: 2, borderColor: accent.main, padding: 10 },
    guess: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4, borderBottomWidth: 1, borderColor: colors.grid },
    confRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
    confTrack: { flex: 1, height: 14, backgroundColor: colors.paper, borderWidth: 2, borderColor: colors.black },
    confFill: { height: '100%', backgroundColor: accent.main },
    controls: { position: 'absolute', left: 0, right: 0, bottom: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
    side: { width: 104, alignItems: 'center', paddingVertical: 8, backgroundColor: 'rgba(0,0,0,0.7)', borderWidth: 2, borderColor: colors.grayDark },
    sideOn: { borderColor: accent.main },
  }),
);
