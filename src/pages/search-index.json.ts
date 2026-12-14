import { getCollection } from 'astro:content';

export async function GET() {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const posts = await getCollection('posts');
  const data = posts.map(p => ({
    title: p.data.title,
    description: p.data.description,
    category: p.data.category,
    tags: p.data.tags,
    url: `${base}/posts/${p.id}/`,
  }));
  return new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json' } });
}
