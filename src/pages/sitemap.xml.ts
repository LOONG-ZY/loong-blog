import { allPosts, taxonomy } from '../lib/posts';

export async function GET(context: any) {
  const site = String(context.site).replace(/\/$/, '');
  const base = `${site}/loong-blog`;
  const posts = await allPosts();
  const { cats, tags } = taxonomy(posts);
  const urls = [
    '/', '/archive/', '/categories/', '/tags/', '/music/', '/gallery/',
    '/projects/', '/tools/', '/friends/', '/about/', '/notes/', '/shelf/', '/guestbook/', '/subscribe/', '/film/',
    ...posts.map((p) => `/posts/${p.id}/`),
    ...cats.map(([c]) => `/categories/${encodeURIComponent(c)}/`),
    ...tags.map(([t]) => `/tags/${encodeURIComponent(t)}/`),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls.map((u) => `  <url><loc>${base}${u}</loc></url>`).join('\n') +
    `\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml' } });
}
