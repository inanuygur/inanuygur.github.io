import type { Locale } from './ui';

const list = (items: (string | number)[], and: string) =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} ${and} ${items.at(-1)}`;

const tr = {
  label: 'Etkileşimli graf boyama',
  modeLabel: 'Boyama sırası',
  modes: { dfs: 'DFS sırası', bfs: 'BFS sırası', dsatur: 'DSatur' },
  manual: 'Rengi ben seçeyim',
  stepsLabel: 'Adımlar',
  next: 'Sonraki adım',
  end: 'Sonuna kadar',
  reset: 'Baştan',
  choicesLabel: 'Serbest renkler',
  choice: (c: number) => `Renk ${c}`,
  choiceNew: (c: number) => `Renk ${c} (yeni)`,
  used: 'Kullanılan renk',
  usedNote: (n: number) => `en az ${n} gerekir`,
  step: 'Adım',
  order: 'Sıra',
  none: 'yok',
  tableLabel: 'Boyama adımları',
  columns: ['Düğüm', 'Boyalı komşular', 'Serbest', 'Verilen', 'Toplam'],
  nextNode: (v: string) => `Sırada ${v}.`,
  noNeighbors: (c: number) => `Boyalı komşusu yok, ilk serbest renk ${c}.`,
  neighbors: (seen: number[], c: number) => `Komşularında ${list(seen, 've')} var, ilk serbest renk ${c}.`,
  pick: (seen: number[]) => `Komşularında ${list(seen, 've')} var. Bir renk seç.`,
  tooMany: (used: number, best: number) => `Bitti. ${used} renk kullanıldı. Boyama geçerli ama ${best} renk yeterdi.`,
  hint: '"Rengi ben seçeyim"i aç ve önceki adımlarda farklı bir renk dene.',
  minimum: (n: number) => `Bitti. ${n} renk kullanıldı. Bu graf için en azı bu.`,
  graphLabel: (colored: string, next: string | null) =>
    `5 düğümlü graf. ${colored ? `Boyananlar: ${colored}.` : 'Henüz boyanan düğüm yok.'} ${next ? `Sırada ${next}.` : 'Boyama bitti.'}`,
  noscript: 'Bu bölüm JavaScript gerektiriyor.',
};

const en: typeof tr = {
  label: 'Interactive graph coloring',
  modeLabel: 'Coloring order',
  modes: { dfs: 'DFS order', bfs: 'BFS order', dsatur: 'DSatur' },
  manual: 'Let me pick the color',
  stepsLabel: 'Steps',
  next: 'Next step',
  end: 'Run to the end',
  reset: 'Start over',
  choicesLabel: 'Free colors',
  choice: (c) => `Color ${c}`,
  choiceNew: (c) => `Color ${c} (new)`,
  used: 'Colors used',
  usedNote: (n) => `at least ${n} needed`,
  step: 'Step',
  order: 'Order',
  none: 'none',
  tableLabel: 'Coloring steps',
  columns: ['Node', 'Colored neighbors', 'Free', 'Given', 'Total'],
  nextNode: (v) => `Next is ${v}.`,
  noNeighbors: (c) => `It has no colored neighbor, the first free color is ${c}.`,
  neighbors: (seen, c) => `Its neighbors use ${list(seen, 'and')}, the first free color is ${c}.`,
  pick: (seen) => `Its neighbors use ${list(seen, 'and')}. Pick a color.`,
  tooMany: (used, best) => `Done. It used ${used} colors. The coloring is valid, but ${best} would have been enough.`,
  hint: 'Turn on "Let me pick the color" and try a different color in an earlier step.',
  minimum: (n) => `Done. It used ${n} colors. This graph cannot do with fewer.`,
  graphLabel: (colored, next) =>
    `Graph with 5 nodes. ${colored ? `Colored: ${colored}.` : 'No node is colored yet.'} ${next ? `Next is ${next}.` : 'Coloring is done.'}`,
  noscript: 'This section needs JavaScript.',
};

export const coloringText: Record<Locale, typeof tr> = { en, tr };
