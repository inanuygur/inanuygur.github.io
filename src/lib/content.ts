import { getCollection } from 'astro:content';
import type { Locale } from '../i18n/ui';

export async function getPosts(locale: Locale) {
  const posts = await getCollection('posts', (p) => !p.data.draft && p.data.lang === locale);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export async function getProjects(locale: Locale) {
  const projects = await getCollection('projects', (p) => p.data.lang === locale);
  return projects.sort((a, b) => b.data.year - a.data.year);
}
