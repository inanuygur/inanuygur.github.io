export type Id = string;
export interface Graph { nodes: Id[]; edges: [Id, Id][] }
/** Node positions in a unit box, x to the right, y downwards. */
export type Layout = Record<Id, [number, number]>;
export type Coloring = Map<Id, number>;

export const edgeKey = (a: Id, b: Id) => (a < b ? a + b : b + a);

export function neighbors(g: Graph): Map<Id, Id[]> {
  const adj = new Map(g.nodes.map((v) => [v, [] as Id[]]));
  for (const [a, b] of g.edges) {
    adj.get(a)!.push(b);
    adj.get(b)!.push(a);
  }
  for (const list of adj.values()) list.sort();
  return adj;
}

export function dfsOrder(g: Graph, start: Id): Id[] {
  const adj = neighbors(g);
  const seen = new Set<Id>();
  const out: Id[] = [];
  const visit = (v: Id) => {
    seen.add(v);
    out.push(v);
    for (const w of adj.get(v)!) if (!seen.has(w)) visit(w);
  };
  for (const v of [start, ...g.nodes]) if (!seen.has(v)) visit(v);
  return out;
}

export function bfsOrder(g: Graph, start: Id): Id[] {
  const adj = neighbors(g);
  const seen = new Set<Id>();
  const out: Id[] = [];
  for (const root of [start, ...g.nodes]) {
    if (seen.has(root)) continue;
    seen.add(root);
    const queue = [root];
    while (queue.length) {
      const v = queue.shift()!;
      out.push(v);
      for (const w of adj.get(v)!) if (!seen.has(w)) { seen.add(w); queue.push(w); }
    }
  }
  return out;
}

export const colorsUsed = (colors: Coloring) => Math.max(0, ...colors.values());

/**
 * Colors `v` may take next to its colored neighbors. Only one new color is offered:
 * color names carry no meaning, so trying 4 and 5 separately is the same branch twice.
 */
export function options(adj: Map<Id, Id[]>, colors: Coloring, v: Id) {
  const seen = adj.get(v)!.filter((w) => colors.has(w)).map((w): [Id, number] => [w, colors.get(w)!]);
  const taken = new Set(seen.map(([, c]) => c));
  const free: number[] = [];
  for (let c = 1; c <= colorsUsed(colors) + 1; c++) if (!taken.has(c)) free.push(c);
  return { seen, free };
}

/** DSatur: most distinct neighbor colors first, then most uncolored neighbors, then name. */
export function dsaturNext(adj: Map<Id, Id[]>, colors: Coloring): Id | null {
  let best: Id | null = null;
  let bestKey: [number, number] = [-1, -1];
  for (const [v, list] of adj) {
    if (colors.has(v)) continue;
    const sat = new Set(list.filter((w) => colors.has(w)).map((w) => colors.get(w))).size;
    const open = list.filter((w) => !colors.has(w)).length;
    if (sat > bestKey[0] || (sat === bestKey[0] && open > bestKey[1])) {
      best = v;
      bestKey = [sat, open];
    }
  }
  return best;
}

export function greedy(g: Graph, order: Id[]): Coloring {
  const adj = neighbors(g);
  const colors: Coloring = new Map();
  for (const v of order) colors.set(v, options(adj, colors, v).free[0]);
  return colors;
}

export function isProper(g: Graph, colors: Coloring) {
  return g.edges.every(([a, b]) => colors.get(a) !== colors.get(b));
}

/** Exact chromatic number by DSatur branch and bound. Fine for the small graphs on this page. */
export function chromaticNumber(g: Graph): number {
  if (!g.nodes.length) return 0;
  const adj = neighbors(g);
  let best = g.nodes.length;
  const colors: Coloring = new Map();
  const search = () => {
    const v = dsaturNext(adj, colors);
    if (v === null) {
      best = Math.min(best, colorsUsed(colors));
      return;
    }
    for (const c of options(adj, colors, v).free) {
      if (c >= best) break;
      colors.set(v, c);
      search();
      colors.delete(v);
    }
  };
  search();
  return best;
}

export function complement(g: Graph): Graph {
  const adj = neighbors(g);
  const edges: [Id, Id][] = [];
  g.nodes.forEach((a, i) => g.nodes.slice(i + 1).forEach((b) => { if (!adj.get(a)!.includes(b)) edges.push([a, b]); }));
  return { nodes: [...g.nodes], edges };
}

/** L(H): one node per edge of H, two of them adjacent when the edges share an endpoint. */
export function lineGraph(h: Graph): Graph {
  const nodes = h.edges.map(([a, b]) => edgeKey(a, b));
  const edges: [Id, Id][] = [];
  h.edges.forEach((e, i) => h.edges.slice(i + 1).forEach((f, j) => {
    if (e.some((v) => f.includes(v))) edges.push([nodes[i], nodes[i + 1 + j]]);
  }));
  return { nodes, edges };
}

export const density = (g: Graph) => {
  const n = g.nodes.length;
  return n < 2 ? 0 : g.edges.length / ((n * (n - 1)) / 2);
};

function distances(adj: Map<Id, Id[]>, from: Id): Map<Id, number> {
  const dist = new Map([[from, 0]]);
  const queue = [from];
  while (queue.length) {
    const v = queue.shift()!;
    for (const w of adj.get(v)!) if (!dist.has(w)) { dist.set(w, dist.get(v)! + 1); queue.push(w); }
  }
  return dist;
}

const connected = (g: Graph) => !g.nodes.length || distances(neighbors(g), g.nodes[0]).size === g.nodes.length;
const without = (g: Graph, drop: Set<Id>): Graph => ({
  nodes: g.nodes.filter((v) => !drop.has(v)),
  edges: g.edges.filter(([a, b]) => !drop.has(a) && !drop.has(b)),
});

function subsets<T>(items: T[], size: number): T[][] {
  if (size === 0) return [[]];
  return items.flatMap((x, i) => subsets(items.slice(i + 1), size - 1).map((rest) => [x, ...rest]));
}

/**
 * An edge whose ends sit at the same BFS depth d closes an odd walk of length 2d+1.
 * Over all roots, the smallest such walk is the shortest odd cycle.
 */
function shortestOddCycle(g: Graph): number | null {
  let best = Infinity;
  const adj = neighbors(g);
  for (const root of g.nodes) {
    const dist = distances(adj, root);
    for (const [a, b] of g.edges) {
      const d = dist.get(a);
      if (d !== undefined && d === dist.get(b)) best = Math.min(best, 2 * d + 1);
    }
  }
  return best === Infinity ? null : best;
}

function girth(g: Graph): number | null {
  const adj = neighbors(g);
  let best = Infinity;
  for (const root of g.nodes) {
    const dist = new Map([[root, 0]]);
    const parent = new Map<Id, Id | null>([[root, null]]);
    const queue = [root];
    while (queue.length) {
      const v = queue.shift()!;
      for (const w of adj.get(v)!) {
        if (!dist.has(w)) {
          dist.set(w, dist.get(v)! + 1);
          parent.set(w, v);
          queue.push(w);
        } else if (parent.get(v) !== w) {
          best = Math.min(best, dist.get(v)! + dist.get(w)! + 1);
        }
      }
    }
  }
  return best === Infinity ? null : best;
}

export interface Profile {
  n: number;
  m: number;
  degrees: number[];
  clique: number;
  independence: number;
  girth: number | null;
  vertexConnectivity: number;
  edgeConnectivity: number;
  diameter: number;
  radius: number;
  bridges: number;
  cutVertices: number;
  oddCycle: number | null;
  chromatic: number;
}

/** Brute force throughout: meant for graphs of about ten nodes. */
export function profile(g: Graph): Profile {
  const adj = neighbors(g);
  const n = g.nodes.length;
  const isClique = (s: Id[]) => s.every((a, i) => s.slice(i + 1).every((b) => adj.get(a)!.includes(b)));
  const isFree = (s: Id[]) => s.every((a, i) => s.slice(i + 1).every((b) => !adj.get(a)!.includes(b)));
  const largest = (ok: (s: Id[]) => boolean) => {
    for (let k = n; k > 0; k--) if (subsets(g.nodes, k).some(ok)) return k;
    return 0;
  };
  const ecc = g.nodes.map((v) => Math.max(...distances(adj, v).values()));
  let kappa = n - 1;
  for (let k = 1; k < n - 1 && kappa === n - 1; k++) {
    if (subsets(g.nodes, k).some((s) => !connected(without(g, new Set(s))))) kappa = k;
  }
  let lambda = Math.min(...g.nodes.map((v) => adj.get(v)!.length));
  for (let k = 1; k < lambda; k++) {
    const cut = subsets(g.edges, k).some((s) => !connected({ nodes: g.nodes, edges: g.edges.filter((e) => !s.includes(e)) }));
    if (cut) { lambda = k; break; }
  }
  return {
    n,
    m: g.edges.length,
    degrees: g.nodes.map((v) => adj.get(v)!.length).sort((a, b) => b - a),
    clique: largest(isClique),
    independence: largest(isFree),
    girth: girth(g),
    vertexConnectivity: kappa,
    edgeConnectivity: lambda,
    diameter: Math.max(...ecc),
    radius: Math.min(...ecc),
    bridges: g.edges.filter((e) => !connected({ nodes: g.nodes, edges: g.edges.filter((f) => f !== e) })).length,
    cutVertices: g.nodes.filter((v) => !connected(without(g, new Set([v])))).length,
    oddCycle: shortestOddCycle(g),
    chromatic: chromaticNumber(g),
  };
}

const graph = (nodes: string, edges: string): Graph => ({
  nodes: [...nodes],
  edges: edges.split(' ').map((e) => [e[0], e[1]]),
});

/** The first counterexample: DFS and BFS greedy both use 4 colors, 3 are enough. */
export const EXAMPLE = graph('abcde', 'ab ae bc bd be cd de');
export const EXAMPLE_LAYOUT: Layout = {
  a: [0.08, 0.5], b: [0.4, 0.1], c: [0.9, 0.18], d: [0.78, 0.82], e: [0.36, 0.9],
};
export const EXAMPLE_BEST: Coloring = new Map([['a', 1], ['b', 2], ['c', 3], ['d', 1], ['e', 3]]);

/**
 * Two graphs that agree on every textbook invariant but need 2 and 3 colors.
 * Both are three paths between u and v plus a leaf l on u: lengths 1, 3, 3 and 2, 2, 3.
 */
export const TWIN_1 = graph('uvlpqrs', 'uv up pq qv ur rs sv ul');
export const TWIN_2 = graph('uvlpqrs', 'up pv uq qv ur rs sv ul');
export const TWIN_1_LAYOUT: Layout = {
  l: [0.04, 0.5], u: [0.26, 0.5], v: [0.92, 0.5], p: [0.48, 0.08], q: [0.7, 0.08], r: [0.48, 0.92], s: [0.7, 0.92],
};
export const TWIN_2_LAYOUT: Layout = {
  l: [0.04, 0.5], u: [0.26, 0.5], v: [0.92, 0.5], p: [0.59, 0.08], q: [0.59, 0.5], r: [0.48, 0.92], s: [0.7, 0.92],
};
export const TWIN_1_COLORS: Coloring = new Map([['u', 1], ['v', 2], ['l', 2], ['p', 2], ['q', 1], ['r', 2], ['s', 1]]);
export const TWIN_2_COLORS: Coloring = new Map([['u', 1], ['v', 1], ['l', 2], ['p', 2], ['q', 2], ['r', 2], ['s', 3]]);
/** A 5-cycle in TWIN_2, the reason it needs a third color. */
export const TWIN_2_ODD: Id[] = ['u', 'p', 'v', 's', 'r'];

export interface LinePreset {
  /** The small sparse graph H. G is the complement of its line graph. */
  h: Graph;
  hLayout: Layout;
  /** Positions of G's nodes, keyed by H's edge names. */
  gLayout: Layout;
  /** An optimal coloring of G: each class is a star or a triangle in H. */
  classes: Id[][];
  /** A largest clique of G: a largest matching in H. */
  clique: Id[];
}

const ring = (ids: Id[], turn = 0): Layout =>
  Object.fromEntries(ids.map((id, i) => {
    const t = (2 * Math.PI * i) / ids.length - Math.PI / 2 + turn;
    return [id, [0.5 + 0.46 * Math.cos(t), 0.5 + 0.46 * Math.sin(t)]];
  }));

const PETERSEN_OUTER = ['AB', 'CD', 'AE', 'BC', 'DE'];
const PETERSEN_INNER = ['CE', 'BE', 'BD', 'AD', 'AC'];

export const LINE_PRESETS: Record<'triangles' | 'k5' | 'k33', LinePreset> = {
  triangles: {
    h: graph('ABCDEF', 'AB BC AC CD DE EF DF'),
    hLayout: { A: [0.08, 0.12], B: [0.08, 0.88], C: [0.38, 0.5], D: [0.62, 0.5], E: [0.92, 0.12], F: [0.92, 0.88] },
    gLayout: ring(['AB', 'AC', 'BC', 'CD', 'DE', 'DF', 'EF']),
    classes: [['AB', 'AC', 'BC'], ['CD'], ['DE', 'DF', 'EF']],
    clique: ['AB', 'CD', 'EF'],
  },
  k5: {
    h: graph('ABCDE', 'AB AC AD AE BC BD BE CD CE DE'),
    hLayout: ring([...'ABCDE']),
    gLayout: Object.fromEntries(PETERSEN_OUTER.flatMap((id, i) => {
      const t = (2 * Math.PI * i) / 5 - Math.PI / 2;
      const at = (r: number): [number, number] => [0.5 + r * Math.cos(t), 0.52 + r * Math.sin(t)];
      return [[id, at(0.47)], [PETERSEN_INNER[i], at(0.22)]];
    })),
    classes: [['AB', 'AC', 'AD', 'AE'], ['BC', 'BD', 'BE'], ['CD', 'CE', 'DE']],
    clique: ['AB', 'CD'],
  },
  k33: {
    h: graph('ABCDEF', 'AD AE AF BD BE BF CD CE CF'),
    hLayout: {
      A: [0.15, 0.1], B: [0.15, 0.5], C: [0.15, 0.9], D: [0.85, 0.1], E: [0.85, 0.5], F: [0.85, 0.9],
    },
    gLayout: ring(['AD', 'AE', 'AF', 'BD', 'BE', 'BF', 'CD', 'CE', 'CF']),
    classes: [['AD', 'AE', 'AF'], ['BD', 'BE', 'BF'], ['CD', 'CE', 'CF']],
    clique: ['AD', 'BE', 'CF'],
  },
};

export const colorOfClass = (preset: LinePreset): Coloring =>
  new Map(preset.classes.flatMap((ids, i) => ids.map((id): [Id, number] => [id, i + 1])));

/** G = complement of L(H): two nodes adjacent exactly when their edges in H share no endpoint. */
export const presetGraph = (preset: LinePreset) => complement(lineGraph(preset.h));
