import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { model3DUrl } from '../api/models3d';
import { Pokemon, prettyName } from '../api/pokeapi';
import { createStyles, useAccent } from '../settings';
import { colors } from '../theme';
import Header from '../ui/Header';
import MenuButton from '../ui/MenuButton';
import { Txt } from '../ui/Txt';

// Visualizador 3D: usa o <model-viewer> do Google dentro de uma WebView (precisa de internet).
// Arrastar gira, pinça amplia/reduz; os botões fazem o mesmo.
const MODEL_VIEWER = 'https://ajax.googleapis.com/ajax/libs/model-viewer/4.0.0/model-viewer.min.js';

function buildHtml(url: string): string {
  return `<!doctype html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<script type="module" src="${MODEL_VIEWER}"></script>
<style>
  html,body{margin:0;height:100%;overflow:hidden;background:#050706}
  model-viewer{width:100%;height:100%;background:radial-gradient(circle at 50% 42%,#2b2f2d 0%,#050706 78%);--progress-bar-color:transparent}
</style></head><body>
<model-viewer id="mv" src="${url}" camera-controls touch-action="none" auto-rotate auto-rotate-delay="0"
  rotation-per-second="24deg" autoplay interaction-prompt="none" shadow-intensity="1" exposure="1.1"
  min-camera-orbit="auto auto 40%" max-camera-orbit="auto auto 260%"></model-viewer>
<script>
  var mv = document.getElementById('mv');
  function post(o){ if(window.ReactNativeWebView){ window.ReactNativeWebView.postMessage(JSON.stringify(o)); } }
  mv.addEventListener('load', function(){ post({type:'load'}); });
  mv.addEventListener('error', function(){ post({type:'error'}); });
  mv.addEventListener('progress', function(e){ post({type:'progress', value:e.detail.totalProgress}); });
  window.zoomBy = function(f){ var o = mv.getCameraOrbit(); mv.cameraOrbit = o.theta+'rad '+o.phi+'rad '+(o.radius*f)+'m'; };
  window.setSpin = function(on){ if(on){ mv.setAttribute('auto-rotate',''); } else { mv.removeAttribute('auto-rotate'); } };
  window.resetView = function(){ mv.cameraOrbit = 'auto auto auto'; };
</script></body></html>`;
}

type Status = 'loading' | 'ready' | 'error';

/** Tela cheia de 3-D (sem Modal próprio, para poder ficar dentro da ficha). */
export function Model3DView({ pokemon, onClose }: { pokemon: Pokemon; onClose: () => void }) {
  const s = useStyles();
  const accent = useAccent();
  const insets = useSafeAreaInsets();
  const web = useRef<WebView<object>>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [progress, setProgress] = useState(0);
  const [spin, setSpin] = useState(true);
  const [html] = useState(() => buildHtml(model3DUrl(pokemon.id)));

  // se o modelo demorar demais, avisa em vez de ficar "carregando" para sempre
  useEffect(() => {
    const t = setTimeout(() => setStatus((s) => (s === 'loading' ? 'error' : s)), 60000);
    return () => clearTimeout(t);
  }, []);

  const run = (js: string) => web.current?.injectJavaScript(`${js}; true;`);

  const onMessage = (e: WebViewMessageEvent) => {
    try {
      const m = JSON.parse(e.nativeEvent.data) as { type: string; value?: number };
      if (m.type === 'load') setStatus('ready');
      else if (m.type === 'error') setStatus('error');
      else if (m.type === 'progress') setProgress(m.value ?? 0);
    } catch {
      /* mensagem desconhecida */
    }
  };

  const right = status === 'ready' ? '<<PRONTO>>' : status === 'error' ? '<<ERRO>>' : `<<${Math.round(progress * 100)}%>>`;
  const rightColor = status === 'error' ? colors.red : status === 'ready' ? accent.main : colors.amber;

  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <Header title={`3-D ${prettyName(pokemon.name).toUpperCase()}`} right={right} rightColor={rightColor} />
      <View style={s.stage}>
        <WebView<object>
          ref={web}
          style={s.web}
          originWhitelist={['*']}
          source={{ html, baseUrl: 'https://pokeapp.local/' }}
          javaScriptEnabled
          domStorageEnabled
          androidLayerType="hardware"
          scrollEnabled={false}
          bounces={false}
          overScrollMode="never"
          setSupportMultipleWindows={false}
          onMessage={onMessage}
          onError={() => setStatus('error')}
          onHttpError={() => setStatus('error')}
        />
        {status !== 'ready' && (
          <View style={s.cover} pointerEvents="none">
            <Txt size={26} color={status === 'error' ? colors.red : accent.main}>
              {status === 'error' ? 'NÃO FOI POSSÍVEL CARREGAR O MODELO 3D' : `CARREGANDO MODELO 3D ${Math.round(progress * 100)}%`}
            </Txt>
            {status === 'error' && (
              <Txt size={20} color={colors.grayLight} style={{ textAlign: 'center', marginTop: 6 }}>
                Confira a internet e tente de novo.
              </Txt>
            )}
          </View>
        )}
      </View>

      <View style={s.controls}>
        <Txt size={20} color={colors.grayLight} style={{ textAlign: 'center' }}>
          ARRASTE PARA GIRAR · PINÇA PARA AMPLIAR
        </Txt>
        <View style={s.row}>
          <Btn label="−" onPress={() => run('window.zoomBy(1.25)')} />
          <Btn label="+" onPress={() => run('window.zoomBy(0.8)')} />
          <Btn
            label={`GIRO ${spin ? 'ON' : 'OFF'}`}
            wide
            on={spin}
            onPress={() => {
              run(`window.setSpin(${!spin})`);
              setSpin(!spin);
            }}
          />
          <Btn label="RESETAR" wide onPress={() => run('window.resetView()')} />
        </View>
        <MenuButton label="VOLTAR" onPress={onClose} />
      </View>
    </View>
  );
}

function Btn({ label, onPress, wide, on }: { label: string; onPress: () => void; wide?: boolean; on?: boolean }) {
  const s = useStyles();
  const accent = useAccent();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.btn, wide && s.btnWide, on && s.btnOn, pressed && s.btnPressed]}>
      <Txt size={24} color={on ? accent.main : colors.textLight}>
        {label}
      </Txt>
    </Pressable>
  );
}

/** Versão em Modal, para abrir de qualquer tela (ex.: pela lista). */
export default function Model3DModal({ pokemon, onClose }: { pokemon: Pokemon | null; onClose: () => void }) {
  return (
    <Modal visible={pokemon !== null} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      {pokemon && <Model3DView key={pokemon.id} pokemon={pokemon} onClose={onClose} />}
    </Modal>
  );
}

const useStyles = createStyles((accent) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.black },
    stage: { flex: 1, backgroundColor: colors.black },
    web: { flex: 1, backgroundColor: colors.black },
    cover: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', padding: 20 },
    controls: { padding: 10, gap: 10, backgroundColor: colors.grayDark, borderTopWidth: 3, borderTopColor: colors.grayLight },
    row: { flexDirection: 'row', gap: 8 },
    btn: { minWidth: 52, alignItems: 'center', justifyContent: 'center', paddingVertical: 8, backgroundColor: colors.black, borderWidth: 2, borderColor: accent.mid },
    btnWide: { flex: 1 },
    btnOn: { borderColor: accent.main },
    btnPressed: { backgroundColor: accent.dark },
  }),
);
