// Gera o APK de release nos servidores da Expo:  npm run apk
// Antes, confere se a IA da nuvem responde, para não gastar uma compilação com o endereço errado.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const stop = (message) => {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
};

const config = readFileSync(new URL('../src/config.ts', import.meta.url), 'utf8');
const url = config.match(/^const NUVEM = '([^']*)'/m)?.[1].replace(/\/+$/, '');
if (!url) stop("Falta o endereço da IA: preencha const NUVEM = 'https://...' em src/config.ts.");
if (!url.startsWith('https://')) stop('O endereço em NUVEM precisa começar com https:// (o Android bloqueia http em um APK de release).');

console.log(`Conferindo a IA em ${url} (pode levar alguns segundos)...`);
let health;
try {
  const response = await fetch(`${url}/health`, { signal: AbortSignal.timeout(40000) });
  health = await response.json();
} catch {
  stop('A IA não respondeu como esperado. Abra o endereço com /health no navegador: tem que aparecer {"ok":true,...}. Se aparecer uma página do Google, o pokeIA ainda não foi publicado.');
}
if (!health?.ok) stop('A IA respondeu, mas não está pronta.');
console.log(`IA online, conhece ${health.classes} Pokémon. Enviando o app para a Expo...\n`);

// O APK usa sempre o endereço de NUVEM: o .env (IP do PC) só vale no expo start.
const result = spawnSync('npx', ['--yes', 'eas-cli@latest', 'build', '--platform', 'android', '--profile', 'apk'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});
process.exit(result.status ?? 1);
