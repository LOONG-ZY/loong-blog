// 站点数据：改这里就能更新导航、壁纸、项目、友链、时间线与相册，不用动组件。
export const SITE = {
  name: 'LOONG 的小站',
  tagline: '慢慢收集，认真生活',
  description: 'LOONG 的个人博客，写 AI Agent、音乐、印尼语和各种工具。更新随缘。',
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
  { label: '短札', href: '/notes/', icon: '✎' },
  { label: '追番书单', href: '/shelf/', icon: '▣' },
  { label: '留言板', href: '/guestbook/', icon: '✉' },
  { label: '关于', href: '/about/', icon: '☾' },
];

export const WALLS = [
  { id: 'desk', name: '黄昏书桌', sub: '暖金黄昏 · 书桌', line: '傍晚的书桌，适合发呆。' },
  { id: 'forest', name: '薄荷森林', sub: '精灵与萤火 · 薄荷绿', line: '薄荷绿，看着就凉快。' },
  { id: 'sakura', name: '樱花春日', sub: '河岸樱花 · 樱粉色', line: '春天限定，粉得有点过分。' },
  { id: 'sea', name: '海边夏日', sub: '灯塔与海浪 · 海蓝色', line: '海边和灯塔，夏天标配。' },
  { id: 'cyber', name: '赛博夜城', sub: '霓虹雨夜 · 紫青色', line: '下雨的夜晚，霓虹最亮。' },
] as const;

// 项目：真实项目，链接可直接访问；新项目往这里加一条即可。
export const PROJECTS = [
  {
    name: 'LOONG 的小站（本博客）',
    desc: '就是你现在看的这个站。Astro 搭的，有星图导航、音乐播放器、印尼语查词，推代码自动部署。',
    url: 'https://github.com/LOONG-ZY/loong-blog',
    site: 'https://loong-zy.github.io/loong-blog/',
    tags: ['Astro', 'TypeScript', 'GitHub Pages'],
    status: '持续更新',
    cover: 'desk',
  },
  {
    name: '印尼语学习小站',
    desc: '我最早的站点，记印尼语单词用的。已经设成私密收起来了，内容慢慢往这个博客搬。',
    url: 'https://github.com/LOONG-ZY',
    site: '',
    tags: ['HTML', '印尼语', '学习笔记'],
    status: '已收起来',
    cover: 'forest',
  },
  {
    name: '桌面工具箱收藏',
    desc: '我收藏的远程、代理和效率工具，哪些留下了、哪些删了，记在工具箱分类里。',
    url: 'https://github.com/LOONG-ZY',
    site: '',
    tags: ['工具', '效率', '搞机'],
    status: '持续整理',
    cover: 'cyber',
  },
];

// 友链：真实站点；新朋友往这里加一条即可。
export const FRIENDS = [
  { name: '松坂日记', desc: '本站的样子参考了它，质感确实好。', url: 'https://blog.mysqil.com', glyph: '松' },
  { name: 'RyuChan', desc: '我 Star 的博客模板，这个站的起点就是它。', url: 'https://github.com/kobaridev/RyuChan', glyph: 'R' },
  { name: 'Astro', desc: '本站用的框架，官网在这儿。', url: 'https://astro.build', glyph: 'A' },
];

// 时间线 / 动态：真实节点；新动态往最前面加。
export const TIMELINE = [
  { date: '2026-12-15', title: '星图搬进首页', text: '板块变成行星，文章连成星座，点一颗就跳过去。好看，就是排版调了好几轮。' },
  { date: '2026-12-15', title: '到处抄作业', text: '翻了一圈开源主题，把短札、追番书单、歌词这些都加上了。' },
  { date: '2026-12-14', title: '换成 Astro', text: '第一版是个 12MB 的单文件，太臃肿，拆成了正经项目。' },
  { date: '2026-12-14', title: '开站', text: '第一版上线。说实话当时挺丑的，后来大改了好几回。' },
  { date: '2026-12-14', title: '仓库全设私密', text: '练习的、旧的都收起来了，清净。' },
  { date: '2026-12-10', title: '开始记印尼语词', text: '侧栏加了今日词，每天一个，慢慢攒。' },
  { date: '2026-12-01', title: '挑框架', text: 'Astro、Hugo、Hexo 看了一圈，最后选了 Astro。' },
];

// 相册：复用 5 张主题壁纸原画；加照片时把图片放 public/gallery/ 并在这里登记。
export const GALLERY = WALLS.map((w) => ({
  src: `/wallpapers/${w.id}.webp`,
  title: w.name,
  caption: `${w.sub}。${w.line}`,
}));

// 首页打字机副标题（借鉴 Butterfly 全屏 banner + 打字机）
export const TYPEWRITER = [
  '慢慢收集，认真生活。',
  '今天又 Star 了什么好东西？',
  '印尼语今日词，背了吗？',
  '电台开着，慢慢写。',
  '让 AI 干活，我负责挑毛病。',
];

// 每日一言（本地轮换，不依赖外部接口）
export const QUOTES = [
  { text: 'pelan-pelan，慢慢来，急也没用。', from: '印尼语日常' },
  { text: '不盯着能把小事干完的 Agent，才值得留下。', from: '我的土办法' },
  { text: '歌说下架就下架，歌单还是自己攒的踏实。', from: '音乐笔记' },
  { text: '练习仓库就是拿来乱写的，不用给人参观。', from: '日常随笔' },
  { text: '收藏夹存完就吃灰，写成文章至少记得为什么存。', from: '开站记' },
  { text: '没什么用的小事，拼起来就是日子。', from: '日常随笔' },
  { text: '新工具试一周，留不下来的删掉。', from: '工具箱规矩' },
];

// 追番与书单：数据驱动，在看/想看往这里加（status: 在看/想看/看完，progress 0-100）
export const SHELF = [
  { kind: '番剧', title: '葬送的芙莉莲', meta: '番剧', status: '在看', progress: 62, rating: 5, note: '我喜欢芙莉莲的慢，这个站的画风一半是跟她学的。', cover: 'forest' },
  { kind: '书籍', title: '印尼语学习笔记（自整理）', meta: '语言学习', status: '在看', progress: 48, rating: 4, note: '自己整理的词表，每天往里添一个。', cover: 'sea' },
];

// 关于页技能/兴趣标签
export const SKILLS = [
  { name: 'AI Agent / Skills', level: 86 },
  { name: '音乐播放器与音源', level: 82 },
  { name: '印尼语', level: 58 },
  { name: '桌面与搞机工具', level: 78 },
  { name: 'Astro / 静态站点', level: 72 },
  { name: '不着急', level: 95 },
];

// 留言板 Giscus 配置：填好 repoId/categoryId 后自动启用，未填时只展示信封墙与启用说明。
// 获取方式：https://giscus.app 选择仓库 LOONG-ZY/loong-blog（需开启 Discussions 并安装 giscus app）
export const GISCUS = {
  repo: 'LOONG-ZY/loong-blog',
  repoId: '',
  category: 'Announcements',
  categoryId: '',
};
