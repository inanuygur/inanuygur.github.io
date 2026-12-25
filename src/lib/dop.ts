export interface Satellite {
  id: number;
  az: number;
  el: number;
  on: boolean;
}

export interface Street {
  height: number;
  heading: number;
}

export interface Geometry {
  q: number[][];
  gain: number[][];
  hdop: number;
  vdop: number;
  pdop: number;
  tdop: number;
}

export interface Ellipse {
  major: number;
  minor: number;
  angle: number;
}

type Direction = Pick<Satellite, 'az' | 'el'>;

const RAD = Math.PI / 180;
const SINGULAR = 1e-9;
export const MIN_ELEVATION = 5;

// Receiver in the middle of an endless street with equally tall buildings on both sides.
export const skyline = (az: number, street: Street): number =>
  Math.atan(Math.tan(street.height * RAD) * Math.abs(Math.sin((az - street.heading) * RAD))) / RAD;

export const isBlocked = (sat: Direction, street: Street): boolean => sat.el < skyline(sat.az, street);

export const usable = (sats: Satellite[], street: Street): Satellite[] =>
  sats.filter((s) => s.on && !isBlocked(s, street));

export const sightline = ({ az, el }: Direction): number[] => [
  -Math.cos(el * RAD) * Math.sin(az * RAD),
  -Math.cos(el * RAD) * Math.cos(az * RAD),
  -Math.sin(el * RAD),
  1,
];

function normalMatrix(rows: number[][]): number[][] {
  return [0, 1, 2, 3].map((i) => [0, 1, 2, 3].map((j) => rows.reduce((sum, r) => sum + r[i] * r[j], 0)));
}

function invert(a: number[][]): number[][] | null {
  const n = a.length;
  const m = a.map((r, i) => [...r, ...r.map((_, j) => Number(i === j))]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
    if (Math.abs(m[p][c]) < SINGULAR) return null;
    [m[c], m[p]] = [m[p], m[c]];
    const d = m[c][c];
    m[c] = m[c].map((v) => v / d);
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = m[r][c];
      m[r] = m[r].map((v, j) => v - f * m[c][j]);
    }
  }
  return m.map((r) => r.slice(n));
}

export function solve(sats: Direction[]): Geometry | null {
  if (sats.length < 4) return null;
  const rows = sats.map(sightline);
  const q = invert(normalMatrix(rows));
  if (!q) return null;
  return {
    q,
    gain: q.map((qi) => rows.map((r) => qi.reduce((sum, v, k) => sum + v * r[k], 0))),
    hdop: Math.sqrt(q[0][0] + q[1][1]),
    vdop: Math.sqrt(q[2][2]),
    pdop: Math.sqrt(q[0][0] + q[1][1] + q[2][2]),
    tdop: Math.sqrt(q[3][3]),
  };
}

// Semi-axes that hold 95% of the fixes; the angle runs from east towards north.
export function ellipse95(q: number[][], sigma: number): Ellipse {
  const [ee, en, nn] = [q[0][0], q[0][1], q[1][1]];
  const mean = (ee + nn) / 2;
  const spread = Math.hypot((ee - nn) / 2, en);
  const scale = sigma * Math.sqrt(-2 * Math.log(0.05));
  return {
    major: scale * Math.sqrt(mean + spread),
    minor: scale * Math.sqrt(Math.max(0, mean - spread)),
    angle: Math.atan2(2 * en, ee - nn) / 2 / RAD,
  };
}

export const toSky = ({ az, el }: Direction): [number, number] => [
  (90 - el) * Math.sin(az * RAD),
  (90 - el) * Math.cos(az * RAD),
];

export function fromSky(x: number, y: number): Direction {
  const el = Math.round(Math.max(MIN_ELEVATION, 90 - Math.hypot(x, y)));
  return { az: (Math.round(Math.atan2(x, y) / RAD) + 360) % 360, el };
}

function skyDistance(a: Direction, b: Direction): number {
  const [ax, ay] = toSky(a);
  const [bx, by] = toSky(b);
  return Math.hypot(ax - bx, ay - by);
}

// The tiny diagonal keeps the search defined while fewer than four satellites are in use.
export function bestSpot(used: Direction[], street: Street, taken: Direction[] = used): Direction {
  let best = { az: 0, el: 90 };
  let bestScore = Infinity;
  for (let el = 10; el <= 90; el += 5) {
    for (let az = 0; az < 360; az += 5) {
      if (isBlocked({ az, el }, street) || taken.some((s) => skyDistance(s, { az, el }) < 12)) continue;
      const n = normalMatrix([...used, { az, el }].map(sightline));
      for (let i = 0; i < 4; i++) n[i][i] += 1e-6;
      const q = invert(n)!;
      const score = q[0][0] + q[1][1] + q[2][2];
      if (score < bestScore - 1e-9) {
        bestScore = score;
        best = { az, el };
      }
    }
  }
  return best;
}

function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// One stream per satellite, so the cloud changes smoothly when another satellite drops out.
export function unitNoise(seed: number, id: number, count: number): Float64Array {
  const u = random(seed * 1009 + id * 7919);
  return Float64Array.from({ length: count }, () =>
    Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u()));
}

export function fixes(geometry: Geometry, noise: Float64Array[], sigma: number): [number, number, number][] {
  return Array.from({ length: noise[0].length }, (_, t) =>
    [0, 1, 2].map((axis) =>
      sigma * noise.reduce((sum, n, i) => sum + geometry.gain[axis][i] * n[t], 0)) as [number, number, number]);
}
