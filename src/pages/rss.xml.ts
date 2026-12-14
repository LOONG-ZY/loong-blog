import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';

export async function GET(context: any) {
  const posts = (await getCollection('posts')).sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
  return rss({
    title: 'LOONG 的小站',
    description: '慢慢收集，认真生活。',
    site: context.site,
    items: posts.map(p => ({
      title: p.data.title,
      description: p.data.description,
      pubDate: p.data.date,
      link: `/loong-blog/posts/${p.id}/`,
      categories: [p.data.category, ...p.data.tags],
    })),
  });
}
