import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { File, Paths } from 'expo-file-system';
import { Accent, AccentKey, ACCENTS, DEFAULT_ACCENT } from './theme';

// Configurações do app, guardadas em um arquivo no celular. Para criar uma nova: ponha o campo aqui, o valor
// padrão em DEFAULTS e o controle na tela src/screens/Settings.tsx.
export interface Settings {
  accent: AccentKey;
}

const DEFAULTS: Settings = { accent: DEFAULT_ACCENT };
const FILE_NAME = 'configuracoes.json';

function load(): Settings {
  try {
    const file = new File(Paths.document, FILE_NAME);
    const saved = file.exists ? (JSON.parse(file.textSync()) as Partial<Settings>) : {};
    return { ...DEFAULTS, ...saved, accent: saved.accent && saved.accent in ACCENTS ? saved.accent : DEFAULTS.accent };
  } catch {
    return DEFAULTS; // arquivo estragado ou sem acesso ao disco: usa o padrão
  }
}

async function save(settings: Settings) {
  try {
    await new File(Paths.document, FILE_NAME).write(JSON.stringify(settings));
  } catch {
    /* vale só até fechar o app */
  }
}

interface Store {
  settings: Settings;
  update: (change: Partial<Settings>) => void;
}

const Context = createContext<Store>({ settings: DEFAULTS, update: () => undefined });

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState(load);
  const update = useCallback(
    (change: Partial<Settings>) => {
      const next = { ...settings, ...change };
      setSettings(next);
      save(next);
    },
    [settings],
  );
  const store = useMemo(() => ({ settings, update }), [settings, update]);
  return <Context.Provider value={store}>{children}</Context.Provider>;
}

export const useSettings = () => useContext(Context);

/** Cor de destaque escolhida. */
export const useAccent = (): Accent => ACCENTS[useSettings().settings.accent];

/** StyleSheet que depende da cor de destaque: `const useStyles = createStyles((accent) => StyleSheet.create({...}))`. */
export function createStyles<T>(factory: (accent: Accent) => T): () => T {
  const cache = new Map<Accent, T>();
  return () => {
    const accent = useAccent();
    let styles = cache.get(accent);
    if (!styles) {
      styles = factory(accent);
      cache.set(accent, styles);
    }
    return styles;
  };
}
