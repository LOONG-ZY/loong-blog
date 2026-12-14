const BASE = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');

type Track = { title: string; artist: string; src: string; cover?: string };
declare global { interface Window { __loongPlayer?: any } }

function initPlayer() {
  if (window.__loongPlayer) return window.__loongPlayer;
  const audio = document.getElementById('pAudio') as HTMLAudioElement | null;
  if (!audio) return null;
  const state: { list: Track[]; index: number } = { list: [], index: -1 };
  const title = document.getElementById('pTitle')!;
  const artist = document.getElementById('pArtist')!;
  const toggle = document.getElementById('pToggle')!;
  const seek = document.getElementById('pSeek') as HTMLInputElement;
  const vol = document.getElementById('pVol') as HTMLInputElement;
  function playAt(i: number) {
    if (!state.list.length) return;
    state.index = (i + state.list.length) % state.list.length;
    const t = state.list[state.index];
    audio!.src = t.src; title.textContent = t.title; artist.textContent = t.artist;
    audio!.play().catch(() => { artist.textContent = '播放失败，换一首试试'; });
  }
  toggle.addEventListener('click', () => {
    if (!audio.src) return;
    if (audio.paused) audio.play().catch(() => {}); else audio.pause();
  });
  document.getElementById('pPrev')?.addEventListener('click', () => playAt(state.index - 1));
  document.getElementById('pNext')?.addEventListener('click', () => playAt(state.index + 1));
  audio.addEventListener('play', () => (toggle.textContent = '⏸'));
  audio.addEventListener('pause', () => (toggle.textContent = '▶'));
  audio.addEventListener('ended', () => playAt(state.index + 1));
  audio.addEventListener('timeupdate', () => {
    if (audio.duration) seek.value = String((audio.currentTime / audio.duration) * 100);
  });
  seek.addEventListener('input', () => {
    if (audio.duration) audio.currentTime = (Number(seek.value) / 100) * audio.duration;
  });
  vol.addEventListener('input', () => (audio.volume = Number(vol.value) / 100));
  audio.volume = 0.8;
  window.__loongPlayer = {
    setList(list: Track[], index = 0) { state.list = list; playAt(index); },
    playAt,
  };
  return window.__loongPlayer;
}

const WORDS: [string, string][] = [
  ['bintang', '星星'], ['senja', '黄昏'], ['pelan-pelan', '慢慢地'], ['terima kasih', '谢谢'],
  ['semangat', '加油'], ['mimpi', '梦'], ['lagu', '歌曲'], ['bahasa', '语言'],
  ['hari ini', '今天'], ['teman', '朋友'], ['indah', '美丽'], ['kopi', '咖啡'],
];

async function loadWeather(lat = 31.23, lon = 121.47, label = '上海') {
  const el = document.getElementById('weather');
  if (!el) return;
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=auto`);
    if (!r.ok) throw new Error('bad');
    const d = await r.json(); const c = d.current;
    el.textContent = `${label} · ${c.temperature_2m}°C · 湿度 ${c.relative_humidity_2m}% · 风速 ${c.wind_speed_10m} km/h`;
  } catch { el.textContent = '天气暂时读不到，稍后再试。'; }
}

function initPage() {
  initPlayer();
  const root = document.documentElement;
  const markWall = () => document.querySelectorAll('[data-wall-pick]').forEach(b =>
    b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.wallPick === root.dataset.wall)));
  markWall();
  document.querySelectorAll('[data-wall-pick]').forEach(b => b.addEventListener('click', () => {
    const id = (b as HTMLElement).dataset.wallPick!;
    root.dataset.wall = id;
    try { localStorage.setItem('loong-wall', id); } catch {}
    markWall();
    document.getElementById('wallOverlay')?.classList.remove('open');
  }));
  const open = (id: string) => document.getElementById(id)?.classList.add('open');
  document.getElementById('wallBtn')?.addEventListener('click', () => open('wallOverlay'));
  document.getElementById('wallBtn2')?.addEventListener('click', () => open('wallOverlay'));
  document.getElementById('searchBtn')?.addEventListener('click', () => open('searchOverlay'));
  document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () =>
    b.closest('.overlay')?.classList.remove('open')));
  document.querySelectorAll('.overlay').forEach(o => o.addEventListener('click', e => {
    if (e.target === o) o.classList.remove('open');
  }));
  document.getElementById('themeBtn')?.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? '' : 'dark';
    try { localStorage.setItem('loong-theme', root.dataset.theme); } catch {}
  });

  // 搜索
  const input = document.getElementById('searchInput') as HTMLInputElement | null;
  const results = document.getElementById('searchResults');
  let indexCache: any[] | null = null;
  input?.addEventListener('input', async () => {
    const q = input.value.trim().toLowerCase();
    if (!q || !results) return;
    try {
      if (!indexCache) indexCache = await (await fetch(`${BASE}/search-index.json`)).json();
      const hits = indexCache!.filter(p => (p.title + p.description + p.category + p.tags.join(' ')).toLowerCase().includes(q));
      results.innerHTML = hits.length
        ? hits.map(p => `<p><a href="${p.url}"><b>${p.title}</b></a><br><span class="muted">${p.description}</span></p>`).join('')
        : '没有找到相关文章。';
    } catch { if (results) results.textContent = '搜索索引加载失败，稍后再试。'; }
  });

  loadWeather();
  document.getElementById('weatherLoc')?.addEventListener('click', () => {
    navigator.geolocation?.getCurrentPosition(
      pos => loadWeather(pos.coords.latitude, pos.coords.longitude, '你附近'),
      () => { const el = document.getElementById('weather'); if (el) el.textContent = '定位失败，继续显示上海天气。'; loadWeather(); },
    );
  });

  const day = Math.floor(Date.now() / 86400000) % WORDS.length;
  const [w, mean] = WORDS[day];
  const wEl = document.getElementById('dailyWord'); if (wEl) wEl.textContent = w;
  document.getElementById('dailyFlip')?.addEventListener('click', () => {
    const m = document.getElementById('dailyMean'); if (m) m.textContent = mean;
  });
  document.getElementById('dailySpeak')?.addEventListener('click', () => {
    const u = new SpeechSynthesisUtterance(w); u.lang = 'id-ID'; speechSynthesis.speak(u);
  });
}

document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    document.getElementById('searchOverlay')?.classList.add('open');
    (document.getElementById('searchInput') as HTMLInputElement | null)?.focus();
  }
  if (e.key === 'Escape') document.querySelectorAll('.overlay.open').forEach(o => o.classList.remove('open'));
});
document.addEventListener('astro:page-load', initPage);
