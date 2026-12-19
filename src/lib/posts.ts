import { getCollection, type CollectionEntry } from 'astro:content';
import { PHOTO_WALLS } from '../data/site';

export type Post = CollectionEntry<'posts'>;
export const BASE = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
export const url = (p: string) => `${BASE}${p.startsWith('/') ? p : `/${p}`}`;

// 文章封面全站唯一分配：60 张壁纸池按文章 id 确定性哈希选图，冲突自动顺延，
// 同一篇文章在首页/归档/分类/标签/相关里永远同一张，且任意两篇不重复（文章数≤60 时）。
const COVER_POOL = PHOTO_WALLS.map((w) => w.id);
const coverAssign = new Map<string, string>();
function hashStr(str: string): number { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function assignCovers(posts: Post[]) {
  coverAssign.clear();
  const used = new Set<string>();
  // 先尊重作者手填的 cover，再给其余文章分配
  for (const post of posts) if (post.data.cover) { coverAssign.set(post.id, post.data.cover); used.add(post.data.cover); }
  const rest = posts.filter((post) => !post.data.cover).sort((a, b) => hashStr(a.id) - hashStr(b.id));
  for (const post of rest) {
    let i = hashStr(post.id + post.data.category) % COVER_POOL.length;
    while (used.has(COVER_POOL[i]) && used.size < COVER_POOL.length) i = (i + 1) % COVER_POOL.length;
    coverAssign.set(post.id, COVER_POOL[i]); used.add(COVER_POOL[i]);
  }
}
export function coverOf(post: Post): string {
  return coverAssign.get(post.id) || post.data.cover || COVER_POOL[hashStr(post.id) % COVER_POOL.length];
}
export function coverUrl(post: Post): string {
  const c = coverOf(post);
  return c.startsWith('/') || c.startsWith('http') ? c : url(`/wallpapers/${c}.webp`);
}
/** 卡片/列表用 560px 缩略图，整站背景与相册大图才用原图，省流量也少卡 */
export function coverThumbUrl(post: Post): string {
  const c = coverOf(post);
  return c.startsWith('/') || c.startsWith('http') ? coverUrl(post) : url(`/wallpapers/thumb/${c}.webp`);
}

/** 中文按字、英文按词估算字数与阅读时长 */
export function readingStats(post: Post) {
  const text = (post.body || '').replace(/[#>*`\-|\[\]()]/g, ' ');
  const cjk = (text.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g) || []).length;
  const words = (text.replace(/[\u4e00-\u9fff\u3400-\u4dbf]/g, ' ').match(/[A-Za-z0-9]+/g) || []).length;
  const count = cjk + words;
  return { count, minutes: Math.max(1, Math.round(count / 350)) };
}

export const fmtDate = (d: Date) =>
  `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`;
export const isoDate = (d: Date) => d.toISOString().slice(0, 10);

export async function allPosts(): Promise<Post[]> {
  // 草稿（draft: true）在生产构建中不发布（借鉴 AstroPaper）
  const posts = (await getCollection('posts', ({ data }) => import.meta.env.DEV || !data.draft)).sort(
    (a, b) => b.data.date.valueOf() - a.data.date.valueOf(),
  );
  assignCovers(posts);
  return posts;
}

export function taxonomy(posts: Post[]) {
  const cats = new Map<string, number>();
  const tags = new Map<string, number>();
  for (const p of posts) {
    cats.set(p.data.category, (cats.get(p.data.category) || 0) + 1);
    for (const t of p.data.tags) tags.set(t, (tags.get(t) || 0) + 1);
  }
  return {
    cats: [...cats.entries()].sort((a, b) => b[1] - a[1]),
    tags: [...tags.entries()].sort((a, b) => b[1] - a[1]),
  };
}

export function related(post: Post, posts: Post[], n = 3): Post[] {
  return posts
    .filter((p) => p.id !== post.id)
    .map((p) => ({
      p,
      score:
        (p.data.category === post.data.category ? 2 : 0) +
        p.data.tags.filter((t) => post.data.tags.includes(t)).length,
    }))
    .sort((a, b) => b.score - a.score || b.p.data.date.valueOf() - a.p.data.date.valueOf())
    .slice(0, n)
    .map((x) => x.p);
}
