import React, { useCallback, useEffect, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFonts, VT323_400Regular } from '@expo-google-fonts/vt323';
import TabBar, { TabKey } from './src/components/TabBar';
import Catalog from './src/screens/Catalog';
import Home from './src/screens/Home';
import Scan from './src/screens/Scan';
import { colors } from './src/theme';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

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
      </View>
      <TabBar active={tab} onChange={setTab} />
    </View>
  );
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts({ VT323_400Regular });
  const ready = fontsLoaded || !!fontError; // se a fonte falhar, segue com a fonte do sistema

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);

  if (!ready) return null;
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Shell />
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({ flex: { flex: 1 } });
