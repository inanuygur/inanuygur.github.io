export type Vec = [x: number, y: number];
export type Edge = [u: number, v: number];

export interface GraphPreset {
  nodes: Vec[];
  edges: Edge[];
  bipartite: boolean;
  /** Fewest crossings over all drawings (cr). For these graphs straight-line drawings reach it too. */
  cr: number;
  /** Fewest crossings on the worst edge over all drawings (lcr). */
  lcr: number;
  /** True when lcr is only a lower bound. */
  lcrAtLeast?: boolean;
}

export interface Crossing { a: number; b: number; at: Vec }

const cross = (o: Vec, p: Vec, q: Vec) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);

/** Proper crossings of a straight-line drawing. Edges that share an endpoint never count. */
export function crossings(nodes: Vec[], edges: Edge[]): { list: Crossing[]; perEdge: number[] } {
  const list: Crossing[] = [];
  const perEdge = edges.map(() => 0);
  for (let i = 0; i < edges.length; i++) {
    const [a, b] = edges[i];
    for (let j = i + 1; j < edges.length; j++) {
      const [c, d] = edges[j];
      if (a === c || a === d || b === c || b === d) continue;
      const P = nodes[a], Q = nodes[b], R = nodes[c], S = nodes[d];
      const d1 = cross(R, S, P), d2 = cross(R, S, Q), d3 = cross(P, Q, R), d4 = cross(P, Q, S);
      if (d1 * d2 < 0 && d3 * d4 < 0) {
        const t = d1 / (d1 - d2);
        list.push({ a: i, b: j, at: [P[0] + t * (Q[0] - P[0]), P[1] + t * (Q[1] - P[1])] });
        perEdge[i]++;
        perEdge[j]++;
      }
    }
  }
  return { list, perEdge };
}

// The small wobble keeps three long diagonals of an even ring from meeting in one point.
const ring = (n: number, r = 0.4, turn = -Math.PI / 2, wobble = 0): Vec[] =>
  Array.from({ length: n }, (_, i) => {
    const a = turn + (2 * Math.PI * i) / n + wobble * Math.sin(2.7 * i);
    return [0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a)];
  });

const complete = (n: number): Edge[] => {
  const out: Edge[] = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) out.push([i, j]);
  return out;
};

export const GRAPHS = {
  k4: { nodes: ring(4, 0.36, -Math.PI / 4), edges: complete(4), bipartite: false, cr: 0, lcr: 0 },
  prism: {
    nodes: ring(6, 0.4),
    edges: [[0, 2], [2, 4], [4, 0], [1, 3], [3, 5], [5, 1], [0, 1], [2, 3], [4, 5]],
    bipartite: false,
    cr: 0,
    lcr: 0,
  },
  k33: {
    nodes: [[0.2, 0.22], [0.5, 0.22], [0.8, 0.22], [0.2, 0.78], [0.5, 0.78], [0.8, 0.78]],
    edges: [[0, 3], [0, 4], [0, 5], [1, 3], [1, 4], [1, 5], [2, 3], [2, 4], [2, 5]],
    bipartite: true,
    cr: 1,
    lcr: 1,
  },
  k5: { nodes: ring(5), edges: complete(5), bipartite: false, cr: 1, lcr: 1 },
  k6: { nodes: ring(6, 0.4, -Math.PI / 2, 0.12), edges: complete(6), bipartite: false, cr: 3, lcr: 1 },
  petersen: {
    nodes: [...ring(5, 0.42), ...ring(5, 0.2)],
    edges: [
      [0, 1], [1, 2], [2, 3], [3, 4], [4, 0],
      [0, 5], [1, 6], [2, 7], [3, 8], [4, 9],
      [5, 7], [7, 9], [9, 6], [6, 8], [8, 5],
    ],
    bipartite: false,
    cr: 2,
    lcr: 1,
  },
  // K7 has 21 edges, above the 1-planar bound 4n - 8 = 20, so every drawing has an edge crossed twice.
  k7: { nodes: ring(7), edges: complete(7), bipartite: false, cr: 9, lcr: 2, lcrAtLeast: true },
} satisfies Record<string, GraphPreset>;

export type GraphId = keyof typeof GRAPHS;

/** Edge bounds from the lecture: planar m <= 3n - 6 (2n - 4 without triangles), 1-planar m <= 4n - 8. */
export const planarBound = (n: number, bipartite: boolean) => (bipartite ? 2 * n - 4 : 3 * n - 6);
export const onePlanarBound = (n: number) => 4 * n - 8;

/** A base pair (i, j), i < j, of an RNA arc diagram. */
export type Arc = [i: number, j: number];

export const arcsCross = ([i, j]: Arc, [k, l]: Arc) => (i < k && k < j && j < l) || (k < i && i < l && l < j);

export function arcCrossings(arcs: Arc[]): { count: number; crossed: boolean[] } {
  const crossed = arcs.map(() => false);
  let count = 0;
  for (let a = 0; a < arcs.length; a++)
    for (let b = a + 1; b < arcs.length; b++)
      if (arcsCross(arcs[a], arcs[b])) {
        count++;
        crossed[a] = crossed[b] = true;
      }
  return { count, crossed };
}

/**
 * Genus of an arc diagram, as in Bon, Vernizzi, Orland and Zee (2008). Collapsing the backbone to one
 * vertex leaves a one-vertex map with P loops; Euler's formula 1 - P + L = 2 - 2g gives g = (P - L + 1) / 2,
 * where L is the number of boundary cycles. Unpaired bases do not change it.
 */
export function arcGenus(arcs: Arc[]): { genus: number; loops: number } {
  if (!arcs.length) return { genus: 0, loops: 1 };
  const ends = arcs.flat().sort((a, b) => a - b);
  const rank = new Map(ends.map((p, i) => [p, i]));
  const size = ends.length;
  const partner = new Array<number>(size);
  for (const [i, j] of arcs) {
    partner[rank.get(i)!] = rank.get(j)!;
    partner[rank.get(j)!] = rank.get(i)!;
  }
  const seen = new Array<boolean>(size).fill(false);
  let loops = 0;
  for (let s = 0; s < size; s++) {
    if (seen[s]) continue;
    loops++;
    for (let p = s; !seen[p]; p = (partner[p] + 1) % size) seen[p] = true;
  }
  return { genus: (arcs.length - loops + 1) / 2, loops };
}

const stem = (i: number, j: number, length: number): Arc[] => Array.from({ length }, (_, k) => [i + k, j - k]);

export interface RnaPreset { length: number; arcs: Arc[] }

export const RNAS = {
  hairpin: { length: 22, arcs: stem(3, 18, 5) },
  multiloop: { length: 30, arcs: [...stem(1, 28, 2), ...stem(4, 12, 3), ...stem(15, 25, 3)] },
  hknot: { length: 24, arcs: [...stem(2, 14, 3), ...stem(8, 20, 3)] },
  kissing: { length: 28, arcs: [...stem(1, 10, 2), ...stem(6, 19, 2), ...stem(15, 25, 2)] },
  long: { length: 30, arcs: [...stem(1, 18, 5), ...stem(8, 28, 5)] },
  double: { length: 30, arcs: [...stem(1, 8, 2), ...stem(4, 12, 2), ...stem(16, 23, 2), ...stem(19, 27, 2)] },
} satisfies Record<string, RnaPreset>;

export type RnaId = keyof typeof RNAS;

/** A fixed, readable sequence: Watson-Crick partners on the arcs, a steady filler elsewhere. */
export function sequence({ length, arcs }: RnaPreset): string[] {
  const out = Array.from({ length }, (_, i) => 'AUCAGUAACU'[i % 10]);
  arcs.forEach(([i, j], k) => {
    const [x, y] = [['G', 'C'], ['C', 'G'], ['A', 'U'], ['U', 'A']][k % 4];
    out[i] = x;
    out[j] = y;
  });
  return out;
}
