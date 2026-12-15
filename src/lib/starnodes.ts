import { getCollection } from 'astro:content';
import { allPosts, isoDate, url } from './posts';
import type { StarNode } from '../scripts/stars';

/** 星图数据源：首页首屏星图导航使用。
 *  文章=命名星（按分类成星座），短札=小星，全部模块=行星信标。
 *  以后加文章/短札会自动多星，无需改这里。 */
export async function buildStarNodes(): Promise<StarNode[]> {
  const posts = await allPosts();
  const notes = (await getCollection('notes', ({ data }) => import.meta.env.DEV || !data.draft))
    .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());

  const beacons: StarNode[] = [
    { id: 'music', kind: 'beacon', title: '音乐星云', category: '板块', desc: '试听、开放曲库、本地文件与同步歌词，翻页不断播。', href: url('/music/'), glyph: '♪', tags: ['音乐', '歌词'] },
    { id: 'tools', kind: 'beacon', title: '工具箱行星', category: '板块', desc: '印尼语查词、番茄钟、Markdown 预览与一堆小工具。', href: url('/tools/'), glyph: '⚒', tags: ['工具', '查词'] },
    { id: 'ai', kind: 'beacon', title: '小模型 AI 行星', category: '板块', desc: '开源 Qwen 小模型在你的浏览器里本地运行，点开就能聊天，对话不上传。', href: url('/ai/'), glyph: '🤖', tags: ['AI', '小模型', '聊天'] },
    { id: 'gallery', kind: 'beacon', title: '相册星团', category: '板块', desc: '五张主题壁纸原画，点开可以放大，也可以设为整站壁纸。', href: url('/gallery/'), glyph: '▦', tags: ['相册', '壁纸'] },
    { id: 'projects', kind: 'beacon', title: '项目星系', category: '板块', desc: '正在做的东西，含 GitHub 仓库实时卡片。', href: url('/projects/'), glyph: '✦', tags: ['项目', 'GitHub'] },
    { id: 'notes', kind: 'beacon', title: '短札流星雨', category: '板块', desc: '闲言碎语瀑布流，每条短札在星图里都是一颗小星。', href: url('/notes/'), glyph: '✎', tags: ['短札'] },
    { id: 'shelf', kind: 'beacon', title: '追番书单', category: '板块', desc: '在看与想看的番剧和书，可以搜 Bangumi。', href: url('/shelf/'), glyph: '▣', tags: ['番剧', '书单'] },
    { id: 'friends', kind: 'beacon', title: '友链星座', category: '板块', desc: '去朋友们的站点串串门。', href: url('/friends/'), glyph: '♡', tags: ['友链'] },
    { id: 'guestbook', kind: 'beacon', title: '留言信标', category: '板块', desc: '给小站留一封信，信封墙在这里。', href: url('/guestbook/'), glyph: '✉', tags: ['留言'] },
    { id: 'archive', kind: 'beacon', title: '归档星表', category: '板块', desc: '全部文章按时间排开，也有星座视图。', href: url('/archive/'), glyph: '▤', tags: ['归档'] },
    { id: 'about', kind: 'beacon', title: '关于 · 观测站', category: '板块', desc: '站长、统计图与技能条，观测这片星空的地方。', href: url('/about/'), glyph: '☾', tags: ['关于'] },
  ];

  return [
    ...posts.map((p) => ({
      id: p.id,
      kind: 'post' as const,
      title: p.data.title,
      category: p.data.category,
      date: isoDate(p.data.date),
      desc: p.data.description,
      href: url(`/posts/${p.id}/`),
      tags: p.data.tags,
      glyph: p.data.glyph,
    })),
    ...notes.map((n) => ({
      id: `note-${n.id}`,
      kind: 'note' as const,
      title: `${n.data.mood || '短札'} · ${isoDate(n.data.date)}`,
      category: '短札',
      date: isoDate(n.data.date),
      desc: (n.body || '').trim().slice(0, 120),
      href: url('/notes/'),
      tags: n.data.tags,
    })),
    ...beacons,
  ];
}
