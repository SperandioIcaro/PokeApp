// URL da API do pokeIA (pokeIA/src/app.py). Defina em um arquivo .env na raiz do app:
//   EXPO_PUBLIC_API_URL=http://192.168.0.10:8000
// - celular físico: use o IP do PC na rede local (localhost NÃO funciona) e o mesmo Wi-Fi;
// - emulador Android: http://10.0.2.2:8000
// Depois de mudar o .env, reinicie com:  npx expo start -c
export const API_URL: string = (process.env.EXPO_PUBLIC_API_URL ?? 'http://192.168.0.10:8000').replace(/\/+$/, '');

// Modo automático da câmera: o app analisa a imagem o tempo todo e tira a foto sozinho
// quando tem certeza de que há um Pokémon. Ajuste aqui se disparar demais ou de menos.
export const AUTO = {
  minConfidence: 0.6, // confiança mínima do 1º palpite (0..1)
  minMargin: 0.2, // diferença mínima entre o 1º e o 2º palpite
  streak: 2, // quantas análises seguidas precisam apontar o mesmo Pokémon
  intervalMs: 250, // pausa entre uma análise e a próxima
  frameWidth: 256, // largura (px) da imagem enviada em cada análise
  frameQuality: 0.3, // qualidade JPEG de cada quadro de análise
} as const;

// Modelos 3D (GLB) do projeto "Pokémon 3D API" (https://github.com/Pokemon-3D-api/assets).
// A PokeAPI NÃO tem modelos 3D. O arquivo de cada Pokémon se chama <nº da Pokédex>.glb; o botão "3-D"
// só aparece quando o arquivo existe (nem todos têm). Para usar outra fonte, troque a base abaixo.
export const MODEL_3D_BASE = 'https://raw.githubusercontent.com/Pokemon-3D-api/assets/main/models/opt/regular';
