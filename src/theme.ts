// Tema inspirado na Pokédex de Unova (Pokémon Preto e Branco): preto, cinza e uma cor de destaque, com grade e listras.
export const colors = {
  black: '#050706',
  ink: '#0C100E',
  gray: '#6E6F6E', // corpo do aparelho
  grayDark: '#4B4C4B',
  grayLight: '#D8D8D8',
  paper: '#FFFFFF',
  grid: '#E3E3E3',
  textDark: '#111111',
  textLight: '#FFFFFF',
  blue: '#0A2BFF', // valores destacados
  red: '#E5484D',
  amber: '#F5B83D',
  ok: '#0F6B47',
};

/** Cor de destaque, escolhida em Configurações. Use com useAccent() ou createStyles() (src/settings.tsx). */
export interface Accent {
  label: string;
  main: string; // linhas e destaques
  mid: string;
  dark: string;
  bg: string; // fundo das listas
  stripe: string;
}

export const ACCENTS = {
  verde: { label: 'Verde Unova', main: '#2DD08F', mid: '#1E9E6B', dark: '#0F6B47', bg: '#16895C', stripe: '#1C9A69' },
  azul: { label: 'Azul Kyogre', main: '#4C99F0', mid: '#2161AB', dark: '#123D6E', bg: '#1A4E89', stripe: '#1E599C' },
  ciano: { label: 'Ciano Suicune', main: '#1FBED6', mid: '#278C9B', dark: '#165963', bg: '#1F707C', stripe: '#237F8D' },
  roxo: { label: 'Roxo Gengar', main: '#AF87E3', mid: '#6E3BAF', dark: '#442370', bg: '#582F8C', stripe: '#6436A0' },
  rosa: { label: 'Rosa Mew', main: '#E56CA8', mid: '#A72F6B', dark: '#6B1B43', bg: '#862656', stripe: '#982B62' },
  vermelho: { label: 'Vermelho Groudon', main: '#E46258', mid: '#AE372F', dark: '#6F201B', bg: '#8B2C25', stripe: '#9E322B' },
  laranja: { label: 'Laranja Charizard', main: '#EF7F34', mid: '#AB5821', dark: '#6E3712', bg: '#89471A', stripe: '#9C501E' },
  amarelo: { label: 'Amarelo Pikachu', main: '#F0BE19', mid: '#9C7E1B', dark: '#64500E', bg: '#7D6516', stripe: '#8F7319' },
} satisfies Record<string, Accent>;

export type AccentKey = keyof typeof ACCENTS;
export const DEFAULT_ACCENT: AccentKey = 'verde';

export const FONT = 'VT323_400Regular';

export const typeColors: Record<string, string> = {
  normal: '#A8A77A',
  fire: '#EE8130',
  water: '#6390F0',
  electric: '#F7D02C',
  grass: '#7AC74C',
  ice: '#96D9D6',
  fighting: '#C22E28',
  poison: '#A33EA1',
  ground: '#E2BF65',
  flying: '#A98FF3',
  psychic: '#F95587',
  bug: '#A6B91A',
  rock: '#B6A136',
  ghost: '#735797',
  dragon: '#6F35FC',
  dark: '#705746',
  steel: '#B7B7CE',
  fairy: '#D685AD',
};

export const typeNamesPt: Record<string, string> = {
  normal: 'Normal',
  fire: 'Fogo',
  water: 'Água',
  electric: 'Elétrico',
  grass: 'Planta',
  ice: 'Gelo',
  fighting: 'Lutador',
  poison: 'Veneno',
  ground: 'Terra',
  flying: 'Voador',
  psychic: 'Psíquico',
  bug: 'Inseto',
  rock: 'Pedra',
  ghost: 'Fantasma',
  dragon: 'Dragão',
  dark: 'Sombrio',
  steel: 'Aço',
  fairy: 'Fada',
};

export const statLabels: Record<string, string> = {
  hp: 'PS',
  attack: 'Ataque',
  defense: 'Defesa',
  'special-attack': 'Atq. Esp.',
  'special-defense': 'Def. Esp.',
  speed: 'Veloc.',
};

/** Cor de texto legível sobre um fundo #RRGGBB. */
export function readableOn(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? '#1B1F2A' : '#FFFFFF';
}
