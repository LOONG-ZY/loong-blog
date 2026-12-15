/* 星辰探索引擎 v2：原生 Canvas，原创实现，零依赖。
   首页首屏即大星图导航，深链 ?focus/?q/?constellation 在首页处理。
   流畅策略：
   - 背景星按深度预渲染进 3 张离屏层画布，每帧只贴 3 张图（不再逐颗画几千星）
   - 星云预渲染、节点辉光/行星用精灵图缓存（不再每帧 createRadialGradient）
   - 相机 target/current 双状态 + 帧率无关阻尼插值：缩放/平移/旋转都滑行而非跳变
   - 拖拽惯性、旋转惯性、双指捏合跟手；HUD/小地图降频；标签宽度缓存
   - FPS 监测自动降级（降 DPR → 减闪烁/星尘 → 稀疏星层），不可见暂停
   新颖玩法：语义缩放、跃迁转场、鼠标引力星尘、连星成图、流星许愿、巡游旁白、小地图。 */

import { navigate } from 'astro:transitions/client';

export interface StarNode {
  id: string;
  kind: 'post' | 'note' | 'beacon';
  title: string;
  category: string;
  date?: string;
  desc: string;
  href: string;
  tags?: string[];
  glyph?: string;
}

const CAT_COLORS = ['#ffd98a', '#8affc1', '#ffb7d5', '#8ad8ff', '#c4a6ff', '#ffa07a', '#a6f0ff', '#f9f871'];
const STAR_TINTS = ['255,255,255', '255,240,214', '214,232,255', '255,214,224', '210,255,232', '232,222,255'];
const WISHES = [
  '愿你收集到的每一页魔法，都在需要时发光。',
  'Pelan-pelan saja —— 慢慢来，星星也在慢慢转。',
  '愿歌单里下一首，正好是你想听的。',
  '所谓旅行，就是把没什么用的瞬间收集起来。',
  '愿今天的你，比昨天多认识一个词。',
  '星星不赶时间，你也不必。',
];

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const smooth = (lo: number, hi: number, v: number) => {
  const t = clamp((v - lo) / (hi - lo), 0, 1);
  return t * t * (3 - 2 * t);
};
const escapeHtml = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

interface Cam { x: number; y: number; lz: number; rot: number }
interface Placed extends StarNode {
  x: number; y: number; r: number; color: string;
  label: string; labelW: number; descLines: string[];
}
interface Meteor { x: number; y: number; vx: number; vy: number; life: number; max: number }
interface Dust { x: number; y: number; px: number; py: number; vx: number; vy: number; life: number; hue: string }

/* 辉光精灵图缓存：同色只生成一次，之后全是 drawImage */
const spriteCache = new Map<string, HTMLCanvasElement>();
function glowSprite(color: string): HTMLCanvasElement {
  let s = spriteCache.get(color);
  if (s) return s;
  s = document.createElement('canvas');
  s.width = s.height = 128;
  const c = s.getContext('2d')!;
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, color);
  g.addColorStop(0.22, `${color}66`);
  g.addColorStop(1, `${color}00`);
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  spriteCache.set(color, s);
  return s;
}
function planetSprite(color: string): HTMLCanvasElement {
  const key = `planet:${color}`;
  let s = spriteCache.get(key);
  if (s) return s;
  s = document.createElement('canvas');
  s.width = s.height = 128;
  const c = s.getContext('2d')!;
  const g = c.createRadialGradient(44, 42, 6, 64, 64, 62);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.35, color);
  g.addColorStop(1, '#141c44');
  c.fillStyle = g;
  c.beginPath(); c.arc(64, 64, 60, 0, Math.PI * 2); c.fill();
  spriteCache.set(key, s);
  return s;
}
function tintSprite(tint: string): HTMLCanvasElement {
  const key = `tint:${tint}`;
  let s = spriteCache.get(key);
  if (s) return s;
  s = document.createElement('canvas');
  s.width = s.height = 64;
  const c = s.getContext('2d')!;
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, `rgba(${tint},1)`);
  g.addColorStop(0.3, `rgba(${tint},.55)`);
  g.addColorStop(1, `rgba(${tint},0)`);
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  spriteCache.set(key, s);
  return s;
}

export function initStarMap(root: HTMLElement) {
  if (root.dataset.bound) return;
  root.dataset.bound = '1';
  const canvas = root.querySelector<HTMLCanvasElement>('[data-star-canvas]')!;
  const ctx = canvas.getContext('2d', { alpha: true })!;
  const tip = root.querySelector<HTMLElement>('[data-star-tip]')!;
  const card = root.querySelector<HTMLElement>('[data-star-card]')!;
  const hud = root.querySelector<HTMLElement>('[data-star-hud]')!;
  const searchInput = root.querySelector<HTMLInputElement>('[data-star-search]')!;
  const searchList = root.querySelector<HTMLElement>('[data-star-results]')!;
  const subtitle = root.querySelector<HTMLElement>('[data-star-subtitle]')!;
  const wishToast = root.querySelector<HTMLElement>('[data-star-wishtoast]')!;
  const warpFlash = root.querySelector<HTMLElement>('[data-star-warpflash]')!;
  const minimap = root.querySelector<HTMLCanvasElement>('[data-star-minimap]')!;
  const mmCtx = minimap.getContext('2d')!;
  let nodesIn: StarNode[] = [];
  try { nodesIn = JSON.parse(root.querySelector('[data-star-data]')?.textContent || '[]'); } catch { /* 空星图保留背景 */ }

  const reduced = document.documentElement.dataset.motion === 'reduce'
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const ac = new AbortController();
  const { signal } = ac;

  /* ---------- 内容星布局：分类星座 + 短札内圈 + 板块行星外圈 ---------- */
  const cats = [...new Set(nodesIn.filter((n) => n.kind === 'post').map((n) => n.category))];
  const catCenter = new Map<string, { x: number; y: number; color: string }>();
  cats.forEach((c, i) => {
    const a = (i / Math.max(1, cats.length)) * Math.PI * 2 - Math.PI / 2;
    const R = 520 + (i % 2) * 120;
    catCenter.set(c, { x: Math.cos(a) * R, y: Math.sin(a) * R * 0.76, color: CAT_COLORS[i % CAT_COLORS.length] });
  });
  const perCat = new Map<string, number>();
  let noteI = 0, beaconI = 0;
  const beaconTotal = nodesIn.filter((n) => n.kind === 'beacon').length;
  const noteTotal = nodesIn.filter((n) => n.kind === 'note').length;
  const wrapDesc = (s: string) => {
    const lines: string[] = [];
    let cur = '';
    for (const ch of s) {
      cur += ch;
      if (cur.length >= 20) { lines.push(cur); cur = ''; if (lines.length === 2) break; }
    }
    if (cur && lines.length < 2) lines.push(cur);
    if (lines.length === 2 && s.length > 40) lines[1] = `${lines[1].slice(0, 19)}…`;
    return lines;
  };
  const nodes: Placed[] = nodesIn.map((n) => {
    let x = 0, y = 0, r = 5, color = '#fff';
    if (n.kind === 'post') {
      const c = catCenter.get(n.category)!;
      const i = perCat.get(n.category) || 0;
      perCat.set(n.category, i + 1);
      const a = i * 2.39996 + 0.6;
      const d = i === 0 ? 0 : 92 + i * 60;
      x = c.x + Math.cos(a) * d; y = c.y + Math.sin(a) * d * 0.8; r = 5.4; color = c.color;
    } else if (n.kind === 'note') {
      const a = (noteI++ / Math.max(1, noteTotal)) * Math.PI * 2 + 0.35;
      const R = 262 + (noteI % 3) * 40;
      x = Math.cos(a) * R; y = Math.sin(a) * R * 0.76; r = 3.1; color = '#cfe8ff';
    } else {
      const a = (beaconI++ / Math.max(1, beaconTotal)) * Math.PI * 2 + 0.18;
      x = Math.cos(a) * 980; y = Math.sin(a) * 980 * 0.72; r = 11; color = CAT_COLORS[(beaconI + 2) % CAT_COLORS.length];
    }
    const label = n.title.length > 16 ? `${n.title.slice(0, 16)}…` : n.title;
    return { ...n, x, y, r, color, label, labelW: 0, descLines: wrapDesc(n.desc) };
  });
  const constellations = cats.map((c) => ({
    name: c, center: catCenter.get(c)!,
    stars: nodes.filter((n) => n.kind === 'post' && n.category === c),
  }));
  const byId = new Map(nodes.map((n) => [n.id, n]));

  /* ---------- 背景星层：预渲染离屏画布，每帧贴图 ---------- */
  const EXT_X = 2050, EXT_Y = 1560, LAYER_SCALE = 0.58;
  const DEPTHS = [0.3, 0.56, 1];
  let density = document.documentElement.dataset.stars === 'rich' ? 1.6
    : document.documentElement.dataset.stars === 'off' ? 0.55 : 1;
  let quality = 0; // 0 流畅 / 1 均衡 / 2 省电 / 3 极简，FPS 不足自动升
  let layers: HTMLCanvasElement[] = [];
  let twinkles: { x: number; y: number; r: number; tint: string; phase: number; speed: number }[] = [];
  let streakSample: { x: number; y: number }[] = [];
  let bgCount = 0;

  function buildLayers() {
    const rand = rng(20261215);
    const area = Math.max(360, root.clientWidth) * Math.max(480, root.clientHeight);
    const cores = navigator.hardwareConcurrency || 4;
    const perf = cores <= 4 ? 0.72 : 1;
    const sparse = quality >= 3 ? 0.5 : 1;
    const total = Math.round(clamp(area / 240, 1700, 4400) * density * perf * sparse);
    bgCount = total;
    layers = DEPTHS.map(() => {
      const c = document.createElement('canvas');
      c.width = Math.round(EXT_X * 2 * LAYER_SCALE);
      c.height = Math.round(EXT_Y * 2 * LAYER_SCALE);
      return c;
    });
    const lctx = layers.map((c) => {
      const x = c.getContext('2d')!;
      x.scale(LAYER_SCALE, LAYER_SCALE);
      x.translate(EXT_X, EXT_Y);
      return x;
    });
    twinkles = [];
    streakSample = [];
    for (let i = 0; i < total; i++) {
      let x: number, y: number;
      if (rand() < 0.62) {
        const arm = Math.floor(rand() * 3);
        const r = Math.pow(rand(), 1.6) * 1680;
        const a = arm * ((Math.PI * 2) / 3) + r * 0.0016 + (rand() - 0.5) * (0.55 - r / 4200);
        x = Math.cos(a) * r; y = Math.sin(a) * r * 0.72;
      } else {
        const a = rand() * Math.PI * 2;
        const r = Math.sqrt(rand()) * 1900;
        x = Math.cos(a) * r; y = Math.sin(a) * r * 0.76;
      }
      const layerIdx = rand() < 0.45 ? 0 : rand() < 0.64 ? 1 : 2;
      const depth = DEPTHS[layerIdx];
      const r = (0.55 + Math.pow(rand(), 2.6) * 2.0) * (0.6 + depth * 0.55);
      const tint = STAR_TINTS[Math.floor(rand() * STAR_TINTS.length)];
      const base = 0.35 + rand() * 0.65;
      const c = lctx[layerIdx];
      if (r > 1.55) {
        const size = r * 7;
        c.globalAlpha = base;
        c.drawImage(tintSprite(tint), x - size / 2, y - size / 2, size, size);
        c.globalAlpha = 1;
        if (r > 1.95) { // 亮星十字光芒，一并预渲染
          c.strokeStyle = `rgba(${tint},${(base * 0.4).toFixed(3)})`;
          c.lineWidth = 1;
          const L = r * 5.2;
          c.beginPath();
          c.moveTo(x - L, y); c.lineTo(x + L, y);
          c.moveTo(x, y - L); c.lineTo(x, y + L);
          c.stroke();
        }
        if (layerIdx === 2 && twinkles.length < 230) {
          twinkles.push({ x, y, r: r * 3.4, tint, phase: rand() * Math.PI * 2, speed: 0.7 + rand() * 2.1 });
        }
      } else {
        c.fillStyle = `rgba(${tint},${base.toFixed(3)})`;
        c.fillRect(x - r / 2, y - r / 2, r, r);
      }
      if (i % 14 === 0 && streakSample.length < 320) streakSample.push({ x, y });
    }
  }

  /* 星云预渲染 */
  const nebula = document.createElement('canvas');
  nebula.width = nebula.height = 1024;
  {
    const nctx = nebula.getContext('2d')!;
    const rand = rng(777);
    const hues: [number, number, number][] = [[124, 92, 246], [34, 211, 238], [244, 114, 182], [52, 211, 153], [251, 191, 36], [96, 165, 250]];
    for (let i = 0; i < 26; i++) {
      const [r, g, b] = hues[i % hues.length];
      const x = 512 + (rand() - 0.5) * 760, y = 512 + (rand() - 0.5) * 560;
      const rad = 90 + rand() * 260;
      const grad = nctx.createRadialGradient(x, y, 0, x, y, rad);
      grad.addColorStop(0, `rgba(${r},${g},${b},${0.15 + rand() * 0.13})`);
      grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
      nctx.fillStyle = grad;
      nctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    nctx.save();
    nctx.translate(512, 512); nctx.rotate(-0.42);
    const band = nctx.createLinearGradient(0, -190, 0, 190);
    band.addColorStop(0, 'rgba(200,215,255,0)');
    band.addColorStop(0.5, 'rgba(215,226,255,0.19)');
    band.addColorStop(1, 'rgba(200,215,255,0)');
    nctx.fillStyle = band;
    nctx.fillRect(-720, -190, 1440, 380);
    nctx.restore();
  }

  /* ---------- 相机：target/current 阻尼滑行 ---------- */
  let W = 0, H = 0, dpr = 1;
  const fitZoom = () => clamp(Math.min(W / 2250, H / 1680), 0.17, 0.74);
  const cam: Cam = { x: 0, y: 0, lz: Math.log(0.55), rot: 0 };
  const tgt: Cam = { ...cam };
  let homeInit = false;
  const zoomOf = (c: Cam) => Math.exp(c.lz);
  function project(x: number, y: number, depth = 1) {
    const z = zoomOf(cam);
    const dx = (x - cam.x * depth) * z, dy = (y - cam.y * depth) * z;
    const cos = Math.cos(cam.rot), sin = Math.sin(cam.rot);
    return { x: W / 2 + dx * cos - dy * sin, y: H / 2 + dx * sin + dy * cos };
  }
  function unproject(px: number, py: number, c: Cam) {
    const dx = px - W / 2, dy = py - H / 2;
    const cos = Math.cos(-c.rot), sin = Math.sin(-c.rot);
    const z = zoomOf(c);
    return { x: c.x + (dx * cos - dy * sin) / z, y: c.y + (dx * sin + dy * cos) / z };
  }
  function zoomAnchor(px: number, py: number, deltaLz: number) {
    const before = unproject(px, py, tgt);
    tgt.lz = clamp(tgt.lz + deltaLz, Math.log(0.16), Math.log(4.4));
    const after = unproject(px, py, tgt);
    tgt.x += before.x - after.x; tgt.y += before.y - after.y;
  }
  function panScreen(dx: number, dy: number) {
    const a = unproject(W / 2, H / 2, tgt);
    const b = unproject(W / 2 + dx, H / 2 + dy, tgt);
    tgt.x -= b.x - a.x; tgt.y -= b.y - a.y;
  }

  function resize() {
    const rect = root.getBoundingClientRect();
    const cap = quality >= 2 ? 1 : quality === 1 ? 1.25 : window.innerWidth < 720 ? 1.5 : 1.75;
    dpr = Math.min(window.devicePixelRatio || 1, cap);
    W = Math.max(300, rect.width); H = Math.max(420, rect.height);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = `${W}px`; canvas.style.height = `${H}px`;
    if (!homeInit) {
      homeInit = true;
      cam.lz = tgt.lz = Math.log(fitZoom());
      buildLayers();
    }
    if (reduced) draw(performance.now());
  }

  /* ---------- 状态 ---------- */
  let rotating = !reduced;
  let effects = true;
  let dragMode: 'pan' | 'rotate' = 'pan';
  let hover: Placed | null = null;
  let selected: Placed | null = null;
  let highlight: Placed | null = null;
  let highlightAt = 0;
  let flying: Placed | null = null;
  let tour: { idx: number; waitUntil: number; seq: Placed[] } | null = null;
  let warp: { node: Placed; t0: number; dur: number; navigated: boolean } | null = null;
  let connectMode = false;
  let userPath: Placed[] = [];
  let userName = '';
  const meteors: Meteor[] = [];
  const dust: Dust[] = [];
  let nextMeteor = performance.now() + 3000;
  let visible = true, onScreen = true, raf = 0, last = performance.now();
  let inertia = { x: 0, y: 0 }; // 世界单位/ms
  let rotVel = 0;
  let pointerAt: { x: number; y: number } | null = null;
  let fpsEma = 60, qualityCheckAt = performance.now() + 2500;

  function flyTo(node: Placed, zoom = 1.55) {
    flying = node;
    tgt.x = node.x; tgt.y = node.y;
    tgt.lz = Math.log(zoom);
    inertia = { x: 0, y: 0 }; rotVel = 0;
    if (reduced) { Object.assign(cam, tgt); arrive(node); }
  }
  function arrive(node: Placed) {
    flying = null;
    highlight = node; highlightAt = performance.now();
    showCard(node);
    if (tour) tour.waitUntil = performance.now() + 3400;
  }
  function showCard(n: Placed) {
    selected = n;
    const kindLabel = n.kind === 'post' ? `✦ 文章星 · ${n.category}` : n.kind === 'note' ? '✎ 短札小星' : '🪐 板块行星';
    const cta = n.kind === 'post' ? '跃迁去阅读 →' : n.kind === 'note' ? '跃迁去看短札 →' : '跃迁前往 →';
    card.innerHTML = `
      <button class="star-card-x" data-star-close aria-label="关闭">✕</button>
      <div class="star-card-kind" style="color:${n.color}">${kindLabel}${n.date ? ` · ${n.date}` : ''}</div>
      <h3>${n.glyph ? `<span aria-hidden="true">${n.glyph}</span> ` : ''}${escapeHtml(n.title)}</h3>
      <p>${escapeHtml(n.desc)}</p>
      ${n.tags?.length ? `<div class="star-card-tags">${n.tags.map((t) => `<span>#${escapeHtml(t)}</span>`).join('')}</div>` : ''}
      <a class="btn primary star-card-cta" href="${n.href}" data-star-warp>${cta}</a>`;
    card.hidden = false;
    card.querySelector('[data-star-close]')?.addEventListener('click', () => { card.hidden = true; selected = null; }, { signal });
    card.querySelector('[data-star-warp]')?.addEventListener('click', (e) => {
      e.preventDefault();
      startWarp(n);
    }, { signal });
  }

  /* ---------- 目标页预取：悬停/按下/空闲时提前把 HTML 拉进缓存 ----------
     跃迁卡顿主因之一：旧版动画播完才 navigate()，取页+解析+换页全挤在白闪之后。
     现在悬停行星即预取，空闲时逐个预热板块页，跃迁中段就开始换页。 */
  const prefetched = new Set<string>();
  function prefetchHref(href: string) {
    if (!href || prefetched.has(href)) return;
    prefetched.add(href);
    fetch(href, { credentials: 'same-origin' }).catch(() => prefetched.delete(href));
  }
  function idlePrefetchBeacons() {
    const conn = (navigator as any).connection;
    if (conn?.saveData || /2g/.test(conn?.effectiveType || '')) return;
    const hrefs = nodes.filter((n) => n.kind === 'beacon').map((n) => n.href);
    let i = 0;
    const step = () => {
      if (i >= hrefs.length || warp) return;
      prefetchHref(hrefs[i++]);
      window.setTimeout(step, 420);
    };
    const ric = (window as any).requestIdleCallback as ((cb: () => void, o?: object) => void) | undefined;
    if (ric) ric(step, { timeout: 4000 });
    else window.setTimeout(step, 2500);
  }

  /* 跃迁转场 v3：短而顺（620ms）。期间切轻量绘制（见 drawWarp），
     关玻璃模糊层，动画中段（58%）即触发换页与白闪重叠，不等播完。 */
  function startWarp(node: Placed) {
    if (warp) return;
    stopTour();
    prefetchHref(node.href);
    if (reduced) { navigate(node.href); return; }
    warp = { node, t0: performance.now(), dur: 620, navigated: false };
    tgt.x = node.x; tgt.y = node.y; tgt.lz = Math.log(2.45);
    inertia = { x: 0, y: 0 }; rotVel = 0;
    dust.length = 0; meteors.length = 0;
    card.hidden = true; tip.hidden = true;
    root.classList.add('warping');
    document.documentElement.classList.add('warping');
    subtitle.hidden = false;
    subtitle.textContent = `✦ 跃迁中 · 前往「${node.title}」…`;
    window.setTimeout(() => {
      if (warp && warp.node === node && document.body.contains(root)) location.assign(node.href);
    }, 3200);
  }

  /* ---------- 绘制 ---------- */
  /* 跃迁专用轻量帧：只贴 2 层星 + 批量光线 + 中心辉光。
     旧版跃迁时仍全量绘制（星云大图缩放/闪烁/标签/星尘/HUD/小地图），
     且十几个 backdrop-filter 玻璃层压在每帧变化的画布上重算模糊——这是掉帧主因。 */
  let lastFlash = -1;
  function drawWarp(now: number) {
    const t = clamp((now - warp!.t0) / warp!.dur, 0, 1);
    const z = zoomOf(cam);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    for (let i = 1; i < layers.length; i++) {
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate(cam.rot);
      ctx.scale(z, z);
      ctx.translate(-cam.x * DEPTHS[i], -cam.y * DEPTHS[i]);
      ctx.globalAlpha = i === 1 ? 0.75 : 1;
      ctx.drawImage(layers[i], -EXT_X, -EXT_Y, EXT_X * 2, EXT_Y * 2);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    // 光线：全部并进一条路径、一次描边（旧版 320 次 beginPath+stroke+拼色字符串）
    const stretch = 0.05 + t * t * 0.8;
    const sample = quality >= 2 || W < 720 ? streakSample.slice(0, 150) : streakSample.slice(0, 240);
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(215,232,255,${(0.3 + t * 0.65).toFixed(3)})`;
    ctx.lineWidth = 1 + t * 1.5;
    ctx.beginPath();
    for (const s of sample) {
      const p = project(s.x, s.y, 0.85);
      const dx = p.x - W / 2, dy = p.y - H / 2;
      if (Math.abs(dx) > W || Math.abs(dy) > H) continue;
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + dx * stretch, p.y + dy * stretch);
    }
    ctx.stroke();
    // 目标星辉光放大，成为视觉锚点
    const tp = project(warp!.node.x, warp!.node.y);
    const glow = 90 + t * t * Math.max(W, H) * 0.55;
    ctx.globalAlpha = 0.35 + t * 0.65;
    ctx.drawImage(glowSprite(warp!.node.color), tp.x - glow, tp.y - glow, glow * 2, glow * 2);
    ctx.globalAlpha = 1;
    const flash = Math.pow(smooth(0.5, 1, t), 1.6);
    if (Math.abs(flash - lastFlash) > 0.012) {
      lastFlash = flash;
      warpFlash.style.opacity = flash.toFixed(3);
    }
  }

  function draw(now: number) {
    if (warp) { drawWarp(now); return; }
    const z = zoomOf(cam);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H); // 深空底色由 CSS 渐变承担，省一层全屏填充
    const playing = document.getElementById('player')?.classList.contains('playing');

    if (effects && quality < 3) {
      const c = project(0, 0, 0.42);
      const size = 2500 * z;
      ctx.save();
      ctx.translate(c.x, c.y); ctx.rotate(cam.rot);
      ctx.globalAlpha = playing && !reduced ? 0.8 + Math.sin(now / 620) * 0.12 : 0.88;
      ctx.drawImage(nebula, -size / 2, -size / 2, size, size);
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    // 背景星层：3 次贴图代替逐颗绘制
    for (let i = 0; i < layers.length; i++) {
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate(cam.rot);
      ctx.scale(z, z);
      ctx.translate(-cam.x * DEPTHS[i], -cam.y * DEPTHS[i]);
      ctx.drawImage(layers[i], -EXT_X, -EXT_Y, EXT_X * 2, EXT_Y * 2);
      ctx.restore();
    }

    // 动态闪烁星（精灵图，数量受质量档控制）
    if (!reduced && effects) {
      const step = quality >= 2 ? 2 : 1;
      for (let i = 0; i < twinkles.length; i += step) {
        const s = twinkles[i];
        const p = project(s.x, s.y, 1);
        if (p.x < -20 || p.y < -20 || p.x > W + 20 || p.y > H + 20) continue;
        const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(now / 1000 * s.speed + s.phase));
        const size = s.r * clamp(z, 0.6, 1.6) * (playing ? 1.15 : 1);
        ctx.globalAlpha = tw * 0.85;
        ctx.drawImage(tintSprite(s.tint), p.x - size, p.y - size, size * 2, size * 2);
      }
      ctx.globalAlpha = 1;
    }

    /* 语义缩放分级：
       z<0.42 银河层：星座名 + 板块行星名；0.42+ 文章名；0.9+ 日期分类；1.55+ 摘要 */
    const aGalaxy = 1 - smooth(0.55, 0.95, z);
    const aPost = smooth(0.34, 0.55, z);
    const aMeta = smooth(0.85, 1.2, z);
    const aDesc = smooth(1.5, 2.0, z);

    // 标签占位表：星座名先占，节点标签按优先级避让，避免互相遮挡成一团
    const labelRects: { x: number; y: number; w: number; h: number }[] = [];
    const labelHits = (x: number, y: number, w: number, h: number) =>
      labelRects.some((r) => x < r.x + r.w && x + w > r.x && y < r.y + r.h && y + h > r.y);
    // 覆盖层区域（顶栏/底栏）内的标签淡出，UI 与星名不打架。
    // 首页站名已移到面板上方页眉，左上不再有大标题区，星名可正常显示；
    // 底栏被播放器净空抬高且下方内容上叠面板下缘，底部淡出区相应加高。
    const overlayFade = (x: number, y: number) => {
      if (y < 68 || y > H - (document.fullscreenElement ? 58 : 150)) return 0.18;
      if (root.dataset.variant !== 'home' && x < Math.min(470, W * 0.52) && y < 330) return 0.3;
      return 1;
    };

    // 星座连线与名
    for (const con of constellations) {
      if (con.stars.length > 1) {
        ctx.strokeStyle = `rgba(190,210,255,${(0.16 + 0.3 * aPost).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        con.stars.forEach((s, i) => {
          const p = project(s.x, s.y);
          if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
        });
        ctx.stroke();
      }
      const c = project(con.center.x, con.center.y - 165);
      const alpha = Math.max(aGalaxy * 0.95, 0.35 * aPost);
      if (alpha > 0.03 && c.x > -90 && c.x < W + 90 && c.y > -30 && c.y < H + 30) {
        const size = Math.round(13 + aGalaxy * 9);
        ctx.font = `700 ${size}px "Noto Sans SC",sans-serif`;
        ctx.textAlign = 'center';
        const conLabel = `✦ ${con.name}座`;
        const conW = ctx.measureText(conLabel).width;
        labelRects.push({ x: c.x - conW / 2 - 4, y: c.y - size, w: conW + 8, h: size + 8 });
        ctx.lineWidth = 3; ctx.strokeStyle = `rgba(4,8,20,${(0.55 * alpha).toFixed(3)})`;
        ctx.strokeText(conLabel, c.x, c.y);
        ctx.fillStyle = `rgba(220,232,255,${(0.85 * alpha * overlayFade(c.x, c.y)).toFixed(3)})`;
        ctx.fillText(conLabel, c.x, c.y);
      }
    }

    // 用户自连星座
    if (userPath.length) {
      ctx.strokeStyle = 'rgba(255,217,138,0.9)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      userPath.forEach((n, i) => {
        const p = project(n.x, n.y);
        if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
      ctx.setLineDash([]);
      userPath.forEach((n, i) => {
        const p = project(n.x, n.y);
        ctx.fillStyle = '#ffd98a';
        ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
        ctx.font = '700 11px "Noto Sans SC",sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(255,233,184,0.95)';
        ctx.fillText(String(i + 1), p.x, p.y - 12);
      });
      if (userName) {
        const mid = project(
          userPath.reduce((s, n) => s + n.x, 0) / userPath.length,
          userPath.reduce((s, n) => s + n.y, 0) / userPath.length - 70,
        );
        ctx.font = '700 15px "Noto Serif SC",serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(255,233,184,0.95)';
        ctx.fillText(`✧ ${userName}`, mid.x, mid.y);
      }
    }

    // 内容星与行星信标
    const labelJobs: { n: Placed; x: number; y: number; r: number; alpha: number; hot: boolean }[] = [];
    ctx.textAlign = 'center';
    for (const n of nodes) {
      const p = project(n.x, n.y);
      if (p.x < -90 || p.y < -90 || p.x > W + 90 || p.y > H + 90) continue;
      const isHot = n === hover || n === selected;
      const pulse = reduced ? 1 : 1 + Math.sin(now / 700 + n.x * 0.01) * 0.08;
      const r = n.r * clamp(z, 0.72, 1.8) * pulse * (isHot ? 1.18 : 1);
      const glowSize = r * (isHot ? 9 : 6.2);
      ctx.globalAlpha = n.kind === 'note' ? 0.55 + 0.45 * aPost : 0.95;
      ctx.drawImage(glowSprite(n.color), p.x - glowSize, p.y - glowSize, glowSize * 2, glowSize * 2);
      ctx.globalAlpha = 1;
      if (n.kind === 'beacon') {
        ctx.drawImage(planetSprite(n.color), p.x - r, p.y - r, r * 2, r * 2);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(-0.38 + (reduced ? 0 : now / 11000));
        ctx.strokeStyle = `${n.color}b3`;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(0, 0, r * 1.9, r * 0.54, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
        if (n.glyph && z > 0.3) {
          ctx.font = `700 ${Math.max(11, r * 0.95)}px "Noto Sans SC",sans-serif`;
          ctx.fillStyle = 'rgba(10,16,40,0.85)';
          ctx.fillText(n.glyph, p.x, p.y + r * 0.36);
        }
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.6, r * 0.52), 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = `${n.color}d9`;
        ctx.lineWidth = 1.2;
        const L = r * 2.15;
        ctx.beginPath();
        ctx.moveTo(p.x - L, p.y); ctx.lineTo(p.x + L, p.y);
        ctx.moveTo(p.x, p.y - L); ctx.lineTo(p.x, p.y + L);
        ctx.stroke();
      }
      if (n === highlight) {
        const t = ((now - highlightAt) % 1600) / 1600;
        ctx.strokeStyle = `rgba(255,255,255,${(0.85 * (1 - t)).toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(p.x, p.y, r * 2 + t * 48, 0, Math.PI * 2); ctx.stroke();
      }
      // 标签先收集，循环后按优先级（悬停/选中 > 行星 > 文章 > 短札）统一绘制并避让
      const labelAlpha = n.kind === 'beacon' ? 1 : n.kind === 'post' ? Math.max(aPost, isHot ? 1 : 0) : (isHot ? 1 : aDesc * 0.9);
      if (labelAlpha > 0.04) {
        labelJobs.push({ n, x: p.x, y: p.y, r, alpha: labelAlpha * overlayFade(p.x, p.y + r + 14), hot: isHot });
      }
    }
    labelJobs.sort((a, b) =>
      (Number(b.hot) - Number(a.hot)) ||
      ({ beacon: 0, post: 1, note: 2 }[a.n.kind] - { beacon: 0, post: 1, note: 2 }[b.n.kind]));
    for (const job of labelJobs) {
      const { n } = job;
      ctx.font = n.kind === 'beacon' ? '700 13.5px "Noto Sans SC",sans-serif' : '600 12.5px "Noto Sans SC",sans-serif';
      if (!n.labelW) n.labelW = ctx.measureText(n.label).width;
      const ly = job.y + job.r + 9;
      const extraH = (n.kind === 'post' && aMeta > 0.04 ? 18 : 0) + (n.kind !== 'note' && aDesc > 0.04 ? n.descLines.length * 17 : 0);
      const rect = { x: job.x - n.labelW / 2 - 7, y: ly - 5, w: n.labelW + 14, h: 22 + extraH };
      if (!job.hot && labelHits(rect.x, rect.y, rect.w, rect.h)) continue; // 撞了就让位，放大/悬停再看
      labelRects.push(rect);
      ctx.fillStyle = `rgba(4,8,20,${(0.46 * job.alpha).toFixed(3)})`;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') ctx.roundRect(rect.x, rect.y, rect.w, 22, 11);
      else ctx.rect(rect.x, rect.y, rect.w, 22);
      ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = `rgba(4,8,20,${(0.5 * job.alpha).toFixed(3)})`;
      ctx.strokeText(n.label, job.x, ly + 11);
      ctx.fillStyle = job.hot ? '#ffffff' : `rgba(235,242,255,${(0.94 * job.alpha).toFixed(3)})`;
      ctx.fillText(n.label, job.x, ly + 11);
      if (n.kind === 'post' && aMeta > 0.04) {
        ctx.font = '500 11px "Noto Sans SC",sans-serif';
        ctx.fillStyle = `rgba(190,210,245,${(0.85 * aMeta * job.alpha).toFixed(3)})`;
        ctx.fillText(`${n.category}${n.date ? ` · ${n.date}` : ''}`, job.x, ly + 29);
      }
      if (n.kind !== 'note' && aDesc > 0.04) {
        ctx.font = '400 11.5px "Noto Sans SC",sans-serif';
        ctx.fillStyle = `rgba(215,228,255,${(0.88 * aDesc * job.alpha).toFixed(3)})`;
        n.descLines.forEach((line, i) => ctx.fillText(line, job.x, ly + 47 + i * 17));
      }
    }

    // 流星
    if (effects && !reduced) {
      if (now > nextMeteor && quality < 3) {
        nextMeteor = now + 4200 + Math.random() * 6000;
        spawnMeteor(false);
      }
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.x += m.vx; m.y += m.vy; m.life++;
        if (m.life > m.max) { meteors.splice(i, 1); continue; }
        const fade = Math.sin((m.life / m.max) * Math.PI);
        ctx.strokeStyle = `rgba(220,235,255,${(0.75 * fade).toFixed(3)})`;
        ctx.lineWidth = 2; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(m.x - m.vx * 9, m.y - m.vy * 9);
        ctx.stroke();
        ctx.strokeStyle = `rgba(255,255,255,${(0.95 * fade).toFixed(3)})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(m.x - m.vx * 4.5, m.y - m.vy * 4.5);
        ctx.stroke();
      }
    }

    // 鼠标引力星尘：被指针吸引并绕转，拖出漩涡尾迹
    if (dust.length) {
      ctx.lineCap = 'round';
      for (let i = dust.length - 1; i >= 0; i--) {
        const d = dust[i];
        d.px = d.x; d.py = d.y;
        if (pointerAt) {
          const dx = pointerAt.x - d.x, dy = pointerAt.y - d.y;
          const dist = Math.hypot(dx, dy) || 1;
          const pull = clamp(2600 / (dist * dist + 900), 0, 0.55);
          d.vx += (dx / dist) * pull + (-dy / dist) * pull * 1.7; // 引力 + 切向漩涡
          d.vy += (dy / dist) * pull + (dx / dist) * pull * 1.7;
        }
        d.vx *= 0.92; d.vy *= 0.92;
        d.x += d.vx; d.y += d.vy; d.life--;
        if (d.life <= 0) { dust.splice(i, 1); continue; }
        ctx.strokeStyle = `rgba(${d.hue},${clamp(d.life / 70, 0, 0.85).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(d.px, d.py); ctx.lineTo(d.x, d.y); ctx.stroke();
      }
    }

  }

  function spawnMeteor(big: boolean) {
    meteors.push({
      x: W * (0.2 + Math.random() * 0.65), y: H * Math.random() * 0.32,
      vx: -(6 + Math.random() * 4) * (big ? 1.25 : 1), vy: 3.8 + Math.random() * 2.2,
      life: 0, max: big ? 95 : 62 + Math.random() * 30,
    });
  }

  /* ---------- HUD 与小地图（降频） ---------- */
  let hudAt = 0;
  function updateHud(now: number) {
    if (now - hudAt < 480) return;
    hudAt = now;
    const z = zoomOf(cam);
    const ra = ((cam.x / 60) % 24 + 24) % 24;
    const dec = clamp(cam.y / 28, -89, 89);
    const near = constellations
      .map((c) => ({ name: c.name, d: Math.hypot(c.center.x - cam.x, c.center.y - cam.y) }))
      .sort((a, b) => a.d - b.d)[0];
    const focus = hover || selected;
    const tier = z < 0.42 ? '银河层' : z < 0.9 ? '星座层' : z < 1.55 ? '文章层' : '摘要层';
    const qLabel = ['流畅', '均衡', '省电', '极简'][quality];
    hud.innerHTML =
      `<span>🔭 ×${z.toFixed(2)} ${tier}</span><i></i>` +
      `<span>${focus ? `✦ ${escapeHtml(focus.title)}` : near && near.d < 640 ? `${near.name}座星域` : '银河漫游中'}</span>`;
    hud.title = `赤经 ${ra.toFixed(2)}h · 赤纬 ${dec >= 0 ? '+' : ''}${dec.toFixed(1)}° · ${bgCount.toLocaleString()} 颗背景星 · ${Math.round(fpsEma)} fps · ${qLabel}`;
    drawMinimap();
  }
  const MM_X = 1300, MM_Y = 980;
  function drawMinimap() {
    const mw = minimap.width, mh = minimap.height;
    mmCtx.clearRect(0, 0, mw, mh);
    mmCtx.fillStyle = 'rgba(6,10,26,0.72)';
    mmCtx.fillRect(0, 0, mw, mh);
    const sx = mw / (MM_X * 2), sy = mh / (MM_Y * 2);
    const toMm = (x: number, y: number) => ({ x: (x + MM_X) * sx, y: (y + MM_Y) * sy });
    for (const con of constellations) {
      const c = toMm(con.center.x, con.center.y);
      mmCtx.fillStyle = con.center.color;
      mmCtx.globalAlpha = 0.5;
      mmCtx.beginPath(); mmCtx.arc(c.x, c.y, 7, 0, Math.PI * 2); mmCtx.fill();
      mmCtx.globalAlpha = 1;
    }
    for (const n of nodes) {
      const p = toMm(n.x, n.y);
      mmCtx.fillStyle = n.color;
      mmCtx.beginPath();
      mmCtx.arc(p.x, p.y, n.kind === 'beacon' ? 3.4 : n.kind === 'post' ? 2.4 : 1.4, 0, Math.PI * 2);
      mmCtx.fill();
    }
    // 当前视野框（四角反投影）
    const corners = [[0, 0], [W, 0], [W, H], [0, H]].map(([px, py]) => {
      const w = unproject(px, py, cam);
      return toMm(clamp(w.x, -MM_X, MM_X), clamp(w.y, -MM_Y, MM_Y));
    });
    mmCtx.strokeStyle = 'rgba(255,255,255,0.85)';
    mmCtx.lineWidth = 1.4;
    mmCtx.beginPath();
    corners.forEach((p, i) => (i === 0 ? mmCtx.moveTo(p.x, p.y) : mmCtx.lineTo(p.x, p.y)));
    mmCtx.closePath(); mmCtx.stroke();
    const c = toMm(clamp(cam.x, -MM_X, MM_X), clamp(cam.y, -MM_Y, MM_Y));
    mmCtx.fillStyle = '#fff';
    mmCtx.beginPath(); mmCtx.arc(c.x, c.y, 2.6, 0, Math.PI * 2); mmCtx.fill();
  }
  minimap.addEventListener('click', (e) => {
    const r = minimap.getBoundingClientRect();
    const wx = ((e.clientX - r.left) / r.width) * MM_X * 2 - MM_X;
    const wy = ((e.clientY - r.top) / r.height) * MM_Y * 2 - MM_Y;
    stopTour();
    flying = null;
    tgt.x = wx; tgt.y = wy;
  }, { signal });

  /* ---------- 主循环 ---------- */
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    if (!visible || !onScreen) { last = now; return; }
    const dt = clamp(now - last, 0.1, 50);
    last = now;
    if (dt < 49) fpsEma = fpsEma * 0.94 + (1000 / dt) * 0.06;
    // FPS 自动降级
    if (!reduced && now > qualityCheckAt) {
      qualityCheckAt = now + 2200;
      if (fpsEma < 45 && quality < 3) {
        quality++;
        if (quality === 3) buildLayers();
        resize();
      }
    }
    if (warp) {
      const t = clamp((now - warp.t0) / warp.dur, 0, 1);
      const k = 1 - Math.exp(-dt / 1000 * (2.2 + t * 7));
      cam.x += (tgt.x - cam.x) * k;
      cam.y += (tgt.y - cam.y) * k;
      cam.lz += (tgt.lz - cam.lz) * k;
      draw(now); // 跃迁帧不更新 HUD/小地图，省 innerHTML 与二次画布
      if (t >= 0.58 && !warp.navigated) {
        warp.navigated = true;
        // 中段即换页：取页/解析与白闪重叠，目标页在闪光后露出；
        // 换页完成前本帧循环继续画光线（before-swap 时统一清理）
        navigate(warp.node.href).catch(() => { if (warp) location.assign(warp.node.href); });
      }
      return;
    }
    // 惯性滑行
    if (pointers.size === 0 && (Math.abs(inertia.x) > 0.001 || Math.abs(inertia.y) > 0.001)) {
      tgt.x += inertia.x * dt;
      tgt.y += inertia.y * dt;
      const decay = Math.exp(-dt / 300);
      inertia.x *= decay; inertia.y *= decay;
    }
    if (pointers.size === 0 && Math.abs(rotVel) > 0.000001) {
      tgt.rot += rotVel * dt;
      rotVel *= Math.exp(-dt / 380);
    }
    if (rotating && !flying && !tour && pointers.size === 0 && !reduced) {
      tgt.rot += dt * 0.000011;
    }
    // 巡游推进
    if (tour && !flying && now >= tour.waitUntil) {
      if (tour.idx >= tour.seq.length) { stopTour(); resetView(); }
      else {
        const node = tour.seq[tour.idx];
        subtitle.hidden = false;
        subtitle.textContent = `🚀 巡游 ${tour.idx + 1}/${tour.seq.length} · ${node.title} —— ${node.desc}`;
        tour.idx++;
        flyTo(node, node.kind === 'beacon' ? 1.15 : 1.45);
      }
    }
    // 相机阻尼：飞行时慢而电影感，拖拽时紧跟手，松手后滑行
    const kBase = flying ? 2.5 : pointers.size ? 30 : 13;
    const a = reduced ? 1 : 1 - Math.exp(-dt / 1000 * kBase);
    const az = reduced ? 1 : 1 - Math.exp(-dt / 1000 * (flying ? 2.5 : 11));
    cam.x += (tgt.x - cam.x) * a;
    cam.y += (tgt.y - cam.y) * a;
    cam.rot += (tgt.rot - cam.rot) * a;
    cam.lz += (tgt.lz - cam.lz) * az;
    if (flying && Math.hypot(tgt.x - cam.x, tgt.y - cam.y) < 6 && Math.abs(tgt.lz - cam.lz) < 0.03) {
      Object.assign(cam, tgt);
      arrive(flying);
    }
    draw(now);
    updateHud(now);
  }

  /* ---------- 交互：惯性拖拽 / 跟手捏合 / 引力星尘 ---------- */
  const pointers = new Map<number, { x: number; y: number }>();
  let dragDist = 0, downAt = 0, lastPinch = 0, lastMid = { x: 0, y: 0 };
  let velTrack = { x: 0, y: 0, t: 0, vx: 0, vy: 0 };
  let dustSpawnAt = 0;
  const pos = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  function hitTest(px: number, py: number): Placed | null {
    let best: Placed | null = null, bestD = 1e9;
    const z = zoomOf(cam);
    for (const n of nodes) {
      const p = project(n.x, n.y);
      const d = Math.hypot(p.x - px, p.y - py);
      const threshold = Math.max(22, n.r * clamp(z, 0.72, 1.8) + 13);
      if (d < threshold && d < bestD) { best = n; bestD = d; }
    }
    return best;
  }
  function stopTour() {
    if (!tour) return;
    tour = null;
    subtitle.hidden = true;
    const btn = root.querySelector<HTMLElement>('[data-star-tour]');
    if (btn) btn.textContent = '🚀 巡游叙事';
  }
  function resetView() {
    flying = null;
    tgt.x = 0; tgt.y = 0; tgt.lz = Math.log(fitZoom());
    inertia = { x: 0, y: 0 }; rotVel = 0;
    card.hidden = true; selected = null; highlight = null;
    if (reduced) { Object.assign(cam, tgt); draw(performance.now()); }
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (warp) return;
    canvas.setPointerCapture(e.pointerId);
    const p = pos(e);
    const downHit = hitTest(p.x, p.y);
    if (downHit) prefetchHref(downHit.href);
    pointers.set(e.pointerId, p);
    pointerAt = p;
    dragDist = 0; downAt = performance.now();
    flying = null; stopTour();
    inertia = { x: 0, y: 0 }; rotVel = 0;
    velTrack = { x: p.x, y: p.y, t: performance.now(), vx: 0, vy: 0 };
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      lastPinch = Math.hypot(a.x - b.x, a.y - b.y);
      lastMid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    }
  }, { signal });

  canvas.addEventListener('pointermove', (e) => {
    const p = pos(e);
    pointerAt = p;
    // 引力星尘：指针移动时在周围撒尘，随后被吸成漩涡
    if (finePointer && effects && !reduced && quality < 2 && performance.now() - dustSpawnAt > 24) {
      dustSpawnAt = performance.now();
      for (let i = 0; i < 3 && dust.length < 130; i++) {
        const a = Math.random() * Math.PI * 2;
        const d = 26 + Math.random() * 64;
        dust.push({
          x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d,
          px: p.x, py: p.y, vx: 0, vy: 0, life: 55 + Math.random() * 45,
          hue: STAR_TINTS[Math.floor(Math.random() * STAR_TINTS.length)],
        });
      }
    }
    if (!pointers.has(e.pointerId)) {
      hover = hitTest(p.x, p.y);
      if (hover && hover.kind === 'beacon') prefetchHref(hover.href);
      canvas.style.cursor = hover ? 'pointer' : 'grab';
      if (hover) {
        tip.hidden = false;
        tip.innerHTML = `<b>${escapeHtml(hover.title)}</b><span>${escapeHtml(hover.desc.slice(0, 42))}${hover.desc.length > 42 ? '…' : ''}</span>`;
        tip.style.left = `${clamp(p.x + 16, 8, Math.max(8, W - 248))}px`;
        tip.style.top = `${clamp(p.y - 14, 8, Math.max(8, H - 84))}px`;
      } else tip.hidden = true;
      return;
    }
    const prev = pointers.get(e.pointerId)!;
    pointers.set(e.pointerId, p);
    const dx = p.x - prev.x, dy = p.y - prev.y;
    dragDist += Math.hypot(dx, dy);
    tip.hidden = true;
    const now = performance.now();
    const dtv = Math.max(1, now - velTrack.t);
    velTrack.vx = velTrack.vx * 0.65 + (dx / dtv) * 0.35;
    velTrack.vy = velTrack.vy * 0.65 + (dy / dtv) * 0.35;
    velTrack = { ...velTrack, x: p.x, y: p.y, t: now };
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      if (lastPinch > 0) zoomAnchor(mid.x, mid.y, Math.log(dist / lastPinch));
      panScreen(mid.x - lastMid.x, mid.y - lastMid.y);
      lastPinch = dist; lastMid = mid;
      velTrack.vx = 0; velTrack.vy = 0;
    } else if (dragMode === 'rotate' || e.shiftKey || e.altKey) {
      const dRot = dx * 0.0042;
      tgt.rot += dRot;
      rotVel = dRot / dtv;
      panScreen(0, dy);
    } else {
      panScreen(dx, dy);
    }
    if (reduced) { Object.assign(cam, tgt); draw(now); }
  }, { signal });

  const endPointer = (e: PointerEvent) => {
    const wasDrag = dragDist > 7 || performance.now() - downAt > 600;
    const p = pos(e);
    pointers.delete(e.pointerId);
    if (pointers.size < 2) lastPinch = 0;
    if (pointers.size === 0 && dragDist > 7 && !reduced) {
      // 松手惯性：屏幕速度换算成世界速度
      const a = unproject(W / 2, H / 2, tgt);
      const b = unproject(W / 2 + velTrack.vx, H / 2 + velTrack.vy, tgt);
      inertia = { x: -(b.x - a.x), y: -(b.y - a.y) };
      const speed = Math.hypot(inertia.x, inertia.y);
      const maxSpeed = 2.6;
      if (speed > maxSpeed) { inertia.x *= maxSpeed / speed; inertia.y *= maxSpeed / speed; }
    }
    if (wasDrag || e.type !== 'pointerup' || warp) return;
    // 点中流星许愿
    const meteorHit = meteors.findIndex((m) => Math.hypot(m.x - p.x, m.y - p.y) < 46);
    if (meteorHit >= 0) {
      meteors.splice(meteorHit, 1);
      makeWish();
      return;
    }
    const hit = hitTest(p.x, p.y);
    if (connectMode) {
      if (hit && userPath[userPath.length - 1] !== hit) {
        userPath.push(hit);
        updateConnectPanel();
      }
      return;
    }
    if (!hit) { card.hidden = true; selected = null; return; }
    highlight = hit; highlightAt = performance.now();
    if (hit.kind === 'beacon') startWarp(hit); // 板块行星：点它直接跃迁导航
    else showCard(hit);
  };
  canvas.addEventListener('pointerup', endPointer, { signal });
  canvas.addEventListener('pointercancel', endPointer, { signal });
  canvas.addEventListener('pointerleave', () => { hover = null; tip.hidden = true; pointerAt = null; }, { signal });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (warp) return;
    flying = null; stopTour();
    const p = pos(e as unknown as PointerEvent);
    zoomAnchor(p.x, p.y, -e.deltaY * 0.0017);
    if (reduced) { Object.assign(cam, tgt); draw(performance.now()); }
  }, { signal, passive: false });
  canvas.addEventListener('dblclick', () => { stopTour(); resetView(); }, { signal });
  canvas.addEventListener('keydown', (e) => {
    const step = 110 / zoomOf(tgt);
    if (e.key === 'ArrowLeft') tgt.x -= step;
    else if (e.key === 'ArrowRight') tgt.x += step;
    else if (e.key === 'ArrowUp') tgt.y -= step;
    else if (e.key === 'ArrowDown') tgt.y += step;
    else if (e.key === '+' || e.key === '=') zoomAnchor(W / 2, H / 2, 0.24);
    else if (e.key === '-' || e.key === '_') zoomAnchor(W / 2, H / 2, -0.24);
    else if (e.key === '0') resetView();
    else if (e.key === 'Escape' && connectMode) setConnectMode(false);
    else return;
    e.preventDefault(); flying = null; stopTour();
    if (reduced) { Object.assign(cam, tgt); draw(performance.now()); }
  }, { signal });

  /* ---------- 流星许愿 ---------- */
  let wishTimer = 0;
  function makeWish() {
    const noteLines = nodes.filter((n) => n.kind === 'note').map((n) => n.desc).filter(Boolean);
    const pool = [...WISHES, ...noteLines];
    const line = pool[Math.floor(Math.random() * pool.length)];
    wishToast.innerHTML = `🌠 <b>流星捎来一句话</b><span>${escapeHtml(line)}</span>`;
    wishToast.hidden = false;
    window.clearTimeout(wishTimer);
    wishTimer = window.setTimeout(() => { wishToast.hidden = true; }, 5200);
  }

  /* ---------- 连星成图 ---------- */
  const connectPanel = root.querySelector<HTMLElement>('[data-star-connect-panel]')!;
  const connectCount = root.querySelector<HTMLElement>('[data-star-connect-count]')!;
  const connectName = root.querySelector<HTMLInputElement>('[data-star-connect-name]')!;
  const savedBox = root.querySelector<HTMLElement>('[data-star-saved]')!;
  const LS_KEY = 'loong-constellations';
  type SavedCon = { name: string; ids: string[]; at: number };
  const loadSaved = (): SavedCon[] => {
    try { return JSON.parse(localStorage.getItem(LS_KEY) || '[]'); } catch { return []; }
  };
  function renderSaved() {
    const saved = loadSaved();
    savedBox.innerHTML = saved.length
      ? `<span class="star-saved-label">我的星座：</span>` + saved.map((s, i) =>
        `<span class="star-saved-item"><button type="button" data-saved-load="${i}">✧ ${escapeHtml(s.name)}（${s.ids.length} 星）</button><button type="button" data-saved-del="${i}" aria-label="删除星座 ${escapeHtml(s.name)}">✕</button></span>`,
      ).join('')
      : '';
    savedBox.querySelectorAll<HTMLElement>('[data-saved-load]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = loadSaved()[Number(btn.dataset.savedLoad)];
        if (!s) return;
        userPath = s.ids.map((id) => byId.get(id)).filter(Boolean) as Placed[];
        userName = s.name;
        connectName.value = s.name;
        updateConnectPanel();
      }, { signal });
    });
    savedBox.querySelectorAll<HTMLElement>('[data-saved-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const saved = loadSaved();
        saved.splice(Number(btn.dataset.savedDel), 1);
        try { localStorage.setItem(LS_KEY, JSON.stringify(saved)); } catch { /* 忽略 */ }
        renderSaved();
      }, { signal });
    });
  }
  function updateConnectPanel() {
    connectCount.textContent = userPath.length
      ? `已连 ${userPath.length} 颗：${userPath.map((n) => n.title).join(' → ')}`
      : '依次点星，把它们连成你的星座';
    if (reduced) draw(performance.now());
  }
  function setConnectMode(onMode: boolean) {
    connectMode = onMode;
    connectPanel.hidden = !onMode;
    const btn = root.querySelector<HTMLElement>('[data-star-connect]');
    btn?.setAttribute('aria-pressed', String(onMode));
    if (btn) btn.textContent = onMode ? '✧ 连星中…（点星）' : '✧ 连星成图';
    if (onMode) { renderSaved(); updateConnectPanel(); }
  }
  root.querySelector('[data-star-connect]')?.addEventListener('click', () => setConnectMode(!connectMode), { signal });
  root.querySelector('[data-star-connect-undo]')?.addEventListener('click', () => { userPath.pop(); updateConnectPanel(); }, { signal });
  root.querySelector('[data-star-connect-clear]')?.addEventListener('click', () => {
    userPath = []; userName = ''; connectName.value = ''; updateConnectPanel();
  }, { signal });
  root.querySelector('[data-star-connect-save]')?.addEventListener('click', () => {
    if (userPath.length < 2) { connectCount.textContent = '至少连 2 颗星，才能成为星座 ✧'; return; }
    userName = connectName.value.trim() || '无名星座';
    const saved = loadSaved().filter((s) => s.name !== userName);
    saved.unshift({ name: userName, ids: userPath.map((n) => n.id), at: Date.now() });
    try { localStorage.setItem(LS_KEY, JSON.stringify(saved.slice(0, 12))); } catch { /* 忽略 */ }
    renderSaved();
    connectCount.textContent = `✧「${userName}」已保存到这片星空`;
    if (reduced) draw(performance.now());
  }, { signal });
  root.querySelector('[data-star-connect-share]')?.addEventListener('click', async (e) => {
    if (userPath.length < 2) { connectCount.textContent = '先连至少 2 颗星再分享 ✧'; return; }
    userName = connectName.value.trim() || userName || '无名星座';
    const url = `${location.origin}${location.pathname}?constellation=${userPath.map((n) => encodeURIComponent(n.id)).join(',')}&cname=${encodeURIComponent(userName)}#star-stage`;
    const btn = e.currentTarget as HTMLElement;
    try {
      await navigator.clipboard.writeText(url);
      btn.textContent = '✓ 链接已复制';
    } catch {
      btn.textContent = url;
    }
    setTimeout(() => { btn.textContent = '复制分享链接'; }, 2600);
  }, { signal });

  /* ---------- 控件 ---------- */
  const on = (sel: string, fn: (el: HTMLElement) => void) => {
    const el = root.querySelector<HTMLElement>(sel);
    el?.addEventListener('click', () => fn(el), { signal });
    return el;
  };
  on('[data-star-zoom-in]', () => zoomAnchor(W / 2, H / 2, 0.32));
  on('[data-star-zoom-out]', () => zoomAnchor(W / 2, H / 2, -0.32));
  on('[data-star-reset]', () => { stopTour(); resetView(); });
  const rotBtn = on('[data-star-rotate]', (el) => {
    rotating = !rotating;
    el.textContent = rotating ? '⏸ 暂停旋转' : '▶ 继续旋转';
    el.setAttribute('aria-pressed', String(rotating));
  });
  if (rotBtn && reduced) { rotBtn.textContent = '▶ 继续旋转'; rotBtn.setAttribute('aria-pressed', 'false'); }
  on('[data-star-tour]', (el) => {
    if (tour) { stopTour(); return; }
    const seq = [
      ...nodes.filter((n) => n.kind === 'beacon'),
      ...nodes.filter((n) => n.kind === 'post'),
    ];
    tour = { idx: 0, waitUntil: 0, seq };
    el.textContent = '⏹ 停止巡游';
    card.hidden = true;
  });
  on('[data-star-wish]', () => { spawnMeteor(true); makeWish(); });
  on('[data-star-mode]', (el) => {
    dragMode = dragMode === 'pan' ? 'rotate' : 'pan';
    el.textContent = dragMode === 'pan' ? '🧭 拖拽：平移' : '🌀 拖拽：旋转';
  });
  on('[data-star-effects]', (el) => {
    effects = !effects;
    el.textContent = effects ? '✨ 特效：开' : '✨ 特效：关';
    el.setAttribute('aria-pressed', String(effects));
    if (reduced) draw(performance.now());
  });
  on('[data-star-full]', () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else root.requestFullscreen?.().catch(() => {});
  });
  const densitySel = root.querySelector<HTMLSelectElement>('[data-star-density]');
  if (densitySel) {
    densitySel.value = density > 1.2 ? '1.6' : density < 0.8 ? '0.55' : '1';
    densitySel.addEventListener('change', () => {
      density = Number(densitySel.value) || 1;
      buildLayers();
      if (reduced) draw(performance.now());
    }, { signal });
  }

  /* 设置小面板：次要控件收纳，点外/Esc 关闭 */
  const setToggle = root.querySelector<HTMLElement>('[data-star-settings-toggle]');
  const setPanel = root.querySelector<HTMLElement>('[data-star-settings]');
  const setSettings = (open: boolean) => {
    if (!setPanel || !setToggle) return;
    setPanel.hidden = !open;
    setToggle.setAttribute('aria-expanded', String(open));
  };
  setToggle?.addEventListener('click', (e) => { e.stopPropagation(); setSettings(setPanel?.hidden ?? true); }, { signal });
  root.addEventListener('pointerdown', (e) => {
    if (setPanel && !setPanel.hidden && !(e.target as HTMLElement).closest('.star-settings,.star-dock')) setSettings(false);
  }, { signal });
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape') setSettings(false); }, { signal });

  /* ---------- 望远镜搜索 ---------- */
  function searchNodes(q: string): Placed[] {
    const needle = q.trim().toLowerCase();
    if (!needle) return [];
    return nodes
      .map((n) => {
        let score = 0;
        if (n.title.toLowerCase().includes(needle)) score += 5;
        if (n.category.toLowerCase().includes(needle)) score += 3;
        if ((n.tags || []).join(' ').toLowerCase().includes(needle)) score += 3;
        if (n.desc.toLowerCase().includes(needle)) score += 1;
        return { n, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 7)
      .map((x) => x.n);
  }
  function gotoNode(n: Placed) {
    stopTour();
    searchList.hidden = true;
    flyTo(n, n.kind === 'beacon' ? 1.2 : 1.65);
  }
  searchInput.addEventListener('input', () => {
    const hits = searchNodes(searchInput.value);
    if (!hits.length) {
      searchList.hidden = !searchInput.value.trim();
      searchList.innerHTML = searchInput.value.trim() ? '<div class="star-result-empty">这片星域没有找到，换个词试试 🌌</div>' : '';
      return;
    }
    searchList.hidden = false;
    searchList.innerHTML = hits.map((n, i) =>
      `<button type="button" class="star-result" data-idx="${i}"><span style="color:${n.color}">✦</span> ${escapeHtml(n.title)}<small>${n.kind === 'post' ? n.category : n.kind === 'note' ? '短札' : '板块'}</small></button>`,
    ).join('');
    searchList.querySelectorAll<HTMLElement>('.star-result').forEach((btn) => {
      btn.addEventListener('click', () => gotoNode(hits[Number(btn.dataset.idx)]), { signal });
    });
  }, { signal });
  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const hits = searchNodes(searchInput.value);
      if (hits.length) gotoNode(hits[0]);
    }
    if (e.key === 'Escape') searchList.hidden = true;
  }, { signal });
  document.addEventListener('click', (e) => {
    if (!root.contains(e.target as Node)) searchList.hidden = true;
  }, { signal });

  /* ---------- 生命周期 ---------- */
  const ro = new ResizeObserver(() => resize());
  ro.observe(root);
  const io = new IntersectionObserver((entries) => { onScreen = entries[0]?.isIntersecting ?? true; }, { threshold: 0.02 });
  io.observe(root);
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; }, { signal });
  document.addEventListener('astro:before-swap', () => {
    cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); ac.abort();
    document.documentElement.classList.remove('warping');
  }, { once: true });

  resize();
  idlePrefetchBeacons();
  draw(performance.now());
  updateHud(performance.now() + 1000);
  if (!reduced) raf = requestAnimationFrame(frame);

  // 深链：?focus=<id/分类> ?q=<词> ?constellation=<id,id>&cname=<名>
  const params = new URLSearchParams(location.search);
  const conParam = params.get('constellation');
  if (conParam) {
    userPath = conParam.split(',').map((id) => byId.get(decodeURIComponent(id))).filter(Boolean) as Placed[];
    userName = params.get('cname') || '朋友的星座';
    if (userPath.length) {
      wishToast.innerHTML = `✧ <b>有人分享了星座「${escapeHtml(userName)}」</b><span>金色虚线连起的，就是它。</span>`;
      wishToast.hidden = false;
      setTimeout(() => { wishToast.hidden = true; }, 6000);
    }
  }
  const focus = params.get('focus') || params.get('q');
  if (focus) {
    const target = byId.get(focus)
      || nodes.find((n) => n.category === focus && n.kind === 'post')
      || searchNodes(focus)[0];
    if (target) setTimeout(() => gotoNode(target), 450);
  }
}

/* ---------- 旧 Hero 星空层（保留导出兼容；首页已改用大星图导航） ---------- */
export function initHeroStars(canvas: HTMLCanvasElement) {
  if (canvas.dataset.bound) return;
  canvas.dataset.bound = '1';
  const setting = document.documentElement.dataset.stars || 'standard';
  if (setting === 'off') { canvas.style.display = 'none'; return; }
  const ctx = canvas.getContext('2d')!;
  const reduced = document.documentElement.dataset.motion === 'reduce'
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ac = new AbortController();
  const rand = rng(4242);
  let W = 0, H = 0, raf = 0, visible = true, onScreen = true;
  const count = setting === 'rich' ? 360 : 220;
  const stars = Array.from({ length: count }, () => ({
    x: rand(), y: rand() * 0.92, r: 0.5 + Math.pow(rand(), 2.4) * 1.7,
    phase: rand() * Math.PI * 2, speed: 0.7 + rand() * 2,
    tint: STAR_TINTS[Math.floor(rand() * STAR_TINTS.length)],
  }));
  function resize() {
    const rect = canvas.parentElement!.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = rect.width; H = rect.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(performance.now());
  }
  function draw(now: number) {
    ctx.clearRect(0, 0, W, H);
    for (const s of stars) {
      const tw = reduced ? 0.9 : 0.65 + 0.35 * Math.sin(now / 1000 * s.speed + s.phase);
      const size = s.r * 3.2;
      ctx.globalAlpha = 0.85 * tw;
      ctx.drawImage(tintSprite(s.tint), s.x * W - size, s.y * H - size, size * 2, size * 2);
    }
    ctx.globalAlpha = 1;
  }
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    if (visible && onScreen && !reduced) draw(now);
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas.parentElement!);
  const io = new IntersectionObserver((en) => { onScreen = en[0]?.isIntersecting ?? true; }, { threshold: 0.02 });
  io.observe(canvas);
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; }, { signal: ac.signal });
  document.addEventListener('astro:before-swap', () => {
    cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); ac.abort();
  }, { once: true });
  resize();
  if (!reduced) raf = requestAnimationFrame(frame);
}
