import axios from 'axios';
import dex from '../data/pokedex.json';
import sprites from '../data/sprites.json';

const http = axios.create({ baseURL: 'https://pokeapi.co/api/v2', timeout: 15000 });

export interface Stat {
  name: string;
  value: number;
}

export interface Pokemon {
  id: number;
  name: string; // slug da PokeAPI, ex.: "mr-mime"
  thumb: string; // sprite pequeno (lista)
  image: string; // arte grande (detalhe)
  types: string[];
  speciesUrl: string;
  description?: string; // já vem pronta nos Pokémon que estão dentro do app
  height: number; // metros
  weight: number; // kg
  abilities: string[];
  stats: Stat[];
}

// A Pokédex nacional inteira vai dentro do app (gerada por scripts/gerar_pokedex.py): a lista, a pesquisa e a ficha
// não dependem da internet. Só a arte grande é baixada, na primeira vez que aparece.
const ARTWORK = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork';
const STATS = ['hp', 'attack', 'defense', 'special-attack', 'special-defense', 'speed'];
type Row = [name: string, types: number[], height: number, weight: number, abilities: number[], stats: number[], description: string];

/** Todos os Pokémon, na ordem do número. */
export const POKEDEX: readonly Pokemon[] = (dex.rows as unknown as Row[]).map(([name, types, height, weight, abilities, stats, description], i) => ({
  id: i + 1,
  name,
  thumb: `data:image/webp;base64,${sprites[i]}`,
  image: `${ARTWORK}/${i + 1}.png`,
  types: types.map((t) => dex.types[t]),
  speciesUrl: `https://pokeapi.co/api/v2/pokemon-species/${i + 1}/`,
  description,
  height: height / 10,
  weight: weight / 10,
  abilities: abilities.map((a) => dex.abilities[a]),
  stats: stats.map((value, k) => ({ name: STATS[k], value })),
}));

/** O mesmo Pokémon o dia inteiro, e outro bem diferente no dia seguinte. */
export function pokemonOfTheDay(): Pokemon {
  const now = new Date();
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
  return POKEDEX[(day * 397) % POKEDEX.length];
}

// Por nome e por número. As formas alternativas ("charizard-mega-x") entram aqui quando são baixadas da PokeAPI.
const pokemonCache = new Map<string, Pokemon>();
for (const p of POKEDEX) {
  pokemonCache.set(p.name, p);
  pokemonCache.set(String(p.id), p);
}
const descriptionCache = new Map<string, string>();

/** "mr-mime" -> "Mr Mime" */
export function prettyName(slug: string): string {
  return slug
    .split('-')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');
}

function toPokemon(d: any): Pokemon {
  const art = d.sprites?.other?.['official-artwork']?.front_default ?? d.sprites?.other?.home?.front_default;
  const small = d.sprites?.front_default;
  return {
    id: d.id,
    name: d.name,
    thumb: small ?? art ?? '',
    image: art ?? small ?? '',
    types: (d.types ?? []).map((t: any) => t.type.name),
    speciesUrl: d.species.url,
    height: (d.height ?? 0) / 10,
    weight: (d.weight ?? 0) / 10,
    abilities: (d.abilities ?? []).map((a: any) => a.ability.name),
    stats: (d.stats ?? []).map((s: any) => ({ name: s.stat.name, value: s.base_stat })),
  };
}

/** Aceita id ou slug da PokeAPI (ex.: "pikachu", "aegislash-blade", 25). */
export async function getPokemon(nameOrId: string | number): Promise<Pokemon> {
  const key = String(nameOrId).trim().toLowerCase().replace(/\s+/g, '-');
  const hit = pokemonCache.get(key);
  if (hit) return hit;
  const { data } = await http.get(`/pokemon/${encodeURIComponent(key)}`);
  const p = toPokemon(data);
  pokemonCache.set(key, p);
  pokemonCache.set(String(p.id), p);
  pokemonCache.set(p.name, p);
  return p;
}

/** Explica por que a ficha não abriu: nome desconhecido (404) ou falha de internet. */
export function describeSheetError(slug: string, e: unknown): string {
  if (axios.isAxiosError(e) && e.response?.status === 404) {
    return `A IA respondeu "${slug}", mas esse nome não existe na PokeAPI.`;
  }
  return `Não consegui carregar a ficha de ${prettyName(slug)}. Verifique a internet.`;
}

/** Busca exata por nome ou número, também entre as formas alternativas; devolve null se não existir. */
export async function findPokemon(query: string): Promise<Pokemon | null> {
  try {
    return await getPokemon(query.replace('#', ''));
  } catch {
    return null;
  }
}

/** Ignora maiúsculas, acentos, espaços e pontuação: "Mr. Mime", "mr mime" e "mr-mime" dão no mesmo. */
export function searchKey(text: string): string {
  return text
    .normalize('NFD')
    .toLowerCase()
    .replace(/♀/g, 'f')
    .replace(/♂/g, 'm')
    .replace(/[^a-z0-9]/g, '');
}

const KEYS = POKEDEX.map((p) => searchKey(p.name));

/** Pesquisa na Pokédex inteira por número ou pedaço do nome. Quem começa com o texto vem primeiro. */
export function searchPokemon(query: string): readonly Pokemon[] {
  const q = searchKey(query);
  if (!q) return POKEDEX;
  const number = /^\d+$/.test(q) ? POKEDEX[Number(q) - 1] : undefined;
  if (number) return [number];
  const starts = POKEDEX.filter((_, i) => KEYS[i].startsWith(q));
  const contains = POKEDEX.filter((_, i) => !KEYS[i].startsWith(q) && KEYS[i].includes(q));
  return [...starts, ...contains];
}

/** Só as formas alternativas precisam baixar a descrição (a PokeAPI não tem português; usamos inglês). */
export async function getDescription(p: Pokemon): Promise<string> {
  if (p.description) return p.description;
  const hit = descriptionCache.get(p.speciesUrl);
  if (hit !== undefined) return hit;
  const { data } = await axios.get(p.speciesUrl, { timeout: 15000 });
  const entries: any[] = data.flavor_text_entries ?? [];
  const entry = entries.find((e) => e.language?.name === 'en') ?? entries[0];
  const text: string = entry ? String(entry.flavor_text).replace(/[\n\f]/g, ' ') : '';
  descriptionCache.set(p.speciesUrl, text);
  return text;
}
