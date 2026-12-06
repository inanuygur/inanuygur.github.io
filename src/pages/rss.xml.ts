import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getPosts } from '../lib/content';
import { t } from '../i18n/ui';

export async function GET(context: APIContext) {
  const posts = await getPosts('en');
  return rss({
    title: t('en', 'site.title'),
    description: t('en', 'site.description'),
    site: context.site!,
    items: posts.map((p) => ({
      title: p.data.title,
      pubDate: p.data.date,
      description: p.data.description,
      link: `/blog/${p.id}/`,
    })),
  });
}
