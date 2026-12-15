/* 星辰探索引擎：原生 Canvas 程序化星空。原创实现，无第三方依赖。
   内容即星辰：文章=命名星（按分类成星座），短札=小星，板块=行星信标。
   交互：拖拽平移/旋转、滚轮与双指缩放、搜索飞过去、自动巡游、点星看卡片。 */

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

/** 确定性随机：每次打开星系长一样，像一片真正的星空 */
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
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

interface BgStar { x: number; y: number; r: number; depth: number; tint: string; phase: number; speed: number; base: number }
interface Placed extends StarNode { x: number; y: number; r: number; color: string }
interface Meteor { x: number; y: number; vx: number; vy: number; life: number; max: number }

export function initStarMap(root: HTMLElement) {
  if (root.dataset.bound) return;
  root.dataset.bound = '1';
  const canvas = root.querySelector<HTMLCanvasElement>('[data-star-canvas]')!;
  const ctx = canvas.getContext('2d')!;
  const tip = root.querySelector<HTMLElement>('[data-star-tip]')!;
  const card = root.querySelector<HTMLElement>('[data-star-card]')!;
  const hud = root.querySelector<HTMLElement>('[data-star-hud]')!;
  const searchInput = root.querySelector<HTMLInputElement>('[data-star-search]')!;
  const searchList = root.querySelector<HTMLElement>('[data-star-results]')!;
  const dataEl = root.querySelector('[data-star-data]');
  let nodesIn: StarNode[] = [];
  try { nodesIn = JSON.parse(dataEl?.textContent || '[]'); } catch { /* 空星图也保留背景星空 */ }

  const reduced = document.documentElement.dataset.motion === 'reduce'
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ac = new AbortController();
  const { signal } = ac;

  /* ---------- 内容星布局：分类星座 + 短札内圈 + 信标外圈 ---------- */
  const cats = [...new Set(nodesIn.filter((n) => n.kind === 'post').map((n) => n.category))];
  const catCenter = new Map<string, { x: number; y: number; color: string }>();
  cats.forEach((c, i) => {
    const a = (i / Math.max(1, cats.length)) * Math.PI * 2 - Math.PI / 2;
    const R = 560 + (i % 2) * 130;
    catCenter.set(c, { x: Math.cos(a) * R, y: Math.sin(a) * R * 0.78, color: CAT_COLORS[i % CAT_COLORS.length] });
  });
  const perCat = new Map<string, number>();
  let noteI = 0, beaconI = 0;
  const beaconTotal = nodesIn.filter((n) => n.kind === 'beacon').length;
  const noteTotal = nodesIn.filter((n) => n.kind === 'note').length;
  const nodes: Placed[] = nodesIn.map((n) => {
    if (n.kind === 'post') {
      const c = catCenter.get(n.category)!;
      const i = perCat.get(n.category) || 0;
      perCat.set(n.category, i + 1);
      const a = i * 2.39996 + 0.6; // 黄金角螺旋，星座内不重叠
      const d = i === 0 ? 0 : 95 + i * 62;
      return { ...n, x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d * 0.8, r: 5.2, color: c.color };
    }
    if (n.kind === 'note') {
      const a = (noteI++ / Math.max(1, noteTotal)) * Math.PI * 2 + 0.35;
      const R = 285 + (noteI % 3) * 42;
      return { ...n, x: Math.cos(a) * R, y: Math.sin(a) * R * 0.78, r: 3.1, color: '#cfe8ff' };
    }
    const a = (beaconI++ / Math.max(1, beaconTotal)) * Math.PI * 2 + 0.18;
    const R = 1010;
    return { ...n, x: Math.cos(a) * R, y: Math.sin(a) * R * 0.74, r: 8.5, color: CAT_COLORS[(beaconI + 2) % CAT_COLORS.length] };
  });
  // 星座连线：同分类文章按布局顺序连成折线
  const constellations = cats.map((c) => ({
    name: c,
    center: catCenter.get(c)!,
    stars: nodes.filter((n) => n.kind === 'post' && n.category === c),
  }));

  /* ---------- 背景星空：螺旋星系 + 散布星野，分层视差 ---------- */
  let density = document.documentElement.dataset.stars === 'rich' ? 1.6
    : document.documentElement.dataset.stars === 'off' ? 0.55 : 1;
  let bgStars: BgStar[] = [];
  function buildBg() {
    const rand = rng(20261215);
    const area = Math.max(320, root.clientWidth) * Math.max(420, root.clientHeight);
    const cores = navigator.hardwareConcurrency || 4;
    const perf = cores <= 4 ? 0.75 : 1;
    const count = Math.round(clamp(area / 260, 1400, 4600) * density * perf);
    bgStars = [];
    for (let i = 0; i < count; i++) {
      let x: number, y: number;
      if (rand() < 0.62) { // 螺旋臂
        const arm = Math.floor(rand() * 3);
        const r = Math.pow(rand(), 1.6) * 1650;
        const a = arm * ((Math.PI * 2) / 3) + r * 0.0016 + (rand() - 0.5) * (0.55 - r / 4200);
        x = Math.cos(a) * r; y = Math.sin(a) * r * 0.74;
      } else { // 散布星野
        const a = rand() * Math.PI * 2;
        const r = Math.sqrt(rand()) * 1850;
        x = Math.cos(a) * r; y = Math.sin(a) * r * 0.78;
      }
      const depth = [0.32, 0.58, 1][Math.floor(rand() * 3)];
      bgStars.push({
        x, y, depth,
        r: (0.5 + Math.pow(rand(), 2.6) * 1.9) * (0.6 + depth * 0.55),
        tint: STAR_TINTS[Math.floor(rand() * STAR_TINTS.length)],
        phase: rand() * Math.PI * 2,
        speed: 0.6 + rand() * 2.2,
        base: 0.35 + rand() * 0.65,
      });
    }
    hudCount = count;
  }
  let hudCount = 0;

  /* 星云预渲染到离屏画布，每帧只贴图 */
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
      grad.addColorStop(0, `rgba(${r},${g},${b},${0.16 + rand() * 0.14})`);
      grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
      nctx.fillStyle = grad;
      nctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    // 银河光带
    nctx.save();
    nctx.translate(512, 512); nctx.rotate(-0.42);
    const band = nctx.createLinearGradient(0, -190, 0, 190);
    band.addColorStop(0, 'rgba(200,215,255,0)');
    band.addColorStop(0.5, 'rgba(215,226,255,0.20)');
    band.addColorStop(1, 'rgba(200,215,255,0)');
    nctx.fillStyle = band;
    nctx.fillRect(-720, -190, 1440, 380);
    nctx.restore();
  }

  /* ---------- 相机与变换 ---------- */
  const cam = { x: 0, y: 0, zoom: 0.62, rot: 0 };
  const HOME = { ...cam };
  let W = 0, H = 0, dpr = 1;
  function resize() {
    const rect = root.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 720 ? 1.5 : 1.75);
    W = Math.max(300, rect.width); H = Math.max(420, rect.height);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = `${W}px`; canvas.style.height = `${H}px`;
    if (!bgStars.length) buildBg();
    draw(performance.now());
  }
  function project(x: number, y: number, depth = 1) {
    const dx = (x - cam.x * depth) * cam.zoom;
    const dy = (y - cam.y * depth) * cam.zoom;
    const cos = Math.cos(cam.rot), sin = Math.sin(cam.rot);
    return { x: W / 2 + dx * cos - dy * sin, y: H / 2 + dx * sin + dy * cos };
  }
  function unproject(px: number, py: number) {
    const dx = px - W / 2, dy = py - H / 2;
    const cos = Math.cos(-cam.rot), sin = Math.sin(-cam.rot);
    return { x: cam.x + (dx * cos - dy * sin) / cam.zoom, y: cam.y + (dx * sin + dy * cos) / cam.zoom };
  }
  function zoomAt(px: number, py: number, factor: number) {
    const before = unproject(px, py);
    cam.zoom = clamp(cam.zoom * factor, 0.22, 4.2);
    const after = unproject(px, py);
    cam.x += before.x - after.x; cam.y += before.y - after.y;
  }

  /* ---------- 状态 ---------- */
  let rotating = !reduced;
  let effects = true;
  let dragMode: 'pan' | 'rotate' = 'pan';
  let hover: Placed | null = null;
  let selected: Placed | null = null;
  let highlight: Placed | null = null;
  let highlightAt = 0;
  let fly: { t0: number; dur: number; from: typeof cam; to: typeof cam; node?: Placed } | null = null;
  let tour: { idx: number; waitUntil: number } | null = null;
  const meteors: Meteor[] = [];
  let nextMeteor = performance.now() + 2600;
  let visible = true, onScreen = true, raf = 0, last = performance.now();

  function flyTo(node: Placed, zoom = 1.55, dur = 1500) {
    fly = { t0: performance.now(), dur: reduced ? 1 : dur, from: { ...cam }, to: { x: node.x, y: node.y, zoom, rot: cam.rot }, node };
  }
  function showCard(n: Placed) {
    selected = n;
    const kindLabel = n.kind === 'post' ? `✦ 文章星 · ${n.category}` : n.kind === 'note' ? '✎ 短札小星' : '🪐 板块信标';
    const cta = n.kind === 'post' ? '阅读这篇文章 →' : n.kind === 'note' ? '去看短札 →' : '前往这个板块 →';
    card.innerHTML = `
      <button class="star-card-x" data-star-close aria-label="关闭">✕</button>
      <div class="star-card-kind" style="color:${n.color}">${kindLabel}${n.date ? ` · ${n.date}` : ''}</div>
      <h3>${n.glyph ? `<span aria-hidden="true">${n.glyph}</span> ` : ''}${escapeHtml(n.title)}</h3>
      <p>${escapeHtml(n.desc)}</p>
      ${n.tags?.length ? `<div class="star-card-tags">${n.tags.map((t) => `<span>#${escapeHtml(t)}</span>`).join('')}</div>` : ''}
      <a class="btn primary star-card-cta" href="${n.href}">${cta}</a>`;
    card.hidden = false;
    card.querySelector('[data-star-close]')?.addEventListener('click', () => { card.hidden = true; selected = null; }, { signal });
  }
  function escapeHtml(s: string) {
    return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
  }

  /* ---------- 绘制 ---------- */
  function draw(now: number) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const bg = ctx.createRadialGradient(W / 2, H * 0.42, 60, W / 2, H / 2, Math.max(W, H) * 0.85);
    bg.addColorStop(0, '#101735'); bg.addColorStop(0.45, '#0a0f26'); bg.addColorStop(1, '#04060f');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    const playing = document.getElementById('player')?.classList.contains('playing');
    if (effects) {
      const c = project(0, 0, 0.45);
      const size = 2400 * cam.zoom;
      ctx.save();
      ctx.translate(c.x, c.y); ctx.rotate(cam.rot);
      ctx.globalAlpha = playing && !reduced ? 0.82 + Math.sin(now / 620) * 0.13 : 0.9; // 音乐播放时星云呼吸
      ctx.globalCompositeOperation = 'screen';
      ctx.drawImage(nebula, -size / 2, -size / 2, size, size);
      ctx.restore();
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }

    // 背景星（视差 + 闪烁）
    for (const s of bgStars) {
      const p = project(s.x, s.y, s.depth);
      if (p.x < -8 || p.y < -8 || p.x > W + 8 || p.y > H + 8) continue;
      const tw = reduced ? 1 : 0.72 + 0.28 * Math.sin(now / 1000 * s.speed + s.phase);
      const a = s.base * tw * (playing && !reduced ? 1.12 : 1);
      ctx.fillStyle = `rgba(${s.tint},${clamp(a, 0, 1).toFixed(3)})`;
      const r = s.r * clamp(cam.zoom, 0.55, 1.5);
      if (r < 1.15) ctx.fillRect(p.x - r / 2, p.y - r / 2, r, r);
      else { ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill(); }
      if (s.r > 1.75 && effects) { // 亮星十字光芒
        ctx.strokeStyle = `rgba(${s.tint},${(a * 0.35).toFixed(3)})`;
        ctx.lineWidth = 1;
        const L = r * 5;
        ctx.beginPath();
        ctx.moveTo(p.x - L, p.y); ctx.lineTo(p.x + L, p.y);
        ctx.moveTo(p.x, p.y - L); ctx.lineTo(p.x, p.y + L);
        ctx.stroke();
      }
    }

    // 流星
    if (effects && !reduced) {
      if (now > nextMeteor) {
        nextMeteor = now + 3800 + Math.random() * 5200;
        const sx = W * (0.15 + Math.random() * 0.7), sy = H * Math.random() * 0.35;
        meteors.push({ x: sx, y: sy, vx: -(5 + Math.random() * 4), vy: 3.4 + Math.random() * 2.4, life: 0, max: 65 + Math.random() * 35 });
      }
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.x += m.vx; m.y += m.vy; m.life++;
        if (m.life > m.max) { meteors.splice(i, 1); continue; }
        const fade = Math.sin((m.life / m.max) * Math.PI);
        const grad = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 16, m.y - m.vy * 16);
        grad.addColorStop(0, `rgba(255,255,255,${0.9 * fade})`);
        grad.addColorStop(1, 'rgba(160,200,255,0)');
        ctx.strokeStyle = grad; ctx.lineWidth = 2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x - m.vx * 16, m.y - m.vy * 16); ctx.stroke();
      }
    }

    // 星座连线与分类名
    ctx.lineWidth = 1;
    for (const con of constellations) {
      if (con.stars.length > 1) {
        ctx.strokeStyle = 'rgba(190,210,255,0.34)';
        ctx.beginPath();
        con.stars.forEach((s, i) => {
          const p = project(s.x, s.y);
          if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
        });
        ctx.stroke();
      }
      const c = project(con.center.x, con.center.y - 150);
      if (c.x > -80 && c.x < W + 80 && c.y > -30 && c.y < H + 30) {
        ctx.font = '600 13px "Noto Sans SC",sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(220,232,255,0.75)';
        ctx.fillText(`✦ ${con.name}座`, c.x, c.y);
      }
    }

    // 内容星与信标
    for (const n of nodes) {
      const p = project(n.x, n.y);
      if (p.x < -60 || p.y < -60 || p.x > W + 60 || p.y > H + 60) continue;
      const pulse = reduced ? 1 : 1 + Math.sin(now / 700 + n.x) * 0.1;
      const r = n.r * clamp(cam.zoom, 0.7, 1.7) * pulse;
      const isHot = n === hover || n === selected;
      const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * (isHot ? 7 : 4.6));
      glow.addColorStop(0, n.color); glow.addColorStop(0.25, `${n.color}55`); glow.addColorStop(1, `${n.color}00`);
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(p.x, p.y, r * (isHot ? 7 : 4.6), 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      if (n.kind === 'beacon') { // 行星信标：星球 + 轨道环
        const planet = ctx.createRadialGradient(p.x - r * 0.4, p.y - r * 0.4, r * 0.1, p.x, p.y, r);
        planet.addColorStop(0, '#ffffff'); planet.addColorStop(0.35, n.color); planet.addColorStop(1, '#1b2450');
        ctx.fillStyle = planet;
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
        ctx.save();
        ctx.translate(p.x, p.y); ctx.rotate(-0.38 + (reduced ? 0 : now / 9000));
        ctx.strokeStyle = `${n.color}aa`; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(0, 0, r * 1.85, r * 0.52, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.6, r * 0.52), 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = `${n.color}cc`; ctx.lineWidth = 1.2;
        const L = r * 2.1;
        ctx.beginPath();
        ctx.moveTo(p.x - L, p.y); ctx.lineTo(p.x + L, p.y);
        ctx.moveTo(p.x, p.y - L); ctx.lineTo(p.x, p.y + L);
        ctx.stroke();
      }
      if (n === highlight) { // 搜索抵达的高亮圈
        const t = ((now - highlightAt) % 1600) / 1600;
        ctx.strokeStyle = `rgba(255,255,255,${0.85 * (1 - t)})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(p.x, p.y, r * 2 + t * 46, 0, Math.PI * 2); ctx.stroke();
      }
      const showLabel = n.kind !== 'note' && (cam.zoom > 0.5 || isHot);
      if (showLabel) {
        ctx.font = `${n.kind === 'beacon' ? '700 13px' : '600 12px'} "Noto Sans SC",sans-serif`;
        ctx.textAlign = 'center';
        const label = n.title.length > 16 ? `${n.title.slice(0, 16)}…` : n.title;
        ctx.fillStyle = 'rgba(4,8,20,0.55)';
        const w = ctx.measureText(label).width;
        ctx.fillRect(p.x - w / 2 - 5, p.y + r + 6, w + 10, 19);
        ctx.fillStyle = isHot ? '#ffffff' : 'rgba(235,242,255,0.92)';
        ctx.fillText(label, p.x, p.y + r + 20);
      }
    }
    updateHud();
  }

  let hudTick = 0;
  function updateHud() {
    if (++hudTick % 6) return; // HUD 每 6 帧更新一次，省性能
    const ra = ((cam.x / 60) % 24 + 24) % 24;
    const dec = clamp(cam.y / 28, -89, 89);
    const near = constellations
      .map((c) => ({ name: c.name, d: Math.hypot(c.center.x - cam.x, c.center.y - cam.y) }))
      .sort((a, b) => a.d - b.d)[0];
    const focus = hover || selected;
    hud.innerHTML =
      `<span>🔭 ×${cam.zoom.toFixed(2)}</span>` +
      `<span>赤经 ${ra.toFixed(2)}h · 赤纬 ${dec >= 0 ? '+' : ''}${dec.toFixed(1)}°</span>` +
      `<span>${focus ? `✦ ${escapeHtml(focus.title)}` : near && near.d < 620 ? `当前星座 · ${near.name}座` : '银河漫游中'}</span>` +
      `<span>${hudCount.toLocaleString()} 颗背景星 · ${nodes.length} 颗内容星</span>`;
  }

  /* ---------- 主循环 ---------- */
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    if (!visible || !onScreen) { last = now; return; }
    const dt = Math.min(50, now - last); last = now;
    if (fly) {
      const t = clamp((now - fly.t0) / fly.dur, 0, 1);
      const e = easeInOut(t);
      cam.x = fly.from.x + (fly.to.x - fly.from.x) * e;
      cam.y = fly.from.y + (fly.to.y - fly.from.y) * e;
      cam.zoom = fly.from.zoom + (fly.to.zoom - fly.from.zoom) * e;
      if (t >= 1) {
        const node = fly.node; fly = null;
        if (node) { highlight = node; highlightAt = now; showCard(node); }
        if (tour) tour.waitUntil = now + 3000;
      }
    } else if (tour && now >= tour.waitUntil) {
      const targets = nodes.filter((n) => n.kind !== 'note');
      const node = targets[tour.idx % targets.length];
      tour.idx++;
      flyTo(node, 1.35, 2100);
    }
    if (rotating && !fly && !reduced) cam.rot += dt * 0.000012; // 缓慢自转
    draw(now);
  }

  /* ---------- 交互 ---------- */
  const pointers = new Map<number, { x: number; y: number }>();
  let dragDist = 0, lastPinch = 0, lastMid = { x: 0, y: 0 };
  const pos = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  function hitTest(px: number, py: number): Placed | null {
    let best: Placed | null = null, bestD = 1e9;
    for (const n of nodes) {
      const p = project(n.x, n.y);
      const d = Math.hypot(p.x - px, p.y - py);
      const threshold = Math.max(20, n.r * cam.zoom + 12);
      if (d < threshold && d < bestD) { best = n; bestD = d; }
    }
    return best;
  }
  function stopTour() {
    if (!tour) return;
    tour = null;
    const btn = root.querySelector<HTMLElement>('[data-star-tour]');
    if (btn) btn.textContent = '🚀 自动巡游';
  }

  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, pos(e));
    dragDist = 0; fly = null; stopTour();
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      lastPinch = Math.hypot(a.x - b.x, a.y - b.y);
      lastMid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    }
  }, { signal });
  canvas.addEventListener('pointermove', (e) => {
    const p = pos(e);
    if (!pointers.has(e.pointerId)) { // 悬停
      hover = hitTest(p.x, p.y);
      canvas.style.cursor = hover ? 'pointer' : 'grab';
      if (hover) {
        tip.hidden = false;
        tip.textContent = hover.title;
        tip.style.left = `${clamp(p.x + 14, 8, W - 170)}px`;
        tip.style.top = `${clamp(p.y - 34, 8, H - 44)}px`;
      } else tip.hidden = true;
      return;
    }
    const prev = pointers.get(e.pointerId)!;
    pointers.set(e.pointerId, p);
    dragDist += Math.hypot(p.x - prev.x, p.y - prev.y);
    tip.hidden = true;
    if (pointers.size === 2) { // 双指捏合缩放 + 平移
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      if (lastPinch > 0) zoomAt(mid.x, mid.y, dist / lastPinch);
      const before = unproject(mid.x, mid.y);
      const after = unproject(mid.x + (mid.x - lastMid.x), mid.y + (mid.y - lastMid.y));
      cam.x -= after.x - before.x; cam.y -= after.y - before.y;
      lastPinch = dist; lastMid = mid;
    } else if (dragMode === 'rotate' || e.shiftKey || e.altKey) {
      cam.rot += (p.x - prev.x) * 0.004;
      cam.y -= (p.y - prev.y) / cam.zoom;
    } else {
      const before = unproject(p.x, p.y);
      const after = unproject(p.x + (p.x - prev.x), p.y + (p.y - prev.y));
      cam.x -= after.x - before.x; cam.y -= after.y - before.y;
    }
    if (reduced) draw(performance.now());
  }, { signal });
  const endPointer = (e: PointerEvent) => {
    const wasDrag = dragDist > 7;
    pointers.delete(e.pointerId);
    if (pointers.size < 2) lastPinch = 0;
    if (!wasDrag && e.type === 'pointerup') {
      const p = pos(e);
      const hit = hitTest(p.x, p.y);
      if (hit) { highlight = hit; highlightAt = performance.now(); showCard(hit); }
      else { card.hidden = true; selected = null; }
    }
  };
  canvas.addEventListener('pointerup', endPointer, { signal });
  canvas.addEventListener('pointercancel', endPointer, { signal });
  canvas.addEventListener('pointerleave', () => { hover = null; tip.hidden = true; }, { signal });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault(); fly = null; stopTour();
    const p = pos(e as unknown as PointerEvent);
    zoomAt(p.x, p.y, Math.exp(-e.deltaY * 0.0016));
    if (reduced) draw(performance.now());
  }, { signal, passive: false });
  canvas.addEventListener('dblclick', () => resetView(), { signal });
  canvas.addEventListener('keydown', (e) => {
    const step = 90 / cam.zoom;
    if (e.key === 'ArrowLeft') cam.x -= step;
    else if (e.key === 'ArrowRight') cam.x += step;
    else if (e.key === 'ArrowUp') cam.y -= step;
    else if (e.key === 'ArrowDown') cam.y += step;
    else if (e.key === '+' || e.key === '=') zoomAt(W / 2, H / 2, 1.25);
    else if (e.key === '-' || e.key === '_') zoomAt(W / 2, H / 2, 0.8);
    else if (e.key === '0') resetView();
    else return;
    e.preventDefault(); fly = null; stopTour();
    if (reduced) draw(performance.now());
  }, { signal });

  function resetView() {
    fly = { t0: performance.now(), dur: reduced ? 1 : 1100, from: { ...cam }, to: { ...HOME } };
    card.hidden = true; selected = null; highlight = null;
  }

  /* ---------- 控件 ---------- */
  const on = (sel: string, fn: (el: HTMLElement) => void) => {
    const el = root.querySelector<HTMLElement>(sel);
    el?.addEventListener('click', () => fn(el), { signal });
    return el;
  };
  on('[data-star-zoom-in]', () => zoomAt(W / 2, H / 2, 1.35));
  on('[data-star-zoom-out]', () => zoomAt(W / 2, H / 2, 0.74));
  on('[data-star-reset]', () => { stopTour(); resetView(); });
  const rotBtn = on('[data-star-rotate]', (el) => {
    rotating = !rotating;
    el.textContent = rotating ? '⏸ 暂停旋转' : '▶ 继续旋转';
    el.setAttribute('aria-pressed', String(rotating));
  });
  if (rotBtn && reduced) { rotBtn.textContent = '▶ 继续旋转'; rotBtn.setAttribute('aria-pressed', 'false'); }
  on('[data-star-tour]', (el) => {
    if (tour) { stopTour(); return; }
    tour = { idx: 0, waitUntil: 0 };
    el.textContent = '⏹ 停止巡游';
  });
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
      buildBg();
      if (reduced) draw(performance.now());
    }, { signal });
  }

  /* ---------- 望远镜搜索：输入关键词，镜头飞过去 ---------- */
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
    flyTo(n, n.kind === 'beacon' ? 1.25 : 1.6);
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
  }, { once: true });

  resize();
  buildBg();
  raf = requestAnimationFrame(frame);

  // 支持 /stars/?focus=<文章id或分类> 与 ?q=<关键词> 深链飞过去
  const params = new URLSearchParams(location.search);
  const focus = params.get('focus') || params.get('q');
  if (focus) {
    const target = nodes.find((n) => n.id === focus)
      || nodes.find((n) => n.category === focus && n.kind === 'post')
      || searchNodes(focus)[0];
    if (target) setTimeout(() => gotoNode(target), 450);
  }
}

/* ---------- 首页 Hero 动态星空层（轻量版，尊重外观设置与减少动效） ---------- */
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
  let mx = 0, my = 0;
  const count = setting === 'rich' ? 420 : 260;
  const stars = Array.from({ length: count }, () => ({
    x: rand(), y: rand() * 0.92, r: 0.5 + Math.pow(rand(), 2.4) * 1.7,
    depth: 0.3 + rand() * 0.7, phase: rand() * Math.PI * 2, speed: 0.7 + rand() * 2,
    tint: STAR_TINTS[Math.floor(rand() * STAR_TINTS.length)],
  }));
  const meteors: Meteor[] = [];
  let nextMeteor = performance.now() + 3200;

  function resize() {
    const rect = canvas.parentElement!.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    W = rect.width; H = rect.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(performance.now());
  }
  function draw(now: number) {
    ctx.clearRect(0, 0, W, H);
    for (const s of stars) {
      const tw = reduced ? 0.9 : 0.65 + 0.35 * Math.sin(now / 1000 * s.speed + s.phase);
      const x = s.x * W + mx * 14 * s.depth;
      const y = s.y * H + my * 9 * s.depth;
      ctx.fillStyle = `rgba(${s.tint},${(0.85 * tw).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(x, y, s.r, 0, Math.PI * 2); ctx.fill();
      if (s.r > 1.7) {
        ctx.strokeStyle = `rgba(${s.tint},${(0.3 * tw).toFixed(3)})`;
        ctx.lineWidth = 1;
        const L = s.r * 4.6;
        ctx.beginPath();
        ctx.moveTo(x - L, y); ctx.lineTo(x + L, y);
        ctx.moveTo(x, y - L); ctx.lineTo(x, y + L);
        ctx.stroke();
      }
    }
    if (!reduced && now > nextMeteor) {
      nextMeteor = now + 5200 + Math.random() * 7000;
      meteors.push({ x: W * (0.25 + Math.random() * 0.65), y: H * Math.random() * 0.3, vx: -(6 + Math.random() * 4), vy: 3.6 + Math.random() * 2, life: 0, max: 55 + Math.random() * 30 });
    }
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      m.x += m.vx; m.y += m.vy; m.life++;
      if (m.life > m.max) { meteors.splice(i, 1); continue; }
      const fade = Math.sin((m.life / m.max) * Math.PI);
      const grad = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 14, m.y - m.vy * 14);
      grad.addColorStop(0, `rgba(255,255,255,${0.9 * fade})`);
      grad.addColorStop(1, 'rgba(160,200,255,0)');
      ctx.strokeStyle = grad; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x - m.vx * 14, m.y - m.vy * 14); ctx.stroke();
    }
  }
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    if (visible && onScreen && !reduced) draw(now);
  }
  canvas.parentElement?.addEventListener('pointermove', (e) => {
    const r = canvas.parentElement!.getBoundingClientRect();
    mx = (e.clientX - r.left) / r.width - 0.5;
    my = (e.clientY - r.top) / r.height - 0.5;
  }, { signal: ac.signal });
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
