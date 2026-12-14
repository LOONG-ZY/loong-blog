// 站点数据：改这里就能更新导航、壁纸、项目、友链、时间线与相册，不用动组件。
export const SITE = {
  name: 'LOONG 的小站',
  tagline: '慢慢收集，认真生活',
  description: '慢慢收集，认真生活。一个关于 AI Agent、音乐、印尼语学习和实用工具的个人博客。',
  author: 'LOONG',
  github: 'https://github.com/LOONG-ZY',
  repo: 'https://github.com/LOONG-ZY/loong-blog',
  startDate: '2026-12-14',
};

export const NAV = [
  { label: '首页', href: '/', icon: '⌂' },
  { label: '归档', href: '/archive/', icon: '▤' },
  { label: '分类', href: '/categories/', icon: '◈' },
  { label: '音乐', href: '/music/', icon: '♪' },
  { label: '相册', href: '/gallery/', icon: '▦' },
  { label: '项目', href: '/projects/', icon: '✦' },
  { label: '工具', href: '/tools/', icon: '⚒' },
  { label: '友链', href: '/friends/', icon: '♡' },
  { label: '时间线', href: '/timeline/', icon: '◷' },
  { label: '关于', href: '/about/', icon: '☾' },
];

export const WALLS = [
  { id: 'desk', name: '黄昏书桌', sub: '暖金黄昏 · 魔导书桌', line: '黄昏落在书页上，今天也收集到一页魔法。' },
  { id: 'forest', name: '薄荷森林', sub: '精灵与萤火 · 薄荷绿', line: '森林里的风很轻，适合慢慢走。' },
  { id: 'sakura', name: '樱花春日', sub: '河岸樱花 · 樱粉色', line: '花瓣落下来的速度，刚刚好。' },
  { id: 'sea', name: '海边夏日', sub: '灯塔与海浪 · 海蓝色', line: '听，海浪在替夏天翻页。' },
  { id: 'cyber', name: '赛博夜城', sub: '霓虹雨夜 · 紫青色', line: '雨夜的霓虹，也是另一种星空。' },
] as const;

// 项目：真实项目，链接可直接访问；新项目往这里加一条即可。
export const PROJECTS = [
  {
    name: 'LOONG 的小站（本博客）',
    desc: 'Astro 静态博客：Markdown 文章、主题壁纸、跨页不断播的音乐播放器、印尼语查词与工具箱，GitHub Actions 自动部署。',
    url: 'https://github.com/LOONG-ZY/loong-blog',
    site: 'https://loong-zy.github.io/loong-blog/',
    tags: ['Astro', 'TypeScript', 'GitHub Pages'],
    status: '持续更新',
    cover: 'desk',
  },
  {
    name: '印尼语学习小站',
    desc: '最早的个人站点，用来整理印尼语日常词汇与学习笔记，是这个博客的起点。仓库现已设为私人可见，学习内容逐步迁入本博客的语言学习分类。',
    url: 'https://github.com/LOONG-ZY',
    site: '',
    tags: ['HTML', '印尼语', '学习笔记'],
    status: '内容迁移中',
    cover: 'forest',
  },
  {
    name: '桌面工具箱收藏',
    desc: '远程桌面、代理、搞机与效率工具的收藏与取舍记录，对应博客「工具箱」分类与工具页的小工具。',
    url: 'https://github.com/LOONG-ZY',
    site: '',
    tags: ['工具', '效率', '搞机'],
    status: '持续整理',
    cover: 'cyber',
  },
];

// 友链：示例条目，换成朋友的站点即可（name/desc/url/avatar 任改）。
export const FRIENDS = [
  { name: '松坂日记', desc: 'Shirone 主题作者的笔记博客，本站质感的参考来源。', url: 'https://blog.mysqil.com', glyph: '松' },
  { name: 'RyuChan', desc: 'Astro 静态博客模板，最初让我想做个人博客的项目。', url: 'https://github.com/kobaridev/RyuChan', glyph: 'R' },
  { name: 'Astro', desc: '本站使用的静态站点框架官方站。', url: 'https://astro.build', glyph: 'A' },
  { name: '示例友链', desc: '这里放朋友的博客，一句话介绍，点开就能串门。（可替换）', url: 'https://github.com/LOONG-ZY', glyph: '友' },
];

// 时间线 / 动态：真实节点；新动态往最前面加。
export const TIMELINE = [
  { date: '2026-12-14', title: '博客迁移到 Astro 框架', text: '从单个 HTML 文件拆成正规项目：文章 Markdown 化、壁纸独立存放、GitHub Actions 自动部署。' },
  { date: '2026-12-14', title: '「LOONG 的小站」开站', text: '第一版上线：8 篇开站文章、5 张主题壁纸、音乐播放器与工具箱。' },
  { date: '2026-12-14', title: '整理仓库', text: '把练习仓库与旧站点设为私人可见，留下的都是想认真对待的。' },
  { date: '2026-12-10', title: '印尼语学习笔记', text: '整理日常高频词，侧边栏加上「今日印尼语」，每天捡一个词。' },
  { date: '2026-12-01', title: '研究静态博客', text: '比较 Astro、Hugo、Hexo 等方案，最终选了 Astro。' },
];

// 相册：复用 5 张主题壁纸原画；加照片时把图片放 public/gallery/ 并在这里登记。
export const GALLERY = WALLS.map((w) => ({
  src: `/wallpapers/${w.id}.webp`,
  title: w.name,
  caption: `${w.sub}。${w.line}`,
}));
