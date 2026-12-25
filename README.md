# PokeApp 📱

App (Expo / React Native) que **descobre qual Pokémon aparece numa foto**, com visual da Pokédex de Unova. Ele manda a
imagem para a IA do [pokeIA](https://github.com/SperandioIcaro/pokeIA), que roda na nuvem ou no seu PC.

## O que tem

- **Quem é?** câmera automática: basta apontar, sem centralizar. A IA acha o Pokémon na imagem, a mira vai até ele e
  acompanha (com o contorno desenhado) e, quando tem certeza, o resultado abre sozinho. Também tem modo manual (botão da
  Pokébola) e escolher da galeria.
- **Tela de carregamento:** a Pokébola balança enquanto o app baixa o Pokémon do dia e acorda a IA, com o andamento na barra, e
  se abre quando termina. Sem internet ou com a IA fora, o app abre do mesmo jeito (espera no máximo 8 segundos).
- **Permissão:** o app pede a câmera logo depois da tela de carregamento. Sem ela, a tela da câmera explica como liberar; o resto funciona.
- **Acertou / Errou:** no resultado, diga se a IA acertou ou qual era o Pokémon. A foto fica guardada (no PC ou na
  nuvem, onde a IA estiver) para o próximo treino.
- **Resultado:** arte do Pokémon em destaque e a sua foto em miniatura ao lado. Toque na miniatura para trocar as duas.
- **Pokédex:** os 1025 Pokémon em roleta, com o sprite simples em cada linha e a arte grande do selecionado ao lado. A
  busca por nome ou número acha qualquer um na hora, sem internet. O funil ao lado da busca filtra por geração/região, tipo (até
  2 juntos), lendários, míticos, bebês e já identificados.
  Pokébola vermelha = já identificado na sessão.
- **Ficha:** dados e atributos, com a arte grande "fugindo" da moldura.
- **3-D:** quando o Pokémon tem modelo 3D, aparece o botão **3-D** (girar, ampliar e reduzir).
- **Início:** menu e o Pokémon do dia. Só avisa da IA se ela estiver offline.
- **Ajustes:** cor de destaque, conexão com a IA, sobre o app e desenvolvedor.

## Rodar

Precisa de Node.js 22.13+ (ou 24.3+ / 26+) e do Expo Go (SDK 58) no celular.

```bash
git clone git@github.com:SperandioIcaro/PokeApp.git
cd PokeApp
npm install
npx expo start
```

Escaneie o QR code com o Expo Go. O celular e o PC precisam estar no **mesmo Wi-Fi**.

### Endereço da IA

- **Na nuvem:** preencha `NUVEM` em `src/config.ts` com o endereço `https://...run.app`. É esse que vai no APK. Como
  publicar a IA: [nuvem/README.md do pokeIA](https://github.com/SperandioIcaro/pokeIA/blob/main/nuvem/README.md).
- **No PC:** crie um `.env` (`cp .env.example .env`) com o IP do PC. Enquanto ele existir, o
  `expo start` usa o PC. O APK ignora o `.env`.

```ini
EXPO_PUBLIC_API_URL=http://192.168.0.10:8000
```

Descubra o IP com `ip -4 addr` (procure `192.168.x.x`); no emulador Android use `http://10.0.2.2:8000`. Mudou o endereço?
Reinicie com `npx expo start -c`. Para subir a IA no PC, na pasta do pokeIA:

```bash
MIN_CONFIDENCE=0.6 bash rodar_api.sh
```

No app, em **Ajustes**, a conexão deve aparecer como Online, com quantos Pokémon a IA conhece (hoje 649, da 1ª à 5ª
geração). A Pokédex do app tem os 1025, mas a câmera só reconhece os que a IA conhece.

Mexeu no código? `npm run typecheck` confere os tipos.

## Gerar o APK

O APK é montado nos servidores da [Expo](https://expo.dev), sem Android Studio. O plano grátis inclui 15 compilações de
Android. Com `NUVEM` preenchido:

```bash
npx eas-cli@latest login     # conta grátis da Expo
npx eas-cli@latest init      # só na primeira vez: cria o projeto e grava o ID no app.json (faça commit)
npm run apk                  # confere se a IA responde e manda montar
```

Na primeira vez, aceite **Generate new keystore**. É a assinatura do app: fica guardada na sua conta da Expo, e sem ela
o celular não aceita atualizar o app por cima do antigo. No fim aparece um link com o `.apk`. O Android vai pedir para
permitir a instalação de fonte desconhecida.

Mudou só a IA? Não precisa de outro APK: ela se atualiza na nuvem. Mudou o app? Aumente `version` no `app.json` e rode
`npm run apk` de novo.

## O que não vai para o GitHub

Está tudo no `.gitignore`:

| O quê | Por quê |
|---|---|
| `.env` | endereço do seu PC na rede; só o modelo `.env.example` vai |
| `node_modules/`, `.expo/`, `dist/` | baixados ou gerados de novo em cada PC |
| `android/`, `ios/`, `*.apk`, `*.aab` | gerados na hora de montar o app |
| `*.keystore`, `*.jks`, `*.pem`, `credentials.json` | chaves de assinatura do app: são secretas |

## Câmera automática

Em `src/config.ts`, o objeto `AUTO` controla a câmera:

| Campo | O que faz |
|---|---|
| `instantConfidence` (0.9) | com esta confiança, uma leitura já abre o resultado |
| `minConfidence` (0.6) | abaixo disso o palpite não conta |
| `minMargin` (0.2) | diferença mínima para o 2º palpite |
| `streak` (2) | entre 0.6 e 0.9, quantas leituras seguidas precisam dar o mesmo Pokémon |
| `photoSize` (1600x1200) | tamanho da foto de cada leitura no Android; maior fica mais lento |

Tirando fotos de coisas que não são Pokémon? Aumente esses valores. Nunca dispara? Diminua. A IA é um classificador
(não detecta "nada aqui"), então um disparo errado de vez em quando é esperado.

## 3-D

A PokeAPI não tem modelos 3D. Os modelos vêm do projeto [Pokémon 3D API](https://github.com/Pokemon-3D-api/assets)
(arquivos `.glb`, nem todo Pokémon tem). Precisa de internet. São modelos de fãs e pertencem à Nintendo/Game Freak:
use só para estudo, sem fins comerciais. Para trocar a fonte, mude `MODEL_3D_BASE` em `src/config.ts`.

## Pokédex dentro do app

Dados e sprites dos 1025 Pokémon ficam em `src/data/` (1,2 MB no total). Só a arte grande e o 3-D usam internet. Quando
saírem Pokémon novos, aumente `TOTAL` em `scripts/gerar_pokedex.py` e rode (precisa de `pip install pillow`):
`python3 scripts/gerar_pokedex.py`.

## Estrutura

```text
App.tsx, index.ts        entrada do app, abas e fonte
eas.json                 configuração do APK
src/config.ts            endereço da API, ajustes da câmera e dos modelos 3D
src/theme.ts             cores e fonte (Pokédex de Unova)
src/api/                 PokeAPI, IA (recognition) e modelos 3D
src/settings.tsx         configurações guardadas no celular e cor de destaque
src/data/                Pokédex e sprites que vão dentro do app
src/vision/              enquadramento: recorte da foto, posição da mira e contorno
assets/                  ícone do app, Pokébola da abertura e logo
scripts/                 gerador do src/data e do APK
src/screens/             Loading (carregamento), Home, Scan (câmera), Catalog (roleta), Settings
src/components/          roleta, ficha, visualizador 3D, animação da câmera, barra de abas
src/ui/                  pecinhas de visual (textos, fundos, ícones, botões)
```

## Problemas comuns

- **"Project is incompatible with this version of Expo Go"** → o Expo Go precisa ser do SDK 58. No Android dá para
  baixar a versão certa em expo.dev/go.
- **`IA OFFLINE`, com a IA na nuvem** → abra `https://ENDEREÇO/health` no navegador do celular.
- **`IA OFFLINE`, com a IA no PC** → a API está rodando? Mesmo Wi-Fi? IP certo no `.env`? Porta 8000 liberada no firewall?
- **Erro de módulo/plugin não encontrado** → rode `npm install` e `npx expo start -c`.
- **`versão antiga, sem Acertou/Errou`** → atualize o pokeIA (no PC, rode `bash rodar_api.sh` de novo).
- **Botão 3-D não aparece** → o Pokémon não tem modelo, ou está sem internet.
- **Fonte pixelada não aparece** → confira se `@expo-google-fonts/vt323` foi instalado (`npm install`).

## Créditos

Dados dos Pokémon: [PokeAPI](https://pokeapi.co). Pokémon é marca da Nintendo / Game Freak / Creatures. Projeto de
estudo, sem fins comerciais.
