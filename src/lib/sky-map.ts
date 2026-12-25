import { fromSky, toSky, type Satellite } from './dop';
import { svgIn } from './lab-plot';

const NS = 'http://www.w3.org/2000/svg';

export type SkyPoint = (az: number, el: number) => [x: number, y: number];

export interface SkyText { skyLabel: string; compass: string[]; satelliteKeys: string }

export interface SkyActions {
  sats: () => Satellite[];
  tap: (id: number) => void;
  changed: () => void;
}

export interface SkyView {
  status: (s: Satellite) => string;
  pressed: (s: Satellite) => boolean;
  describe: (s: Satellite) => string;
  badge?: (s: Satellite) => string;
  behind?: (at: SkyPoint, centre: number, radius: number) => string;
}

/** Sky plot with satellites that can be dragged, tapped and moved with the arrow keys. */
export class SkyMap {
  active: number | null = null;
  private svg: SVGSVGElement;
  private back = document.createElementNS(NS, 'g');
  private front = document.createElementNS(NS, 'g');
  private nodes = new Map<number, SVGGElement>();
  private scale = 1;

  constructor(private host: HTMLElement, private text: SkyText, private on: SkyActions) {
    this.svg = svgIn(host, text.skyLabel, 'group');
    this.svg.append(this.back, this.front);
  }

  draw(view: SkyView) {
    const sats = this.on.sats();
    const w = this.host.clientWidth;
    const c = w / 2;
    const R = c - 18;
    this.scale = R / 90;
    const at: SkyPoint = (az, el) => {
      const [x, y] = toSky({ az, el });
      return [c + x * this.scale, c - y * this.scale];
    };
    this.svg.setAttribute('viewBox', `0 0 ${w} ${w}`);
    this.svg.setAttribute('height', String(w));
    this.back.innerHTML =
      [0, 30, 60].map((el) => `<circle class="${el ? 'k-grid' : 'k-axis'}" cx="${c}" cy="${c}" r="${(90 - el) * this.scale}" fill="none"/>`).join('') +
      `<path class="k-grid" d="M${c - R} ${c}H${c + R}M${c} ${c - R}V${c + R}"/>${view.behind?.(at, c, R) ?? ''}` +
      [30, 60].map((el) => {
        const [x, y] = at(128, el);
        return `<text class="k-tick d-halo" x="${x}" y="${y + 4}" text-anchor="middle">${el}°</text>`;
      }).join('') +
      this.text.compass.map((name, i) => {
        const a = (i * Math.PI) / 2;
        return `<text class="k-tick" x="${c + (R + 9) * Math.sin(a)}" y="${c - (R + 9) * Math.cos(a) + 4}" text-anchor="middle">${name}</text>`;
      }).join('');

    for (const [id, node] of this.nodes) {
      if (sats.some((s) => s.id === id)) continue;
      node.remove();
      this.nodes.delete(id);
    }
    for (const s of sats) {
      const node = this.nodes.get(s.id) ?? this.createNode(s.id);
      const [x, y] = at(s.az, s.el);
      node.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      node.dataset.status = view.status(s);
      node.setAttribute('aria-pressed', String(view.pressed(s)));
      node.setAttribute('aria-label', `${view.describe(s)}. ${this.text.satelliteKeys}`);
      if (view.badge) node.querySelector('.d-badge')!.textContent = view.badge(s);
    }
  }

  private createNode(id: number): SVGGElement {
    const node = document.createElementNS(NS, 'g');
    node.setAttribute('class', 'd-sat');
    node.setAttribute('role', 'button');
    node.setAttribute('tabindex', '0');
    node.innerHTML =
      `<circle class="d-hit" r="20"/><circle class="d-mark" r="14.5"/><circle class="d-body" r="10"/><path class="d-cross" d="M-7 7L7-7"/>` +
      `<text y="4" text-anchor="middle">${id}</text><text class="d-badge" y="28" text-anchor="middle"></text>`;
    const sat = () => this.on.sats().find((s) => s.id === id)!;
    const show = (on: boolean) => {
      this.active = on ? id : null;
      this.on.changed();
    };
    const move = (x: number, y: number) => {
      Object.assign(sat(), fromSky(x, y));
      this.on.changed();
    };
    let start: { x: number; y: number } | null = null;
    let moved = false;
    node.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      // Moving the node in the DOM drops the capture, so it has to come first.
      this.front.append(node);
      node.setPointerCapture(e.pointerId);
      start = { x: e.clientX, y: e.clientY };
      moved = false;
      show(true);
    });
    node.addEventListener('pointermove', (e) => {
      if (!start) return;
      if (!moved && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 5) return;
      moved = true;
      const box = this.svg.getBoundingClientRect();
      move((e.clientX - box.left - box.width / 2) / this.scale, (box.top + box.height / 2 - e.clientY) / this.scale);
    });
    node.addEventListener('pointerup', () => {
      if (start && !moved) this.on.tap(id);
      start = null;
    });
    node.addEventListener('pointercancel', () => { start = null; });
    node.addEventListener('pointerenter', () => show(true));
    node.addEventListener('pointerleave', () => { if (!start) show(false); });
    node.addEventListener('focus', () => show(true));
    node.addEventListener('blur', () => show(false));
    node.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
    node.addEventListener('keydown', (e) => {
      const step = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, 3], ArrowDown: [0, -3] }[e.key];
      if (step) {
        const [x, y] = toSky(sat());
        move(x + step[0], y + step[1]);
      } else if (e.key === 'Enter' || e.key === ' ') {
        this.on.tap(id);
      } else {
        return;
      }
      e.preventDefault();
    });
    this.front.append(node);
    this.nodes.set(id, node);
    return node;
  }
}
