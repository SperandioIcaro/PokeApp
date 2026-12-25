// Endereço da IA (pokeIA) na nuvem. É ele que vai no APK. Vem do passo 2 do nuvem/README.md do pokeIA.
const NUVEM = 'https://pokeia-ys7fo22r5q-ue.a.run.app';

// Para testar com a IA rodando no PC, crie um .env na raiz do app (ele vale mais que o endereço da nuvem):
//   EXPO_PUBLIC_API_URL=http://192.168.0.10:8000
// - celular físico: use o IP do PC na rede local (localhost NÃO funciona) e o mesmo Wi-Fi;
// - emulador Android: http://10.0.2.2:8000
// Depois de mudar o .env, reinicie com:  npx expo start -c
// O APK ignora o .env: um endereço do PC não funcionaria fora da sua rede.
const LOCAL = __DEV__ ? process.env.EXPO_PUBLIC_API_URL : undefined;

export const API_URL: string = (LOCAL || NUVEM || 'http://192.168.0.10:8000').replace(/\/+$/, '');

/** true: a IA está na internet. false: está no PC, na rede local. */
export const API_NA_NUVEM = API_URL.startsWith('https://');

// Câmera automática: o app analisa a imagem o tempo todo, a mira acompanha o Pokémon e, quando a IA tem certeza,
// o resultado abre sozinho. Ajuste aqui se disparar demais ou de menos.
export const AUTO = {
  instantConfidence: 0.9, // com esta confiança (0..1) e o Pokémon localizado, uma leitura basta
  minConfidence: 0.6, // abaixo de instantConfidence, confiança mínima para contar a leitura
  minMargin: 0.2, // diferença mínima entre o 1º e o 2º palpite
  streak: 2, // quantas leituras seguidas precisam apontar o mesmo Pokémon
  intervalMs: 300, // tempo mínimo entre o começo de uma leitura e o da próxima
  frameWidth: 640, // largura (px) da imagem enviada: a IA procura o Pokémon nela toda
  photoSize: '1600x1200', // tamanho da foto no Android. Na resolução máxima (o padrão) cada foto demora muito mais
} as const;

// Modelos 3D (GLB) do projeto "Pokémon 3D API" (https://github.com/Pokemon-3D-api/assets).
// A PokeAPI NÃO tem modelos 3D. O arquivo de cada Pokémon se chama <nº da Pokédex>.glb; o botão "3-D"
// só aparece quando o arquivo existe (nem todos têm). Para usar outra fonte, troque a base abaixo.
export const MODEL_3D_BASE = 'https://raw.githubusercontent.com/Pokemon-3D-api/assets/main/models/opt/regular';
