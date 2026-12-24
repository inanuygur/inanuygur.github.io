import rss from '@astrojs/rss';
import { getPosts, postSlug } from './content';
import { t, localizePath, type Locale } from '../i18n/ui';

export async function buildFeed(locale: Locale, site: URL) {
  const posts = await getPosts(locale);
  return rss({
    title: t(locale, 'site.title'),
    description: t(locale, 'site.description'),
    site,
    items: posts.map((p) => ({
      title: p.data.title,
      pubDate: p.data.date,
      description: p.data.description,
      link: localizePath(locale, `/blog/${postSlug(p)}/`),
    })),
  });
}
