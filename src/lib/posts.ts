import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'posts'>;
export const BASE = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
export const url = (p: string) => `${BASE}${p.startsWith('/') ? p : `/${p}`}`;

const COVERS: Record<string, string> = {
  '日常随笔': 'pink-clouds',
  'AI 探索': 'galaxy-dream',
  '音乐': 'anime-glow-sea',
  '工具箱': 'galaxy-dream',
  '建站笔记': 'anime-sky-girl',
};

export function coverOf(post: Post): string {
  return post.data.cover || COVERS[post.data.category] || 'pink-clouds';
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
  return (await getCollection('posts', ({ data }) => import.meta.env.DEV || !data.draft)).sort(
    (a, b) => b.data.date.valueOf() - a.data.date.valueOf(),
  );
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
