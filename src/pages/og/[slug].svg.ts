import { allPosts } from '../../lib/posts';
import { SITE } from '../../data/site';

// 每篇文章一张 OG 标题图（借鉴 AstroPaper 动态 OG）：构建时生成 SVG，零额外依赖
export async function getStaticPaths() {
  const posts = await allPosts();
  return posts.map((p) => ({ params: { slug: p.id }, props: { post: p } }));
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

function wrap(text: string, per = 16): string[] {
  const lines: string[] = [];
  let cur = '';
  for (const ch of text) {
    cur += ch;
    if (cur.length >= per) { lines.push(cur); cur = ''; }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 3);
}

export async function GET({ props }: any) {
  const p = props.post;
  const lines = wrap(p.data.title);
  const titleSvg = lines
    .map((l, i) => `<text x="80" y="${300 + i * 78}" font-size="62" font-weight="900" fill="#ffffff" font-family="'Noto Serif SC','Songti SC',serif">${esc(l)}</text>`)
    .join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#123a2a"/><stop offset=".55" stop-color="#1f7a4d"/><stop offset="1" stop-color="#d4a94e"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#g)"/>
  <circle cx="1040" cy="110" r="190" fill="rgba(255,255,255,.10)"/>
  <circle cx="1120" cy="520" r="260" fill="rgba(255,255,255,.08)"/>
  <text x="80" y="120" font-size="34" letter-spacing="8" fill="rgba(255,255,255,.85)" font-family="'Noto Sans SC',sans-serif">✦ ${esc(SITE.name)}</text>
  <text x="80" y="185" font-size="30" fill="rgba(255,255,255,.9)" font-family="'Noto Sans SC',sans-serif">${esc(p.data.category)}${p.data.spell ? ` · ${esc(p.data.spell)}` : ''}</text>
  ${titleSvg}
  <text x="80" y="565" font-size="30" fill="rgba(255,255,255,.85)" font-family="'Noto Serif SC',serif">${esc(SITE.tagline)}</text>
</svg>`;
  return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml' } });
}
