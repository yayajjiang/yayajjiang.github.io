// guestbook.js — Zero-Login "Leave a Note" Paper Wall + Mood Check-in + Random Warm Note
// Works locally out-of-the-box; paste your free Cloudflare Worker URL below for global live sync!
(function() {
  const GUESTBOOK_API_URL = ''; // e.g. 'https://yaya-guestbook.yourname.workers.dev'

  const LOCAL_NOTES_KEY = 'yaya-guestbook-local-notes';
  const LOCAL_MOODS_KEY = 'yaya-guestbook-local-moods';

  const MOODS = [
    { key: 'sunny',    icon: '☀️', zh: '充实明亮', en: 'Bright',   wish_zh: '把这份好天气存进心里，继续发光吧 ☀️', wish_en: 'Bottle this sunshine and carry it through the week ☀️' },
    { key: 'calm',     icon: '☕', zh: '平静松弛', en: 'Calm',     wish_zh: '难得的松弛感，好好享受这一刻的安静 ☕', wish_en: 'Rare peaceful energy — savor the quiet moment ☕' },
    { key: 'inspired', icon: '✨', zh: '灵感满满', en: 'Inspired', wish_zh: '快把冒出来的奇思妙想记下来 ✨', wish_en: 'Capture that spark before it floats away ✨' },
    { key: 'tired',    icon: '🌧️', zh: '有点累',   en: 'Tired',    wish_zh: '辛苦啦，今天就允许自己慢下来早点休息吧 🤍', wish_en: 'You\'ve worked hard — let yourself slow down and rest tonight 🤍' },
    { key: 'hug',      icon: '🤍', zh: '想要抱抱', en: 'Need a Hug', wish_zh: '隔空送你一个大大的拥抱，Love & Peace 🕊️🤍', wish_en: 'Sending a warm virtual hug across the web — Love & Peace 🕊️🤍' }
  ];

  const STICKERS = ['🤍', '🐣', '✨', '☕', '🌸', '🎾', '🕊️', '🌙'];

  let seedData = { seedNotes: [], fortuneNotes: [] };
  let liveNotes = [];
  let moodCounts = { sunny: 12, calm: 9, inspired: 7, tired: 4, hug: 8 };
  let activeSticker = '🤍';
  let fortuneIdx = -1;

  const getLang = () => (window.SiteI18n ? window.SiteI18n.getLang('zh') : 'zh');
  const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function loadLocalNotes() {
    try { return JSON.parse(localStorage.getItem(LOCAL_NOTES_KEY) || '[]'); } catch (_) { return []; }
  }
  function saveLocalNotes(arr) {
    try { localStorage.setItem(LOCAL_NOTES_KEY, JSON.stringify(arr.slice(0, 60))); } catch (_) {}
  }
  function loadLocalMoods() {
    try {
      const saved = JSON.parse(localStorage.getItem(LOCAL_MOODS_KEY) || 'null');
      return saved ? Object.assign({}, moodCounts, saved) : moodCounts;
    } catch (_) { return moodCounts; }
  }
  function saveLocalMoods(m) {
    try { localStorage.setItem(LOCAL_MOODS_KEY, JSON.stringify(m)); } catch (_) {}
  }

  function renderMoods() {
    const wrap = document.getElementById('gb-mood-row');
    if (!wrap) return;
    const isEn = getLang() === 'en';
    wrap.innerHTML = MOODS.map(m => `
      <button type="button" class="gb-mood-pill" data-mood="${m.key}">
        <span class="gb-mood-icon">${m.icon}</span>
        <span>${isEn ? m.en : m.zh}</span>
        <span class="gb-mood-count">${moodCounts[m.key] || 0}</span>
      </button>
    `).join('');

    wrap.querySelectorAll('[data-mood]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const key = btn.getAttribute('data-mood');
        const meta = MOODS.find(x => x.key === key);
        moodCounts[key] = (moodCounts[key] || 0) + 1;
        saveLocalMoods(moodCounts);
        renderMoods();

        const wishEl = document.getElementById('gb-mood-wish');
        if (wishEl && meta) {
          wishEl.textContent = getLang() === 'en' ? meta.wish_en : meta.wish_zh;
          wishEl.classList.add('show');
        }

        if (GUESTBOOK_API_URL) {
          try {
            const res = await fetch(GUESTBOOK_API_URL.replace(/\/$/, '') + '/mood', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ mood: key })
            });
            if (res.ok) {
              const data = await res.json();
              if (data.moods) {
                moodCounts = data.moods;
                renderMoods();
              }
            }
          } catch (_) {}
        }
      });
    });
  }

  function renderStickers() {
    const wrap = document.getElementById('gb-sticker-row');
    if (!wrap) return;
    wrap.innerHTML = STICKERS.map(st =>
      `<button type="button" class="gb-sticker-btn${st === activeSticker ? ' active' : ''}" data-sticker="${st}" aria-label="${st}">${st}</button>`
    ).join('');
    wrap.querySelectorAll('[data-sticker]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeSticker = btn.getAttribute('data-sticker') || '🤍';
        renderStickers();
      });
    });
  }

  function renderNotes() {
    const wall = document.getElementById('gb-notes-wall');
    const modeBadge = document.getElementById('gb-mode-badge');
    if (!wall) return;
    const isEn = getLang() === 'en';

    if (modeBadge) {
      modeBadge.textContent = GUESTBOOK_API_URL
        ? (isEn ? '🌐 Live Global Wall · No Login' : '🌐 全网实时同步 · 免登录')
        : (isEn ? '✨ Preview Mode · Connect Cloudflare Worker for global sync' : '✨ 预览模式 · 接入 Cloudflare Worker 即可全网免登录同步');
    }

    const combined = GUESTBOOK_API_URL
      ? [...liveNotes, ...seedData.seedNotes]
      : [...loadLocalNotes(), ...seedData.seedNotes];

    wall.innerHTML = combined.map((n, idx) => {
      const msg = (isEn && n.message_en) ? n.message_en : n.message;
      const tilt = ((idx % 5) - 2) * 0.45;
      return `
        <article class="gb-note-card${n.pinned ? ' is-pinned' : ''}" style="--note-tilt:${tilt.toFixed(2)}deg">
          <div class="gb-note-head">
            <span class="gb-note-sticker">${esc(n.sticker || '🤍')}</span>
            <strong class="gb-note-author">${esc(n.author || (isEn ? 'Anonymous' : '匿名路人'))}</strong>
            <span class="gb-note-date">${esc(n.date || '')}</span>
          </div>
          <p class="gb-note-body">${esc(msg)}</p>
        </article>
      `;
    }).join('');
  }

  function drawFortuneNote() {
    const box = document.getElementById('gb-fortune-box');
    const list = seedData.fortuneNotes || [];
    if (!box || !list.length) return;
    let next = Math.floor(Math.random() * list.length);
    if (list.length > 1 && next === fortuneIdx) next = (next + 1) % list.length;
    fortuneIdx = next;
    const item = list[fortuneIdx];
    box.textContent = '“ ' + (getLang() === 'en' ? item.en : item.zh) + ' ”';
    box.classList.remove('pop');
    void box.offsetWidth;
    box.classList.add('pop');
  }

  function bindForm() {
    const form = document.getElementById('gb-form');
    const msgInput = document.getElementById('gb-message');
    const charEl = document.getElementById('gb-char-count');
    const statusEl = document.getElementById('gb-form-status');
    if (!form || !msgInput) return;

    msgInput.addEventListener('input', () => {
      if (charEl) charEl.textContent = `${msgInput.value.length} / 240`;
    });

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const isEn = getLang() === 'en';
      const authorEl = document.getElementById('gb-author');
      const honeyEl = document.getElementById('gb-website');
      const message = msgInput.value.trim();
      if (!message) return;

      const author = (authorEl && authorEl.value.trim()) || (isEn ? 'Anonymous' : '匿名朋友');
      const payload = {
        sticker: activeSticker,
        author,
        message: message.slice(0, 240),
        website: honeyEl ? honeyEl.value : ''
      };

      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;

      try {
        if (GUESTBOOK_API_URL) {
          const res = await fetch(GUESTBOOK_API_URL.replace(/\/$/, '') + '/notes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed');
          if (data.note) liveNotes.unshift(data.note);
        } else {
          const local = loadLocalNotes();
          local.unshift({
            id: 'local-' + Date.now(),
            sticker: activeSticker,
            author,
            message: payload.message,
            date: new Date().toISOString().slice(0, 10)
          });
          saveLocalNotes(local);
        }

        msgInput.value = '';
        if (charEl) charEl.textContent = '0 / 240';
        if (statusEl) {
          statusEl.textContent = isEn ? '✨ Note pinned to the wall!' : '✨ 纸条已经贴上墙啦！';
          setTimeout(() => { statusEl.textContent = ''; }, 3000);
        }
        renderNotes();
      } catch (err) {
        if (statusEl) statusEl.textContent = isEn ? ('Could not post: ' + err.message) : ('发送失败：' + err.message);
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  async function init() {
    if (!document.getElementById('gb-notes-wall')) return;
    try {
      const res = await fetch('data/guestbook-seed.json', { cache: 'no-cache' });
      if (res.ok) seedData = await res.json();
    } catch (_) {}

    moodCounts = loadLocalMoods();

    if (GUESTBOOK_API_URL) {
      try {
        const res = await fetch(GUESTBOOK_API_URL.replace(/\/$/, '') + '/notes', { cache: 'no-cache' });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.notes)) liveNotes = data.notes;
          if (data.moods) moodCounts = data.moods;
        }
      } catch (_) {}
    }

    renderStickers();
    renderMoods();
    renderNotes();
    bindForm();
    drawFortuneNote();

    const fortuneBtn = document.getElementById('gb-fortune-btn');
    if (fortuneBtn) fortuneBtn.addEventListener('click', drawFortuneNote);

    window.addEventListener('yaya-lang-change', () => {
      renderMoods();
      renderNotes();
      if (fortuneIdx >= 0) {
        const box = document.getElementById('gb-fortune-box');
        const item = seedData.fortuneNotes[fortuneIdx];
        if (box && item) box.textContent = '“ ' + (getLang() === 'en' ? item.en : item.zh) + ' ”';
      }
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
