import dex from '../data/pokedex.json';
import { Pokemon } from './pokeapi';

// Filtros do catálogo. Usa só os dados que já estão dentro do app, então funciona sem internet.

/** Cada geração tem uma região; a 8ª tem duas (Hisui veio depois, em Legends: Arceus). */
export const REGIONS = [
  { key: 'kanto', label: '1 KANTO', from: 1, to: 151 },
  { key: 'johto', label: '2 JOHTO', from: 152, to: 251 },
  { key: 'hoenn', label: '3 HOENN', from: 252, to: 386 },
  { key: 'sinnoh', label: '4 SINNOH', from: 387, to: 493 },
  { key: 'unova', label: '5 UNOVA', from: 494, to: 649 },
  { key: 'kalos', label: '6 KALOS', from: 650, to: 721 },
  { key: 'alola', label: '7 ALOLA', from: 722, to: 809 },
  { key: 'galar', label: '8 GALAR', from: 810, to: 898 },
  { key: 'hisui', label: '8 HISUI', from: 899, to: 905 },
  { key: 'paldea', label: '9 PALDEA', from: 906, to: 1025 },
] as const;

export const GROUPS = [
  { key: 'legendary', label: 'LENDÁRIOS' },
  { key: 'mythical', label: 'MÍTICOS' },
  { key: 'baby', label: 'BEBÊS' },
] as const;

export type RegionKey = (typeof REGIONS)[number]['key'];
export type GroupKey = (typeof GROUPS)[number]['key'];

export interface Filters {
  regions: RegionKey[]; // qualquer uma das escolhidas
  types: string[]; // todos os escolhidos (no máximo MAX_TYPES)
  groups: GroupKey[]; // qualquer um dos escolhidos
  identified: boolean; // só os já identificados pela câmera
}

export const NO_FILTERS: Filters = { regions: [], types: [], groups: [], identified: false };
export const MAX_TYPES = 2; // nenhum Pokémon tem mais que dois tipos

const GROUP_IDS: Record<GroupKey, Set<number>> = {
  legendary: new Set(dex.groups.legendary),
  mythical: new Set(dex.groups.mythical),
  baby: new Set(dex.groups.baby),
};

export const countFilters = (f: Filters) => f.regions.length + f.types.length + f.groups.length + (f.identified ? 1 : 0);

export function applyFilters(list: readonly Pokemon[], f: Filters, identified: Set<number>): readonly Pokemon[] {
  if (countFilters(f) === 0) return list;
  const regions = REGIONS.filter((r) => f.regions.includes(r.key));
  return list.filter(
    (p) =>
      (regions.length === 0 || regions.some((r) => p.id >= r.from && p.id <= r.to)) &&
      f.types.every((t) => p.types.includes(t)) &&
      (f.groups.length === 0 || f.groups.some((g) => GROUP_IDS[g].has(p.id))) &&
      (!f.identified || identified.has(p.id)),
  );
}

/** Liga ou desliga um item. Passando do limite, sai o mais antigo. */
export function toggle<T>(list: T[], item: T, max = Infinity): T[] {
  if (list.includes(item)) return list.filter((x) => x !== item);
  const next = [...list, item];
  return next.length > max ? next.slice(next.length - max) : next;
}
