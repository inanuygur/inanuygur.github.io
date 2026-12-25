import { sightline, solve, type Geometry, type Satellite } from './dop';

export interface Monitor extends Geometry {
  sats: Satellite[];
  // Turns range errors into the residuals that are left after the position is fitted.
  residual: number[][];
  dof: number;
}

export interface Risk {
  alarm: number;
  silent: number;
}

export interface Trials {
  stat: Float64Array;
  error: Float64Array;
  suspect: Int32Array;
}

export interface Weakness {
  smallest: number;
  shift: number;
}

export const MISS = 1e-3;
const RAD = Math.PI / 180;
const BLIND = 1e-9;

export function monitor(sats: Satellite[]): Monitor | null {
  const geometry = solve(sats);
  if (!geometry) return null;
  const rows = sats.map(sightline);
  const residual = rows.map((r, i) =>
    rows.map((_, j) => Number(i === j) - r.reduce((sum, v, k) => sum + v * geometry.gain[k][j], 0)));
  return { ...geometry, sats, residual, dof: sats.length - 4 };
}

// Range errors that all agree with a position shifted towards the given azimuth.
export const consistentShift = (sats: Satellite[], metres: number, az: number): number[] =>
  sats.map((s) => {
    const [e, n] = sightline(s);
    return metres * (e * Math.sin(az * RAD) + n * Math.cos(az * RAD));
  });

const apply = (matrix: number[][], v: ArrayLike<number>): number[] =>
  matrix.map((r) => r.reduce((sum, a, j) => sum + a * v[j], 0));

const norm = (v: number[]): number => Math.sqrt(v.reduce((sum, a) => sum + a * a, 0));

// Numerical Recipes erfcc: relative error below 1.2e-7 everywhere, so small tails stay usable.
function erfc(x: number): number {
  const z = Math.abs(x);
  const t = 1 / (1 + 0.5 * z);
  const series = -1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 +
    t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))));
  const v = t * Math.exp(-z * z + series);
  return x >= 0 ? v : 2 - v;
}

const phi = (z: number): number => 0.5 * erfc(-z / Math.SQRT2);
const density = (z: number): number => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);

// Upper tail of the central chi-square, by the two-step recursion in the degrees of freedom.
export function chiTail(x: number, dof: number): number {
  if (dof === 0) return 0;
  if (x <= 0) return 1;
  const half = x / 2;
  const odd = dof % 2;
  let tail = odd ? erfc(Math.sqrt(half)) : Math.exp(-half);
  let term = odd ? Math.sqrt(half) * Math.exp(-half) / (Math.sqrt(Math.PI) / 2) : half * Math.exp(-half);
  for (let k = odd ? 1 : 2; k < dof; k += 2) {
    tail += term;
    term *= half / (k / 2 + 1);
  }
  return tail;
}

// Alarm threshold for the residual norm, in units of sigma.
export function threshold(dof: number, falseAlarm: number): number {
  let [lo, hi] = [0, 20];
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (chiTail(mid * mid, dof) > falseAlarm) lo = mid;
    else hi = mid;
  }
  return hi;
}

// Integrates f over the part of [-radius, radius] near the mean. The sine substitution
// removes the square-root edge of the ball, so Simpson's rule converges quickly.
function acrossBall(radius: number, mean: number, sigma: number, f: (x: number, half: number) => number): number {
  const from = Math.max(-radius, mean - 8 * sigma);
  const to = Math.min(radius, mean + 8 * sigma);
  if (from >= to) return 0;
  const a = Math.asin(from / radius);
  const h = (Math.asin(to / radius) - a) / 64;
  let sum = 0;
  for (let i = 0; i <= 64; i++) {
    const half = radius * Math.cos(a + i * h);
    sum += (i === 0 || i === 64 ? 1 : i % 2 ? 4 : 2) * f(radius * Math.sin(a + i * h), half) * half;
  }
  return (sum * h) / 3;
}

// Chance that the residual norm stays under the limit when a fault moves its mean by `offset` sigmas.
export function quiet(limit: number, offset: number, dof: number): number {
  return acrossBall(limit, offset, 1, (z, half) => density(z - offset) * (1 - chiTail(half * half, dof - 1)));
}

// Integrates along the short axis of the error ellipse, where the integrand stays smooth even for thin ellipses.
function within(radius: number, mean: [number, number], q: number[][], sigma: number): number {
  const angle = Math.atan2(2 * q[0][1], q[0][0] - q[1][1]) / 2;
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const middle = (q[0][0] + q[1][1]) / 2;
  const spread = Math.hypot((q[0][0] - q[1][1]) / 2, q[0][1]);
  const sx = sigma * Math.sqrt(Math.max(1e-12, middle - spread));
  const sy = sigma * Math.sqrt(middle + spread);
  const mx = c * mean[1] - s * mean[0];
  const my = c * mean[0] + s * mean[1];
  return acrossBall(radius, mx, sx, (x, half) =>
    (density((x - mx) / sx) / sx) * (phi((half - my) / sy) - phi((-half - my) / sy)));
}

// The residuals and the position error are independent under Gaussian noise, so the two chances multiply.
export function risk(m: Monitor, bias: number[], sigma: number, limit: number, alert: number): Risk {
  const pass = m.dof ? quiet(limit, norm(apply(m.residual, bias)) / sigma, m.dof) : 1;
  const [e, n] = apply(m.gain, bias);
  return { alarm: 1 - pass, silent: pass * (1 - within(alert, [e, n], m.q, sigma)) };
}

export function simulate(m: Monitor, bias: number[], noise: Float64Array[], sigma: number): Trials {
  const count = noise[0].length;
  const out: Trials = { stat: new Float64Array(count), error: new Float64Array(count), suspect: new Int32Array(count) };
  const scale = m.residual.map((r, i) => (r[i] > BLIND ? 1 / Math.sqrt(r[i]) : 0));
  for (let t = 0; t < count; t++) {
    const errors = bias.map((b, i) => b + sigma * noise[i][t]);
    const residuals = apply(m.residual, errors);
    const [e, n] = apply(m.gain, errors);
    out.stat[t] = norm(residuals);
    out.error[t] = Math.hypot(e, n);
    // With one spare satellite all normalized residuals are equal, so nobody can be blamed.
    if (m.dof < 2) continue;
    let worst = 0;
    residuals.forEach((r, i) => {
      if (Math.abs(r) * scale[i] > Math.abs(residuals[worst]) * scale[worst]) worst = i;
    });
    out.suspect[t] = m.sats[worst].id;
  }
  return out;
}

// Smallest fault on each satellite that is missed only once in a thousand, and how far it moves the position.
export function weaknesses(m: Monitor, sigma: number, limit: number): Weakness[] {
  if (!m.dof) return m.sats.map(() => ({ smallest: Infinity, shift: Infinity }));
  let [lo, hi] = [0, 40];
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (quiet(limit, mid, m.dof) > MISS) lo = mid;
    else hi = mid;
  }
  return m.sats.map((_, i) => {
    const seen = m.residual[i][i];
    if (seen < BLIND) return { smallest: Infinity, shift: Infinity };
    const smallest = (hi * sigma) / Math.sqrt(seen);
    return { smallest, shift: smallest * Math.hypot(m.gain[0][i], m.gain[1][i]) };
  });
}
