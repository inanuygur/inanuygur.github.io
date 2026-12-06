import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { load } from 'js-yaml';
import type { Locale } from '../i18n/ui';

export type Localized<T = string> = T | { en: T; tr: T };

export interface CV {
  name: string;
  photo: string;
  contact: { email: string; linkedin: string; github: string };
  summary: Localized;
  education: {
    school: Localized;
    location: Localized;
    start: number | string;
    end: Localized<string | number>;
    degree: Localized;
    details?: Localized<string[]>;
    coursework?: string[];
  }[];
  experience: {
    company: string;
    location: Localized;
    start: Localized;
    end?: Localized;
    title: Localized;
    bullets: Localized<string[]>;
  }[];
  skills: { group: Localized; items: Localized[] }[];
  languages: { name: Localized; level: Localized }[];
  certifications: unknown[];
}

let cached: CV | undefined;

export function loadCV(): CV {
  cached ??= load(
    readFileSync(resolve(process.cwd(), 'src/data/cv.yaml'), 'utf8'),
  ) as CV;
  return cached;
}

export function pick<T>(value: Localized<T>, locale: Locale): T {
  if (value !== null && typeof value === 'object' && !Array.isArray(value) && 'en' in value) {
    return (value as { en: T; tr: T })[locale];
  }
  return value as T;
}
