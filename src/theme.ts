// Tema inspirado na Pokédex de Unova (Pokémon Preto e Branco): preto, verde e cinza, com grade e listras.
export const colors = {
  black: '#050706',
  ink: '#0C100E',
  green: '#2DD08F', // linhas e destaques
  greenMid: '#1E9E6B',
  greenDark: '#0F6B47',
  greenBg: '#16895C', // fundo das listas
  greenStripe: '#1C9A69',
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
};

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
