// gallery.js — Zero-Database Bilingual Photo & Video Gallery + Cinema Lightbox
(function() {
  let allItems = [];
  let filteredItems = [];
  let activeMedia = 'all'; // 'all' | 'photo' | 'video'
  let activeAlbum = 'all'; // 'all' | 'travel' | 'sports' | 'daily' | 'campus'
  let lightboxIndex = -1;

  function getLang() {
    return window.SiteI18n ? window.SiteI18n.getLang('zh') : 'zh';
  }

  function pick(obj, field) {
    if (!obj) return '';
    if (getLang() === 'en') {
      return obj[field + '_en'] !== undefined ? obj[field + '_en'] : (obj[field] || '');
    }
    return obj[field] !== undefined ? obj[field] : (obj[field + '_en'] || '');
  }

  function esc(str) {
    return String(str || '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function albumLabel(album) {
    const en = getLang() === 'en';
    const map = {
      travel: en ? '🌏 Travel' : '🌏 旅行',
      sports: en ? '🏃‍♀️ Sports' : '🏃‍♀️ 运动',
      daily: en ? '🌿 Daily' : '🌿 日常',
      campus: en ? '🎓 Campus' : '🎓 校园'
    };
    return map[album] || (en ? '✨ Moments' : '✨ 瞬间');
  }

  // Convert YouTube / Bilibili / Vimeo share URLs to clean iframe embed URLs
  function resolveEmbedUrl(url) {
    if (!url) return '';
    const trimmed = url.trim();
    // YouTube
    const ytMatch = trimmed.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{6,})/);
    if (ytMatch) {
      return 'https://www.youtube.com/embed/' + ytMatch[1] + '?autoplay=1&rel=0';
    }
    // Bilibili BV id
    const biliMatch = trimmed.match(/bilibili\.com\/video\/(BV[A-Za-z0-9]+)/i);
    if (biliMatch) {
      return 'https://player.bilibili.com/player.html?bvid=' + biliMatch[1] + '&high_quality=1&autoplay=1';
    }
    // Vimeo
    const vimeoMatch = trimmed.match(/vimeo\.com\/(\d+)/);
    if (vimeoMatch) {
      return 'https://player.vimeo.com/video/' + vimeoMatch[1] + '?autoplay=1';
    }
    return trimmed;
  }

  async function loadGallery() {
    if (allItems.length) return allItems;
    const res = await fetch('data/gallery.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error('Failed to load data/gallery.json');
    const data = await res.json();
    allItems = Array.isArray(data) ? data : [];
    return allItems;
  }

  function renderStats() {
    const statsEl = document.getElementById('gallery-stats');
    if (!statsEl) return;
    const en = getLang() === 'en';
    const photos = allItems.filter(i => i.type !== 'video').length;
    const videos = allItems.filter(i => i.type === 'video').length;
    const locations = new Set(allItems.map(i => i.location).filter(Boolean)).size;
    statsEl.innerHTML =
      `<span class="gallery-stat-pill">📷 <strong>${photos}</strong> ${en ? 'Photos' : '张照片'}</span>` +
      `<span class="gallery-stat-pill">🎬 <strong>${videos}</strong> ${en ? 'Videos' : '段视频'}</span>` +
      `<span class="gallery-stat-pill">📍 <strong>${locations}</strong> ${en ? 'Places' : '处地点'}</span>`;
  }

  function renderCard(item, idx, isPreview) {
    const isVideo = item.type === 'video';
    const thumb = isVideo ? (item.poster || item.src || '') : (item.src || '');
    const title = pick(item, 'title');
    const loc = pick(item, 'location');
    const aspectClass = item.aspect === 'portrait' ? 'aspect-portrait' : (item.aspect === 'square' ? 'aspect-square' : 'aspect-landscape');

    return `
      <article class="gallery-card ${aspectClass} ${isVideo ? 'is-video' : 'is-photo'}"
               tabindex="0"
               role="button"
               aria-label="${esc(title)}"
               data-gallery-idx="${idx}"
               data-gallery-id="${esc(item.id)}"
               ${isPreview ? 'data-preview="true"' : ''}>
        <div class="gallery-media-wrap">
          <img src="${esc(thumb)}" alt="${esc(title)}" loading="lazy" />
          ${isVideo ? `
            <div class="gallery-play-badge" aria-hidden="true">
              <span class="play-triangle">▶</span>
            </div>
            ${item.duration ? `<span class="gallery-duration">${esc(item.duration)}</span>` : ''}
          ` : ''}
          <span class="gallery-album-pill">${esc(albumLabel(item.album))}</span>
          <div class="gallery-overlay">
            <h3 class="gallery-card-title">${esc(title)}</h3>
            <div class="gallery-card-meta">
              ${loc ? `<span>📍 ${esc(loc)}</span>` : ''}
              ${item.date ? `<span>${esc(item.date)}</span>` : ''}
            </div>
          </div>
        </div>
      </article>
    `;
  }

  function renderGrid() {
    const grid = document.getElementById('gallery-grid');
    if (!grid) return;
    const en = getLang() === 'en';

    filteredItems = allItems.filter(item => {
      const matchMedia = activeMedia === 'all' || item.type === activeMedia;
      const matchAlbum = activeAlbum === 'all' || item.album === activeAlbum;
      return matchMedia && matchAlbum;
    });

    if (!filteredItems.length) {
      grid.innerHTML = `
        <div class="life-empty-state gallery-empty">
          <span class="empty-emoji">📷</span>
          <div>${en ? 'No photos or videos in this filter yet — add entries in <code>me/data/gallery.json</code>.' : '这个分类下还没有照片或视频 —— 编辑 <code>me/data/gallery.json</code> 即可添加。'}</div>
        </div>
      `;
      return;
    }

    grid.innerHTML = filteredItems.map((item, idx) => renderCard(item, idx, false)).join('');
    grid.querySelectorAll('.gallery-card').forEach(card => {
      const open = () => openLightbox(Number(card.getAttribute('data-gallery-idx')));
      card.addEventListener('click', open);
      card.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
      });
    });
  }

  function renderLightboxContent() {
    const modal = document.getElementById('gallery-lightbox');
    if (!modal || lightboxIndex < 0 || lightboxIndex >= filteredItems.length) return;
    const item = filteredItems[lightboxIndex];
    const en = getLang() === 'en';
    const stage = modal.querySelector('.lightbox-stage');
    const info = modal.querySelector('.lightbox-info');
    const counter = modal.querySelector('.lightbox-counter');

    if (counter) {
      counter.textContent = `${lightboxIndex + 1} / ${filteredItems.length}`;
    }

    if (item.type === 'video') {
      if (item.videoSrc) {
        stage.innerHTML = `
          <video class="lightbox-video" controls autoplay playsinline poster="${esc(item.poster || '')}">
            <source src="${esc(item.videoSrc)}" type="video/mp4" />
          </video>
        `;
      } else if (item.embedUrl) {
        const embed = resolveEmbedUrl(item.embedUrl);
        stage.innerHTML = `
          <div class="lightbox-iframe-wrap">
            <iframe src="${esc(embed)}" frameborder="0" allowfullscreen allow="autoplay; fullscreen; picture-in-picture"></iframe>
          </div>
        `;
      } else {
        stage.innerHTML = `
          <div class="lightbox-video-placeholder">
            <img src="${esc(item.poster || '')}" alt="${esc(pick(item, 'title'))}" />
            <div class="lightbox-video-hint">
              <span class="hint-badge">🎬 ${en ? 'Ready for Your Video' : '视频展示位已就绪'}</span>
              <p>${en
                ? 'Drop an MP4 into <code>me/media/videos/</code> and set <code>videoSrc</code>, or paste a YouTube / Bilibili link into <code>embedUrl</code> in <code>me/data/gallery.json</code>.'
                : '把 MP4 放进 <code>me/media/videos/</code> 并填写 <code>videoSrc</code>，或直接粘贴 B站 / YouTube 链接到 <code>me/data/gallery.json</code> 的 <code>embedUrl</code> 即可播放。'
              }</p>
            </div>
          </div>
        `;
      }
    } else {
      stage.innerHTML = `<img class="lightbox-img" src="${esc(item.src || '')}" alt="${esc(pick(item, 'title'))}" />`;
    }

    const title = pick(item, 'title');
    const caption = pick(item, 'caption');
    const loc = pick(item, 'location');
    const tags = (en && Array.isArray(item.tags_en) && item.tags_en.length) ? item.tags_en : (item.tags || []);

    info.innerHTML = `
      <div class="lightbox-info-top">
        <span class="gallery-album-pill inline">${esc(albumLabel(item.album))}</span>
        ${item.camera ? `<span class="lightbox-camera-pill">🎞️ ${esc(item.camera)}</span>` : ''}
        ${item.date ? `<span class="lightbox-date">${esc(item.date)}</span>` : ''}
      </div>
      <h3 class="lightbox-title">${esc(title)}</h3>
      ${loc ? `<div class="lightbox-loc">📍 ${esc(loc)}</div>` : ''}
      ${caption ? `<p class="lightbox-caption">${esc(caption)}</p>` : ''}
      ${tags.length ? `<div class="lightbox-tags">${tags.map(t => `<span class="post-tag">#${esc(t)}</span>`).join('')}</div>` : ''}
    `;
  }

  function openLightbox(idx) {
    const modal = document.getElementById('gallery-lightbox');
    if (!modal || !filteredItems.length) return;
    lightboxIndex = (idx + filteredItems.length) % filteredItems.length;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    renderLightboxContent();
  }

  function closeLightbox() {
    const modal = document.getElementById('gallery-lightbox');
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    const stage = modal.querySelector('.lightbox-stage');
    if (stage) stage.innerHTML = ''; // stop any playing video/iframe
    document.body.style.overflow = '';
    lightboxIndex = -1;
  }

  function stepLightbox(delta) {
    if (lightboxIndex < 0 || !filteredItems.length) return;
    lightboxIndex = (lightboxIndex + delta + filteredItems.length) % filteredItems.length;
    renderLightboxContent();
  }

  function bindLightboxEvents() {
    const modal = document.getElementById('gallery-lightbox');
    if (!modal || modal.dataset.bound) return;
    modal.dataset.bound = '1';

    modal.addEventListener('click', e => {
      if (e.target === modal) closeLightbox();
    });
    const closeBtn = modal.querySelector('.lightbox-close');
    const prevBtn = modal.querySelector('.lightbox-prev');
    const nextBtn = modal.querySelector('.lightbox-next');
    if (closeBtn) closeBtn.addEventListener('click', closeLightbox);
    if (prevBtn) prevBtn.addEventListener('click', () => stepLightbox(-1));
    if (nextBtn) nextBtn.addEventListener('click', () => stepLightbox(1));

    document.addEventListener('keydown', e => {
      if (!modal.classList.contains('open')) return;
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft') stepLightbox(-1);
      else if (e.key === 'ArrowRight') stepLightbox(1);
    });
  }

  function bindFilters() {
    document.querySelectorAll('[data-media-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeMedia = btn.getAttribute('data-media-filter') || 'all';
        document.querySelectorAll('[data-media-filter]').forEach(b => b.classList.toggle('active', b === btn));
        renderGrid();
      });
    });

    document.querySelectorAll('[data-album-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeAlbum = btn.getAttribute('data-album-filter') || 'all';
        document.querySelectorAll('[data-album-filter]').forEach(b => b.classList.toggle('active', b === btn));
        renderGrid();
      });
    });
  }

  // Optional mini preview strip for /me/index.html
  async function mountPreview(containerId, limit) {
    const el = document.getElementById(containerId);
    if (!el) return;
    try {
      const items = await loadGallery();
      const render = () => {
        const slice = items.slice(0, limit || 4);
        el.innerHTML = slice.map((item, idx) => renderCard(item, idx, true)).join('');
        el.querySelectorAll('.gallery-card').forEach(card => {
          const id = card.getAttribute('data-gallery-id');
          const go = () => { window.location.href = 'gallery.html?item=' + encodeURIComponent(id); };
          card.addEventListener('click', go);
          card.addEventListener('keydown', e => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); }
          });
        });
      };
      render();
      window.addEventListener('yaya-lang-change', render);
    } catch (err) {
      console.error('Failed to mount gallery preview:', err);
    }
  }

  async function initGalleryPage() {
    const grid = document.getElementById('gallery-grid');
    if (!grid) return;
    try {
      await loadGallery();
      bindFilters();
      bindLightboxEvents();
      renderStats();
      renderGrid();

      // Auto-open item if linked via ?item=id
      const params = new URLSearchParams(window.location.search);
      const targetId = params.get('item');
      if (targetId) {
        const idx = filteredItems.findIndex(i => i.id === targetId);
        if (idx >= 0) openLightbox(idx);
      }

      window.addEventListener('yaya-lang-change', () => {
        renderStats();
        renderGrid();
        if (lightboxIndex >= 0) renderLightboxContent();
      });
    } catch (err) {
      console.error('Failed to initialize gallery:', err);
    }
  }

  window.LifeGallery = { mountPreview, initGalleryPage };
  document.addEventListener('DOMContentLoaded', initGalleryPage);
})();
