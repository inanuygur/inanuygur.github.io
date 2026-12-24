import { getCollection, type CollectionEntry } from 'astro:content';
import type { Locale } from '../i18n/ui';

export async function getPosts(locale: Locale) {
  const posts = await getCollection('posts', (p) => (import.meta.env.DEV || !p.data.draft) && p.data.lang === locale);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

/** Translations share a file name under posts/en and posts/tr, so they also share a URL slug. */
export const postSlug = (post: CollectionEntry<'posts'>) => post.id.replace(/^(en|tr)\//, '');

export async function getProjects(locale: Locale) {
  const projects = await getCollection('projects', (p) => p.data.lang === locale);
  return projects.sort((a, b) => b.data.year - a.data.year);
}
