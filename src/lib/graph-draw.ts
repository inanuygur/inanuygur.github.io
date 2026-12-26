import type { Graph, Id, Layout } from './coloring';

export interface NodeLook {
  /** Text inside the circle, such as a color number. */
  label?: string;
  /** Text outside the circle, placed away from the drawing's center. */
  name?: string;
  /** 1 to 4 fills the node with that color slot; none leaves it empty. */
  color?: number;
  cls?: string;
  /** Extra attributes, such as `tabindex="0" aria-label="..."`. */
  attrs?: string;
}

export interface DrawOptions {
  width: number;
  height: number;
  pad?: number;
  r?: number;
  node?: (id: Id) => NodeLook;
  /** Extra classes for an edge, such as `g-e2` for a colored edge or `g-hot`. */
  edge?: (a: Id, b: Id) => string;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** SVG markup (no <svg> wrapper) for a graph; style lives in lab.css under `.graph-lab`. */
export function drawGraph(g: Graph, layout: Layout, o: DrawOptions): string {
  const { width, height, pad = 30, r = 15 } = o;
  const at = (id: Id): [number, number] => {
    const [x, y] = layout[id];
    return [pad + x * (width - 2 * pad), pad + y * (height - 2 * pad)];
  };
  const edges = g.edges.map(([a, b]) => {
    const [[x1, y1], [x2, y2]] = [at(a), at(b)];
    const cls = o.edge?.(a, b) ?? '';
    return `<line class="g-edge ${cls}" data-edge="${esc(a)}-${esc(b)}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
  }).join('');
  const spokes = new Map<Id, number[]>(g.nodes.map((v) => [v, []]));
  for (const [a, b] of g.edges) {
    const [[x1, y1], [x2, y2]] = [at(a), at(b)];
    spokes.get(a)!.push(Math.atan2(y2 - y1, x2 - x1));
    spokes.get(b)!.push(Math.atan2(y1 - y2, x1 - x2));
  }
  // The name goes where it is farthest from the node's own edges, leaning outward on ties.
  const nameAngle = (id: Id) => {
    const out = Math.atan2(layout[id][1] - 0.5, layout[id][0] - 0.5);
    let best = out;
    let bestScore = -Infinity;
    for (let k = 0; k < 16; k++) {
      const t = (k * Math.PI) / 8;
      const gap = Math.min(Math.PI, ...spokes.get(id)!.map((s) => Math.abs(Math.atan2(Math.sin(t - s), Math.cos(t - s)))));
      const score = gap + 0.25 * Math.cos(t - out);
      if (score > bestScore + 1e-9) { best = t; bestScore = score; }
    }
    return best;
  };
  const nodes = g.nodes.map((id) => {
    const look = o.node?.(id) ?? {};
    const [x, y] = at(id);
    let name = '';
    if (look.name) {
      const t = nameAngle(id);
      const off = r + 10;
      name = `<text class="g-name" x="${(Math.cos(t) * off).toFixed(1)}" y="${(Math.sin(t) * off).toFixed(1)}" dy="0.35em">${esc(look.name)}</text>`;
    }
    const fill = look.color ? ` g-c${look.color}` : '';
    return `<g class="g-node${fill} ${look.cls ?? ''}" data-id="${esc(id)}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" ${look.attrs ?? ''}>` +
      `<circle class="g-hit" r="${r + 7}"/><circle class="g-body" r="${r}"/>` +
      (look.label ? `<text class="g-label" dy="0.35em">${esc(look.label)}</text>` : '') +
      `${name}</g>`;
  }).join('');
  return `<g class="g-edges">${edges}</g><g class="g-nodes">${nodes}</g>`;
}
