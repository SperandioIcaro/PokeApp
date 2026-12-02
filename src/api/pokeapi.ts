import axios from 'axios';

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
  height: number; // metros
  weight: number; // kg
  abilities: string[];
  stats: Stat[];
}

// Cache em memória: reabrir o catálogo ou escanear o mesmo Pokémon não refaz requisições.
const pokemonCache = new Map<string, Pokemon>();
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

/** Busca exata por nome ou número; devolve null se não existir. */
export async function findPokemon(query: string): Promise<Pokemon | null> {
  try {
    return await getPokemon(query.replace('#', ''));
  } catch {
    return null;
  }
}

/** 1 requisição para a lista + 1 por Pokémon. */
export async function getPokemonPage(offset: number, limit = 20): Promise<Pokemon[]> {
  const { data } = await http.get('/pokemon', { params: { offset, limit } });
  return Promise.all(data.results.map((r: { name: string }) => getPokemon(r.name)));
}

/** Descrição só é buscada quando o usuário abre o card (a PokeAPI não tem português; usamos inglês). */
export async function getDescription(p: Pokemon): Promise<string> {
  const hit = descriptionCache.get(p.speciesUrl);
  if (hit !== undefined) return hit;
  const { data } = await axios.get(p.speciesUrl, { timeout: 15000 });
  const entries: any[] = data.flavor_text_entries ?? [];
  const entry = entries.find((e) => e.language?.name === 'en') ?? entries[0];
  const text: string = entry ? String(entry.flavor_text).replace(/[\n\f]/g, ' ') : '';
  descriptionCache.set(p.speciesUrl, text);
  return text;
}
