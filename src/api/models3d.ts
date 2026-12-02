import { useEffect, useState } from 'react';
import { MODEL_3D_BASE } from '../config';

// Guarda só respostas definitivas (existe / não existe). Erro de rede não entra no cache.
const cache = new Map<number, boolean>();

export function model3DUrl(id: number): string {
  return `${MODEL_3D_BASE}/${id}.glb`;
}

/** Confere (com um HEAD, sem baixar o modelo) se existe modelo 3D para esse número da Pokédex. */
export async function has3D(id: number): Promise<boolean> {
  const hit = cache.get(id);
  if (hit !== undefined) return hit;
  if (id > 1100) {
    cache.set(id, false); // formas alternativas (id 10000+) não têm modelo "regular"
    return false;
  }
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 6000);
  try {
    const res = await fetch(model3DUrl(id), { method: 'HEAD', signal: ctl.signal });
    cache.set(id, res.ok);
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/** true quando o Pokémon tem modelo 3D. Espera um pouco, para não consultar enquanto a roleta gira. */
export function useHas3D(id: number | undefined, delayMs = 350): boolean {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    setOk(false);
    if (id === undefined) return;
    let alive = true;
    const t = setTimeout(() => {
      has3D(id).then((v) => alive && setOk(v));
    }, delayMs);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [id, delayMs]);
  return ok;
}
