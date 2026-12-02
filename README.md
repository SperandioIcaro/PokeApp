# PokeApp 📱

App (Expo / React Native) que **descobre qual Pokémon aparece numa foto**, com visual da Pokédex de Unova. Ele manda a
imagem para a IA do [pokeIA](https://github.com/SperandioIcaro/pokeIA), que roda no seu PC.

## O que tem

- **Quem é?** câmera automática: o app analisa a imagem o tempo todo (com animação) e, quando tem certeza, tira a foto
  sozinho e mostra o resultado. Também tem modo manual e escolher da galeria.
- **Pokédex:** lista em roleta, com o sprite simples em cada linha e a arte grande do selecionado ao lado. Busca por
  nome ou número. Pokébola vermelha = já identificado na sessão.
- **Ficha:** dados e atributos, com a arte grande "fugindo" da moldura.
- **3-D:** quando o Pokémon tem modelo 3D, aparece o botão **3-D** (girar, ampliar e reduzir).
- **Início:** mostra se a IA está online.

## Rodar

Precisa de Node.js 22.13+ (ou 24.3+ / 26+) e do Expo Go (SDK 58) no celular.

```bash
npm install
cp .env.example .env      # e coloque o IP do seu PC (veja abaixo)
npx expo start
```

Escaneie o QR code com o Expo Go. O celular e o PC precisam estar no **mesmo Wi-Fi**.

O arquivo `.env` guarda só o endereço da IA e **não vai para o GitHub**:

```ini
EXPO_PUBLIC_API_URL=http://192.168.0.10:8000
```

- Descubra o IP do PC com `ip -4 addr` (procure `192.168.x.x`).
- Emulador Android: `http://10.0.2.2:8000`.
- Mudou o `.env`? Reinicie com `npx expo start -c`.

E suba a IA no PC (na pasta do pokeIA): `bash rodar_api.sh`. Na tela inicial deve aparecer `<<IA ONLINE>>`.

## Câmera automática

Em `src/config.ts`, o objeto `AUTO` controla a sensibilidade:

| Campo | O que faz |
|---|---|
| `minConfidence` (0.6) | confiança mínima do palpite |
| `minMargin` (0.2) | diferença mínima para o 2º palpite |
| `streak` (2) | quantas análises seguidas precisam dar o mesmo Pokémon |

Tirando fotos de coisas que não são Pokémon? Aumente esses valores. Nunca dispara? Diminua. A IA é um classificador
(não detecta "nada aqui"), então um disparo errado de vez em quando é esperado.

## 3-D

A PokeAPI não tem modelos 3D. Os modelos vêm do projeto [Pokémon 3D API](https://github.com/Pokemon-3D-api/assets)
(arquivos `.glb`, nem todo Pokémon tem). Precisa de internet. São modelos de fãs e pertencem à Nintendo/Game Freak:
use só para estudo, sem fins comerciais. Para trocar a fonte, mude `MODEL_3D_BASE` em `src/config.ts`.

## Estrutura

```text
App.tsx, index.ts        entrada do app, abas e fonte
src/config.ts            endereço da API, ajustes da câmera e dos modelos 3D
src/theme.ts             cores e fonte (Pokédex de Unova)
src/api/                 PokeAPI, IA (recognition) e modelos 3D
src/screens/             Home, Scan (câmera), Catalog (roleta)
src/components/          roleta, ficha, visualizador 3D, animação da câmera, barra de abas
src/ui/                  pecinhas de visual (textos, fundos, ícones, botões)
```

## Problemas comuns

- **"Project is incompatible with this version of Expo Go"** → o Expo Go precisa ser do SDK 58. No Android dá para
  baixar a versão certa em expo.dev/go.
- **`IA OFFLINE`** → a API está rodando? Mesmo Wi-Fi? IP certo no `.env`? Porta 8000 liberada no firewall?
- **Erro de módulo/plugin não encontrado** → rode `npm install` e `npx expo start -c`.
- **Botão 3-D não aparece** → o Pokémon não tem modelo, ou está sem internet.
- **Fonte pixelada não aparece** → confira se `@expo-google-fonts/vt323` foi instalado (`npm install`).

## Créditos

Dados dos Pokémon: [PokeAPI](https://pokeapi.co). Pokémon é marca da Nintendo / Game Freak / Creatures. Projeto de
estudo, sem fins comerciais.
