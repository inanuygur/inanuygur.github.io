export type Motion = 'random' | 'constant' | 'sine' | 'stopgo';
export type Noise = 'gauss' | 'uniform' | 'laplace' | 'outlier' | 'bias';

export interface World {
  motion: Motion;
  noise: Noise;
  sigmaZ: number;
  outage: number;
}

export interface Tuning {
  sigmaA: number;
  sigmaR: number;
  sigma0: number;
}

export interface Track {
  truth: Float64Array;
  z: Float64Array;
}

export interface Gains {
  k1: Float64Array;
  k2: Float64Array;
  s: Float64Array;
  sigma: Float64Array;
}

export interface Metrics {
  rmse: number;
  rawRmse: number;
  nis: number;
  nisLow: number;
  nisHigh: number;
  coverage: number;
  updates: number;
}

export const STEPS = 100;
export const DT = 1;
export const OUTAGE_START = 40;
export const RANDOM_ACCEL = 0.2;
export const INITIAL_OFFSET = 10;

const OUTLIER_RATE = 0.08;
const OUTLIER_SCALE = 6;

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normal(u: () => number): number {
  return Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());
}

/** Draws a measurement error in units of sigmaZ. */
export function sampleNoise(kind: Noise, u: () => number): number {
  switch (kind) {
    case 'gauss': return normal(u);
    case 'uniform': return Math.sqrt(3) * (2 * u() - 1);
    case 'laplace': {
      const magnitude = -Math.SQRT1_2 * Math.log(1 - u());
      return u() < 0.5 ? -magnitude : magnitude;
    }
    case 'outlier': return (u() < OUTLIER_RATE ? OUTLIER_SCALE : 1) * normal(u);
    case 'bias': return 1 + normal(u);
  }
}

export const gaussPdf = (x: number, sigma = 1) =>
  Math.exp(-0.5 * (x / sigma) ** 2) / (sigma * Math.sqrt(2 * Math.PI));

/** Density of the measurement error in units of sigmaZ. */
export function noisePdf(kind: Noise, x: number): number {
  switch (kind) {
    case 'gauss': return gaussPdf(x);
    case 'uniform': return Math.abs(x) <= Math.sqrt(3) ? 1 / (2 * Math.sqrt(3)) : 0;
    case 'laplace': return Math.SQRT1_2 * Math.exp(-Math.SQRT2 * Math.abs(x));
    case 'outlier': return (1 - OUTLIER_RATE) * gaussPdf(x) + OUTLIER_RATE * gaussPdf(x, OUTLIER_SCALE);
    case 'bias': return gaussPdf(x - 1);
  }
}

/** Root mean square of the measurement error in units of sigmaZ. */
export function noiseRms(kind: Noise): number {
  if (kind === 'outlier') return Math.sqrt(1 - OUTLIER_RATE + OUTLIER_RATE * OUTLIER_SCALE ** 2);
  if (kind === 'bias') return Math.SQRT2;
  return 1;
}

const inOutage = (k: number, outage: number) => k * DT > OUTAGE_START && k * DT <= OUTAGE_START + outage;

function accelAt(motion: Motion, k: number, u: () => number): number {
  if (motion === 'random') return RANDOM_ACCEL * normal(u);
  if (motion === 'stopgo') {
    const t = k * DT;
    if (t >= 20 && t < 25) return 0.6;
    if (t >= 60 && t < 65) return -0.6;
  }
  return 0;
}

export function simulate(world: World, seed: number): Track {
  const motionRng = rng(seed * 2 + 1);
  const noiseRng = rng(seed * 2 + 2);
  const truth = new Float64Array(STEPS + 1);
  const z = new Float64Array(STEPS + 1).fill(NaN);
  let p = 0;
  let v = world.motion === 'stopgo' ? 0 : 1;
  for (let k = 1; k <= STEPS; k++) {
    if (world.motion === 'sine') {
      p = 30 * (1 - Math.cos((2 * Math.PI * k * DT) / 50));
    } else {
      const a = accelAt(world.motion, k - 1, motionRng);
      p += v * DT + 0.5 * a * DT * DT;
      v += a * DT;
    }
    truth[k] = p;
    // Drawn even during an outage, so moving the outage slider leaves the other samples unchanged.
    const e = world.sigmaZ * sampleNoise(world.noise, noiseRng);
    if (!inOutage(k, world.outage)) z[k] = p + e;
  }
  return { truth, z };
}

/** The covariance recursion never sees the data, so gains are computed once per tuning. */
export function computeGains(tuning: Tuning, outage: number): Gains {
  const k1 = new Float64Array(STEPS + 1);
  const k2 = new Float64Array(STEPS + 1);
  const s = new Float64Array(STEPS + 1).fill(NaN);
  const sigma = new Float64Array(STEPS + 1);
  const q = tuning.sigmaA ** 2;
  const r = tuning.sigmaR ** 2;
  let p11 = tuning.sigma0 ** 2;
  let p12 = 0;
  let p22 = (tuning.sigma0 / 5) ** 2;
  sigma[0] = Math.sqrt(p11);
  for (let k = 1; k <= STEPS; k++) {
    p11 += 2 * DT * p12 + DT * DT * p22 + (q * DT ** 4) / 4;
    p12 += DT * p22 + (q * DT ** 3) / 2;
    p22 += q * DT * DT;
    if (!inOutage(k, outage)) {
      s[k] = p11 + r;
      k1[k] = p11 / s[k];
      k2[k] = p12 / s[k];
      p22 -= k2[k] * p12;
      p12 *= 1 - k1[k];
      p11 *= 1 - k1[k];
    }
    sigma[k] = Math.sqrt(p11);
  }
  return { k1, k2, s, sigma };
}

/** Returns the position estimate; `innovation` is NaN where there is no measurement. */
export function runFilter(track: Track, gains: Gains): { est: Float64Array; innovation: Float64Array } {
  const est = new Float64Array(STEPS + 1);
  const innovation = new Float64Array(STEPS + 1).fill(NaN);
  let p = track.truth[0] + INITIAL_OFFSET;
  let v = 0;
  est[0] = p;
  for (let k = 1; k <= STEPS; k++) {
    p += v * DT;
    if (!Number.isNaN(track.z[k])) {
      const y = track.z[k] - p;
      innovation[k] = y;
      p += gains.k1[k] * y;
      v += gains.k2[k] * y;
    }
    est[k] = p;
  }
  return { est, innovation };
}

/** Wilson-Hilferty approximation of the 95 % interval for the mean of n chi-square(1) samples. */
export function nisBounds(n: number): [number, number] {
  const c = 2 / (9 * n);
  const at = (zq: number) => Math.max(0, 1 - c + zq * Math.sqrt(c)) ** 3;
  return [at(-1.96), at(1.96)];
}

export function measure(track: Track, gains: Gains, est: Float64Array, innovation: Float64Array): Metrics {
  let sq = 0;
  let rawSq = 0;
  let nis = 0;
  let inside = 0;
  let updates = 0;
  for (let k = 1; k <= STEPS; k++) {
    const e = est[k] - track.truth[k];
    sq += e * e;
    if (Math.abs(e) <= 2 * gains.sigma[k]) inside++;
    if (!Number.isNaN(innovation[k])) {
      rawSq += (track.z[k] - track.truth[k]) ** 2;
      nis += innovation[k] ** 2 / gains.s[k];
      updates++;
    }
  }
  const [nisLow, nisHigh] = nisBounds(updates);
  return {
    rmse: Math.sqrt(sq / STEPS),
    rawRmse: Math.sqrt(rawSq / updates),
    nis: nis / updates,
    nisLow,
    nisHigh,
    coverage: inside / STEPS,
    updates,
  };
}

/** Position RMSE over many simulated runs for each candidate sigmaA. */
export function tuningCurve(
  world: World,
  tuning: Omit<Tuning, 'sigmaA'>,
  candidates: number[],
  runs = 80,
): number[] {
  const tracks = Array.from({ length: runs }, (_, i) => simulate(world, 1000 + i));
  return candidates.map((sigmaA) => {
    const gains = computeGains({ ...tuning, sigmaA }, world.outage);
    let sq = 0;
    for (const track of tracks) {
      const { est } = runFilter(track, gains);
      for (let k = 1; k <= STEPS; k++) sq += (est[k] - track.truth[k]) ** 2;
    }
    return Math.sqrt(sq / (runs * STEPS));
  });
}
