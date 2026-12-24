// 全站统一图标库：内联 SVG，24x24 视图，线条 1.8px、圆角端点，
// 颜色跟随 currentColor（明暗模式与主题主色自动适配），16px 下仍清晰。
// 用法（Astro）：import { icon } from '../lib/icons'; <span set:html={icon('search')} />
// 用法（TS/JS 字符串）：icon('play') 返回 <svg …>…</svg> 字符串，可直接拼进 innerHTML。
// 新增图标只往 ICONS 里加一个名字，不在各处手写 <svg>。

const P = (inner: string, filled = false) =>
  `<svg class="ic" viewBox="0 0 24 24" width="18" height="18" fill="${filled ? 'currentColor' : 'none'}" stroke="${filled ? 'none' : 'currentColor'}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${inner}</svg>`;

export const ICONS: Record<string, string> = {
  home: P('<path d="M3 11.5 12 3.5l9 8"/><path d="M5.5 10.5V21h13v-10.5"/><path d="M10 21v-6h4v6"/>'),
  music: P('<path d="M9 18.5V6.5l10-2v11"/><circle cx="6.8" cy="18.5" r="2.3"/><circle cx="16.8" cy="15.5" r="2.3"/>'),
  film: P('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M3 7l2.2-3.5h13.6L21 7"/><path d="M7.5 7v13M16.5 7v13"/><path d="M3 12.5h18"/>'),
  star: P('<path d="M12 2.5c.8 4.6 2.9 6.7 7.5 7.5-4.6.8-6.7 2.9-7.5 7.5-.8-4.6-2.9-6.7-7.5-7.5 4.6-.8 6.7-2.9 7.5-7.5Z"/>', true),
  // 站标：四角星 + 下面一本翻开的书页，16px 下也能看出来是什么
  logo: '<svg class="ic" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 1.8c.6 3.2 2 4.6 5.2 5.2-3.2.6-4.6 2-5.2 5.2-.6-3.2-2-4.6-5.2-5.2 3.2-.6 4.6-2 5.2-5.2Z" fill="currentColor" stroke="none"/><path d="M3.5 15.2c2.7-1.2 5.6-1.2 8.5.7 2.9-1.9 5.8-1.9 8.5-.7v5.2c-2.7-1.2-5.6-1.2-8.5.7-2.9-1.9-5.8-1.9-8.5-.7Z"/><path d="M12 15.9v5.2"/></svg>',
  volume: P('<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5H4Z" fill="currentColor" stroke="none"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>'),
  mute: P('<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5H4Z" fill="currentColor" stroke="none"/><path d="m15.5 9.5 5 5M20.5 9.5l-5 5"/>'),
  sparkle: P('<path d="M12 3c.6 3.4 2.1 4.9 5.5 5.5-3.4.6-4.9 2.1-5.5 5.5-.6-3.4-2.1-4.9-5.5-5.5C9.9 7.9 11.4 6.4 12 3Z"/><path d="M18.5 15.5c.4 1.9 1.2 2.7 3 3-1.8.4-2.6 1.2-3 3-.4-1.8-1.2-2.6-3-3 1.8-.3 2.6-1.1 3-3Z"/>', true),
  projects: P('<path d="M12 2.5c.8 4.6 2.9 6.7 7.5 7.5-4.6.8-6.7 2.9-7.5 7.5-.8-4.6-2.9-6.7-7.5-7.5 4.6-.8 6.7-2.9 7.5-7.5Z"/>'),
  tools: P('<path d="M14.5 6.5a4.2 4.2 0 0 1 5.6-4L17.5 5l1.5 1.5 2.6-2.6a4.2 4.2 0 0 1-5.6 5.6L7 18.5a2.1 2.1 0 0 1-3-3l9-9Z"/>'),
  heart: P('<path d="M12 20.5S3.5 15.5 3.5 9.6a4.6 4.6 0 0 1 8.5-2.4 4.6 4.6 0 0 1 8.5 2.4c0 5.9-8.5 10.9-8.5 10.9Z"/>'),
  pen: P('<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1Z"/><path d="M13.5 7.5l3 3"/>'),
  mail: P('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/>'),
  moon: P('<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z"/>'),
  sun: P('<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5 5l1.7 1.7M17.3 17.3 19 19M19 5l-1.7 1.7M6.7 17.3 5 19"/>'),
  search: P('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>'),
  menu: P('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  close: P('<path d="m6 6 12 12M18 6 6 18"/>'),
  image: P('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="m4.5 18 5-5 3.5 3.5 3-3 3.5 3.5"/>'),
  radio: P('<rect x="3" y="10" width="18" height="10" rx="2"/><path d="M7.5 10 12 4l1.5 3"/><circle cx="8.5" cy="15" r="1.6"/><path d="M14.5 13.5h3M14.5 16.5h3"/>'),
  book: P('<path d="M12 6.5C10.5 5 8.5 4.5 4 4.5v14c4.5 0 6.5.5 8 2 1.5-1.5 3.5-2 8-2v-14c-4.5 0-6.5.5-8 2Z"/><path d="M12 6.5v14"/>'),
  archive: P('<rect x="3" y="4" width="18" height="4.5" rx="1"/><path d="M5 8.5V20h14V8.5"/><path d="M10 12.5h4"/>'),
  folder: P('<path d="M3.5 6.5A2.5 2.5 0 0 1 6 4h4l2 2.5h6A2.5 2.5 0 0 1 20.5 9v8.5a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 17.5v-11Z"/>'),
  headphones: P('<path d="M4.5 15a7.5 7.5 0 0 1 15 0"/><rect x="3" y="14" width="4" height="6.5" rx="1.8"/><rect x="17" y="14" width="4" height="6.5" rx="1.8"/>'),
  leaf: P('<path d="M5 19C5 9.5 11 4.5 20 4.5c0 9-5 14-13.5 14.5"/><path d="M5 19c2.5-5 6-8.5 10-10.5"/>'),
  sliders: P('<path d="M5 6.5h14M5 12h14M5 17.5h14"/><circle cx="9.5" cy="6.5" r="2.2" fill="var(--bg,#fff)"/><circle cx="15" cy="12" r="2.2" fill="var(--bg,#fff)"/><circle cx="8" cy="17.5" r="2.2" fill="var(--bg,#fff)"/>'),
  dice: P('<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><circle cx="8.5" cy="8.5" r="1.3" fill="currentColor" stroke="none"/><circle cx="15.5" cy="15.5" r="1.3" fill="currentColor" stroke="none"/><circle cx="15.5" cy="8.5" r="1.3" fill="currentColor" stroke="none"/><circle cx="8.5" cy="15.5" r="1.3" fill="currentColor" stroke="none"/>'),
  pin: P('<path d="M12 21s-6.5-5.6-6.5-10.5a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21Z"/><circle cx="12" cy="10.5" r="2.3"/>'),
  link: P('<path d="M10 14a4.5 4.5 0 0 0 6.4.4l2.6-2.6a4.5 4.5 0 0 0-6.4-6.4l-1.4 1.4"/><path d="M14 10a4.5 4.5 0 0 0-6.4-.4L5 12.2a4.5 4.5 0 0 0 6.4 6.4l1.4-1.4"/>'),
  download: P('<path d="M12 4v11"/><path d="m7 11 5 5 5-5"/><path d="M4.5 20.5h15"/>'),
  replay: P('<path d="M4.5 8.5A8 8 0 1 1 4 13.5"/><path d="M4.5 3.5v5h5"/>'),
  play: P('<path d="M8 5.5v13l11-6.5-11-6.5Z"/>', true),
  pause: P('<rect x="6.5" y="5" width="4" height="14" rx="1.2" fill="currentColor" stroke="none"/><rect x="13.5" y="5" width="4" height="14" rx="1.2" fill="currentColor" stroke="none"/>'),
  prev: P('<path d="M6 5.5v13"/><path d="M19 6.5v11L9.5 12l9.5-5.5Z"/>', true),
  next: P('<path d="M18 5.5v13"/><path d="M5 6.5v11l9.5-5.5L5 6.5Z"/>', true),
  chevronDown: P('<path d="m6 9.5 6 6 6-6"/>'),
  chevronUp: P('<path d="m6 14.5 6-6 6 6"/>'),
  arrowRight: P('<path d="M4.5 12h15"/><path d="m14 6.5 5.5 5.5-5.5 5.5"/>'),
  arrowLeft: P('<path d="M19.5 12h-15"/><path d="m10 6.5-5.5 5.5L10 17.5"/>'),
  arrowUp: P('<path d="M12 19.5v-15"/><path d="m6.5 10 5.5-5.5L17.5 10"/>'),
  check: P('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  copy: P('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5"/>'),
  clock: P('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3.5 2"/>'),
  key: P('<circle cx="8" cy="14.5" r="4.5"/><path d="m11.5 11 8-8"/><path d="m16.5 6 2.5 2.5M14 8.5l2 2"/>'),
  palette: P('<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.4 0 2-.8 2-1.8 0-1.4-1.5-1.6-1.5-3 0-1.2 1-2.2 2.5-2.2H17a3.5 3.5 0 0 0 3.5-3.5C20.5 6.6 16.6 3.5 12 3.5Z"/><circle cx="7.5" cy="11" r="1.2" fill="currentColor" stroke="none"/><circle cx="11" cy="7.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="15.5" cy="8.5" r="1.2" fill="currentColor" stroke="none"/>'),
  code: P('<path d="m8.5 8-4 4 4 4M15.5 8l4 4-4 4"/>'),
  text: P('<path d="M5 6.5h14M5 12h14M5 17.5h9"/>'),
  coffee: P('<path d="M4.5 9.5h13V15a5 5 0 0 1-5 5h-3a5 5 0 0 1-5-5V9.5Z"/><path d="M17.5 10.5h1.5a2.8 2.8 0 0 1 0 5.5h-1.5"/><path d="M8 6.5c0-1.2 1-1.4 1-2.5M12 6.5c0-1.2 1-1.4 1-2.5"/>'),
  smile: P('<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0"/><circle cx="9" cy="9.5" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="9.5" r="1" fill="currentColor" stroke="none"/>'),
  cloudSun: P('<circle cx="8.5" cy="8.5" r="3.2"/><path d="M8.5 2.5v1.6M2.5 8.5h1.6M4.4 4.4l1.1 1.1M12.6 4.4l-1.1 1.1"/><path d="M10 19.5h8.5a3 3 0 0 0 .6-5.9 4.2 4.2 0 0 0-8-1.3 3.4 3.4 0 0 0-1.1 7.2Z"/>'),
  cloud: P('<path d="M7 19.5h10.5a3.8 3.8 0 0 0 .7-7.5 5.2 5.2 0 0 0-10-1.6A4.2 4.2 0 0 0 7 19.5Z"/>'),
  rain: P('<path d="M7 14.5h10.5a3.8 3.8 0 0 0 .7-7.5 5.2 5.2 0 0 0-10-1.6A4.2 4.2 0 0 0 7 14.5Z"/><path d="M8.5 17.5 7.5 20M12.5 17.5l-1 2.5M16.5 17.5l-1 2.5"/>'),
  snow: P('<path d="M7 13.5h10.5a3.8 3.8 0 0 0 .7-7.5 5.2 5.2 0 0 0-10-1.6A4.2 4.2 0 0 0 7 13.5Z"/><path d="m9.5 17 1 1M14.5 17l-1 1M12 16.5v3"/>'),
  thunder: P('<path d="M7 14.5h10.5a3.8 3.8 0 0 0 .7-7.5 5.2 5.2 0 0 0-10-1.6A4.2 4.2 0 0 0 7 14.5Z"/><path d="M12.5 15.5 10 20h4.5L12 24" stroke-width="1.6"/>'),
  telescope: P('<path d="m4 20 3.5-1L17 9.5 14.5 7 5 16.5 4 20Z"/><path d="m14.5 7 2.5-2.5L20.5 8 18 10.5"/><path d="M8 14.5 12.5 19"/>'),
  compass: P('<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>'),
  rocket: P('<path d="M12 2.5c3 2 4.5 5 4.5 8.5l2.5 3.5-4 .5a5.5 5.5 0 0 1-6 0l-4-.5L7.5 11c0-3.5 1.5-6.5 4.5-8.5Z"/><circle cx="12" cy="9" r="1.8"/><path d="M9.5 15.5c-.8 1.8-1 3.5-1 5 1.5-.5 2.8-1.2 3.5-2.5M14.5 15.5c.8 1.8 1 3.5 1 5-1.5-.5-2.8-1.2-3.5-2.5"/>'),
  wand: P('<path d="m5 19 2-2M14.5 3.5l6 6M15.5 5.5l3 3"/><path d="M12 3.5c.4 1.8 1 2.4 2.8 2.8-1.8.4-2.4 1-2.8 2.8-.4-1.8-1-2.4-2.8-2.8 1.8-.4 2.4-1 2.8-2.8Z"/>'),
  fullscreen: P('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
  rotate: P('<path d="M4.5 8.5A8 8 0 1 1 4 13.5"/><path d="M4.5 3.5v5h5"/>'),
  grid: P('<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>'),
  user: P('<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>'),
  settings: P('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8"/>'),
  plus: P('<path d="M12 5v14M5 12h14"/>'),
  upload: P('<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M4.5 20.5h15"/>'),
  external: P('<path d="M14 4.5h5.5V10"/><path d="M19.5 4.5 11 13"/><path d="M19 14.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 3 19V6a1.5 1.5 0 0 1 1.5-1.5H9"/>'),
  quote: P('<path d="M6 15.5c-1.8 0-3-1.4-3-3.2C3 8.6 5.6 6 9 5.5l.5 1.6C7 7.6 5.6 9 5.4 10.8c.3-.2.8-.3 1.3-.3 1.5 0 2.6 1.2 2.6 2.6 0 1.4-1.2 2.4-3.3 2.4ZM18 15.5c-1.8 0-3-1.4-3-3.2 0-3.7 2.6-6.3 6-6.8l.5 1.6c-2.5.5-3.9 1.9-4.1 3.7.3-.2.8-.3 1.3-.3 1.5 0 2.6 1.2 2.6 2.6 0 1.4-1.2 2.4-3.3 2.4Z"/>', true),
  calendar: P('<rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
  mic: P('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5"/>'),
  disc: P('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.5"/>'),
  volume: P('<path d="M4 10v4h3.5L12 18.5v-13L7.5 10H4Z"/><path d="M15.5 9.5a4 4 0 0 1 0 5M18 7.5a7.5 7.5 0 0 1 0 9"/>'),
  eye: P('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>'),
  layers: P('<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3.5 13.5 8.5 4.7 8.5-4.7"/>'),
  shuffle: P('<path d="M3.5 6.5h4l9 11h4M3.5 17.5h4l2.5-3M13.5 6.5H20M17.5 3.5l3 3-3 3M17.5 14.5l3 3-3 3"/>'),
  bookmark: P('<path d="M6.5 3.5h11V21L12 16.5 6.5 21V3.5Z"/>'),
  send: P('<path d="M21 3.5 10.5 14M21 3.5 14 21l-3.5-7L3 10.5 21 3.5Z"/>'),
  info: P('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5"/><circle cx="12" cy="8" r="1" fill="currentColor" stroke="none"/>'),
  warning: P('<path d="M12 4 2.5 20h19L12 4Z"/><path d="M12 10v4.5"/><circle cx="12" cy="17.2" r="1" fill="currentColor" stroke="none"/>'),
  bulb: P('<path d="M9.5 18h5M10.5 21h3"/><path d="M12 3a6 6 0 0 0-3.5 10.8c.8.6 1 1.2 1 2.2h5c0-1 .2-1.6 1-2.2A6 6 0 0 0 12 3Z"/>'),
  shield: P('<path d="M12 3 5 5.5v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9v-6L12 3Z"/>'),
  github: P('<path d="M9 19c-3.5.5-4.5-1.5-4.5-1.5L3 14.5l3-1c.5-1 1.5-2 3-2.5L9 8.5c1-1 2.5-1.5 3.5-1.5S15 7.5 16 8.5l.5 2.5c1.5.5 2.5 1.5 3 2.5l3 1-1.5 3s-1 2-4.5 1.5"/><path d="M9 19c0 1.5.5 2.5 1.5 3M15 19c0 1.5-.5 2.5-1.5 3"/>'),
  tomato: P('<circle cx="12" cy="13.5" r="7.5"/><path d="M12 6c-1-2-3-3-5-3 1 2 2 3.5 4 4M12 6c.5-2 2-3.5 4-4-.5 2-1.5 3.5-3 4"/>'),
  searchDoc: P('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/><path d="M8.5 11h5"/>'),
  keyboard: P('<rect x="3" y="7" width="18" height="11" rx="2"/><path d="M6.5 10.5h1M10.5 10.5h1M14.5 10.5h1M7.5 14h9"/>'),
  stop: P('<rect x="6.5" y="6.5" width="11" height="11" rx="1.5" fill="currentColor" stroke="none"/>'),
};

/** 返回单个图标的 svg 字符串；size 为 px（默认 18）。*/
export function icon(name: string, size = 18): string {
  const svg = ICONS[name] ?? ICONS.star;
  return svg.replace('width="18" height="18"', `width="${size}" height="${size}"`);
}

/** 图标名是否在库里。*/
export function hasIcon(name: string): boolean {
  return name in ICONS;
}

/** 短札心情（如 "🖼 换壁纸"）→ 图标名；内容文件里的 emoji 前缀不动，只在渲染时换掉。*/
export function moodIcon(mood: string): string {
  const label = mood.replace(/^[^\p{L}\p{N}]+/u, '').trim();
  if (label.includes('整理')) return 'tools';
  if (label.includes('听歌')) return 'music';
  if (label.includes('壁纸')) return 'image';
  if (label.includes('折腾')) return 'sparkle';
  if (label.includes('发呆')) return 'coffee';
  if (label.includes('夜里')) return 'moon';
  if (label.includes('记一下')) return 'pin';
  if (label.includes('还不错')) return 'smile';
  return 'star';
}

/** 去掉心情字符串开头的 emoji 前缀，只留文字（如 "🖼 换壁纸" → "换壁纸"）。*/
export function moodLabel(mood: string): string {
  return mood.replace(/^[^\p{L}\p{N}]+/u, '').trim() || mood;
}
