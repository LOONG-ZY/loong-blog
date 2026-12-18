import rss from '@astrojs/rss';
import { allPosts } from '../lib/posts';
import { SITE } from '../data/site';

export async function GET(context: any) {
  const posts = await allPosts();
  return rss({
    title: SITE.name,
    description: SITE.tagline + '。',
    site: context.site,
    stylesheet: 'rss.xsl',
    items: posts.map(p => ({
      title: p.data.title,
      description: p.data.description,
      pubDate: p.data.date,
      link: `/loong-blog/posts/${p.id}/`,
      categories: [p.data.category, ...p.data.tags],
    })),
  });
}
