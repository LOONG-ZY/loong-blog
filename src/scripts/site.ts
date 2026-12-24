const BASE = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');

import { icon } from '../lib/icons';

type Track = {
  title: string; artist: string; src: string; cover?: string;
  badge?: string; link?: string; live?: boolean; duration?: number; source?: string;
};
declare global { interface Window { __loongPlayer?: any } }

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const fmtTime = (s: number) =>
  Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00';


/* 站名跟资料走：构建时写在 meta 里，本地改了网名就换成本地版 */
function siteName(): string {
  try {
    const prof = JSON.parse(localStorage.getItem('loong-profile') || 'null');
    if (prof?.name) return `${prof.name} 的小站`;
  } catch {}
  return document.querySelector('meta[name="site-name"]')?.getAttribute('content') || '我的小站';
}

/* 个人资料本地版：编辑资料页存的 loong-profile，立即盖过站内默认资料（只影响这台设备） */
function applyLocalProfile() {
  let prof: any = null;
  try { prof = JSON.parse(localStorage.getItem('loong-profile') || 'null'); } catch {}
  if (!prof) return;
  const setText = (key: string, val: unknown) => {
    if (typeof val !== 'string' || !val) return;
    document.querySelectorAll(`[data-profile="${key}"]`).forEach((el) => { el.textContent = val; });
  };
  setText('name', prof.name); setText('bio', prof.bio);
  // 本地网名同步到浏览器标题与元数据，文章页也不再是旧名字
  if (typeof prof.name === 'string' && prof.name) {
    const built = document.querySelector('meta[name="site-name"]')?.getAttribute('content');
    const mine = `${prof.name} 的小站`;
    if (built && built !== mine) {
      document.title = document.title.split(built).join(mine);
      document.querySelectorAll('meta[property="og:site_name"],meta[property="og:title"],meta[name="twitter:title"]')
        .forEach((m) => m.setAttribute('content', (m.getAttribute('content') || '').split(built).join(mine)));
      const author = document.querySelector('meta[name="author"]');
      if (author) author.setAttribute('content', prof.name);
    }
  }
  setText('motto', prof.motto); setText('location', prof.location);
  document.querySelectorAll<HTMLElement>('[data-profile-location-wrap]').forEach((el) => {
    el.hidden = !prof.location;
  });
  if (typeof prof.avatar === 'string' && prof.avatar) {
    const src = prof.avatar.startsWith('/') ? `${BASE}${prof.avatar}` : prof.avatar;
    document.querySelectorAll<HTMLImageElement>('[data-profile-avatar]').forEach((img) => { img.src = src; });
  }
  const links = prof.links || {};
  document.querySelectorAll<HTMLAnchorElement>('[data-profile-link]').forEach((a) => {
    const key = a.dataset.profileLink!;
    const val = links[key];
    if (typeof val !== 'string') return;
    if (!val) { a.hidden = true; return; }
    a.hidden = false;
    a.href = key === 'email' ? `mailto:${val}` : val;
  });
}

/* ---------- 播放器（跨页持久，失败自动跳下一首） ---------- */
function initPlayer() {
  if (window.__loongPlayer) {
    // 换页后持久化节点可能被重建：闭包绑的是旧节点就认不到了，
    // 小圆钮会变成没监听的摆设。节点换了就停掉旧音频、丢掉旧单例、
    // 按新节点重建，曲目由下面的 sessionStorage 恢复补回来。
    const liveAudio = document.getElementById('pAudio');
    const liveFab = document.getElementById('pFab');
    if (liveAudio && liveFab && (liveAudio !== (window.__loongPlayer as any)._audio || liveFab !== (window.__loongPlayer as any)._fab)) {
      try { (window.__loongPlayer as any)._audio?.pause(); } catch {}
      window.__loongPlayer = undefined;
    } else {
      return window.__loongPlayer;
    }
  }
  const audio = document.getElementById('pAudio') as HTMLAudioElement | null;
  if (!audio) return null;
  const state: { list: Track[]; index: number; failures: number; wantPlay: boolean } =
    { list: [], index: -1, failures: 0, wantPlay: false };
  const $ = (id: string) => document.getElementById(id)!;
  const title = $('pTitle'), artist = $('pArtist'), toggle = $('pToggle'), disc = $('pDisc');
  const seek = $('pSeek') as HTMLInputElement;
  const volBtn = document.getElementById('pVolBtn') as HTMLButtonElement | null;
  const cur = $('pCur'), dur = $('pDur'), player = $('player');
  const badge = document.getElementById('pBadge');
  const fab = document.getElementById('pFab');
  let stallTimer: ReturnType<typeof setTimeout> | undefined;
  // 小圆钮（非音乐页唯一可见的播放控制）和大播放条保持同一状态
  const syncFab = () => {
    if (!fab) return;
    const playing = !audio!.paused && !!audio!.src;
    fab.innerHTML = playing ? icon('pause') : icon('play');
    fab.classList.toggle('playing', playing);
    fab.setAttribute('aria-label', playing ? '暂停音乐' : (audio!.src ? '继续播放' : '去音乐页挑一首歌'));
  };

  /* 小圆钮“就地播/停”失效的根因：曲目只活在内存闭包和 <audio> 上，
     换页一旦走整页加载（刷新、地址栏输入、从外部链接进来），或持久化
     节点被重建，audio.src 就是空的，小圆钮只能按“无曲目”跳去音乐页。
     把当前曲目 + 列表 + 进度存到 sessionStorage（只活一个标签页会话，
     关掉就忘），换页时恢复成“已暂停、有曲目”状态，小圆钮点一下就
     在原地继续播，不再跳转。本地文件是 blob: 地址，换页就失效，不存。 */
  const PLAYER_STORE_KEY = 'loong-player-state';
  let pendingSeek: number | null = null;
  let lastSavedAt = 0;
  const savePlayerState = () => {
    try {
      const t = current();
      if (!t?.src || t.src.startsWith('blob:')) { sessionStorage.removeItem(PLAYER_STORE_KEY); return; }
      const clean = (x: Track) => ({ title: x.title, artist: x.artist, src: x.src, cover: x.cover, badge: x.badge, link: x.link, live: x.live, duration: x.duration, source: x.source });
      sessionStorage.setItem(PLAYER_STORE_KEY, JSON.stringify({
        list: state.list.filter((x) => x.src && !x.src.startsWith('blob:')).slice(0, 100).map(clean),
        index: state.index, time: current()?.live ? 0 : audio!.currentTime || 0,
      }));
    } catch {}
  };
  const restorePlayerState = () => {
    if (audio!.src) return;
    let saved: any = null;
    try { saved = JSON.parse(sessionStorage.getItem(PLAYER_STORE_KEY) || 'null'); } catch {}
    const list = (saved?.list || []).filter((x: any) => x?.src && !String(x.src).startsWith('blob:'));
    const t = list[saved?.index] as Track | undefined;
    if (!t) { try { sessionStorage.removeItem(PLAYER_STORE_KEY); } catch {} return; }
    state.list = list; state.index = saved.index;
    state.wantPlay = false;
    audio!.src = t.src;
    title.textContent = t.title;
    artist.textContent = t.artist;
    if (badge) { badge.textContent = t.badge || ''; badge.hidden = !t.badge; }
    disc.innerHTML = t.cover ? `<img src="${esc(t.cover)}" alt="">` : icon('music');
    seek.disabled = !!t.live;
    dur.textContent = t.live ? 'LIVE' : fmtTime(t.duration || NaN);
    cur.textContent = fmtTime(saved.time || 0);
    seek.value = t.duration ? String(Math.min(100, ((saved.time || 0) / t.duration) * 100)) : '0';
    if (!t.live && Number(saved.time) > 0) pendingSeek = Number(saved.time);
    emitState();
  };

  const current = () => state.list[state.index] as Track | undefined;
  const emitState = () => document.dispatchEvent(new CustomEvent('loong:state', {
    detail: { track: current(), paused: audio!.paused, index: state.index },
  }));

  function failAndSkip(reason: string) {
    const t = current();
    state.failures += 1;
    const canSkip = state.list.length > 1 && state.failures < state.list.length;
    artist.textContent = canSkip
      ? `「${t?.title || '这一首'}」连不上，自动跳到下一首…`
      : '这一首连不上，换个音源或稍后再试。';
    document.dispatchEvent(new CustomEvent('loong:player-error', {
      detail: { message: artist.textContent, reason, track: t },
    }));
    emitState();
    if (canSkip) setTimeout(() => { if (state.wantPlay) playAt(state.index + 1); }, 650);
    else { state.wantPlay = false; toggle.innerHTML = icon('play'); player.classList.remove('playing'); syncFab(); }
  }

  function playAt(i: number) {
    if (!state.list.length) return;
    state.index = (i + state.list.length) % state.list.length;
    const t = state.list[state.index];
    state.wantPlay = true;
    clearTimeout(stallTimer);
    audio!.src = t.src;
    title.textContent = t.title;
    artist.textContent = t.artist;
    if (badge) { badge.textContent = t.badge || ''; badge.hidden = !t.badge; }
    disc.innerHTML = t.cover ? `<img src="${esc(t.cover)}" alt="">` : icon('music');
    seek.disabled = !!t.live;
    dur.textContent = t.live ? 'LIVE' : fmtTime(t.duration || NaN);
    cur.textContent = '0:00';
    seek.value = '0';
    document.title = `♪ ${t.title} · ${siteName()}`;
    try {
      if ('mediaSession' in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: t.title, artist: t.artist, album: siteName(),
          artwork: t.cover ? [{ src: t.cover }] : [],
        });
      }
    } catch {}
    document.dispatchEvent(new CustomEvent('loong:track', { detail: t }));
    emitState();
    audio!.play().catch((err) => {
      if (err?.name === 'AbortError' || err?.name === 'NotAllowedError') return;
      failAndSkip(String(err?.name || err));
    });
    savePlayerState();
  }
  function togglePlay() {
    if (!audio!.src) { location.href = `${BASE}/music/`; return; }
    if (audio!.paused) {
      state.wantPlay = true;
      // 电台暂停久了再播会攒延迟：直播流重新载入到实时位置
      if (current()?.live) audio!.load();
      audio!.play().catch(() => {});
    } else {
      state.wantPlay = false;
      audio!.pause();
    }
  }
  toggle.addEventListener('click', togglePlay);
  fab?.addEventListener('click', togglePlay);
  $('pPrev').addEventListener('click', () => { state.failures = 0; playAt(state.index - 1); });
  $('pNext').addEventListener('click', () => { state.failures = 0; playAt(state.index + 1); });
  audio.addEventListener('play', () => {
    toggle.innerHTML = icon('pause'); player.classList.add('playing'); syncFab(); emitState();
  });
  audio.addEventListener('playing', () => {
    state.failures = 0; clearTimeout(stallTimer); syncFab(); emitState();
  });
  audio.addEventListener('pause', () => {
    toggle.innerHTML = icon('play'); player.classList.remove('playing'); clearTimeout(stallTimer); syncFab(); emitState();
    savePlayerState();
  });
  audio.addEventListener('error', () => { if (state.wantPlay && audio!.src) failAndSkip('media-error'); });
  const armStall = () => {
    clearTimeout(stallTimer);
    if (!state.wantPlay) return;
    stallTimer = setTimeout(() => {
      if (state.wantPlay && audio!.readyState < 3) failAndSkip('stall-timeout');
    }, 14000);
  };
  audio.addEventListener('waiting', armStall);
  audio.addEventListener('stalled', armStall);
  audio.addEventListener('ended', () => { if (!current()?.live) playAt(state.index + 1); });
  audio.addEventListener('loadedmetadata', () => {
    dur.textContent = current()?.live || !Number.isFinite(audio!.duration) ? 'LIVE' : fmtTime(audio!.duration);
    seek.disabled = !!current()?.live || !Number.isFinite(audio!.duration);
    if (pendingSeek != null && Number.isFinite(audio!.duration)) {
      audio!.currentTime = Math.max(0, Math.min(pendingSeek, audio!.duration - 0.5));
      pendingSeek = null;
    }
  });
  audio.addEventListener('timeupdate', () => {
    document.dispatchEvent(new CustomEvent('loong:time', {
      detail: { currentTime: audio!.currentTime, duration: audio!.duration },
    }));
    cur.textContent = fmtTime(audio!.currentTime);
    if (Number.isFinite(audio!.duration) && audio!.duration > 0 && document.activeElement !== seek)
      seek.value = String((audio!.currentTime / audio!.duration) * 100);
    if (!current()?.live && Date.now() - lastSavedAt > 5000) { lastSavedAt = Date.now(); savePlayerState(); }
  });
  seek.addEventListener('input', () => {
    if (Number.isFinite(audio!.duration) && audio!.duration > 0)
      audio!.currentTime = (Number(seek.value) / 100) * audio!.duration;
  });
  // 音量只留一个小按钮：点一下静音，再点恢复到上次的音量；进度条是唯一横条
  const syncVolBtn = () => {
    if (!volBtn) return;
    const muted = audio!.muted || audio!.volume === 0;
    volBtn.innerHTML = icon(muted ? 'mute' : 'volume');
    volBtn.setAttribute('aria-label', muted ? '恢复音量' : '静音');
    volBtn.setAttribute('title', muted ? '恢复音量' : '静音');
  };
  volBtn?.addEventListener('click', () => {
    if (audio!.muted || audio!.volume === 0) {
      audio!.muted = false;
      const saved = Number(localStorage.getItem('loong-volume') || 80);
      audio!.volume = saved > 0 ? Math.min(100, saved) / 100 : 0.8;
    } else {
      try { localStorage.setItem('loong-volume', String(Math.round(audio!.volume * 100))); } catch {}
      audio!.muted = true;
    }
    syncVolBtn();
  });
  try {
    const savedVol = Number(localStorage.getItem('loong-volume'));
    audio.volume = savedVol > 0 ? Math.min(100, savedVol) / 100 : 0.8;
  } catch { audio.volume = 0.8; }
  syncVolBtn();
  try {
    if ('mediaSession' in navigator) {
      navigator.mediaSession.setActionHandler('play', togglePlay);
      navigator.mediaSession.setActionHandler('pause', togglePlay);
      navigator.mediaSession.setActionHandler('previoustrack', () => playAt(state.index - 1));
      navigator.mediaSession.setActionHandler('nexttrack', () => playAt(state.index + 1));
    }
  } catch {}
  restorePlayerState();
  syncFab();
  window.__loongPlayer = {
    _audio: audio, _fab: fab,
    setList(list: Track[], index = 0) { state.list = list; state.failures = 0; playAt(index); },
    playAt,
    toggle: togglePlay,
    prev() { state.failures = 0; playAt(state.index - 1); },
    next() { state.failures = 0; playAt(state.index + 1); },
    seekTo(sec: number) {
      if (Number.isFinite(audio!.duration) && !current()?.live) {
        audio!.currentTime = Math.max(0, Math.min(sec, audio!.duration - 0.5));
        if (audio!.paused) togglePlay();
      }
    },
    getState() {
      return {
        list: state.list, index: state.index, track: current(),
        paused: audio!.paused, currentTime: audio!.currentTime, duration: audio!.duration,
      };
    },
  };
  return window.__loongPlayer;
}

/* ---------- 天气 ---------- */
const WX: Record<number, { icon: string; label: string }> = {
  0: { icon: 'sun', label: '晴' }, 1: { icon: 'cloudSun', label: '晴间多云' }, 2: { icon: 'cloud', label: '多云' },
  3: { icon: 'cloud', label: '阴' }, 45: { icon: 'cloud', label: '雾' }, 48: { icon: 'cloud', label: '雾凇' },
  51: { icon: 'rain', label: '毛毛雨' }, 53: { icon: 'rain', label: '小雨' }, 55: { icon: 'rain', label: '雨' },
  61: { icon: 'rain', label: '小雨' }, 63: { icon: 'rain', label: '中雨' }, 65: { icon: 'rain', label: '大雨' },
  71: { icon: 'snow', label: '小雪' }, 73: { icon: 'snow', label: '中雪' }, 75: { icon: 'snow', label: '大雪' },
  80: { icon: 'rain', label: '阵雨' }, 81: { icon: 'rain', label: '阵雨' }, 82: { icon: 'thunder', label: '暴雨' },
  95: { icon: 'thunder', label: '雷阵雨' }, 96: { icon: 'thunder', label: '雷阵雨伴冰雹' },
  99: { icon: 'thunder', label: '强雷阵雨' },
};
/** 天气代码 -> 图标+文字（innerHTML 用）；纯文字场景用 wxLabel。 */
const wxHtml = (code: number) => {
  const w = WX[code];
  return w ? `${icon(w.icon, 15)} ${w.label}` : '';
};
const wxLabel = (code: number) => WX[code]?.label || '';
async function loadWeather(lat = 29.87, lon = 121.55, label = '宁波') {
  const el = document.getElementById('weather');
  if (!el) return;
  const fc = document.getElementById('weatherForecast');
  const moreBtn = document.getElementById('weatherMore') as HTMLButtonElement | null;
  const cacheKey = `loong-wx-${lat.toFixed(2)}-${lon.toFixed(2)}`;
  const paint = (j: any) => {
    const c = j.current;
    el.innerHTML =
      `<div class="weather-big">${Math.round(c.temperature_2m)}°C <small>${wxHtml(c.weather_code)}</small></div>` +
      `<div class="muted small">${esc(label)} · 体感 ${Math.round(c.apparent_temperature)}°C · 湿度 ${c.relative_humidity_2m}% · 风速 ${c.wind_speed_10m} km/h</div>`;
    const d = j.daily;
    if (fc && d?.time?.length) {
      const dayName = (iso: string, i: number) =>
        i === 0 ? '今天' : i === 1 ? '明天' : `周${'日一二三四五六'[new Date(`${iso}T12:00:00`).getDay()]}`;
      fc.innerHTML = d.time.map((iso: string, i: number) => {
        const rain = d.precipitation_probability_max?.[i];
        return `<div class="wx-day"><span>${dayName(iso, i)}</span><span class="wx-cond">${wxHtml(d.weather_code[i])}</span>` +
          `<span class="wx-temp">${Math.round(d.temperature_2m_min[i])}° ~ ${Math.round(d.temperature_2m_max[i])}°</span>` +
          `${rain != null && rain >= 20 ? `<span class="wx-rain">${icon('rain', 13)}${rain}%</span>` : '<span class="wx-rain"></span>'}</div>`;
      }).join('');
      if (moreBtn) moreBtn.hidden = false;
    } else if (moreBtn) moreBtn.hidden = true;
  };
  if (moreBtn && !moreBtn.dataset.bound) {
    moreBtn.dataset.bound = '1';
    moreBtn.addEventListener('click', () => {
      const box = document.getElementById('weatherForecast');
      if (!box) return;
      box.hidden = !box.hidden;
      moreBtn.setAttribute('aria-expanded', String(!box.hidden));
      moreBtn.innerHTML = box.hidden ? `未来几天 ${icon('chevronDown', 14)}` : `收起 ${icon('chevronUp', 14)}`;
    });
  }
  try {
    const cached = JSON.parse(sessionStorage.getItem(cacheKey) || 'null');
    if (cached && Date.now() - cached.t < 1800000) { paint(cached.j); return; }
  } catch {}
  try {
    const r = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=5&timezone=auto`,
    );
    if (!r.ok) throw new Error('bad');
    const j = await r.json();
    paint(j);
    try { sessionStorage.setItem(cacheKey, JSON.stringify({ t: Date.now(), j })); } catch {}
  } catch {
    try {
      const cached = JSON.parse(sessionStorage.getItem(cacheKey) || 'null');
      if (cached?.j) { paint(cached.j); return; }
    } catch {}
    el.innerHTML = `<p class="muted" style="margin:0">${icon('cloudSun', 15)} 今天的天气还没加载出来，点开看看也行。</p>`;
    if (moreBtn) moreBtn.hidden = true;
  }
}

/* ---------- 外观设置 ---------- */
function applyThemePref(pref: string) {
  const root = document.documentElement;
  root.dataset.themePref = pref;
  root.dataset.theme =
    pref === 'auto'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : ''
      : pref === 'dark' ? 'dark' : '';
  try { localStorage.setItem('loong-theme', pref); } catch {}
  markSegs();
}
function markSegs() {
  const root = document.documentElement;
  document.querySelectorAll('[data-wall-pick]').forEach((b) =>
    b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.wallPick === root.dataset.wall)));
  document.querySelectorAll('[data-theme-pref]').forEach((b) =>
    b.classList.toggle('on', (b as HTMLElement).dataset.themePref === (root.dataset.themePref || 'auto')));
  document.querySelectorAll('[data-layout-pref]').forEach((b) =>
    b.classList.toggle('on', (b as HTMLElement).dataset.layoutPref === (root.dataset.layout || 'list')));
  document.querySelectorAll('[data-motion-pref]').forEach((b) =>
    b.classList.toggle('on', (b as HTMLElement).dataset.motionPref === (root.dataset.motion === 'reduce' ? 'reduce' : 'full')));
  document.querySelectorAll('[data-layout-toggle]').forEach((b) =>
    b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.layoutToggle === (root.dataset.layout || 'list'))));
  document.querySelectorAll('[data-width-pref]').forEach((b) =>
    b.classList.toggle('on', (b as HTMLElement).dataset.widthPref === (root.dataset.width || 'normal')));
  document.querySelectorAll('[data-font-pref]').forEach((b) =>
    b.classList.toggle('on', (b as HTMLElement).dataset.fontPref === (root.dataset.fontsize || 'normal')));
  document.querySelectorAll('[data-stars-pref]').forEach((b) =>
    b.classList.toggle('on', (b as HTMLElement).dataset.starsPref === (root.dataset.stars || 'standard')));
  const favs = wallFavs();
  document.querySelectorAll('[data-wall-fav]').forEach((b) => {
    const on = favs.includes((b as HTMLElement).dataset.wallFav!);
    b.innerHTML = icon('heart', 15);
    b.setAttribute('aria-pressed', String(on));
    b.classList.toggle('on', on);
  });
  let daily = 'off';
  try { daily = localStorage.getItem('loong-wall-daily') || 'off'; } catch {}
  document.querySelectorAll('[data-daily-pref]').forEach((b) =>
    b.classList.toggle('on', (b as HTMLElement).dataset.dailyPref === daily));
  const tb = document.getElementById('themeBtn');
  if (tb) tb.innerHTML = root.dataset.theme === 'dark' ? icon('sun') : icon('moon');
}


/* ---------- 壁纸收藏 / 预览 / 每日换 / 自定义 ---------- */
function wallFavs(): string[] {
  try { return JSON.parse(localStorage.getItem('loong-wall-favs') || '[]'); } catch { return []; }
}
function setWallFavs(favs: string[]) {
  try { localStorage.setItem('loong-wall-favs', JSON.stringify(favs)); } catch {}
}
function clearCustomWallVars() {
  const st = document.documentElement.style;
  ['--wall', '--wall-pos', '--wall-dim', '--seed', '--primary'].forEach((v) => st.removeProperty(v));
}
function applyWall(id: string, line?: string) {
  const root = document.documentElement;
  if (id !== 'custom') clearCustomWallVars();
  root.dataset.wall = id;
  try { localStorage.setItem('loong-wall', id); } catch {}
  const lineEl = document.getElementById('wallLine');
  if (lineEl && line) lineEl.textContent = line;
  markSegs();
  initDynWall();
  // 预览区若开着，立刻跟已应用的这张对齐（按钮变「✓ 正在用这张」）
  if (!document.getElementById('wallPreview')?.hidden) syncWallPreviewToApplied();
}
function applyCustomWall(img: string, seed: string) {
  const root = document.documentElement;
  root.dataset.wall = 'custom';
  root.style.setProperty('--wall', `url("${img}")`);
  root.style.setProperty('--wall-pos', '50% 50%');
  root.style.setProperty('--wall-dim', '0.24');
  root.style.setProperty('--seed', seed);
  root.style.setProperty('--primary', seed);
  try {
    localStorage.setItem('loong-wall', 'custom');
    localStorage.setItem('loong-wall-custom', JSON.stringify({ img, seed }));
  } catch {}
  const lineEl = document.getElementById('wallLine');
  if (lineEl) lineEl.textContent = '这张是你自己上传的壁纸，只存在你的浏览器里。';
  markSegs();
  initDynWall();
  syncWallPreviewToApplied();
}
let wallPreviewId = '';
function showWallPreview(id: string) {
  const pick = document.querySelector<HTMLElement>(`[data-wall-pick="${id}"]`);
  const box = document.getElementById('wallPreview');
  const media = document.getElementById('wallPreviewMedia');
  if (!pick || !box || !media) return;
  wallPreviewId = id;
  box.hidden = false;
  const nameEl = document.getElementById('wallPreviewName');
  const lineEl = document.getElementById('wallPreviewLine');
  if (nameEl) nameEl.textContent = pick.dataset.name || id;
  if (lineEl) lineEl.textContent = pick.dataset.line || '';
  if (pick.dataset.kind === 'live') {
    media.innerHTML = `<span class="wall-live-preview ${id}" aria-hidden="true"><img src="/wallpapers/${pick.dataset.base || id}.webp" alt="" decoding="async" /></span>`;
  } else {
    media.innerHTML = `<img src="/wallpapers/${id}.webp" alt="" decoding="async" />`;
  }
  const favBtn = document.getElementById('wallPreviewFav');
  if (favBtn) favBtn.innerHTML = wallFavs().includes(id) ? `${icon('heart', 14)} 已收藏` : `${icon('heart', 14)} 收藏`;
  const applyBtn = document.getElementById('wallPreviewApply');
  if (applyBtn) applyBtn.textContent = document.documentElement.dataset.wall === id ? '✓ 正在用这张' : '用这张';
}
/* 预览与已应用分离：预览只是看大图，绝不改已应用主题；
   关面板/打开面板/应用后，预览区都回到已应用的那张，避免看着像「复原了」。 */
function syncWallPreviewToApplied() {
  const applied = document.documentElement.dataset.wall || '';
  const box = document.getElementById('wallPreview');
  const pick = applied && applied !== 'custom'
    ? document.querySelector<HTMLElement>(`[data-wall-pick="${applied}"]`)
    : null;
  if (pick) {
    showWallPreview(applied);
  } else {
    wallPreviewId = '';
    if (box) box.hidden = true;
  }
  const lineEl = document.getElementById('wallLine');
  if (lineEl) {
    lineEl.textContent = applied === 'custom'
      ? '这张是你自己上传的壁纸，只存在你的浏览器里。'
      : (pick?.dataset.line || lineEl.textContent);
  }
  markSegs();
}

/* Astro ClientRouter 换页（切板块）时会用新页面 <html> 的属性整体替换当前根元素属性
   （swapRootAttributes），data-wall / 明暗 / 布局等偏好和自定义壁纸的内联变量全被清掉，
   而首屏内联脚本同文已执行过、不会在换页时重跑，于是主题「复原」成默认，
   刷新后内联脚本读 localStorage 才恢复。修法：换页前快照根元素偏好，
   astro:after-swap（新页面绘制/转场截图前）同步恢复，不等刷新。 */
const ROOT_PREF_KEYS = ['wall', 'themePref', 'theme', 'layout', 'motion', 'width', 'fontsize', 'stars', 'daypart'] as const;
let rootPrefSnapshot: { dataset: Record<string, string | undefined>; style: string } | null = null;
function captureRootPrefs() {
  const root = document.documentElement;
  const dataset: Record<string, string | undefined> = {};
  ROOT_PREF_KEYS.forEach((k) => { dataset[k] = root.dataset[k]; });
  rootPrefSnapshot = { dataset, style: root.getAttribute('style') || '' };
}
function restoreRootPrefs() {
  const root = document.documentElement;
  if (rootPrefSnapshot) {
    ROOT_PREF_KEYS.forEach((k) => {
      const v = rootPrefSnapshot!.dataset[k];
      if (v === undefined) delete root.dataset[k];
      else root.dataset[k] = v;
    });
    if (rootPrefSnapshot.style) root.setAttribute('style', rootPrefSnapshot.style);
    else root.removeAttribute('style');
  } else {
    restoreAppearancePrefsFromStorage();
  }
  syncWallPreviewToApplied();
  initDynWall();
}
/* 快照缺失时的兜底：从 localStorage 恢复（只补缺失项，不覆盖已恢复的快照） */
function restoreAppearancePrefsFromStorage() {
  const root = document.documentElement;
  try {
    if (!root.dataset.wall) {
      const saved = localStorage.getItem('loong-wall') || '';
      if (saved === 'custom') {
        const cw = JSON.parse(localStorage.getItem('loong-wall-custom') || 'null');
        if (cw && cw.img) {
          root.dataset.wall = 'custom';
          root.style.setProperty('--wall', `url("${cw.img}")`);
          root.style.setProperty('--wall-pos', '50% 50%');
          root.style.setProperty('--wall-dim', '0.24');
          if (cw.seed) { root.style.setProperty('--seed', cw.seed); root.style.setProperty('--primary', cw.seed); }
        } else root.dataset.wall = 'pink-clouds';
      } else if (saved && document.querySelector(`[data-wall-pick="${saved}"]`)) {
        root.dataset.wall = saved;
      } else {
        root.dataset.wall = 'pink-clouds';
      }
    }
    if (root.dataset.themePref === undefined) {
      const pref = localStorage.getItem('loong-theme') || 'auto';
      root.dataset.themePref = pref;
      root.dataset.theme = pref === 'auto'
        ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : '')
        : pref === 'dark' ? 'dark' : '';
    }
    if (root.dataset.layout === undefined) root.dataset.layout = localStorage.getItem('loong-layout') || 'list';
    if (root.dataset.motion === undefined && localStorage.getItem('loong-motion') === 'reduce') root.dataset.motion = 'reduce';
    if (root.dataset.width === undefined) root.dataset.width = localStorage.getItem('loong-width') || 'normal';
    if (root.dataset.fontsize === undefined) root.dataset.fontsize = localStorage.getItem('loong-fontsize') || 'normal';
    if (root.dataset.stars === undefined) root.dataset.stars = localStorage.getItem('loong-stars') || 'standard';
    if (root.dataset.daypart === undefined) {
      const h = new Date().getHours();
      root.dataset.daypart = h < 5 ? 'night' : h < 9 ? 'dawn' : h < 17 ? 'day' : h < 20 ? 'dusk' : 'night';
    }
  } catch {}
}
document.addEventListener('astro:before-swap', captureRootPrefs);
document.addEventListener('astro:after-swap', restoreRootPrefs);
function renderWallFavs() {
  const grid = document.getElementById('wallFavGrid');
  if (!grid) return;
  const favs = wallFavs();
  grid.innerHTML = '';
  favs.forEach((id) => {
    const card = document.querySelector(`[data-wall-card="${id}"]`);
    if (card) grid.appendChild(card.cloneNode(true));
  });
  // 空状态按实际渲染出的卡片数显隐（收藏里有已下架的旧 id 时也不误判）
  const hasCards = grid.children.length > 0;
  document.querySelectorAll<HTMLElement>('#wallFavEmpty').forEach((empty) => { empty.hidden = hasCards; });
  bindWallCards(grid);
  markSegs();
}
function toggleWallFav(id: string) {
  const favs = wallFavs();
  setWallFavs(favs.includes(id) ? favs.filter((f) => f !== id) : [...favs, id]);
  renderWallFavs();
  if (wallPreviewId === id) showWallPreview(id);
}
function bindWallCards(scope: ParentNode) {
  scope.querySelectorAll('[data-wall-pick]').forEach((b) => {
    const el = b as HTMLElement;
    if (el.dataset.bound) return;
    el.dataset.bound = '1';
    el.addEventListener('click', () => showWallPreview(el.dataset.wallPick!));
    el.addEventListener('dblclick', () => applyWall(el.dataset.wallPick!, el.dataset.line));
  });
  scope.querySelectorAll('[data-wall-fav]').forEach((b) => {
    const el = b as HTMLElement;
    if (el.dataset.bound) return;
    el.dataset.bound = '1';
    el.addEventListener('click', (e) => { e.stopPropagation(); toggleWallFav(el.dataset.wallFav!); });
  });
}
function maybeDailyWall() {
  try {
    if (localStorage.getItem('loong-wall-daily') !== 'on') return;
    const today = new Date().toISOString().slice(0, 10);
    if (localStorage.getItem('loong-wall-daily-date') === today) return;
    const favs = wallFavs();
    const pool = favs.length ? favs
      : [...document.querySelectorAll<HTMLElement>('[data-wall-pick]')].map((b) => b.dataset.wallPick!);
    if (!pool.length) return;
    let h = 0;
    for (const ch of today) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const id = pool[h % pool.length];
    const pick = document.querySelector<HTMLElement>(`[data-wall-pick="${id}"]`);
    localStorage.setItem('loong-wall-daily-date', today);
    applyWall(id, pick?.dataset.line);
  } catch {}
}

/* ---------- 搜索 ---------- */
let indexCache: any[] | null = null;
function highlight(text: string, q: string) {
  const i = text.toLowerCase().indexOf(q);
  if (i < 0) return esc(text);
  return `${esc(text.slice(0, i))}<mark>${esc(text.slice(i, i + q.length))}</mark>${esc(text.slice(i + q.length))}`;
}
function snippet(body: string, q: string) {
  const i = body.toLowerCase().indexOf(q);
  if (i < 0) return '';
  const s = Math.max(0, i - 36);
  return `…${highlight(body.slice(s, i + q.length + 56), q)}…`;
}
function rememberSearch(qRaw: string) {
  const q = qRaw.trim();
  if (!q) return;
  try {
    const recent: string[] = JSON.parse(localStorage.getItem('loong-search-recent') || '[]');
    localStorage.setItem('loong-search-recent', JSON.stringify([q, ...recent.filter((r) => r !== q)].slice(0, 6)));
  } catch {}
}
/* ---------- 命令面板：搜文章 + 跳板块 + 快捷操作（Ctrl+K） ---------- */
const RADIO_PICKS: Track[] = [
  { title: 'Lofi 24/7', artist: 'laut.fm · lofi 嘻哈节拍', src: 'https://stream.laut.fm/lofi', badge: '电台 LIVE', live: true, source: 'radio' },
  { title: 'Radio Paradise', artist: '精选摇滚 / 独立音乐', src: 'https://stream.radioparadise.com/mp3-192', badge: '电台 LIVE', live: true, source: 'radio' },
  { title: 'Smooth Chill', artist: '放松 / 氛围', src: 'https://media-ssl.musicradio.com/ChillMP3', badge: '电台 LIVE', live: true, source: 'radio' },
];
function playRadioPick() {
  const player = initPlayer();
  const st = player?.getState();
  if (st?.track?.live && !st.paused) { player.toggle(); return; }
  player?.setList(RADIO_PICKS, Math.floor(Math.random() * RADIO_PICKS.length));
}
type CmdAction = { icon: string; label: string; hint: string; keys: string; href?: string; run?: string };
const CMD_ACTIONS: CmdAction[] = [
  { icon: 'home', label: '回首页星图', hint: '板块行星都在那儿', keys: 'home shouye xingtu 首页 星图', href: '/#star-stage' },
  { icon: 'archive', label: '归档', hint: '全部文章按时间排', keys: 'archive guidang 归档 文章', href: '/archive/' },
  { icon: 'music', label: '音乐', hint: '电台、开放全曲、试听', keys: 'music yinyue 音乐 歌', href: '/music/' },
  { icon: 'radio', label: '直接听电台', hint: '不用进音乐页，点开就响', keys: 'radio diantai 电台 听歌 lofi', run: 'radio' },
  { icon: 'image', label: '相册', hint: '72 个主题挑一张', keys: 'gallery xiangce 相册 壁纸 主题', href: '/gallery/' },
  { icon: 'film', label: '放映', hint: '短片《风吹过世界的尽头》', keys: 'film fangying 放映 短片 电影 风吹过世界的尽头', href: '/film/' },
  { icon: 'image', label: '换一张壁纸', hint: '46 个里随机抽一张', keys: 'wallpaper bizhi 壁纸 主题 换一张 随机', run: 'wall' },
  { icon: 'dice', label: '随机一篇文章', hint: '抽到哪篇看哪篇', keys: 'random suiji 随机 文章', run: 'random' },
  { icon: 'moon', label: '切换明暗', hint: '深色 / 浅色来回切', keys: 'dark light ming an 明暗 深色 浅色 夜晚', run: 'theme' },
  { icon: 'pen', label: '写一笔', hint: '写文章或短札，直接发布', keys: 'write xie 写 文章 短札 发布', href: '/write/' },
  { icon: 'smile', label: '编辑资料', hint: '头像、网名、简介', keys: 'profile ziliao 资料 头像 网名 简介', href: '/profile/' },
  { icon: 'tools', label: '工具箱', hint: '番茄钟、格式化、字数统计', keys: 'tools gongju 工具 番茄钟', href: '/tools/' },
  { icon: 'pen', label: '短札', hint: '碎碎念便签墙', keys: 'notes duanzha 短札 碎碎念', href: '/notes/' },
  { icon: 'book', label: '追番书单', hint: '在看的番和书', keys: 'shelf zhuifan 追番 书单 动漫', href: '/shelf/' },
  { icon: 'star', label: '项目', hint: '在折腾的东西', keys: 'projects xiangmu 项目', href: '/projects/' },
  { icon: 'heart', label: '友链', hint: '常去逛的站', keys: 'friends youlian 友链', href: '/friends/' },
  { icon: 'mail', label: '留言板', hint: '路过留句话', keys: 'guestbook liuyan 留言', href: '/guestbook/' },
  { icon: 'mail', label: 'RSS 订阅', hint: '新文章自动送到阅读器，不用注册', keys: 'rss dingyue subscribe 订阅 追更 阅读器', href: '/subscribe/' },
  { icon: 'keyboard', label: '快捷键', hint: '按 ? 也能叫出来', keys: 'keys shortcut kuaijiejian 快捷键 键盘', run: 'keys' },
  { icon: 'moon', label: '关于', hint: '关于这个小站', keys: 'about guanyu 关于', href: '/about/' },
];
function runCmdAction(a: CmdAction) {
  document.querySelectorAll('.overlay.open').forEach((o) => o.classList.remove('open'));
  if (a.href) { location.href = `${BASE}${a.href}`; return; }
  if (a.run === 'keys') document.getElementById('keysOverlay')?.classList.add('open');
  else if (a.run === 'radio') playRadioPick();
  else if (a.run === 'theme') applyThemePref(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  else if (a.run === 'random') {
    try {
      const urls: string[] = JSON.parse(document.getElementById('postUrls')?.textContent || '[]');
      if (urls.length) location.href = urls[Math.floor(Math.random() * urls.length)];
    } catch {}
  } else if (a.run === 'wall') {
    const picks = [...document.querySelectorAll<HTMLElement>('[data-wall-pick]')]
      .filter((b) => b.dataset.wallPick !== document.documentElement.dataset.wall);
    picks[Math.floor(Math.random() * picks.length)]?.click();
  }
}
function cmdHitsHtml(actions: CmdAction[]) {
  return actions.map((a) =>
    `<button type="button" class="search-hit cmd-hit" data-cmd="${esc(a.label)}">` +
    `<span class="cmd-ic" aria-hidden="true">${icon(a.icon, 16)}</span><span class="cmd-tx"><b>${esc(a.label)}</b><p>${esc(a.hint)}</p></span>` +
    `<span class="cmd-go" aria-hidden="true">↵</span></button>`,
  ).join('');
}
function bindCmdHits(results: HTMLElement) {
  results.querySelectorAll<HTMLElement>('[data-cmd]').forEach((b) => {
    b.addEventListener('click', () => {
      const a = CMD_ACTIONS.find((x) => x.label === b.dataset.cmd);
      if (a) runCmdAction(a);
    });
  });
}
async function runSearch(qRaw: string) {
  const results = document.getElementById('searchResults');
  if (!results) return;
  const q = qRaw.trim().toLowerCase();
  if (!q) {
    let recent: string[] = [];
    try { recent = JSON.parse(localStorage.getItem('loong-search-recent') || '[]'); } catch {}
    results.innerHTML =
      (recent.length
        ? '<div class="chips" style="margin:14px 6px 2px"><span class="muted small">最近搜过：</span>' +
          recent.map((r) => `<button class="chip" type="button" data-search-tag="${esc(r)}">${esc(r)}</button>`).join('') + '</div>'
        : '') +
      '<div class="search-group">快捷操作 · 不用打字也能点</div>' +
      cmdHitsHtml(CMD_ACTIONS.slice(0, 8)) +
      '<p class="muted small" style="margin:12px 6px 2px">想找文章就打关键词，标题、正文、标签都能搜。</p>';
    bindCmdHits(results);
    results.querySelectorAll<HTMLElement>('[data-search-tag]').forEach((b) => {
      b.addEventListener('click', () => {
        const inp = document.getElementById('searchInput') as HTMLInputElement | null;
        if (inp) { inp.value = b.dataset.searchTag || ''; inp.dispatchEvent(new Event('input')); inp.focus(); }
      });
    });
    return;
  }
  const matchedCmds = CMD_ACTIONS.filter((a) =>
    a.label.toLowerCase().includes(q) || a.hint.toLowerCase().includes(q) || a.keys.includes(q));
  results.innerHTML = '<div class="skeleton" style="height:64px;margin-top:14px"></div><div class="skeleton" style="height:64px;margin-top:12px"></div>';
  try {
    if (!indexCache) indexCache = await (await fetch(`${BASE}/search-index.json`)).json();
    const scored = indexCache!
      .map((p) => {
        let score = 0;
        if (p.title.toLowerCase().includes(q)) score += 5;
        if (p.tags.join(' ').toLowerCase().includes(q)) score += 3;
        if (p.category.toLowerCase().includes(q)) score += 2;
        if (p.description.toLowerCase().includes(q)) score += 2;
        if ((p.body || '').toLowerCase().includes(q)) score += 1;
        return { p, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);
    if (!scored.length && !matchedCmds.length) {
      results.innerHTML = `<div class="empty"><span class="big">${icon('leaf', 30)}</span>没有找到「${esc(qRaw.trim())}」相关的文章或操作，换个词试试。</div>`;
      return;
    }
    const byCat = new Map<string, any[]>();
    for (const { p } of scored) byCat.set(p.category, [...(byCat.get(p.category) || []), p]);
    results.innerHTML =
      (matchedCmds.length
        ? '<div class="search-group">快捷操作</div>' + cmdHitsHtml(matchedCmds.slice(0, 5))
        : '') +
      [...byCat.entries()]
        .map(([cat, items]) =>
          `<div class="search-group">${esc(cat)} · ${items.length} 篇</div>` +
          items.map((p) =>
            `<a class="search-hit" href="${p.url}"><b>${highlight(p.title, q)}</b>` +
            `<p>${snippet(p.body || '', q) || highlight(p.description, q)}</p>` +
            `<p class="small">${p.date} · ${p.tags.map((t: string) => `#${esc(t)}`).join(' ')}</p></a>`,
          ).join(''),
        ).join('');
    bindCmdHits(results);
    results.querySelectorAll('a.search-hit').forEach((a) => a.addEventListener('click', () => rememberSearch(qRaw)));
  } catch {
    results.innerHTML = (matchedCmds.length
      ? '<div class="search-group">快捷操作</div>' + cmdHitsHtml(matchedCmds.slice(0, 5))
      : '') +
      `<div class="empty"><span class="big">${icon('rain', 30)}</span>文章索引加载失败，检查网络后重试。上面的快捷操作还能用。</div>`;
    bindCmdHits(results);
  }
}

/* ---------- 动漫动态壁纸（动漫场景底图 + 多层动画，30fps，后台/减少动效停） ---------- */
let dynRaf = 0;
let dynCleanup: (() => void) | null = null;
function stopDynWall() { cancelAnimationFrame(dynRaf); dynCleanup?.(); dynCleanup = null; }
const LIVE_FX: Record<string, string> = {
  'live-anime-frieren': 'stars', 'live-anime-furina': 'bubbles', 'live-anime-hutao': 'lanterns',
  'live-anime-nahida': 'leaves', 'live-anime-kafka': 'rain', 'live-anime-nezha': 'waves',
  'live-anime-gojo': 'snow', 'live-anime-kimono': 'maple', 'live-anime-crossing': 'clouds',
  'live-anime-glowsea': 'glowwaves', 'live-anime-skygirl': 'petals', 'live-anime-ferris': 'sparkle',
};
function initDynWall() {
  stopDynWall();
  const root = document.documentElement;
  const kind = root.dataset.wall || '';
  const fx = LIVE_FX[kind];
  const canvas = document.getElementById('dynWall') as HTMLCanvasElement | null;
  if (!canvas || !fx) return;
  const reduced = root.dataset.motion === 'reduce' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ctx = canvas.getContext('2d'); if (!ctx) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  let W = 0, H = 0;
  const resize = () => { W = innerWidth; H = innerHeight; canvas.width = W * dpr; canvas.height = H * dpr; canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  resize();
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  const P = Array.from({ length: 150 }, () => ({ x: Math.random(), y: Math.random(), s: rnd(0.6, 2.2), v: rnd(0.4, 1.3), p: rnd(0, 6.28), r: rnd(0, 6.28) }));
  let mx = 0.5, my = 0.5, tx = 0.5, ty = 0.5;
  const onMouse = (e: PointerEvent) => { tx = e.clientX / Math.max(W, 1); ty = e.clientY / Math.max(H, 1); };
  addEventListener('pointermove', onMouse, { passive: true });
  let t = rnd(0, 100);
  const glow = (x: number, y: number, r: number, col: string, a: number) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
  };
  const leaf = (x: number, y: number, s: number, rot: number, col: string, a: number) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = a; ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.5, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-s, 0); ctx.lineTo(s, 0); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.stroke(); ctx.restore(); ctx.globalAlpha = 1;
  };
  const draw = () => {
    mx += (tx - mx) * 0.04; my += (ty - my) * 0.04;
    const px = (mx - 0.5) * 26, py = (my - 0.5) * 16;
    ctx.clearRect(0, 0, W, H);
    // 呼吸光晕 + 斜光扫过（所有场景共有，让底图活起来）
    glow(W * (0.72 + Math.sin(t * 0.14) * 0.05) + px, H * 0.24 + py, W * 0.42, '255,230,190', 0.20 + 0.07 * Math.sin(t * 0.5));
    glow(W * 0.18 - px, H * 0.82, W * 0.36, '170,200,255', 0.13 + 0.05 * Math.cos(t * 0.4));
    const sweep = ((t * 0.045) % 1.6) - 0.3;
    const sg = ctx.createLinearGradient(W * sweep, 0, W * (sweep + 0.35), H);
    sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.07)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
    if (fx === 'stars' || fx === 'sparkle') {
      for (const s of P) { const x = ((s.x + t * 0.0016 * s.v) % 1) * W + px * s.s * 0.4, y = s.y * H + py * s.s * 0.3;
        ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * s.v + s.p)); ctx.fillStyle = fx === 'stars' ? '#fff' : '#ffe9b0';
        ctx.beginPath(); ctx.arc(x, y, s.s, 0, 6.29); ctx.fill();
        if (s.s > 1.8) { ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.moveTo(x - 7, y); ctx.lineTo(x + 7, y); ctx.moveTo(x, y - 7); ctx.lineTo(x, y + 7); ctx.stroke(); } }
      ctx.globalAlpha = 1;
      for (let m = 0; m < 3; m++) { const c = (t * 0.4 + m * 2.1) % 5; if (c > 0.8) continue;
        const x = W * (0.85 - c * 0.3), y = H * (0.1 + m * 0.12 + c * 0.22);
        const g = ctx.createLinearGradient(x, y, x + 150, y - 70); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = g; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 150, y - 70); ctx.stroke(); }
      if (fx === 'stars') for (const s of P.slice(0, 36)) glow((s.x + Math.sin(t * 0.2 + s.p) * 0.03) * W, (s.y + Math.cos(t * 0.16 + s.p) * 0.03) * H, 13, '216,255,154', 0.35 * Math.abs(Math.sin(t * 1.4 + s.p)));
    } else if (fx === 'bubbles') {
      for (const s of P.slice(0, 90)) { const y = (1 - ((s.y + t * 0.022 * s.v) % 1.05)) * H, x = s.x * W + Math.sin(t * 1.2 + s.p) * 18 + px;
        ctx.strokeStyle = 'rgba(210,240,255,.75)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, 3 + s.s * 5, 0, 6.29); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(x - s.s * 2, y - s.s * 2, 1.6, 0, 6.29); ctx.fill(); }
      for (const s of P.slice(90)) glow(s.x * W, ((s.y + t * 0.01) % 1) * H, 20, '255,190,230', 0.16);
    } else if (fx === 'lanterns') {
      for (let i = 0; i < 22; i++) { const s = P[i * 3]; const y = (1 - ((s.y + t * 0.014 * s.v) % 1.1)) * H, x = s.x * W + Math.sin(t * 0.7 + s.p) * 24 + px;
        glow(x, y, 34 + s.s * 12, '255,170,80', 0.5); ctx.fillStyle = 'rgba(255,120,60,.9)';
        ctx.beginPath(); ctx.ellipse(x, y, 7 + s.s * 3, 10 + s.s * 4, 0, 0, 6.29); ctx.fill();
        ctx.fillStyle = 'rgba(255,230,170,.95)'; ctx.beginPath(); ctx.ellipse(x, y, 3.5, 6, 0, 0, 6.29); ctx.fill(); }
      for (const s of P.slice(70)) { const y = (1 - ((s.y + t * 0.03 * s.v) % 1)) * H; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 3 + s.p); ctx.fillStyle = '#ffb060'; ctx.beginPath(); ctx.arc(s.x * W + Math.sin(t + s.p) * 12, y, s.s * 0.9, 0, 6.29); ctx.fill(); }
      ctx.globalAlpha = 1;
    } else if (fx === 'leaves' || fx === 'maple' || fx === 'petals') {
      const cols = fx === 'maple' ? ['#e8543a', '#f07840', '#c93a4a'] : fx === 'petals' ? ['#ffb7d5', '#ffd9ea', '#fff0f6'] : ['#7ed492', '#a8e6a1', '#ffe9a0'];
      for (const s of P.slice(0, 95)) { const y = ((s.y + t * 0.02 * s.v) % 1.08) * H, x = ((s.x + t * 0.007 * s.v) % 1.05) * W + Math.sin(t * 1.3 + s.p) * 30 + px * s.s * 0.3;
        leaf(x, y, 5 + s.s * 5, s.r + t * 0.8 * s.v, cols[Math.floor(s.p) % 3], 0.55 + 0.4 * Math.abs(Math.sin(t + s.p))); }
      for (const s of P.slice(95)) glow(s.x * W, s.y * H, 16, '255,240,190', 0.14 * Math.abs(Math.sin(t + s.p)));
    } else if (fx === 'rain') {
      ctx.strokeStyle = 'rgba(190,220,255,.45)'; ctx.lineWidth = 1; ctx.beginPath();
      for (const s of P) { const x = s.x * W + px, y = ((s.y + t * 0.16 * s.v) % 1.1) * H; ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 14 + s.s * 8); }
      ctx.stroke();
      for (let i = 0; i < 14; i++) { const s = P[i * 7]; const c = (t * 0.7 + s.p) % 1; ctx.strokeStyle = `rgba(200,230,255,${0.5 * (1 - c)})`;
        ctx.beginPath(); ctx.ellipse(s.x * W, H * (0.78 + s.y * 0.18), 8 + c * 30, 3 + c * 9, 0, 0, 6.29); ctx.stroke(); }
      glow(W * 0.8, H * 0.2, W * 0.3, '190,140,255', 0.18);
    } else if (fx === 'waves' || fx === 'glowwaves') {
      for (let b = 0; b < 4; b++) { ctx.beginPath(); const base = H * (0.62 + b * 0.1);
        for (let x = 0; x <= W; x += 18) { const y = base + Math.sin(x / W * 5 + t * (0.7 + b * 0.16) + b * 1.5) * (9 + b * 5); x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
        ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
        ctx.fillStyle = fx === 'glowwaves' ? `rgba(60,200,255,${0.10 + b * 0.07})` : `rgba(255,255,255,${0.12 + b * 0.08})`; ctx.fill(); }
      for (const s of P.slice(0, 80)) { const y = H * (0.6 + s.y * 0.38), x = ((s.x + t * 0.012 * s.v) % 1) * W;
        ctx.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(t * 2 + s.p)); ctx.fillStyle = fx === 'glowwaves' ? '#9beaff' : '#fff';
        ctx.beginPath(); ctx.arc(x, y + Math.sin(t + s.p) * 4, s.s * 0.9, 0, 6.29); ctx.fill(); }
      ctx.globalAlpha = 1;
      if (fx === 'waves') for (const s of P.slice(80)) { const y = (1 - ((s.y + t * 0.035 * s.v) % 1)) * H; ctx.fillStyle = 'rgba(255,150,70,.8)'; ctx.beginPath(); ctx.arc(s.x * W, y, s.s, 0, 6.29); ctx.fill(); }
    } else if (fx === 'snow') {
      for (const s of P) { const y = ((s.y + t * 0.018 * s.v) % 1.05) * H, x = s.x * W + Math.sin(t * 0.9 + s.p) * (14 + s.s * 9) + px * s.s * 0.3;
        ctx.globalAlpha = 0.45 + s.s * 0.22; ctx.fillStyle = '#eaf6ff'; ctx.beginPath(); ctx.arc(x, y, s.s * 1.5, 0, 6.29); ctx.fill();
        if (s.s > 1.9) { ctx.strokeStyle = 'rgba(190,230,255,.8)'; ctx.beginPath(); for (let k = 0; k < 3; k++) { const a = k * 1.05 + t * 0.3; ctx.moveTo(x - Math.cos(a) * 7, y - Math.sin(a) * 7); ctx.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7); } ctx.stroke(); } }
      ctx.globalAlpha = 1; glow(W * 0.62, H * 0.3, W * 0.34, '140,210,255', 0.20);
    } else if (fx === 'clouds') {
      for (let b = 0; b < 5; b++) { const base = H * (0.14 + b * 0.15), sp = t * (0.006 + b * 0.004);
        ctx.beginPath(); for (let x = 0; x <= W; x += 20) { const y = base + Math.sin(x / W * 4 + sp * 7 + b * 2) * (12 + b * 5); x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
        ctx.lineTo(W, base + 90); ctx.lineTo(0, base + 90); ctx.closePath(); ctx.fillStyle = `rgba(255,255,255,${0.10 + b * 0.05})`; ctx.fill(); }
      ctx.strokeStyle = 'rgba(60,70,110,.55)'; ctx.lineWidth = 1.6;
      for (let i = 0; i < 7; i++) { const bx = ((i * 0.15 + t * 0.01) % 1.1) * W, by = H * (0.16 + (i % 3) * 0.06) + Math.sin(t * 2 + i) * 4, fl = Math.sin(t * 6 + i) * 4;
        ctx.beginPath(); ctx.moveTo(bx - 8, by + fl); ctx.quadraticCurveTo(bx - 3, by - 3, bx, by); ctx.quadraticCurveTo(bx + 3, by - 3, bx + 8, by + fl); ctx.stroke(); }
      for (const s of P.slice(0, 50)) { ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + s.p)); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s.x * W, H * (0.55 + s.y * 0.4), s.s, 0, 6.29); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    // 暗角收边，突出人物
    const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.78);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,10,30,0.20)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  };
  if (reduced) { draw(); dynCleanup = () => removeEventListener('pointermove', onMouse); return; }
  let last = 0;
  const loop = (now: number) => { dynRaf = requestAnimationFrame(loop); if (document.hidden || now - last < 33) return; last = now; t += 0.033; draw(); };
  dynRaf = requestAnimationFrame(loop);
  const onVis = () => { if (!document.hidden) last = 0; };
  document.addEventListener('visibilitychange', onVis); addEventListener('resize', resize);
  dynCleanup = () => { document.removeEventListener('visibilitychange', onVis); removeEventListener('resize', resize); removeEventListener('pointermove', onMouse); };
}

/* ---------- 每页初始化 ---------- */
function initPage() {
  applyLocalProfile();
  restoreAppearancePrefsFromStorage();
  initPlayer();
  initDynWall();
  const root = document.documentElement;
  markSegs();
  syncWallPreviewToApplied();

  const open = (id: string) => document.getElementById(id)?.classList.add('open');
  const closeAll = () => {
    syncWallPreviewToApplied();
    document.querySelectorAll('.overlay.open').forEach((o) => o.classList.remove('open'));
    document.getElementById('drawer')?.classList.remove('open');
    document.getElementById('menuBtn')?.setAttribute('aria-expanded', 'false');
  };
  const bind = (id: string, fn: () => void) => {
    const el = document.getElementById(id);
    if (el && !el.dataset.bound) { el.dataset.bound = '1'; el.addEventListener('click', fn); }
  };
  bind('wallBtn', () => open('wallOverlay'));
  const openSearch = () => {
    open('searchOverlay');
    const inp = document.getElementById('searchInput') as HTMLInputElement | null;
    runSearch(inp?.value || '');
    setTimeout(() => inp?.focus(), 60);
  };
  bind('searchBtn', openSearch);
  bind('searchBtnM', openSearch);
  bind('themeBtn', () => applyThemePref(root.dataset.theme === 'dark' ? 'light' : 'dark'));
  bind('menuBtn', () => {
    document.getElementById('drawer')?.classList.add('open');
    document.getElementById('menuBtn')?.setAttribute('aria-expanded', 'true');
  });
  // 侧栏长列表限量显示：「展开更多」切换（如标签云）
  document.querySelectorAll('[data-expand]').forEach((b) => {
    const el = b as HTMLElement;
    if (el.dataset.bound) return;
    el.dataset.bound = '1';
    el.dataset.label = (el.textContent || '展开更多').replace(/[↓↑]\s*$/, '').trim();
    el.addEventListener('click', () => {
      const target = document.getElementById(el.dataset.expand!);
      if (!target) return;
      const open = target.classList.toggle('open');
      el.setAttribute('aria-expanded', String(open));
      el.innerHTML = open ? `收起 ${icon('chevronUp', 14)}` : `${el.dataset.label!} ${icon('chevronDown', 14)}`;
      // 展开后按钮被新内容顶到左栏可视区外：滚回按钮处，避免找不到收起
      requestAnimationFrame(() => el.scrollIntoView({ block: 'nearest' }));
    });
  });
  // 左栏折叠面板展开后同样把标题滚回可视区
  document.querySelectorAll('aside details.fold').forEach((d) => {
    const el = d as HTMLDetailsElement;
    if (el.dataset.bound) return;
    el.dataset.bound = '1';
    el.addEventListener('toggle', () => {
      if (el.open) requestAnimationFrame(() => el.querySelector('summary')?.scrollIntoView({ block: 'nearest' }));
    });
  });
  // 左栏未滚到底时底部渐隐提示（.aside-more），滚到底/内容不够高时去掉
  const asideEl = document.querySelector('.layout > aside');
  if (asideEl && !(asideEl as HTMLElement).dataset.scrollBound) {
    (asideEl as HTMLElement).dataset.scrollBound = '1';
    const syncAsideMore = () => {
      const more = asideEl.scrollHeight - asideEl.clientHeight - asideEl.scrollTop > 24;
      asideEl.classList.toggle('aside-more', more);
    };
    asideEl.addEventListener('scroll', syncAsideMore, { passive: true });
    requestAnimationFrame(syncAsideMore);
    setTimeout(syncAsideMore, 600);
  }
  document.querySelectorAll('[data-drawer-close]').forEach((b) => {
    const el = b as HTMLElement;
    if (!el.dataset.bound) { el.dataset.bound = '1'; el.addEventListener('click', closeAll); }
  });
  document.querySelectorAll('[data-close]').forEach((b) => {
    const el = b as HTMLElement;
    if (!el.dataset.bound) { el.dataset.bound = '1'; el.addEventListener('click', closeAll); }
  });
  document.querySelectorAll('.overlay').forEach((o) => {
    const el = o as HTMLElement;
    if (!el.dataset.bound) {
      el.dataset.bound = '1';
      el.addEventListener('click', (e) => { if (e.target === o) closeAll(); });
    }
  });

  // 主题分类标签页：打开时停在当前主题所属分类
  const showWallCat = (cat: string) => {
    document.querySelectorAll('[data-wall-cat]').forEach((t) =>
      t.setAttribute('aria-selected', String((t as HTMLElement).dataset.wallCat === cat)));
    document.querySelectorAll('[data-wall-panel]').forEach((pn) => {
      (pn as HTMLElement).hidden = (pn as HTMLElement).dataset.wallPanel !== cat;
    });
  };
  document.querySelectorAll('[data-wall-cat]').forEach((t) => {
    const el = t as HTMLElement;
    if (el.dataset.bound) return;
    el.dataset.bound = '1';
    el.addEventListener('click', () => { showWallCat(el.dataset.wallCat!); markSegs(); });
  });
  const curPick = document.querySelector(`[data-wall-pick="${root.dataset.wall}"]`);
  const curPanel = curPick?.closest('[data-wall-panel]') as HTMLElement | null;
  if (curPanel) showWallCat(curPanel.dataset.wallPanel!);
  const wallBtnEl = document.getElementById('wallBtn');
  if (wallBtnEl && !wallBtnEl.dataset.wallSyncBound) {
    wallBtnEl.dataset.wallSyncBound = '1';
    wallBtnEl.addEventListener('click', () => {
      const pick = document.querySelector(`[data-wall-pick="${root.dataset.wall}"]`);
      const panel = pick?.closest('[data-wall-panel]') as HTMLElement | null;
      if (panel) showWallCat(panel.dataset.wallPanel!);
      syncWallPreviewToApplied();
    });
  }

  bindWallCards(document);
  renderWallFavs();
  maybeDailyWall();
  const previewApply = document.getElementById('wallPreviewApply');
  if (previewApply && !previewApply.dataset.bound) {
    previewApply.dataset.bound = '1';
    previewApply.addEventListener('click', () => {
      if (!wallPreviewId) return;
      const pick = document.querySelector<HTMLElement>(`[data-wall-pick="${wallPreviewId}"]`);
      applyWall(wallPreviewId, pick?.dataset.line);
      showWallPreview(wallPreviewId);
    });
  }
  const previewFav = document.getElementById('wallPreviewFav');
  if (previewFav && !previewFav.dataset.bound) {
    previewFav.dataset.bound = '1';
    previewFav.addEventListener('click', () => { if (wallPreviewId) toggleWallFav(wallPreviewId); });
  }
  document.querySelectorAll('[data-daily-pref]').forEach((b) => {
    const el = b as HTMLElement;
    if (el.dataset.bound) return;
    el.dataset.bound = '1';
    el.addEventListener('click', () => {
      try {
        localStorage.setItem('loong-wall-daily', el.dataset.dailyPref!);
        if (el.dataset.dailyPref === 'on') localStorage.removeItem('loong-wall-daily-date');
      } catch {}
      markSegs();
      maybeDailyWall();
    });
  });
  const uploadBtn = document.getElementById('wallUploadBtn');
  const uploadInput = document.getElementById('wallUpload') as HTMLInputElement | null;
  if (uploadBtn && uploadInput && !uploadBtn.dataset.bound) {
    uploadBtn.dataset.bound = '1';
    uploadBtn.addEventListener('click', () => uploadInput.click());
    uploadInput.addEventListener('change', () => {
      const file = uploadInput.files?.[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        const scale = Math.min(1, 1920 / img.naturalWidth, 1440 / img.naturalHeight);
        const cv = document.createElement('canvas');
        cv.width = Math.round(img.naturalWidth * scale);
        cv.height = Math.round(img.naturalHeight * scale);
        const cx = cv.getContext('2d');
        if (!cx) return;
        cx.drawImage(img, 0, 0, cv.width, cv.height);
        // 提取主色：缩到 24x24 取饱和度加权平均色相
        const tiny = document.createElement('canvas'); tiny.width = 24; tiny.height = 24;
        const tx = tiny.getContext('2d');
        let seed = '#7b72c5';
        if (tx) {
          tx.drawImage(img, 0, 0, 24, 24);
          const data = tx.getImageData(0, 0, 24, 24).data;
          let r = 0, g = 0, b2 = 0, wsum = 0;
          for (let i = 0; i < data.length; i += 4) {
            const R = data[i], G = data[i + 1], B = data[i + 2];
            const mx = Math.max(R, G, B), mn = Math.min(R, G, B);
            const w = 0.25 + (mx - mn) / 255;
            r += R * w; g += G * w; b2 += B * w; wsum += w;
          }
          const toHex = (v: number) => Math.round(v / wsum).toString(16).padStart(2, '0');
          seed = `#${toHex(r)}${toHex(g)}${toHex(b2)}`;
        }
        let dataUrl = cv.toDataURL('image/webp', 0.82);
        if (!dataUrl.startsWith('data:image/webp')) dataUrl = cv.toDataURL('image/jpeg', 0.85);
        applyCustomWall(dataUrl, seed);
        uploadBtn.textContent = '✓ 已用你的图片';
        setTimeout(() => { uploadBtn.innerHTML = `${icon('image', 15)} 上传图片`; }, 2600);
      };
      img.src = url;
      uploadInput.value = '';
    });
  }
  document.querySelectorAll('[data-theme-pref]').forEach((b) => {
    const el = b as HTMLElement;
    if (!el.dataset.bound) { el.dataset.bound = '1'; el.addEventListener('click', () => applyThemePref(el.dataset.themePref!)); }
  });
  const setLayout = (v: string) => {
    root.dataset.layout = v;
    try { localStorage.setItem('loong-layout', v); } catch {}
    markSegs();
  };
  document.querySelectorAll('[data-layout-pref]').forEach((b) => {
    const el = b as HTMLElement;
    if (!el.dataset.bound) { el.dataset.bound = '1'; el.addEventListener('click', () => setLayout(el.dataset.layoutPref!)); }
  });
  document.querySelectorAll('[data-layout-toggle]').forEach((b) => {
    const el = b as HTMLElement;
    if (!el.dataset.bound) { el.dataset.bound = '1'; el.addEventListener('click', () => setLayout(el.dataset.layoutToggle!)); }
  });
  document.querySelectorAll('[data-motion-pref]').forEach((b) => {
    const el = b as HTMLElement;
    if (el.dataset.bound) return;
    el.dataset.bound = '1';
    el.addEventListener('click', () => {
      const v = el.dataset.motionPref!;
      if (v === 'reduce') root.dataset.motion = 'reduce'; else delete root.dataset.motion;
      try { localStorage.setItem('loong-motion', v); } catch {}
      markSegs();
      initDynWall();
      if (v === 'reduce') document.querySelectorAll('.reveal').forEach((r) => r.classList.add('in'));
    });
  });

  // 搜索输入 + 键盘选择
  const input = document.getElementById('searchInput') as HTMLInputElement | null;
  if (input && !input.dataset.bound) {
    input.dataset.bound = '1';
    let timer: any;
    input.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(() => runSearch(input.value), 160);
    });
    input.addEventListener('keydown', (e) => {
      const hits = [...document.querySelectorAll<HTMLElement>('.search-hit')];
      if (!hits.length) return;
      const cur = hits.findIndex((h) => h.classList.contains('sel'));
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const next = e.key === 'ArrowDown'
          ? Math.min(hits.length - 1, cur + 1)
          : Math.max(0, cur - 1);
        hits.forEach((h, i) => h.classList.toggle('sel', i === next));
        hits[next]?.scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter' && cur >= 0) {
        rememberSearch(input.value);
        const hit = hits[cur];
        if (hit instanceof HTMLAnchorElement) location.href = hit.href;
        else hit.click();
      }
    });
  }

  document.querySelectorAll<HTMLElement>('[data-search-tag]').forEach((b) => {
    if (b.dataset.bound) return;
    b.dataset.bound = '1';
    b.addEventListener('click', () => {
      const inp = document.getElementById('searchInput') as HTMLInputElement | null;
      if (inp) { inp.value = b.dataset.searchTag || ''; inp.dispatchEvent(new Event('input')); inp.focus(); }
    });
  });
  // 沉浸阅读：隐藏侧栏/顶栏/播放器，Esc 退出
  document.querySelectorAll<HTMLElement>('[data-immersive]').forEach((btn) => {
    if (btn.dataset.bound) return;
    btn.dataset.bound = '1';
    btn.addEventListener('click', () => {
      const on = document.body.classList.toggle('immersive');
      document.querySelectorAll('[data-immersive]').forEach((b) => {
        b.setAttribute('aria-pressed', String(on));
        if (!(b as HTMLElement).dataset.immersiveIcon)
          b.innerHTML = on ? `${icon('sparkle', 15)} 退出沉浸（Esc）` : `${icon('sparkle', 15)} 沉浸阅读`;
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
  // 复制个人名片
  document.querySelectorAll<HTMLElement>('[data-copy-card]').forEach((btn) => {
    if (btn.dataset.bound) return;
    btn.dataset.bound = '1';
    btn.addEventListener('click', async () => {
      let prof: any = null;
      try { prof = JSON.parse(localStorage.getItem('loong-profile') || 'null'); } catch {}
      const card = `✦ ${prof?.name || siteName().replace(/ 的小站$/, '')} 的小站 · ${prof?.motto || '慢慢收集，认真生活'}\n${prof?.bio || 'AI Agent / 音乐 / 实用工具'}\nhttps://lo-ong.us.ci/`;
      try { await navigator.clipboard.writeText(card); btn.textContent = '✓ 名片已复制'; } catch { btn.textContent = '复制失败'; }
      setTimeout(() => (btn.textContent = '复制名片'), 2200);
    });
  });

  // 首页「此刻」条：本地时间 + 问候 + 天气小字 + 一键电台
  const nowBar = document.getElementById('nowBar');
  if (nowBar && !nowBar.dataset.bound) {
    nowBar.dataset.bound = '1';
    const clock = document.getElementById('nowClock');
    const greet = document.getElementById('nowGreet');
    const wx = document.getElementById('nowWx');
    const radioBtn = document.getElementById('nowRadio') as HTMLButtonElement | null;
    const paintClock = () => {
      if (!document.body.contains(nowBar)) return;
      const d = new Date();
      const hh = d.getHours();
      if (clock) clock.textContent =
        `${String(hh).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      if (greet) greet.textContent =
        (hh < 5 ? '夜深了，还没睡？' : hh < 9 ? '早上好，新的一天。' : hh < 12 ? '上午好，慢慢来。'
          : hh < 14 ? '中午好，吃点好的。' : hh < 18 ? '下午好，喝口水。' : hh < 22 ? '晚上好，放松一下。'
          : '夜里了，听听电台吧。') +
        ` 今天是${d.getMonth() + 1}月${d.getDate()}日，${'日一二三四五六'[d.getDay()]}。`;
    };
    paintClock();
    const timer = setInterval(() => {
      if (!document.body.contains(nowBar)) { clearInterval(timer); return; }
      paintClock();
    }, 20000);
    // 天气小字：与侧栏同源（宁波），半小时缓存，读不到就不显示，不占地方
    if (wx) {
      const paintWx = (txt: string) => { wx.textContent = txt; wx.hidden = !txt; };
      try {
        const cached = JSON.parse(sessionStorage.getItem('loong-wx-mini') || 'null');
        if (cached && Date.now() - cached.t < 1800000) paintWx(cached.txt);
        else throw new Error('stale');
      } catch {
        fetch('https://api.open-meteo.com/v1/forecast?latitude=29.87&longitude=121.55&current=temperature_2m,weather_code&timezone=auto')
          .then((r) => (r.ok ? r.json() : Promise.reject(new Error('bad'))))
          .then((j) => {
            const txt = `宁波 ${Math.round(j.current.temperature_2m)}°C ${wxLabel(j.current.weather_code)}`.trim();
            paintWx(txt);
            try { sessionStorage.setItem('loong-wx-mini', JSON.stringify({ t: Date.now(), txt })); } catch {}
          })
          .catch(() => paintWx(''));
      }
    }
    const paintRadio = () => {
      if (!radioBtn) return;
      const st = initPlayer()?.getState();
      const playing = st?.track?.live && !st.paused;
      radioBtn.innerHTML = playing ? `${icon('pause', 14)} ${esc(st.track.title)}` : `${icon('radio', 14)} 听会儿电台`;
      radioBtn.setAttribute('aria-pressed', String(Boolean(playing)));
    };
    radioBtn?.addEventListener('click', () => { playRadioPick(); setTimeout(paintRadio, 350); });
    document.addEventListener('loong:state', paintRadio);
    paintRadio();
  }

  // 文章阅读工具条：字号 / 行宽 / 目录 / 顶（沉浸复用 data-immersive）
  const readBar = document.getElementById('readBar');
  if (readBar && !readBar.dataset.bound) {
    readBar.dataset.bound = '1';
    const FONTS = ['small', 'normal', 'large'];
    const WIDTHS = ['reading', 'normal', 'wide'];
    const cycle = (list: string[], cur: string, dir: number) =>
      list[Math.min(list.length - 1, Math.max(0, list.indexOf(cur) + dir))];
    readBar.querySelectorAll<HTMLElement>('[data-read-font]').forEach((b) => {
      b.addEventListener('click', () => {
        root.dataset.fontsize = cycle(FONTS, root.dataset.fontsize || 'normal', Number(b.dataset.readFont));
        try { localStorage.setItem('loong-fontsize', root.dataset.fontsize); } catch {}
        markSegs();
      });
    });
    readBar.querySelector<HTMLElement>('[data-read-width]')?.addEventListener('click', (e) => {
      const next = cycle(WIDTHS, root.dataset.width || 'normal', 1) === (root.dataset.width || 'normal')
        ? WIDTHS[0] : cycle(WIDTHS, root.dataset.width || 'normal', 1);
      root.dataset.width = next;
      try { localStorage.setItem('loong-width', next); } catch {}
      markSegs();
      (e.currentTarget as HTMLElement).textContent =
        next === 'reading' ? '窄' : next === 'wide' ? '宽' : '中';
    });
    readBar.querySelector<HTMLElement>('[data-read-toc]')?.addEventListener('click', () => {
      const mobile = document.querySelector<HTMLDetailsElement>('.toc-mobile');
      if (mobile && getComputedStyle(mobile).display !== 'none') {
        mobile.open = true;
        mobile.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        document.querySelector('.toc-col')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
    readBar.querySelector<HTMLElement>('[data-read-top]')?.addEventListener('click', () =>
      window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  // 天气（请求延到空闲，避免与换页首帧/跃迁落地抢主线程与网络）
  const idle = (fn: () => void) => {
    const ric = (window as any).requestIdleCallback as ((cb: () => void, o?: object) => void) | undefined;
    if (ric) ric(fn, { timeout: 2500 }); else setTimeout(fn, 900);
  };
  idle(() => loadWeather());
  bind('weatherLoc', () => {
    navigator.geolocation?.getCurrentPosition(
      (pos) => loadWeather(pos.coords.latitude, pos.coords.longitude, '你附近'),
      () => loadWeather(),
    );
  });
  const runDays = document.getElementById('runDays');
  if (runDays) runDays.textContent = String(Math.max(1, Math.floor((Date.now() - new Date('2026-12-14').getTime()) / 86400000) + 1));

  // 入场动画：首屏内的直接显形，避免刚打开主区一片空白等 IO 回调
  const reveals = document.querySelectorAll('.reveal:not(.in)');
  if (root.dataset.motion === 'reduce' || !('IntersectionObserver' in window)) {
    reveals.forEach((r) => r.classList.add('in'));
  } else {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      }),
      { threshold: 0.04, rootMargin: '0px 0px 14% 0px' },
    );
    reveals.forEach((r) => {
      const rect = r.getBoundingClientRect();
      if (rect.top < innerHeight && rect.bottom > 0) r.classList.add('in');
      else io.observe(r);
    });
  }

  // TOC 高亮
  const tocLinks = [...document.querySelectorAll<HTMLElement>('.toc a')];
  if (tocLinks.length && 'IntersectionObserver' in window) {
    const map = new Map(tocLinks.map((a) => [a.getAttribute('href')?.slice(1), a]));
    const io = new IntersectionObserver(
      (entries) => entries.forEach((en) => {
        if (en.isIntersecting) {
          tocLinks.forEach((a) => a.classList.remove('active'));
          map.get(en.target.id)?.classList.add('active');
        }
      }),
      { rootMargin: '-90px 0px -65% 0px' },
    );
    document.querySelectorAll('.abody h2[id], .abody h3[id]').forEach((h) => io.observe(h));
  }

  // 文章喜欢 / 分享
  document.querySelectorAll<HTMLElement>('[data-like]').forEach((btn) => {
    if (btn.dataset.bound) return;
    btn.dataset.bound = '1';
    const key = `loong-like-${btn.dataset.like}`;
    const paint = () => {
      const liked = (() => { try { return localStorage.getItem(key) === '1'; } catch { return false; } })();
      btn.classList.toggle('liked', liked);
      btn.innerHTML = liked ? `${icon('heart', 14)} 已喜欢` : `${icon('heart', 14)} 喜欢这篇`;
    };
    paint();
    btn.addEventListener('click', () => {
      try {
        if (localStorage.getItem(key) === '1') localStorage.removeItem(key);
        else localStorage.setItem(key, '1');
      } catch {}
      paint();
    });
  });
  document.querySelectorAll<HTMLElement>('[data-share]').forEach((btn) => {
    if (btn.dataset.bound) return;
    btn.dataset.bound = '1';
    btn.addEventListener('click', async () => {
      const url = location.href;
      try {
        if (navigator.share) await navigator.share({ title: document.title, url });
        else { await navigator.clipboard.writeText(url); btn.textContent = '✓ 链接已复制'; }
      } catch {}
      setTimeout(() => { btn.innerHTML = `${icon('link', 14)} 分享 / 复制链接`; }, 2200);
    });
  });

  // 分享海报：本地 canvas 画一张 1080×1440，下载 PNG，不上传任何东西
  document.querySelectorAll<HTMLButtonElement>('[data-poster]').forEach((btn) => {
    if (btn.dataset.bound) return;
    btn.dataset.bound = '1';
    btn.addEventListener('click', async () => {
      const old = btn.textContent;
      btn.disabled = true; btn.textContent = '正在画…';
      try {
        const W = 1080, H = 1440;
        const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
        const ctx = cv.getContext('2d')!;
        const grad = ctx.createLinearGradient(0, 0, W, H);
        grad.addColorStop(0, '#1d2440'); grad.addColorStop(.55, '#2c3a63'); grad.addColorStop(1, '#101527');
        ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
        // 封面图（同站图片，失败就只用渐变底）
        const cover = btn.dataset.posterCover || '';
        if (cover) {
          await new Promise<void>((resolve) => {
            const img = new Image();
            img.onload = () => {
              const scale = Math.max(W / img.width, 760 / img.height);
              const w = img.width * scale, h = img.height * scale;
              ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, 760); ctx.clip();
              ctx.drawImage(img, (W - w) / 2, (760 - h) / 2, w, h); ctx.restore();
              const fade = ctx.createLinearGradient(0, 430, 0, 760);
              fade.addColorStop(0, 'rgba(16,21,39,0)'); fade.addColorStop(1, 'rgba(16,21,39,.96)');
              ctx.fillStyle = fade; ctx.fillRect(0, 430, W, 330);
              resolve();
            };
            img.onerror = () => resolve();
            img.src = cover;
          });
        }
        // 星点
        ctx.fillStyle = 'rgba(255,255,255,.75)';
        for (let i = 0; i < 90; i++) {
          const x = (i * 173) % W, y = 760 + ((i * 211) % 620);
          ctx.beginPath(); ctx.arc(x, y, i % 7 === 0 ? 2.6 : 1.4, 0, Math.PI * 2); ctx.fill();
        }
        const wrap = (text: string, maxW: number, font: string) => {
          ctx.font = font; const lines: string[] = []; let line = '';
          for (const ch of text) {
            if (ctx.measureText(line + ch).width > maxW && line) { lines.push(line); line = ch; }
            else line += ch;
          }
          if (line) lines.push(line);
          return lines;
        };
        ctx.fillStyle = '#f4f1e8'; ctx.textBaseline = 'top';
        let y = 800;
        for (const line of wrap(btn.dataset.posterTitle || document.title, W - 160, '700 64px "Noto Serif SC",serif').slice(0, 3)) {
          ctx.font = '700 64px "Noto Serif SC",serif'; ctx.fillText(line, 80, y); y += 86;
        }
        y += 14;
        ctx.fillStyle = 'rgba(244,241,232,.82)';
        for (const line of wrap(btn.dataset.posterDesc || '', W - 160, '34px "Noto Sans SC",sans-serif').slice(0, 3)) {
          ctx.font = '34px "Noto Sans SC",sans-serif'; ctx.fillText(line, 80, y); y += 52;
        }
        ctx.fillStyle = '#e8c87a'; ctx.font = '600 32px "Noto Sans SC",sans-serif';
        ctx.fillText(btn.dataset.posterMeta || '', 80, H - 210);
        ctx.fillStyle = '#f4f1e8'; ctx.font = '700 40px "Noto Serif SC",serif';
        ctx.fillText(`✦ ${siteName()}`, 80, H - 150);
        ctx.fillStyle = 'rgba(244,241,232,.65)'; ctx.font = '28px "Noto Sans SC",sans-serif';
        ctx.fillText(location.href.replace(/^https?:\/\//, ''), 80, H - 92);
        const blob = await new Promise<Blob | null>((r) => cv.toBlob(r, 'image/png'));
        if (!blob) throw new Error('no blob');
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `${(btn.dataset.posterTitle || 'poster').replace(/[\\/:*?"<>|]/g, '')}-海报.png`;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 3000);
        btn.textContent = '✓ 海报下好了';
      } catch { btn.textContent = '没画成，再试一次'; }
      setTimeout(() => { btn.disabled = false; btn.textContent = old; }, 2400);
    });
  });

  // 阅读进度：记在本地，卡片上标「读到哪了」，进文章能接着读
  const readKey = (id: string) => `loong-read-${id}`;
  const readPct = (id: string) => {
    try { const v = JSON.parse(localStorage.getItem(readKey(id)) || 'null'); return v && typeof v.p === 'number' ? v.p : 0; }
    catch { return 0; }
  };
  document.querySelectorAll<HTMLElement>('[data-read-badge]').forEach((el) => {
    const pct = readPct(el.dataset.readBadge!);
    if (pct >= 92) { el.textContent = '✓ 读完了'; el.hidden = false; }
    else if (pct >= 8) { el.textContent = `读到 ${Math.round(pct)}%`; el.hidden = false; }
  });
  const article = document.querySelector<HTMLElement>('[data-post-id]');
  const body = article?.querySelector<HTMLElement>('.abody');
  if (article && body) {
    const id = article.dataset.postId!;
    const chip = document.getElementById('resumeChip') as HTMLButtonElement | null;
    const saved = readPct(id);
    if (chip && saved >= 8 && saved < 92 && !chip.dataset.bound) {
      chip.dataset.bound = '1';
      chip.innerHTML = `${icon('arrowLeft', 14)} 上次读到 ${Math.round(saved)}%，点这儿接着看`;
      chip.hidden = false;
      chip.addEventListener('click', () => {
        const top = body.offsetTop + (body.offsetHeight * saved) / 100 - 90;
        window.scrollTo({ top, behavior: 'smooth' });
        chip.hidden = true;
      });
    }
    if (!article.dataset.readBound) {
      article.dataset.readBound = '1';
      let lastSave = 0;
      const onScroll = () => {
        const now = Date.now();
        if (now - lastSave < 800) return;
        lastSave = now;
        const rect = body.getBoundingClientRect();
        const total = body.offsetHeight - innerHeight * 0.6;
        if (total <= 0) return;
        const pct = Math.min(100, Math.max(0, (-rect.top / total) * 100));
        if (pct < 4) return;
        try { localStorage.setItem(readKey(id), JSON.stringify({ p: Math.round(pct), t: now })); } catch {}
      };
      document.addEventListener('scroll', onScroll, { passive: true });
    }
  }
}

/* 全局：快捷键、进度条、回到顶部 */
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    document.getElementById('searchOverlay')?.classList.add('open');
    const inp = document.getElementById('searchInput') as HTMLInputElement | null;
    runSearch(inp?.value || '');
    setTimeout(() => inp?.focus(), 60);
  }
  if (e.key === '/' && !/INPUT|TEXTAREA/.test((e.target as HTMLElement)?.tagName || '')) {
    e.preventDefault();
    document.getElementById('searchOverlay')?.classList.add('open');
    const inp = document.getElementById('searchInput') as HTMLInputElement | null;
    runSearch(inp?.value || '');
    setTimeout(() => inp?.focus(), 60);
  }
  if (e.key === '?' && !/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement)?.tagName || '') &&
      !(e.target as HTMLElement)?.isContentEditable) {
    e.preventDefault();
    document.getElementById('keysOverlay')?.classList.add('open');
  }
  if (e.key === 'Escape') {
    document.body.classList.remove('immersive');
    document.querySelectorAll('.overlay.open').forEach((o) => o.classList.remove('open'));
    document.getElementById('drawer')?.classList.remove('open');
    document.getElementById('lightbox')?.classList.remove('open');
    document.querySelectorAll<HTMLDetailsElement>('details.more-nav[open]').forEach((d) => { d.open = false; });
  }
});
/* 顶栏「更多」下拉：点外部、点菜单项、滚动时都收起，不遮下方内容 */
const closeMoreNav = () =>
  document.querySelectorAll<HTMLDetailsElement>('details.more-nav[open]').forEach((d) => { d.open = false; });
document.addEventListener('click', (e) => {
  const open = document.querySelector('details.more-nav[open]');
  if (open && !open.contains(e.target as Node)) closeMoreNav();
  else if ((e.target as HTMLElement).closest?.('.more-menu a')) closeMoreNav();
});
/* 星图画布会拦截滚轮做缩放（preventDefault），页面不滚动就没有 scroll 事件，
   所以滚轮/触摸滑动本身也要关下拉，不能只等 scroll */
const closeMoreOnScrollIntent = () => {
  if (document.querySelector('details.more-nav[open]')) closeMoreNav();
};
window.addEventListener('scroll', closeMoreOnScrollIntent, { passive: true, capture: true });
window.addEventListener('wheel', closeMoreOnScrollIntent, { passive: true, capture: true });
window.addEventListener('touchmove', closeMoreOnScrollIntent, { passive: true, capture: true });
let ticking = false;
document.addEventListener('scroll', () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    const h = document.documentElement;
    const max = h.scrollHeight - h.clientHeight;
    const bar = document.getElementById('progress');
    if (bar) bar.style.width = max > 0 ? `${(h.scrollTop / max) * 100}%` : '0';
    document.getElementById('toTop')?.classList.toggle('show', h.scrollTop > 700);
    ticking = false;
  });
}, { passive: true });
document.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).id === 'toTop') window.scrollTo({ top: 0, behavior: 'smooth' });
});
document.addEventListener('astro:page-load', initPage);

/* ---------- 集百家之长：打字机 / 外观偏好 / 代码块 / 提示块 / 随机 / 每日一言 ---------- */
const QUOTES: [string, string][] = [
  ['慢慢来，急也没用。', '日常随笔'],
  ['不盯着能把小事干完的 Agent，才值得留下。', '我的土办法'],
  ['歌说下架就下架，歌单还是自己攒的踏实。', '音乐笔记'],
  ['练习仓库就是拿来乱写的，不用给人参观。', '日常随笔'],
  ['收藏夹存完就吃灰，写成文章至少记得为什么存。', '开站记'],
  ['没什么用的小事，拼起来就是日子。', '日常随笔'],
  ['新工具试一周，留不下来的删掉。', '工具箱规矩'],
];

function initExtras() {
  const root = document.documentElement;
  const reduced = root.dataset.motion === 'reduce' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 打字机副标题（Butterfly）
  const tw = document.getElementById('typewriter') as HTMLElement | null;
  if (tw && !tw.dataset.bound) {
    tw.dataset.bound = '1';
    let lines: string[] = [];
    try { lines = JSON.parse(tw.dataset.lines || '[]'); } catch {}
    if (lines.length > 1 && !reduced) {
      let li = 0, ci = lines[0].length, deleting = true;
      const tick = () => {
        if (!document.body.contains(tw)) return;
        const line = lines[li];
        if (deleting) {
          ci--;
          tw.textContent = line.slice(0, ci);
          if (ci <= 0) { deleting = false; li = (li + 1) % lines.length; setTimeout(tick, 420); return; }
          setTimeout(tick, 42);
        } else {
          const next = lines[li];
          ci++;
          tw.textContent = next.slice(0, ci);
          if (ci >= next.length) { deleting = true; setTimeout(tick, 2600); return; }
          setTimeout(tick, 96);
        }
      };
      setTimeout(tick, 2800);
    }
  }

  // 阅读宽度 / 字号（Shirone 显示设置）
  document.querySelectorAll('[data-width-pref]').forEach((b) => {
    const el = b as HTMLElement;
    if (el.dataset.bound) return;
    el.dataset.bound = '1';
    el.addEventListener('click', () => {
      root.dataset.width = el.dataset.widthPref!;
      try { localStorage.setItem('loong-width', root.dataset.width); } catch {}
      markSegs();
    });
  });
  document.querySelectorAll('[data-font-pref]').forEach((b) => {
    const el = b as HTMLElement;
    if (el.dataset.bound) return;
    el.dataset.bound = '1';
    el.addEventListener('click', () => {
      root.dataset.fontsize = el.dataset.fontPref!;
      try { localStorage.setItem('loong-fontsize', root.dataset.fontsize); } catch {}
      markSegs();
    });
  });

  // 星空特效开关（首页星空层 + 星图密度，刷新后完全生效）
  document.querySelectorAll('[data-stars-pref]').forEach((b) => {
    const el = b as HTMLElement;
    if (el.dataset.bound) return;
    el.dataset.bound = '1';
    el.addEventListener('click', () => {
      root.dataset.stars = el.dataset.starsPref!;
      try { localStorage.setItem('loong-stars', root.dataset.stars); } catch {}
      markSegs();
    });
  });


  // 随机文章
  const randomPost = () => {
    try {
      const urls: string[] = JSON.parse(document.getElementById('postUrls')?.textContent || '[]');
      if (urls.length) location.href = urls[Math.floor(Math.random() * urls.length)];
    } catch {}
  };
  ['randomPost', 'randomPostSide'].forEach((id) => {
    const el = document.getElementById(id) as HTMLElement | null;
    if (el && !el.dataset.bound) { el.dataset.bound = '1'; el.addEventListener('click', randomPost); }
  });

  // 每日一言
  const qEl = document.getElementById('dailyQuote');
  const qFrom = document.getElementById('dailyQuoteFrom');
  if (qEl && qFrom) {
    let qi = Math.floor(Date.now() / 86400000) % QUOTES.length;
    const paint = () => { qEl.textContent = QUOTES[qi][0]; qFrom.textContent = `—— ${QUOTES[qi][1]}`; };
    paint();
    const btn = document.getElementById('quoteNext') as HTMLElement | null;
    if (btn && !btn.dataset.bound) {
      btn.dataset.bound = '1';
      btn.addEventListener('click', () => { qi = (qi + 1) % QUOTES.length; paint(); });
    }
  }

  // 光标星尘：细腻粒子拖尾（精细指针 + 非减少动效 + 星空未关闭时）
  const dust = document.getElementById('cursorDust') as HTMLCanvasElement | null;
  if (dust && !dust.dataset.bound && !reduced && root.dataset.stars !== 'off'
      && window.matchMedia('(pointer: fine)').matches) {
    dust.dataset.bound = '1';
    const ctx = dust.getContext('2d')!;
    let W = 0, H = 0, raf = 0;
    const resize = () => { W = dust.width = innerWidth; H = dust.height = innerHeight; };
    resize(); addEventListener('resize', resize);
    type P = { x: number; y: number; vx: number; vy: number; life: number; r: number; hue: number };
    const parts: P[] = [];
    let last = 0;
    addEventListener('pointermove', (e) => {
      const now = performance.now();
      if (now - last < 28 || parts.length > 70) return;
      last = now;
      parts.push({ x: e.clientX, y: e.clientY, vx: (Math.random() - .5) * .5, vy: -.35 - Math.random() * .5,
        life: 1, r: .8 + Math.random() * 1.8, hue: 42 + Math.random() * 160 });
      if (!raf) raf = requestAnimationFrame(tickDust);
    }, { passive: true });
    function tickDust() {
      raf = 0;
      ctx.clearRect(0, 0, W, H);
      for (let i = parts.length - 1; i >= 0; i--) {
        const q = parts[i];
        q.x += q.vx; q.y += q.vy; q.vy -= .008; q.life -= .022;
        if (q.life <= 0) { parts.splice(i, 1); continue; }
        ctx.beginPath();
        ctx.arc(q.x, q.y, q.r * q.life, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${q.hue} 90% 72% / ${q.life * .8})`;
        ctx.fill();
      }
      if (parts.length) raf = requestAnimationFrame(tickDust);
      else ctx.clearRect(0, 0, W, H);
    }
  }

  // 代码块增强（Fuwari / Expressive Code 思路）：语言标签 + 复制 + 长代码折叠
  document.querySelectorAll<HTMLElement>('.abody pre').forEach((pre) => {
    if (pre.dataset.enhanced) return;
    pre.dataset.enhanced = '1';
    const code = pre.querySelector('code');
    const lang = [...(code?.classList || [])].find((c) => c.startsWith('language-'))?.slice(9) || 'code';
    const wrap = document.createElement('div');
    wrap.className = 'codeblock';
    pre.parentNode?.insertBefore(wrap, pre);
    const bar = document.createElement('div');
    bar.className = 'codebar';
    bar.innerHTML = `<span class="codelang">${lang}</span>`;
    const copy = document.createElement('button');
    copy.className = 'codecopy';
    copy.textContent = '复制';
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(code?.textContent || ''); copy.textContent = '✓ 已复制'; }
      catch { copy.textContent = '复制失败'; }
      setTimeout(() => (copy.textContent = '复制'), 1800);
    });
    bar.appendChild(copy);
    wrap.appendChild(bar);
    wrap.appendChild(pre);
    const lines = (code?.textContent || '').split('\n').length;
    if (lines > 16) {
      wrap.classList.add('folded');
      const more = document.createElement('button');
      more.className = 'codefold';
      more.textContent = `展开全部 ${lines} 行 ↓`;
      more.addEventListener('click', () => {
        const folded = wrap.classList.toggle('folded');
        more.textContent = folded ? `展开全部 ${lines} 行 ↓` : '收起 ↑';
      });
      wrap.appendChild(more);
    }
  });

  // 提示块 admonitions（Fuwari）：> [!NOTE] / [!TIP] / [!WARNING] / [!IMPORTANT] / [!CAUTION]
  const ADMON: Record<string, [string, string]> = {
    NOTE: ['pin', '注意'], TIP: ['bulb', '小贴士'], WARNING: ['warning', '警告'],
    IMPORTANT: ['star', '重要'], CAUTION: ['shield', '小心'],
  };
  document.querySelectorAll<HTMLElement>('.abody blockquote').forEach((bq) => {
    if (bq.dataset.admon) return;
    const first = bq.querySelector('p');
    const m = first?.textContent?.match(/^\[!(NOTE|TIP|WARNING|IMPORTANT|CAUTION)\]\s*/i);
    if (!m || !first) return;
    bq.dataset.admon = '1';
    const kind = m[1].toUpperCase();
    bq.classList.add('admonition', `admon-${kind.toLowerCase()}`);
    first.innerHTML = first.innerHTML.replace(/^\[!(NOTE|TIP|WARNING|IMPORTANT|CAUTION)\]\s*/i, '');
    const head = document.createElement('div');
    head.className = 'admon-head';
    head.innerHTML = `${icon(ADMON[kind][0], 15)} ${ADMON[kind][1]}`;
    bq.prepend(head);
  });
}
document.addEventListener('astro:page-load', () => {
  document.documentElement.classList.remove('warping');
  const ric = (window as any).requestIdleCallback as ((cb: () => void, o?: object) => void) | undefined;
  if (ric) ric(() => initExtras(), { timeout: 1200 });
  else setTimeout(initExtras, 350);
});

/* PWA：注册 Service Worker（离线缓存基础） */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${BASE}/sw.js`, { scope: `${BASE}/` }).catch(() => {});
  });
}
