import React, { useCallback, useEffect, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { Camera } from 'expo-camera';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFonts, VT323_400Regular } from '@expo-google-fonts/vt323';
import TabBar, { TabKey } from './src/components/TabBar';
import Catalog from './src/screens/Catalog';
import Home from './src/screens/Home';
import Loading from './src/screens/Loading';
import Scan from './src/screens/Scan';
import Settings from './src/screens/Settings';
import { SettingsProvider } from './src/settings';
import { colors } from './src/theme';

// A tela do sistema (só a Pokébola, no app.json) fica até a de carregamento estar pronta para assumir o lugar dela.
SplashScreen.preventAutoHideAsync().catch(() => undefined);
SplashScreen.setOptions({ duration: 150 });

function Shell() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<TabKey>('home');
  // Pokémon identificados pela câmera nesta sessão (volta a zero ao fechar o app).
  const [identified, setIdentified] = useState<Set<number>>(() => new Set());
  const onIdentified = useCallback((id: number) => {
    setIdentified((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
  }, []);

  // Botão "voltar" do Android: volta para o Início antes de sair do app.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (tab !== 'home') {
        setTab('home');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [tab]);

  return (
    <View style={[s.flex, { backgroundColor: colors.black, paddingTop: insets.top }]}>
      <View style={s.flex}>
        {/* Só a tela ativa fica montada (a câmera deve ser desmontada ao sair da aba). */}
        {tab === 'home' && <Home onNavigate={setTab} identified={identified.size} />}
        {tab === 'scan' && <Scan onIdentified={onIdentified} />}
        {tab === 'catalog' && <Catalog identified={identified} />}
        {tab === 'settings' && <Settings />}
      </View>
      {/* o Início já é o menu: a barra só aparece nas outras telas */}
      {tab !== 'home' && <TabBar active={tab} onChange={setTab} />}
    </View>
  );
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts({ VT323_400Regular });
  const ready = fontsLoaded || !!fontError; // se a fonte falhar, segue com a fonte do sistema

  const [loading, setLoading] = useState(true);
  const hideSystemSplash = useCallback(() => {
    SplashScreen.hideAsync().catch(() => undefined);
  }, []);

  // Assim que a tela de carregamento sai, pede a única permissão que o app usa. Se a pessoa negar, a tela da câmera
  // explica como liberar.
  const onLoaded = useCallback(() => {
    setLoading(false);
    Camera.requestCameraPermissionsAsync().catch(() => undefined);
  }, []);

  if (!ready) return null;
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <SettingsProvider>
        <Shell />
        {loading && <Loading onReady={hideSystemSplash} onDone={onLoaded} />}
      </SettingsProvider>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({ flex: { flex: 1 } });
