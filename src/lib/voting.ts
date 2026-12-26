/** Utilities are row-major: u[v * m + c] is what voter v gets from candidate c. */
export type Utilities = Float64Array;

const LAST = -1e9;

export function random(seed: number) {
  let a = seed >>> 0;
  let spare: number | null = null;
  const uniform = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const normal = () => {
    if (spare !== null) {
      const v = spare;
      spare = null;
      return v;
    }
    const r = Math.sqrt(-2 * Math.log(1 - uniform()));
    const angle = 2 * Math.PI * uniform();
    spare = r * Math.sin(angle);
    return r * Math.cos(angle);
  };
  return { uniform, normal };
}

const argmax = (v: ArrayLike<number>) => {
  let best = 0;
  for (let i = 1; i < v.length; i++) if (v[i] > v[best]) best = i;
  return best;
};

function topTwo(v: ArrayLike<number>): [number, number] {
  const first = argmax(v);
  let second = first ? 0 : 1;
  for (let i = 0; i < v.length; i++) if (i !== first && v[i] > v[second]) second = i;
  return [first, second];
}

export function firstChoices(u: Utilities, m: number, out?: boolean[]): number[] {
  const votes = new Array<number>(m).fill(0);
  for (let row = 0; row < u.length; row += m) {
    let best = -1;
    for (let c = 0; c < m; c++) if (!out?.[c] && (best < 0 || u[row + c] > u[row + best])) best = c;
    votes[best]++;
  }
  return votes;
}

/** beats[a * m + b] is the number of voters who rank a strictly above b. */
export function pairwise(u: Utilities, m: number): number[] {
  const beats = new Array<number>(m * m).fill(0);
  for (let row = 0; row < u.length; row += m) {
    for (let a = 0; a < m; a++) {
      for (let b = a + 1; b < m; b++) {
        const d = u[row + a] - u[row + b];
        if (d > 0) beats[a * m + b]++;
        else if (d < 0) beats[b * m + a]++;
      }
    }
  }
  return beats;
}

export function condorcetWinner(beats: number[], m: number): number | null {
  for (let a = 0; a < m; a++) {
    let wins = true;
    for (let b = 0; b < m && wins; b++) wins = a === b || beats[a * m + b] > beats[b * m + a];
    if (wins) return a;
  }
  return null;
}

/** Condorcet winner if there is one, otherwise the candidate with the smallest worst defeat. */
export function minimax(beats: number[], m: number, running?: boolean[]): number {
  let best = -1;
  let least = Infinity;
  for (let a = 0; a < m; a++) {
    if (running && !running[a]) continue;
    let worst = -Infinity;
    for (let b = 0; b < m; b++) {
      if (a !== b && (!running || running[b])) worst = Math.max(worst, beats[b * m + a] - beats[a * m + b]);
    }
    if (worst < least) [best, least] = [a, worst];
  }
  return best;
}

export function instantRunoff(u: Utilities, m: number): { winner: number; eliminated: number[] } {
  const out = new Array<boolean>(m).fill(false);
  const eliminated: number[] = [];
  while (eliminated.length < m - 1) {
    const votes = firstChoices(u, m, out);
    let last = -1;
    for (let c = 0; c < m; c++) if (!out[c] && (last < 0 || votes[c] < votes[last])) last = c;
    out[last] = true;
    eliminated.push(last);
  }
  return { winner: out.indexOf(false), eliminated };
}

export function borda(beats: number[], m: number): number[] {
  return Array.from({ length: m }, (_, a) => {
    let points = 0;
    for (let b = 0; b < m; b++) points += beats[a * m + b];
    return points;
  });
}

/** Everyone approves the candidates they like more than their own average. */
export function approvals(u: Utilities, m: number): number[] {
  const votes = new Array<number>(m).fill(0);
  for (let row = 0; row < u.length; row += m) {
    let mean = 0;
    for (let c = 0; c < m; c++) mean += u[row + c] / m;
    for (let c = 0; c < m; c++) if (u[row + c] > mean) votes[c]++;
  }
  return votes;
}

export interface Count {
  plurality: { winner: number; votes: number[] };
  runoff: { winner: number; finalists: [number, number]; votes: [number, number] };
  irv: { winner: number; eliminated: number[] };
  borda: { winner: number; points: number[] };
  approval: { winner: number; votes: number[] };
  condorcet: { winner: number | null; fallback: number; beats: number[] };
}

export function countAll(u: Utilities, m: number): Count {
  const votes = firstChoices(u, m);
  const beats = pairwise(u, m);
  const finalists = topTwo(votes);
  const [a, b] = finalists;
  const final: [number, number] = [beats[a * m + b], beats[b * m + a]];
  const points = borda(beats, m);
  const approved = approvals(u, m);
  return {
    plurality: { winner: argmax(votes), votes },
    runoff: { winner: final[0] >= final[1] ? a : b, finalists, votes: final },
    irv: instantRunoff(u, m),
    borda: { winner: argmax(points), points },
    approval: { winner: argmax(approved), votes: approved },
    condorcet: { winner: condorcetWinner(beats, m), fallback: minimax(beats, m), beats },
  };
}

export const designs = ['plurality', 'condorcet', 'staged', 'panelPlurality', 'panelStaged', 'panelOnly'] as const;
export type Design = (typeof designs)[number];

export interface Model {
  candidates: number;
  /** Weight of the quality that every voter values alike. */
  quality: number;
  /** Share of voters who vote tactically. */
  tactical: number;
  /** Noise of one panel member, and the share of its variance that all of them have in common. */
  panelNoise: number;
  panelShared: number;
  /** Number of the 25 panel members who report whatever helps their favorite. */
  captured: number;
}

const VOTERS = 101;
const PANEL = 25;
const VOTER_NOISE = 1;
const VOTER_SHARED = 0.3;
const TRUST = 0.5;
const FINALISTS = 4;
const RANKED = 5;

export interface Outcome { chosen: Record<Design, number>; best: number; mean: number }

/** One election of the model in scripts/voting-sim/single_winner.py. */
export function simulate(model: Model, seed: number): Outcome {
  const { uniform, normal } = random(seed);
  const m = model.candidates;
  const row = () => Array.from({ length: m }, normal);
  const [cx, cy, quality, media] = [row(), row(), row(), row()];
  const near = new Float64Array(VOTERS * m);
  const own = new Float64Array(VOTERS * m);
  const tactical = new Array<boolean>(VOTERS);
  const signal = (c: number, noise: number, shared: number) =>
    quality[c] + noise * (Math.sqrt(shared) * media[c] + Math.sqrt(1 - shared) * normal());
  for (let v = 0; v < VOTERS; v++) {
    const [x, y] = [normal(), normal()];
    tactical[v] = uniform() < model.tactical;
    for (let c = 0; c < m; c++) {
      near[v * m + c] = -Math.hypot(x - cx[c], y - cy[c]);
      own[v * m + c] = signal(c, VOTER_NOISE, VOTER_SHARED) / (1 + VOTER_NOISE ** 2);
    }
  }

  const ranking = Array.from({ length: m }, (_, c) => c).sort((a, b) => quality[b] - quality[a]);
  const favorite = ranking[m >> 1];
  const rivals = ranking.slice(0, 2);
  const estimate = Array.from({ length: m }, (_, c) => {
    const reports = Array.from({ length: PANEL }, (_, k) => {
      const honest = signal(c, model.panelNoise, model.panelShared);
      if (k >= model.captured) return honest;
      return c === favorite ? 3 : rivals.includes(c) ? -3 : honest;
    });
    return reports.sort((a, b) => a - b)[PANEL >> 1];
  });

  const perceived = (trust: number) =>
    near.map((d, i) => d + model.quality * ((1 - trust) * own[i] + trust * estimate[i % m]));
  const alone = vote(perceived(0), m, tactical);
  const informed = vote(perceived(TRUST), m, tactical);

  const members = near.slice(0, PANEL * m).map((d, i) => {
    const c = i % m;
    if (Math.floor(i / m) < model.captured && c === favorite) return -LAST;
    if (Math.floor(i / m) < model.captured && rivals.includes(c)) return LAST;
    return d + model.quality * estimate[c];
  });

  const welfare = Array.from({ length: m }, (_, c) => {
    let sum = 0;
    for (let v = 0; v < VOTERS; v++) sum += near[v * m + c];
    return sum / VOTERS + model.quality * quality[c];
  });
  return {
    chosen: {
      plurality: welfare[alone.plurality],
      condorcet: welfare[alone.condorcet],
      staged: welfare[alone.staged],
      panelPlurality: welfare[informed.plurality],
      panelStaged: welfare[informed.staged],
      panelOnly: welfare[minimax(pairwise(members, m), m)],
    },
    best: Math.max(...welfare),
    mean: welfare.reduce((a, b) => a + b, 0) / m,
  };
}

/** Tactical voters lift the frontrunner they prefer and, if asked to, bury the other one. */
function tactic(u: Utilities, m: number, tactical: boolean[], [a, b]: [number, number], bury: boolean): Utilities {
  const out = u.slice();
  tactical.forEach((on, v) => {
    if (!on) return;
    const [up, down] = u[v * m + a] > u[v * m + b] ? [a, b] : [b, a];
    out[v * m + up] = -LAST;
    if (bury) out[v * m + down] = LAST / 10;
  });
  return out;
}

/** Ballots with only the first RANKED places filled in, the rest tied at the bottom. */
function truncate(u: Utilities, m: number): Utilities {
  if (m <= RANKED) return u;
  const out = u.slice();
  for (let row = 0; row < u.length; row += m) {
    for (let c = 0; c < m; c++) {
      let above = 0;
      for (let b = 0; b < m; b++) if (u[row + b] > u[row + c]) above++;
      if (above >= RANKED) out[row + c] = LAST;
    }
  }
  return out;
}

function vote(u: Utilities, m: number, tactical: boolean[]) {
  const front = topTwo(firstChoices(u, m));
  const plurality = argmax(firstChoices(tactic(u, m, tactical, front, false), m));
  const condorcet = minimax(pairwise(truncate(tactic(u, m, tactical, front, true), m), m), m);

  const approved = new Array<number>(m).fill(0);
  for (let v = 0; v < VOTERS; v++) {
    const row = v * m;
    let bar = 0;
    if (tactical[v]) bar = Math.max(u[row + front[0]], u[row + front[1]]);
    else for (let c = 0; c < m; c++) bar += u[row + c] / m;
    for (let c = 0; c < m; c++) if (tactical[v] ? u[row + c] >= bar : u[row + c] > bar) approved[c]++;
  }
  const order = approved.map((_, c) => c).sort((a, b) => approved[b] - approved[a]);
  const running = approved.map((_, c) => order.indexOf(c) < FINALISTS);
  const staged = minimax(pairwise(tactic(u, m, tactical, [order[0], order[1]], true), m), m, running);
  return { plurality, condorcet, staged };
}

/** Mean welfare on a scale where 0 is a random candidate and 100 the best one, with its standard error. */
export class Efficiency {
  count = 0;
  private gap = 0;
  private gap2 = 0;
  private loss = new Float64Array(designs.length);
  private loss2 = new Float64Array(designs.length);
  private cross = new Float64Array(designs.length);

  add({ chosen, best, mean }: Outcome) {
    const d = best - mean;
    this.count++;
    this.gap += d;
    this.gap2 += d * d;
    designs.forEach((name, i) => {
      const r = best - chosen[name];
      this.loss[i] += r;
      this.loss2[i] += r * r;
      this.cross[i] += r * d;
    });
  }

  of(name: Design): { value: number; error: number } {
    const i = designs.indexOf(name);
    const ratio = this.loss[i] / this.gap;
    const spread = this.loss2[i] - 2 * ratio * this.cross[i] + ratio * ratio * this.gap2;
    return { value: 100 * (1 - ratio), error: (100 * Math.sqrt(Math.max(0, spread))) / this.gap };
  }
}

export type Point = [x: number, y: number];
export interface Cluster { at: Point; spread: number; size: number }

/** Voters of the map, in a unit box. The same seed always gives the same crowd. */
export function crowd(clusters: Cluster[], seed = 1): Point[] {
  const { normal } = random(seed);
  const inside = (v: number) => Math.min(0.98, Math.max(0.02, v));
  return clusters.flatMap(({ at: [x, y], spread, size }) =>
    Array.from({ length: size }, (): Point => [inside(x + spread * normal()), inside(y + spread * normal())]));
}

export const closeness = (voters: Point[], candidates: Point[]): Utilities =>
  Float64Array.from(voters.flatMap(([x, y]) => candidates.map(([cx, cy]) => -Math.hypot(x - cx, y - cy))));
