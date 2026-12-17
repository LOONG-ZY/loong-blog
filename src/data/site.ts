// 站点数据：改这里就能更新导航、壁纸、项目、友链、时间线与相册，不用动组件。
export const SITE = {
  name: 'LOONG 的小站',
  tagline: '慢慢收集，认真生活',
  description: 'LOONG 的个人博客，写 AI Agent、音乐和各种工具。更新随缘。',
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

// 主题壁纸：按分类组织。风景/动漫感/人物为真实照片（授权见 credit），动态为 canvas 轻动画。
// 动漫类说明：授权清楚的二次元插画不好找，这类用的是「动漫感」真实照片——夏日云、樱花、海边黄昏那种新海诚式构图，没用 AI 图、没用版权角色图。
export const WALL_CATS = [
  { id: 'scenery', label: '风景', hint: '星空极光雪山云海，大景压得住场' },
  { id: 'anime', label: '动漫感', hint: '夏日云、樱花、海边黄昏，二次元氛围的真实照片' },
  { id: 'portrait', label: '人物', hint: '氛围人像，端庄好看的那种' },
  { id: 'live', label: '动态', hint: '会动，但不卡；切到后台自动停' },
] as const;
export const WALLS = [
  { id: 'milkyway', cat: 'scenery', kind: 'photo', name: '银河天文台', sub: '风景 · 星空', pos: '50% 42%', dim: .30, line: '天文台头顶就是银河，站里最耐看的一张。', credit: 'Astrobond', license: 'CC BY-SA 4.0', sourceName: 'Wikimedia Commons', source: 'https://commons.wikimedia.org/wiki/File:Assy-Turgen_Observatory_against_the_backdrop_of_the_center_of_the_Milky_Way_and_the_star-forming_region_around_Antares.jpg' },
  { id: 'aurora-lake', cat: 'scenery', kind: 'photo', name: '极光湖', sub: '风景 · 极光', pos: '50% 38%', dim: .32, line: '极光倒映在湖里，雪山在旁边站着。', credit: 'Tobias Bjørkli', license: 'Pexels License', sourceName: 'Pexels', source: 'https://www.pexels.com/photo/2113566/' },
  { id: 'snowpeak', cat: 'scenery', kind: 'photo', name: '梅里雪山', sub: '风景 · 雪山', pos: '62% 45%', dim: .26, line: '黄昏的梅里雪山，看一眼就静下来。', credit: 'Kevin Poh', license: 'CC BY 2.0', sourceName: 'Wikimedia Commons', source: 'https://commons.wikimedia.org/wiki/File:Meili_Snow_Mountain_at_Dusk.jpg' },
  { id: 'cloudsea', cat: 'scenery', kind: 'photo', name: '云海日出', sub: '风景 · 云海', pos: '50% 42%', dim: .24, line: '山在云上面，太阳刚出来。', credit: 'Basile Morin', license: 'CC BY-SA 4.0', sourceName: 'Wikimedia Commons', source: 'https://commons.wikimedia.org/wiki/File:Karst_peaks_with_sea_of_clouds_at_sunrise,_South_view_from_the_top_of_Mount_Nam_Xay,_Vang_Vieng,_Laos.jpg' },
  { id: 'summer-clouds', cat: 'anime', kind: 'photo', name: '夏日积云', sub: '动漫感 · 夏日', pos: '50% 36%', dim: .22, line: '蓝天白云绿草地，夏天动画第一集的画面。', credit: 'Gabriel Grip', license: 'Pexels License', sourceName: 'Pexels', source: 'https://www.pexels.com/photo/34483051/' },
  { id: 'sakura-sky', cat: 'anime', kind: 'photo', name: '樱花与蓝天', sub: '动漫感 · 樱花', pos: '50% 34%', dim: .24, line: '抬头全是樱花，蓝天从花缝里漏下来。', credit: 'Alex Brites', license: 'Pexels License', sourceName: 'Pexels', source: 'https://www.pexels.com/photo/36721368/' },
  { id: 'sea-dusk', cat: 'anime', kind: 'photo', name: '海边黄昏', sub: '动漫感 · 黄昏', pos: '50% 46%', dim: .28, line: '太阳沉进海里，云被烧成橘红色。', credit: 'kien virak', license: 'Pexels License', sourceName: 'Pexels', source: 'https://www.pexels.com/photo/6164424/' },
  { id: 'sunset-waves', cat: 'anime', kind: 'photo', name: '落日与浪', sub: '动漫感 · 落日', pos: '50% 42%', dim: .26, line: '云层里漏出一道光，浪在下面翻。', credit: 'Simon Brice MOUSSI', license: 'Pexels License', sourceName: 'Pexels', source: 'https://www.pexels.com/photo/19002857/' },
  { id: 'golden-portrait', cat: 'portrait', kind: 'photo', name: '金色时刻', sub: '人物 · 逆光', pos: '50% 42%', dim: .24, line: '夕阳把发丝镀了层金边。', credit: 'lehandross', license: 'Pexels License', sourceName: 'Pexels', source: 'https://www.pexels.com/photo/2383115/' },
  { id: 'wheat-dress', cat: 'portrait', kind: 'photo', name: '麦田白裙', sub: '人物 · 田野', pos: '58% 40%', dim: .22, line: '白裙子站在金色麦田里，风刚好。', credit: 'Dennis Bautista', license: 'Pexels License', sourceName: 'Pexels', source: 'https://www.pexels.com/photo/12354261/' },
  { id: 'dark-bloom', cat: 'portrait', kind: 'photo', name: '暗夜花影', sub: '人物 · 暗调', pos: '50% 38%', dim: .30, line: '暗背景里抱着花，氛围感拉满。', credit: 'Anna Alexes', license: 'Pexels License', sourceName: 'Pexels', source: 'https://www.pexels.com/photo/8956944/' },
  { id: 'sea-silhouette', cat: 'portrait', kind: 'photo', name: '海边背影', sub: '人物 · 剪影', pos: '56% 46%', dim: .26, line: '站在海边看太阳落下去，不说话。', credit: 'Thomas Ronveaux', license: 'Pexels License', sourceName: 'Pexels', source: 'https://www.pexels.com/photo/12766905/' },
  { id: 'live-aurora', cat: 'live', kind: 'live', name: '极光流动', sub: '动态 · 极光', pos: '50% 38%', dim: .16, line: '极光在头顶慢慢飘，盯着看会走神。', credit: '', license: '', sourceName: '', source: '' },
  { id: 'live-stars', cat: 'live', kind: 'live', name: '星河漫游', sub: '动态 · 星空', pos: '50% 42%', dim: .16, line: '星星一闪一闪，偶尔还有流星。', credit: '', license: '', sourceName: '', source: '' },
  { id: 'live-rain', cat: 'live', kind: 'live', name: '雨幕夜话', sub: '动态 · 雨夜', pos: '50% 46%', dim: .16, line: '下雨的夜晚，适合开电台写东西。', credit: '', license: '', sourceName: '', source: '' },
  { id: 'live-waves', cat: 'live', kind: 'live', name: '海浪呼吸', sub: '动态 · 海浪', pos: '50% 46%', dim: .16, line: '海浪一层一层推过来，节奏很慢。', credit: '', license: '', sourceName: '', source: '' },
] as const;
export const PHOTO_WALLS = WALLS.filter((w) => w.kind === 'photo');
export const LIVE_WALLS = WALLS.filter((w) => w.kind === 'live');

// 项目：真实项目，链接可直接访问；新项目往这里加一条即可。
export const PROJECTS = [
  {
    name: 'LOONG 的小站（本博客）',
    desc: '就是你现在看的这个站。Astro 搭的，有星图导航、音乐播放器，推代码自动部署。',
    url: 'https://github.com/LOONG-ZY/loong-blog',
    site: 'https://loong-zy.github.io/loong-blog/',
    tags: ['Astro', 'TypeScript', 'GitHub Pages'],
    status: '持续更新',
    cover: 'cloudsea',
  },
  {
    name: '桌面工具箱收藏',
    desc: '我收藏的远程、代理和效率工具，哪些留下了、哪些删了，记在工具箱分类里。',
    url: 'https://github.com/LOONG-ZY',
    site: '',
    tags: ['工具', '效率', '搞机'],
    status: '持续整理',
    cover: 'sea-dusk',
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
  { date: '2026-12-01', title: '挑框架', text: 'Astro、Hugo、Hexo 看了一圈，最后选了 Astro。' },
];

// 相册：12 张真实照片主题（风景/动漫感/人物各 4），署名与授权都在 caption 里。
export const GALLERY = PHOTO_WALLS.map((w) => ({
  id: w.id,
  cat: w.cat,
  src: `/wallpapers/${w.id}.webp`,
  title: w.name,
  caption: `${w.line} 摄影：${w.credit} · ${w.license} · ${w.sourceName}`,
  credit: w.credit,
  license: w.license,
  source: w.source,
}));

// 首页打字机副标题（借鉴 Butterfly 全屏 banner + 打字机）
export const TYPEWRITER = [
  '慢慢收集，认真生活。',
  '今天又 Star 了什么好东西？',
  '今天听点什么？',
  '电台开着，慢慢写。',
  '让 AI 干活，我负责挑毛病。',
];

// 每日一言（本地轮换，不依赖外部接口）
export const QUOTES = [
  { text: '慢慢来，急也没用。', from: '日常随笔' },
  { text: '不盯着能把小事干完的 Agent，才值得留下。', from: '我的土办法' },
  { text: '歌说下架就下架，歌单还是自己攒的踏实。', from: '音乐笔记' },
  { text: '练习仓库就是拿来乱写的，不用给人参观。', from: '日常随笔' },
  { text: '收藏夹存完就吃灰，写成文章至少记得为什么存。', from: '开站记' },
  { text: '没什么用的小事，拼起来就是日子。', from: '日常随笔' },
  { text: '新工具试一周，留不下来的删掉。', from: '工具箱规矩' },
];

// 追番与书单：数据驱动，在看/想看往这里加（status: 在看/想看/看完，progress 0-100）
export const SHELF = [
  { kind: '番剧', title: '葬送的芙莉莲', meta: '番剧', status: '在看', progress: 62, rating: 5, note: '我喜欢芙莉莲的慢，这个站的画风一半是跟她学的。', cover: 'sakura-sky' },
];

// 关于页技能/兴趣标签
export const SKILLS = [
  { name: 'AI Agent / Skills', level: 86 },
  { name: '音乐播放器与音源', level: 82 },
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
