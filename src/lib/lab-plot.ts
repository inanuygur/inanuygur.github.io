export interface Row { key: string; name: string; value: string }
export interface PlotSpec {
  height: number;
  x: [number, number];
  y: [number, number];
  xTicks: number[];
  yTicks: number[];
  log?: boolean;
  count: number;
  xAt: (i: number) => number;
  title: (i: number) => string;
  rows: (i: number) => Row[];
  body: (X: (v: number) => number, Y: (v: number) => number, box: { l: number; r: number; t: number; b: number }) => string;
  pick?: (i: number) => void;
}

export function formatters(locale: string) {
  return {
    num: (v: number, digits = 1) =>
      v.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }),
    compact: (v: number) => v.toLocaleString(locale, { maximumSignificantDigits: 2 }),
  };
}

export function ticks(lo: number, hi: number, target: number): number[] {
  const raw = (hi - lo) / target;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
  const out: number[] = [];
  for (let i = Math.ceil(lo / step); i * step <= hi + 1e-9; i++) out.push(i * step || 0);
  return out;
}

export const path = (points: [number, number][]) =>
  points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');

export function svgIn(host: HTMLElement, label: string, role: string): SVGSVGElement {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  el.setAttribute('role', role);
  el.setAttribute('aria-label', label);
  host.append(el);
  return el;
}

let clipCount = 0;

export class Plot {
  svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  tip = document.createElement('div');
  cross = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  clip = `klab-clip-${clipCount++}`;
  index = 0;
  spec?: PlotSpec;
  X = (v: number) => v;
  onHover?: (i: number | null) => void;

  constructor(public host: HTMLElement, label: string, private compact: (v: number) => string) {
    this.svg.setAttribute('role', 'img');
    this.svg.setAttribute('aria-label', label);
    this.svg.setAttribute('tabindex', '0');
    this.cross.setAttribute('class', 'k-cross');
    this.tip.className = 'klab-tip';
    this.tip.hidden = true;
    this.tip.setAttribute('aria-live', 'polite');
    host.append(this.svg, this.tip);
    this.svg.addEventListener('pointermove', (e) => this.hover(this.nearest(e)));
    this.svg.addEventListener('pointerleave', () => this.hover(null));
    this.svg.addEventListener('blur', () => this.hover(null));
    this.svg.addEventListener('click', (e) => this.spec?.pick?.(this.nearest(e)));
    this.svg.addEventListener('keydown', (e) => {
      const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!step || !this.spec) return;
      e.preventDefault();
      this.hover(Math.min(this.spec.count - 1, Math.max(0, this.index + step)));
    });
  }

  nearest(e: MouseEvent): number {
    const spec = this.spec!;
    const px = e.clientX - this.svg.getBoundingClientRect().left;
    let best = 0;
    for (let i = 1; i < spec.count; i++) {
      if (Math.abs(this.X(spec.xAt(i)) - px) < Math.abs(this.X(spec.xAt(best)) - px)) best = i;
    }
    return best;
  }

  draw(spec: PlotSpec) {
    this.spec = spec;
    const w = this.host.clientWidth;
    const h = spec.height;
    const box = { l: spec.yTicks.length ? 40 : 8, r: w - 14, t: 8, b: h - 24 };
    const fx = spec.log ? Math.log10 : (v: number) => v;
    const [x0, x1] = spec.x.map(fx);
    const [y0, y1] = spec.y;
    this.X = (v) => box.l + ((fx(v) - x0) / (x1 - x0)) * (box.r - box.l);
    const Y = (v: number) => box.b - ((v - y0) / (y1 - y0)) * (box.b - box.t);
    const grid = spec.yTicks.map((v) =>
      `<line class="k-grid" x1="${box.l}" x2="${box.r}" y1="${Y(v)}" y2="${Y(v)}"/>` +
      `<text class="k-tick" x="${box.l - 6}" y="${Y(v) + 4}" text-anchor="end">${this.compact(v)}</text>`).join('');
    const xAxis = spec.xTicks.map((v) =>
      `<text class="k-tick" x="${this.X(v)}" y="${h - 6}" text-anchor="middle">${this.compact(v)}</text>`).join('');
    this.svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    this.svg.setAttribute('height', String(h));
    this.svg.innerHTML =
      `<clipPath id="${this.clip}"><rect x="${box.l}" y="${box.t}" width="${box.r - box.l}" height="${box.b - box.t}"/></clipPath>` +
      `${grid}<line class="k-axis" x1="${box.l}" x2="${box.r}" y1="${box.b}" y2="${box.b}"/>${xAxis}` +
      `<g clip-path="url(#${this.clip})">${spec.body(this.X, Y, box)}</g>`;
    this.cross.setAttribute('y1', String(box.t));
    this.cross.setAttribute('y2', String(box.b));
    this.svg.append(this.cross);
    this.mark(null);
  }

  mark(i: number | null) {
    this.cross.style.display = i === null ? 'none' : '';
    if (i === null) return;
    const x = String(this.X(this.spec!.xAt(i)));
    this.cross.setAttribute('x1', x);
    this.cross.setAttribute('x2', x);
  }

  hover(i: number | null) {
    this.mark(i);
    this.onHover?.(i);
    this.tip.hidden = i === null;
    if (i === null) return;
    this.index = i;
    const spec = this.spec!;
    const head = document.createElement('p');
    head.textContent = spec.title(i);
    const rows = spec.rows(i).map((row) => {
      const line = document.createElement('p');
      const key = document.createElement('i');
      key.className = row.key;
      const value = document.createElement('strong');
      value.textContent = row.value;
      line.append(key, value, ` ${row.name}`);
      return line;
    });
    this.tip.replaceChildren(head, ...rows);
    const x = this.X(spec.xAt(i));
    const w = this.host.clientWidth;
    const tipW = this.tip.offsetWidth;
    const left = x + 12 + tipW > w ? x - 12 - tipW : x + 12;
    this.tip.style.left = `${Math.min(w - tipW, Math.max(0, left))}px`;
  }
}
