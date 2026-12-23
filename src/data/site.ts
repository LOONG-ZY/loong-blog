// 站点数据：改这里就能更新导航、壁纸、项目、友链、时间线与相册，不用动组件。
// 个人资料（网名/头像/简介等）在 profile.json，可在站内「编辑资料」页改并直接发布。
import profile from './profile.json';
export const PROFILE = profile;
export const SITE = {
  name: `${profile.name} 的小站`,
  tagline: profile.motto,
  description: `${profile.name} 的个人博客，写 AI Agent、音乐和各种工具。更新随缘。`,
  author: profile.name,
  github: profile.links.github,
  repo: 'https://github.com/LOONG-ZY/loong-blog',
  startDate: '2026-12-14',
};

// 导航分组：core 只留 6 个常去的放顶栏；content（内容）和 site（站点）收进“更多”层级菜单。
export const NAV = [
  { label: '首页', href: '/', icon: 'home', group: 'core' },
  { label: '归档', href: '/archive/', icon: 'archive', group: 'core' },
  { label: '分类', href: '/categories/', icon: 'folder', group: 'core' },
  { label: '音乐', href: '/music/', icon: 'music', group: 'core' },
  { label: '相册', href: '/gallery/', icon: 'image', group: 'core' },
  { label: '放映', href: '/film/', icon: 'film', group: 'core' },
  { label: '短札', href: '/notes/', icon: 'pen', group: 'content' },
  { label: '追番书单', href: '/shelf/', icon: 'book', group: 'content' },
  { label: '留言板', href: '/guestbook/', icon: 'mail', group: 'content' },
  { label: '友链', href: '/friends/', icon: 'heart', group: 'content' },
  { label: '项目', href: '/projects/', icon: 'star', group: 'site' },
  { label: '工具', href: '/tools/', icon: 'tools', group: 'site' },
  { label: '关于', href: '/about/', icon: 'moon', group: 'site' },
] as const;
export const NAV_GROUPS = [
  { id: 'content', label: '内容' },
  { id: 'site', label: '站点' },
] as const;

// 主题壁纸：风景（年轻梦幻）/动漫（真动漫人物）/卡通（Q版可爱人物）/动态。照片与插画来源见 credit，相册页有署名区。
export const WALL_CATS = [
  { id: 'scenery', label: '风景', hint: '粉色晚霞、极光、果冻海，年轻人的梦幻感' },
  { id: 'anime', label: '动漫', hint: '真正的动漫人物，二次元少女氛围图' },
  { id: 'cartoon', label: '卡通', hint: 'Q版小可爱，蛋糕、猫耳和罐子小狐狸' },
  { id: 'live', label: '动漫动态', hint: '动漫场景会动：花瓣、星尘、雨丝、浪光一起上，但不卡' },
] as const;
export const WALLS = [
  { id: 'pink-clouds', cat: 'scenery', kind: 'photo', name: '粉色晚霞', sub: '风景 · 晚霞', pos: '50% 45%', dim: 0.24, line: '粉紫色的云铺满天，像少女漫画的扉页。', credit: 'Ithalu Dominguez', license: 'Pexels License', sourceName: 'Pexels', source: 'https://www.pexels.com/photo/907485/' },
  { id: 'sakura-blue', cat: 'scenery', kind: 'photo', name: '樱花蓝天', sub: '风景 · 樱花', pos: '62% 45%', dim: 0.22, line: '蓝天底下樱花开得正好，春天感拉满。', credit: 'Aquastellar Gave', license: 'Pexels License', sourceName: 'Pexels', source: 'https://www.pexels.com/photo/36913580/' },
  { id: 'aurora-violet', cat: 'scenery', kind: 'photo', name: '紫绿极光', sub: '风景 · 极光', pos: '50% 42%', dim: 0.3, line: '紫色和绿色的极光一起在天上飘。', credit: 'Jason Pittman', license: 'Pexels License', sourceName: 'Pexels', source: 'https://www.pexels.com/photo/28357078/' },
  { id: 'maldives-sea', cat: 'scenery', kind: 'photo', name: '果冻海', sub: '风景 · 海岛', pos: '50% 50%', dim: 0.22, line: '白沙滩和果冻一样的海，看着就想放假。', credit: 'Asad Photo Maldives', license: 'Pexels License', sourceName: 'Pexels', source: 'https://www.pexels.com/photo/5785054/' },
  { id: 'galaxy-dream', cat: 'scenery', kind: 'photo', name: '银河梦境', sub: '风景 · 星空', pos: '50% 55%', dim: 0.34, line: '银河竖着挂在夜空里，紫得像梦。', credit: 'Saber Hitchckok', license: 'Pexels License', sourceName: 'Pexels', source: 'https://www.pexels.com/photo/31147395/' },
  { id: 'anime-sky-girl', cat: 'anime', kind: 'photo', name: '云端少女', sub: '动漫 · 夏日', pos: '52% 55%', dim: 0.24, line: '白裙少女站在草坡上，头顶是夏天的积云。', credit: 'DanGo（Wallhaven 收录）', license: '来源站收录 · 原创角色', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/pomr6m' },
  { id: 'anime-ferris', cat: 'anime', kind: 'photo', name: '摩天轮花束', sub: '动漫 · 少女', pos: '55% 48%', dim: 0.26, line: '抱着花站在摩天轮前，阳光从缝隙里漏下来。', credit: 'KonYa666（Wallhaven 收录）', license: '来源站收录 · 通用角色', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/vp25k3' },
  { id: 'anime-kimono', cat: 'anime', kind: 'photo', name: '红枫和服', sub: '动漫 · 和风', pos: '68% 45%', dim: 0.3, line: '红枫底下回头的和服少女，秋天一下子就有了。', credit: 'Atha（Wallhaven 收录）', license: '来源站收录 · 通用角色', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/oxv6gl' },
  { id: 'anime-sea-crossing', cat: 'anime', kind: 'photo', name: '海边道口', sub: '动漫 · 海边', pos: '50% 50%', dim: 0.26, line: '铁道口、积云和海，标准的新海诚式夏天。', credit: 'Chigu（Wallhaven 收录）', license: '来源站收录 · 通用角色', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/x6128o' },
  { id: 'anime-glow-sea', cat: 'anime', kind: 'photo', name: '荧光海岸', sub: '动漫 · 夜海', pos: '35% 55%', dim: 0.34, line: '夜里的海浪发着蓝光，少女站在光里。', credit: 'Shuu Illust（Wallhaven 收录）', license: '来源站收录 · 通用角色', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/72yzje' },
  { id: 'cartoon-cake-girl', cat: 'cartoon', kind: 'photo', name: '草莓蛋糕', sub: '卡通 · 甜点', pos: '50% 42%', dim: 0.22, line: '粉色双马尾捧着草莓蛋糕，甜度拉满。', credit: 'fushoufish（Wallhaven 收录）', license: '来源站收录 · 通用角色', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/po93d3' },
  { id: 'cartoon-cake-nap', cat: 'cartoon', kind: 'photo', name: '蛋糕上打盹', sub: '卡通 · 甜点', pos: '50% 50%', dim: 0.2, line: '躺在草莓蛋糕上睡午觉，这日子没谁了。', credit: 'daisukerichard（Wallhaven 收录）', license: '来源站收录 · 原创角色', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/1prd61' },
  { id: 'cartoon-cat-duo', cat: 'cartoon', kind: 'photo', name: '猫耳双子', sub: '卡通 · 猫耳', pos: '50% 42%', dim: 0.22, line: '两个猫耳小可爱站在蓝天底下，阳光正好。', credit: 'Hua Ming（Wallhaven 收录）', license: '来源站收录 · 原创角色', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/l88x5y' },
  { id: 'cartoon-red-flower', cat: 'cartoon', kind: 'photo', name: '红底花簪', sub: '卡通 · 国风', pos: '38% 45%', dim: 0.3, line: '大红底色配花簪双丸子，喜庆又可爱。', credit: 'k1p（Wallhaven 收录）', license: '来源站收录 · 原创角色', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/lmql2r' },
  { id: 'aurora-pines', cat: 'scenery', kind: 'photo', name: '松林极光', sub: '风景 · 极光', pos: '50% 78%', dim: 0.32, line: '极光垂在松林头顶，绿得发亮。', credit: 'Pexels 摄影师', license: 'Pexels License', sourceName: 'Pexels', source: 'https://www.pexels.com/photo/16171185/' },
  { id: 'rainbow-falls', cat: 'scenery', kind: 'photo', name: '彩虹瀑布', sub: '风景 · 瀑布', pos: '50% 48%', dim: 0.24, line: '瀑布水雾里挂着一道彩虹，冰岛的夏天。', credit: 'Pexels 摄影师', license: 'Pexels License', sourceName: 'Pexels', source: 'https://www.pexels.com/photo/6040675/' },
  { id: 'sakura-avenue', cat: 'scenery', kind: 'photo', name: '樱花大道', sub: '风景 · 樱花', pos: '50% 45%', dim: 0.22, line: '整条路都是樱花，走进去像进漫画。', credit: 'Lorna Pauli', license: 'Pexels License', sourceName: 'Pexels', source: 'https://www.pexels.com/photo/37117448/' },
  { id: 'snow-lake', cat: 'scenery', kind: 'photo', name: '雪山湖', sub: '风景 · 雪山', pos: '50% 50%', dim: 0.26, line: '雪山倒映在湖里，蓝得干干净净。', credit: 'Pexels 摄影师', license: 'Pexels License', sourceName: 'Pexels', source: 'https://www.pexels.com/photo/3185492/' },
  { id: 'anime-frieren', cat: 'anime', kind: 'photo', name: '芙莉莲星空', sub: '动漫 · 芙莉莲', pos: '50% 50%', dim: 0.32, line: '芙莉莲一行人站在星空下，慢慢走。', credit: 'Wallhaven 收录', license: '来源站收录 · 葬送的芙莉莲', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/6le25w' },
  { id: 'anime-furina', cat: 'anime', kind: 'photo', name: '芙宁娜', sub: '动漫 · 原神', pos: '55% 42%', dim: 0.2, line: '芙宁娜笑得眼睛都弯了，粉紫色的光。', credit: 'Wallhaven 收录', license: '来源站收录 · 原神', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/3qw16y' },
  { id: 'cartoon-forest', cat: 'cartoon', kind: 'photo', name: '森林小精灵', sub: '卡通 · Q版', pos: '50% 50%', dim: 0.26, line: '小精灵躲在森林里看书，蘑菇比她还高。', credit: 'Wallhaven 收录', license: '来源站收录 · 通用角色', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/yqk91l' },
  { id: 'cartoon-snowglobe', cat: 'cartoon', kind: 'photo', name: '雪花球', sub: '卡通 · Q版', pos: '55% 48%', dim: 0.3, line: '猫耳少女抱着雪花球，圣诞氛围拉满。', credit: 'Wallhaven 收录', license: '来源站收录 · 蔚蓝档案', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/polkwm' },
  { id: 'pink-salt-lake', cat: 'scenery', kind: 'photo', name: '玫粉盐湖', sub: '风景 · 盐湖', pos: '50% 45%', dim: 0.24, line: '整片湖是玫粉色的，倒映着蓝天，像梦不像实景。', credit: 'Artem Zykin', license: 'Pexels License', sourceName: 'Pexels', source: 'https://www.pexels.com/photo/9513136/' },
  { id: 'cappadocia-balloons', cat: 'scenery', kind: 'photo', name: '热气球晨光', sub: '风景 · 热气球', pos: '50% 42%', dim: 0.24, line: '几十只热气球飘在晨光里，看着就想出发。', credit: 'Taryn Elliott', license: 'Pexels License', sourceName: 'Pexels', source: 'https://www.pexels.com/photo/3889704/' },
  { id: 'cloud-sea-sunset', cat: 'scenery', kind: 'photo', name: '云海落日', sub: '风景 · 云海', pos: '50% 48%', dim: 0.28, line: '落日沉进云海，山影一层一层的。', credit: 'Heber Vazquez', license: 'Pexels License', sourceName: 'Pexels', source: 'https://www.pexels.com/photo/23499711/' },
  { id: 'anime-nahida', cat: 'anime', kind: 'photo', name: '纳西妲取景框', sub: '动漫 · 原神', pos: '63% 30%', dim: 0.16, line: '纳西妲比着取景框眨眼，蓝天干净得像假的。', credit: 'Wallhaven 收录', license: '来源站收录 · 原神', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/vp3qkl' },
  { id: 'anime-hutao', cat: 'anime', kind: 'photo', name: '胡桃灯会', sub: '动漫 · 原神', pos: '52% 38%', dim: 0.28, line: '海灯节的灯笼和烟花，胡桃笑得最开心。', credit: 'Wallhaven 收录', license: '来源站收录 · 原神', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/jerqrw' },
  { id: 'anime-kafka-silver', cat: 'anime', kind: 'photo', name: '天台紫霞', sub: '动漫 · 崩坏星穹铁道', pos: '45% 42%', dim: 0.3, line: '卡芙卡和银狼在天台看紫霞，星核猎手下班了。', credit: 'Wallhaven 收录', license: '来源站收录 · 崩坏：星穹铁道', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/w515e7' },
  { id: 'anime-nezha', cat: 'anime', kind: 'photo', name: '哪吒踏浪', sub: '动漫 · 国漫', pos: '48% 52%', dim: 0.3, line: '哪吒踩着风火轮踏浪，混天绫红得发亮。', credit: 'Wallhaven 收录', license: '来源站收录 · 哪吒', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/yxydex' },
  { id: 'anime-gojo', cat: 'anime', kind: 'photo', name: '五条悟侧脸', sub: '动漫 · 咒术回战', pos: '58% 42%', dim: 0.3, line: '五条悟的墨镜侧脸，冰蓝镜片是整张图的锚。', credit: 'Wallhaven 收录', license: '来源站收录 · 咒术回战', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/m9opdm' },
  { id: 'cartoon-frieren-book', cat: 'cartoon', kind: 'photo', name: '芙莉莲翻书', sub: '卡通 · 芙莉莲', pos: '50% 45%', dim: 0.28, line: '芙莉莲翻开魔法书，勇者小队在书页上站着。', credit: 'Wallhaven 收录', license: '来源站收录 · 葬送的芙莉莲', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/rrz76w' },
  { id: 'cartoon-miku-arcade', cat: 'cartoon', kind: 'photo', name: '初音街机', sub: '卡通 · 初音未来', pos: '68% 45%', dim: 0.22, line: 'Q版初音在街机厅比耶，青蓝格纹满屏。', credit: 'Wallhaven 收录', license: '来源站收录 · 初音未来', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/vpmo7p' },
  { id: 'cartoon-genshin-feast', cat: 'cartoon', kind: 'photo', name: '原神团圆饭', sub: '卡通 · 原神', pos: '50% 55%', dim: 0.2, line: '一桌子Q版原神角色，热闹得像过年。', credit: 'Wallhaven 收录', license: '来源站收录 · 原神', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/578zj8' },
  { id: 'cartoon-genshin-picnic', cat: 'cartoon', kind: 'photo', name: '原神野餐', sub: '卡通 · 原神', pos: '50% 55%', dim: 0.2, line: '可莉、七七和迪奥娜在草地上野餐。', credit: 'Wallhaven 收录', license: '来源站收录 · 原神', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/rdjrzj' },
  { id: 'cartoon-tohru-stars', cat: 'cartoon', kind: 'photo', name: '星空托尔', sub: '卡通 · 小林家的龙女仆', pos: '50% 42%', dim: 0.3, line: 'Q版托尔站在星空里，和首页星图是一挂的。', credit: 'Wallhaven 收录', license: '来源站收录 · 小林家的龙女仆', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/e79pjk' },
  { id: 'cartoon-bluearchive-sky', cat: 'cartoon', kind: 'photo', name: '蔚蓝天台', sub: '卡通 · 蔚蓝档案', pos: '38% 60%', dim: 0.2, line: '阿拜多斯五人坐在天台边，天空蓝得透亮。', credit: 'Wallhaven 收录', license: '来源站收录 · 蔚蓝档案', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/zpzzeg' },
  { id: 'lavender-pink-sky', cat: 'scenery', kind: 'photo', name: '薰衣草粉霞', sub: '风景 · 薰衣', pos: '50% 55%', dim: 0.26, line: '紫色花田配粉色天，这配色我能看一整天。', credit: 'David Bartus', license: 'Pexels License', sourceName: 'Pexels', source: 'https://www.pexels.com/photo/photo-lavender-flower-field-under-pink-sky-1166209/' },
  { id: 'tulip-rainbow-field', cat: 'scenery', kind: 'photo', name: '郁金香彩虹田', sub: '风景 · 郁金', pos: '50% 60%', dim: 0.3, line: '一整片彩虹铺在地上，春天就该这么热闹。', credit: 'Siegfried Poepperl', license: 'Pexels License', sourceName: 'Pexels', source: 'https://www.pexels.com/photo/colorful-field-of-tulips-16693339/' },
  { id: 'sunflower-blue-sky', cat: 'scenery', kind: 'photo', name: '向日葵蓝天', sub: '风景 · 向日', pos: '55% 45%', dim: 0.28, line: '向日葵一抬头，阴天的心情都跟着亮了。', credit: 'Nikolett Emmert', license: 'Pexels License', sourceName: 'Pexels', source: 'https://www.pexels.com/photo/vibrant-sunflower-field-under-clear-blue-sky-33127481/' },
  { id: 'moraine-turquoise', cat: 'scenery', kind: 'photo', name: '梦莲湖蒂芙尼蓝', sub: '风景 · 梦莲', pos: '55% 50%', dim: 0.24, line: '这湖蓝得不像真的，但它偏偏是真的。', credit: 'Jaime Reimer', license: 'Pexels License', sourceName: 'Pexels', source: 'https://www.pexels.com/photo/beautiful-view-of-moraine-lake-2662116/' },
  { id: 'cinque-terre-coast', cat: 'scenery', kind: 'photo', name: '五渔村彩色海岸', sub: '风景 · 五渔', pos: '55% 45%', dim: 0.26, line: '彩色小房子挤在海边，像谁把糖果撒了一地。', credit: 'Grafixart_photo Samir BELHAMRA', license: 'Pexels License', sourceName: 'Pexels', source: 'https://www.pexels.com/photo/picturesque-colorful-village-on-hill-on-rocky-seashore-4254554/' },
  { id: 'maple-red-path', cat: 'scenery', kind: 'photo', name: '红枫石阶路', sub: '风景 · 红枫', pos: '50% 50%', dim: 0.3, line: '整条路都被红枫铺满了，走上去都舍不得踩。', credit: 'Thắng Văn', license: 'Pexels License', sourceName: 'Pexels', source: 'https://www.pexels.com/photo/14562696/' },
  { id: 'sahara-golden-dunes', cat: 'scenery', kind: 'photo', name: '撒哈拉金沙丘', sub: '风景 · 撒哈', pos: '50% 45%', dim: 0.28, line: '沙子金成这样，难怪人人都想去沙漠看一次日落。', credit: 'NaturEye Conservation', license: 'Pexels License', sourceName: 'Pexels', source: 'https://www.pexels.com/photo/golden-sahara-desert-dunes-at-sunset-28829635/' },
  { id: 'alpine-green-meadow', cat: 'scenery', kind: 'photo', name: '阿尔卑斯绿草甸', sub: '风景 · 阿尔', pos: '50% 45%', dim: 0.26, line: '雪山底下全是绿，眼睛一下子就放松了。', credit: 'PHILIPPE SERRAND', license: 'Pexels License', sourceName: 'Pexels', source: 'https://www.pexels.com/photo/meadow-with-flowers-and-mountains-behind-14125717/' },
  { id: 'anime-raiden-stars', cat: 'anime', kind: 'photo', name: '雷电摘星', sub: '动漫 · 原神', pos: '48% 38%', dim: 0.3, line: '雷电将军伸手去够星星，稻妻的夜空全是紫的。', credit: 'Wallhaven 收录', license: '来源站收录 · 原神', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/9mex11' },
  { id: 'anime-ganyu-window', cat: 'anime', kind: 'photo', name: '甘雨夜窗', sub: '动漫 · 原神', pos: '28% 40%', dim: 0.28, line: '甘雨坐在窗台上喝东西，窗外是下雨的城市夜景。', credit: 'Wallhaven 收录', license: '来源站收录 · 原神', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/72r8ry' },
  { id: 'anime-firefly-fireworks', cat: 'anime', kind: 'photo', name: '流萤烟火', sub: '动漫 · 崩坏星穹铁道', pos: '55% 45%', dim: 0.26, line: '流萤和星拿着仙女棒，烟花在身后炸开。', credit: 'Wallhaven 收录', license: '来源站收录 · 崩坏：星穹铁道', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/6dgmvl' },
  { id: 'anime-robin-doves', cat: 'anime', kind: 'photo', name: '知更鸟与白鸽', sub: '动漫 · 崩坏星穹铁道', pos: '48% 42%', dim: 0.24, line: '知更鸟坐在光圈里，白鸽绕着她飞。', credit: 'Wallhaven 收录', license: '来源站收录 · 崩坏：星穹铁道', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/x6yk5d' },
  { id: 'anime-nezuko-lotus', cat: 'anime', kind: 'photo', name: '祢豆子荷塘', sub: '动漫 · 鬼灭之刃', pos: '30% 42%', dim: 0.3, line: '祢豆子坐在荷塘边，蝴蝶停在刀边。', credit: 'Wallhaven 收录', license: '来源站收录 · 鬼灭之刃', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/zme9dg' },
  { id: 'anime-abydos-rooftop', cat: 'anime', kind: 'photo', name: '阿拜多斯天台', sub: '动漫 · 蔚蓝档案', pos: '55% 45%', dim: 0.22, line: '阿拜多斯五个人挤在天台边吃东西，蓝天底下吵吵闹闹。', credit: 'Wallhaven 收录', license: '来源站收录 · 蔚蓝档案', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/1pme81' },
  { id: 'anime-makima-red', cat: 'anime', kind: 'photo', name: '玛奇玛红底', sub: '动漫 · 电锯人', pos: '55% 40%', dim: 0.3, line: '一整面红，玛奇玛回头看你，手里还牵着链子。', credit: 'Wallhaven 收录', license: '来源站收录 · 电锯人', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/m3p2l8' },
  { id: 'anime-lappland-texas', cat: 'anime', kind: 'photo', name: '拉普兰德与德克萨斯', sub: '动漫 · 明日方舟', pos: '48% 42%', dim: 0.34, line: '拉普兰德和德克萨斯凑到镜头前比耶，白底干干净净。', credit: 'Wallhaven 收录', license: '来源站收录 · 明日方舟', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/7jlv9y' },
  { id: 'cartoon-hololive-airport', cat: 'cartoon', kind: 'photo', name: '机场五人组', sub: '卡通 · Hololive', pos: '50% 55%', dim: 0.2, line: '五个Q版小人拖着行李箱，在机场排队走。', credit: 'Wallhaven 收录', license: '来源站收录 · Hololive', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/je3z9w' },
  { id: 'cartoon-honkai-party', cat: 'cartoon', kind: 'photo', name: '星穹大合影', sub: '卡通 · 崩坏：星穹铁道', pos: '50% 45%', dim: 0.24, line: '帕姆站在正中间，列车组全员Q版大合影。', credit: 'Wallhaven 收录', license: '来源站收录 · 崩坏：星穹铁道', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/gpmd73' },
  { id: 'cartoon-shiroko-rainbow', cat: 'cartoon', kind: 'photo', name: '白子与彩虹', sub: '卡通 · 蔚蓝档案', pos: '28% 45%', dim: 0.22, line: 'Q版白子抱膝坐在晚霞里，头顶挂着彩虹。', credit: 'Wallhaven 收录', license: '来源站收录 · 蔚蓝档案', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/l8ddql' },
  { id: 'cartoon-onepiece-island', cat: 'cartoon', kind: 'photo', name: '草帽团海岛', sub: '卡通 · 海贼王', pos: '50% 55%', dim: 0.2, line: '草帽团Q版在海岛草地上扎营，泡泡飘满天。', credit: 'Wallhaven 收录', license: '来源站收录 · 海贼王', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/4l2832' },
  { id: 'cartoon-panzer-tanks', cat: 'cartoon', kind: 'photo', name: '坦克少女队', sub: '卡通 · 少女与战车', pos: '55% 50%', dim: 0.22, line: '一队Q版少女从坦克里探出头，排得整整齐齐。', credit: 'Wallhaven 收录', license: '来源站收录 · 少女与战车', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/456363' },
  { id: 'cartoon-touhou-quartet', cat: 'cartoon', kind: 'photo', name: '东方四人组', sub: '卡通 · 东方Project', pos: '50% 50%', dim: 0.2, line: '灵梦、魔理沙她们Q版登场，彩色拼块满屏。', credit: 'Wallhaven 收录', license: '来源站收录 · 东方Project', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/w5ml2x' },
  { id: 'cartoon-duck-crossing', cat: 'cartoon', kind: 'photo', name: '鸭子过马路', sub: '卡通 · 世界计划', pos: '50% 45%', dim: 0.2, line: '少女举着小旗，护送一队鸭子过马路。', credit: 'Wallhaven 收录', license: '来源站收录 · 世界计划', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/5yme91' },
  { id: 'cartoon-genshin-studio', cat: 'cartoon', kind: 'photo', name: '阿贝多画室', sub: '卡通 · 原神', pos: '50% 50%', dim: 0.24, line: '阿贝多Q版在画室里写生，荧和派蒙当模特。', credit: 'Wallhaven 收录', license: '来源站收录 · 原神', sourceName: 'Wallhaven', source: 'https://wallhaven.cc/w/jxdjqw' },
  { id: 'live-anime-frieren', cat: 'live', kind: 'live', base: 'anime-frieren', fx: 'stars', name: '芙莉莲星夜', sub: '动漫动态 · 芙莉莲', pos: '50% 50%', dim: 0.42, line: '星空、流星和萤火一起动，芙莉莲慢慢走。', credit: '', license: '', sourceName: '', source: '' },
  { id: 'live-anime-furina', cat: 'live', kind: 'live', base: 'anime-furina', fx: 'bubbles', name: '芙宁娜泡泡', sub: '动漫动态 · 原神', pos: '55% 42%', dim: 0.42, line: '泡泡和光斑往上飘，芙宁娜笑得眼睛弯弯。', credit: '', license: '', sourceName: '', source: '' },
  { id: 'live-anime-hutao', cat: 'live', kind: 'live', base: 'anime-hutao', fx: 'lanterns', name: '胡桃灯会夜', sub: '动漫动态 · 原神', pos: '52% 38%', dim: 0.42, line: '灯笼升起来，火星和烟花一起闪。', credit: '', license: '', sourceName: '', source: '' },
  { id: 'live-anime-nahida', cat: 'live', kind: 'live', base: 'anime-nahida', fx: 'leaves', name: '纳西妲叶光', sub: '动漫动态 · 原神', pos: '63% 30%', dim: 0.42, line: '叶子和阳光一起飘，纳西妲在取景框里眨眼。', credit: '', license: '', sourceName: '', source: '' },
  { id: 'live-anime-kafka', cat: 'live', kind: 'live', base: 'anime-kafka-silver', fx: 'rain', name: '天台紫霞雨', sub: '动漫动态 · 崩坏星穹铁道', pos: '45% 42%', dim: 0.42, line: '紫霞天台落细雨，霓虹光晕慢慢呼吸。', credit: '', license: '', sourceName: '', source: '' },
  { id: 'live-anime-nezha', cat: 'live', kind: 'live', base: 'anime-nezha', fx: 'waves', name: '哪吒踏浪花', sub: '动漫动态 · 国漫', pos: '48% 52%', dim: 0.42, line: '浪花泡沫和火星一起翻，哪吒踏浪而来。', credit: '', license: '', sourceName: '', source: '' },
  { id: 'live-anime-gojo', cat: 'live', kind: 'live', base: 'anime-gojo', fx: 'snow', name: '五条悟雪晶', sub: '动漫动态 · 咒术回战', pos: '58% 42%', dim: 0.42, line: '冰蓝雪晶飘落，墨镜侧脸冷得发亮。', credit: '', license: '', sourceName: '', source: '' },
  { id: 'live-anime-kimono', cat: 'live', kind: 'live', base: 'anime-kimono', fx: 'maple', name: '红枫和服秋', sub: '动漫动态 · 和风', pos: '68% 45%', dim: 0.42, line: '红枫叶一片片落，和服少女回头。', credit: '', license: '', sourceName: '', source: '' },
  { id: 'live-anime-crossing', cat: 'live', kind: 'live', base: 'anime-sea-crossing', fx: 'clouds', name: '海边道口夏', sub: '动漫动态 · 海边', pos: '50% 50%', dim: 0.42, line: '积云漂移、飞鸟掠过，海面闪着光。', credit: '', license: '', sourceName: '', source: '' },
  { id: 'live-anime-glowsea', cat: 'live', kind: 'live', base: 'anime-glow-sea', fx: 'glowwaves', name: '荧光海岸夜', sub: '动漫动态 · 夜海', pos: '35% 55%', dim: 0.42, line: '荧光浪一层层推，蓝光在脚边碎开。', credit: '', license: '', sourceName: '', source: '' },
  { id: 'live-anime-skygirl', cat: 'live', kind: 'live', base: 'anime-sky-girl', fx: 'petals', name: '云端少女风', sub: '动漫动态 · 夏日', pos: '52% 55%', dim: 0.42, line: '草坡上的风带着花瓣和云影一起走。', credit: '', license: '', sourceName: '', source: '' },
  { id: 'live-anime-ferris', cat: 'live', kind: 'live', base: 'anime-ferris', fx: 'sparkle', name: '摩天轮花束光', sub: '动漫动态 · 少女', pos: '55% 48%', dim: 0.42, line: '花瓣和星光绕着摩天轮慢慢转。', credit: '', license: '', sourceName: '', source: '' },
] as const;
export const PHOTO_WALLS = WALLS.filter((w) => w.kind === 'photo');
export const LIVE_WALLS = WALLS.filter((w) => w.kind === 'live');

// 项目：真实项目，链接可直接访问；新项目往这里加一条即可。
export const PROJECTS = [
  {
    name: `${profile.name} 的小站（本博客）`,
    desc: '就是你现在看的这个站。Astro 搭的，有星图导航、音乐播放器，推代码自动部署。',
    url: 'https://github.com/LOONG-ZY/loong-blog',
    site: 'https://lo-ong.us.ci/',
    tags: ['Astro', 'TypeScript', 'GitHub Pages'],
    status: '持续更新',
    cover: 'pink-clouds',
  },
  {
    name: '桌面工具箱收藏',
    desc: '我收藏的远程、代理和效率工具，哪些留下了、哪些删了，记在工具箱分类里。',
    url: 'https://github.com/LOONG-ZY',
    site: '',
    tags: ['工具', '效率', '搞机'],
    status: '持续整理',
    cover: 'anime-glow-sea',
  },
];

// 友链：真实站点；新朋友往这里加一条即可。
export const FRIENDS = [
  { name: '松坂日记', desc: '本站的样子参考了它，质感确实好。', url: 'https://blog.mysqil.com', glyph: '松' },
  { name: 'RyuChan', desc: '我 Star 的博客模板，这个站的起点就是它。', url: 'https://github.com/kobaridev/RyuChan', glyph: 'R' },
  { name: 'Astro', desc: '本站用的框架，官网在这儿。', url: 'https://astro.build', glyph: 'A' },
  { name: 'Xiaozhang', desc: '没有后端没有数据库，文字和图片都老实躺在 GitHub 仓库里。', url: 'https://blog.131714.xyz/', glyph: 'X' },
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

// 相册：60 张精选主题（风景/动漫/卡通各 20），署名与来源都在 caption 里。
export const GALLERY = PHOTO_WALLS.map((w) => ({
  id: w.id,
  cat: w.cat,
  src: `/wallpapers/${w.id}.webp`,
  title: w.name,
  caption: `${w.line} 作者/摄影：${w.credit} · ${w.license} · ${w.sourceName}`,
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
  { kind: '番剧', title: '葬送的芙莉莲', meta: '番剧', status: '在看', progress: 62, rating: 5, note: '我喜欢芙莉莲的慢，这个站的画风一半是跟她学的。', cover: 'anime-sky-girl' },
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
  repoId: 'R_kgDOWTF4uQ',
  category: '留言板',
  categoryId: 'DIC_kwDOWTF4uc4DN6L_',
};
