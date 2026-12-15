import rss from '@astrojs/rss';
import { allPosts } from '../lib/posts';

export async function GET(context: any) {
  const posts = await allPosts();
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
