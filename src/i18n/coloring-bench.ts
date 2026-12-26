import type { Locale } from './ui';

const tr = {
  numberLocale: 'tr-TR',
  label: 'G ve H üzerinde çözüm süreleri',
  legend: 'Gösterim',
  unit: 'sn',
  seriesG: "G'de doğrudan",
  seriesH: 'H üzerinden',
  panels: {
    clique: {
      title: 'En büyük klik',
      problem: 'En büyük klik',
      method: "G'de dal-sınır araması, H'de en büyük eşleşme.",
    },
    color: {
      title: 'En az renk (ILP, HiGHS)',
      problem: 'En az renk',
      method: "G'de atama modeli, H'de yıldız ve üçgen örtü modeli.",
    },
  },
  row: (nodes: number, density?: number): string[] =>
    density === undefined ? [`${nodes} düğüm`] : [`${nodes} düğüm`, `%${density}`],
  limit: '60 sn sınırı',
  timeout: 'bitmedi',
  timeoutFull: "60 sn'de bitmedi",
  skipped: 'denenmedi',
  skippedFull: 'denenmedi',
  tableToggle: 'Tabloyu göster',
  tableLabel: 'Çözüm süreleri tablosu',
  columns: ['Graf', 'Problem', "G'de doğrudan", 'H üzerinden'],
  note: 'Ölçümler bir Python prototipinden, 60 saniye sınırıyla. Denenmeyen durumlarda G modeli kurulamayacak kadar büyüktü.',
};

const en: typeof tr = {
  numberLocale: 'en-US',
  label: 'Solve times on G and on H',
  legend: 'Legend',
  unit: 's',
  seriesG: 'Directly on G',
  seriesH: 'Via H',
  panels: {
    clique: {
      title: 'Maximum clique',
      problem: 'Maximum clique',
      method: 'Branch and bound in G, maximum matching in H.',
    },
    color: {
      title: 'Fewest colors (ILP, HiGHS)',
      problem: 'Fewest colors',
      method: 'Assignment model on G, star and triangle cover model on H.',
    },
  },
  row: (nodes, density) =>
    density === undefined ? [`${nodes} nodes`] : [`${nodes} nodes`, `${density}%`],
  limit: '60 s limit',
  timeout: 'unfinished',
  timeoutFull: 'not finished in 60 s',
  skipped: 'not tried',
  skippedFull: 'not tried',
  tableToggle: 'Show the table',
  tableLabel: 'Table of solve times',
  columns: ['Graph', 'Problem', 'Directly on G', 'Via H'],
  note: 'Measured with a Python prototype, with a 60 second limit. Where it was not tried, the G model was too large to build.',
};

export const benchText: Record<Locale, typeof tr> = { en, tr };
