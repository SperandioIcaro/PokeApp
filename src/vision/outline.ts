// Formas usadas no efeito de análise. O contorno vem da IA (pokeIA/src/finder.py).

export interface Point {
  x: number;
  y: number;
}

export interface Outline {
  contour: Point[]; // CONTOUR_POINTS pontos igualmente espaçados, no sentido horário, em 0..1 da imagem
  details: Point[]; // pontos com mais detalhe dentro do Pokémon (olhos, bordas), em 0..1
}

export const CONTOUR_POINTS = 72; // o mesmo de pokeIA/src/finder.py

/** `count` pontos igualmente espaçados ao longo de um contorno fechado. */
export function resample(p: Point[], count: number): Point[] {
  const len: number[] = [0];
  for (let i = 0; i < p.length; i++) {
    const a = p[i];
    const b = p[(i + 1) % p.length];
    len.push(len[i] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const total = len[p.length];
  const out: Point[] = [];
  let i = 0;
  for (let k = 0; k < count; k++) {
    const target = (total * k) / count;
    while (i < p.length - 1 && len[i + 1] < target) i++;
    const a = p[i];
    const b = p[(i + 1) % p.length];
    const t = (target - len[i]) / (len[i + 1] - len[i] || 1);
    out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  }
  return out;
}

/** Gira o começo do contorno para ficar o mais perto possível do anterior: a animação não dá "nó". */
export function alignTo(prev: Point[], next: Point[]): Point[] {
  const n = next.length;
  if (prev.length !== n) return next;
  let best = 0;
  let bestCost = Infinity;
  for (let s = 0; s < n; s++) {
    let cost = 0;
    for (let i = 0; i < n && cost < bestCost; i++) {
      const p = next[(i + s) % n];
      const dx = p.x - prev[i].x;
      const dy = p.y - prev[i].y;
      cost += dx * dx + dy * dy;
    }
    if (cost < bestCost) {
      bestCost = cost;
      best = s;
    }
  }
  return next.map((_, i) => next[(i + best) % n]);
}
