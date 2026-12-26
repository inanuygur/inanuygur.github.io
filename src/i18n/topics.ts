import type { Locale } from './ui';

export const topics = {
  navigation: { en: 'Navigation', tr: 'Navigasyon' },
  'graph-theory': { en: 'Graph theory', tr: 'Graf teorisi' },
  'social-choice': { en: 'Social choice', tr: 'Sosyal seçim' },
} as const satisfies Record<string, Record<Locale, string>>;

export type Topic = keyof typeof topics;
export const topicKeys = Object.keys(topics) as [Topic, ...Topic[]];
