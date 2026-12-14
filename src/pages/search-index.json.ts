import { allPosts, isoDate, url } from '../lib/posts';

export async function GET() {
  const posts = await allPosts();
  const data = posts.map((p) => ({
    title: p.data.title,
    description: p.data.description,
    category: p.data.category,
    tags: p.data.tags,
    date: isoDate(p.data.date),
    url: url(`/posts/${p.id}/`),
    body: (p.body || '').replace(/[#>*`\-|]/g, ' ').replace(/\s+/g, ' ').slice(0, 4000),
  }));
  return new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json' } });
}
