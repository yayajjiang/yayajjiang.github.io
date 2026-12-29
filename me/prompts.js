// prompts.js — Interactive multi-source Prompt Collection renderer for /me/prompts.html

(function() {
  const DATA_URL = 'data/prompts.json';
  const CAT_META = {
    cognition: { icon: '🧠', label: '认知与学习', label_en: 'Cognition & Learning', cls: 'pcat-cognition' },
    thinking: { icon: '🔍', label: '提问与决策', label_en: 'Questioning & Decisions', cls: 'pcat-thinking' },
    engineering: { icon: '🛠️', label: '工程与 Agent', label_en: 'Engineering & Agents', cls: 'pcat-engineering' },
    creative: { icon: '🎨', label: '创意与多模态', label_en: 'Creative & Multimodal', cls: 'pcat-creative' },
    self: { icon: '🪞', label: '自我探索', label_en: 'Self-Discovery', cls: 'pcat-self' }
  };

  let allPrompts = [];
  let activeCat = 'all';
  let activeSource = 'all';
  let searchQuery = '';

  function esc(text) {
    const d = document.createElement('div');
    d.textContent = text == null ? '' : String(text);
    return d.innerHTML;
  }

  function safeUrl(url) {
    if (!url) return '';
    const trimmed = String(url).trim();
    if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
      return esc(trimmed);
    }
    return '';
  }

  function getLang() {
    return window.SiteI18n ? SiteI18n.getLang('zh') : 'zh';
  }

  function pick(obj, field) {
    return window.SiteI18n ? SiteI18n.pick(obj, field, getLang()) : (obj[field] || '');
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (_) {}
    document.body.removeChild(ta);
    return ok;
  }

  function copyPrompt(text, btn) {
    const isEn = getLang() === 'en';
    const done = () => {
      const prev = btn.textContent;
      btn.textContent = isEn ? '✅ Copied' : '✅ 已复制';
      btn.classList.add('is-copied');
      setTimeout(() => {
        btn.textContent = prev;
        btn.classList.remove('is-copied');
      }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => {
        if (fallbackCopy(text)) done();
      });
    } else if (fallbackCopy(text)) {
      done();
    }
  }

  function renderStatsAndBars() {
    const isEn = getLang() === 'en';
    const statsEl = document.getElementById('prompts-stats-strip');
    const catBar = document.getElementById('prompt-cat-bar');
    const srcBar = document.getElementById('prompt-source-bar');
    if (!statsEl || !catBar || !srcBar) return;

    const sourceCounts = {};
    const catCounts = {};
    let latestDate = '—';
    allPrompts.forEach(p => {
      const s = p.source || (isEn ? 'Other' : '其他');
      sourceCounts[s] = (sourceCounts[s] || 0) + 1;
      catCounts[p.category] = (catCounts[p.category] || 0) + 1;
      if (p.date && (latestDate === '—' || p.date > latestDate)) latestDate = p.date;
    });
    const sources = Object.keys(sourceCounts);

    statsEl.innerHTML = `
      <span class="globe-stat-pill">💡 ${allPrompts.length} ${isEn ? 'Prompts' : '条精选'}</span>
      <span class="globe-stat-pill">📡 ${sources.length} ${isEn ? 'Sources' : '个信源'}</span>
      <span class="globe-stat-pill">🕒 ${isEn ? 'Updated' : '最新'} ${esc(latestDate)}</span>
    `;

    catBar.innerHTML = [
      `<button type="button" class="life-filter-btn${activeCat === 'all' ? ' active' : ''}" data-pcat="all">${isEn ? '✨ All' : '✨ 全部'} (${allPrompts.length})</button>`,
      ...Object.keys(CAT_META).map(k => {
        const cnt = catCounts[k] || 0;
        if (!cnt) return '';
        const m = CAT_META[k];
        return `<button type="button" class="life-filter-btn${activeCat === k ? ' active' : ''}" data-pcat="${k}">${m.icon} ${isEn ? m.label_en : m.label} (${cnt})</button>`;
      })
    ].join('');

    srcBar.innerHTML = [
      `<button type="button" class="prompt-src-pill${activeSource === 'all' ? ' active' : ''}" data-psrc="all">${isEn ? 'All Sources' : '全部来源'}</button>`,
      ...sources.map(s =>
        `<button type="button" class="prompt-src-pill${activeSource === s ? ' active' : ''}" data-psrc="${esc(s)}">${esc(s)} · ${sourceCounts[s]}</button>`
      )
    ].join('');

    catBar.querySelectorAll('[data-pcat]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeCat = btn.getAttribute('data-pcat') || 'all';
        renderStatsAndBars();
        renderGrid();
      });
    });

    srcBar.querySelectorAll('[data-psrc]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeSource = btn.getAttribute('data-psrc') || 'all';
        renderStatsAndBars();
        renderGrid();
      });
    });
  }

  function getFiltered() {
    const q = searchQuery.trim().toLowerCase();
    return allPrompts.filter(p => {
      if (activeCat !== 'all' && p.category !== activeCat) return false;
      if (activeSource !== 'all' && (p.source || '') !== activeSource) return false;
      if (!q) return true;
      const hay = [
        p.title, p.title_en, p.why, p.why_en, p.effect, p.effect_en,
        p.source, p.author, p.prompt,
        ...(Array.isArray(p.tags) ? p.tags : []),
        ...(Array.isArray(p.tags_en) ? p.tags_en : []),
        ...(Array.isArray(p.models) ? p.models : [])
      ].filter(Boolean).join(' ').toLowerCase();
      return hay.includes(q);
    });
  }

  function renderGrid() {
    const grid = document.getElementById('prompts-grid');
    const countEl = document.getElementById('prompts-result-count');
    if (!grid) return;

    const isEn = getLang() === 'en';
    const list = getFiltered();
    if (countEl) {
      countEl.textContent = isEn
        ? `Showing ${list.length} of ${allPrompts.length} prompts · One-click copy`
        : `当前展示 ${list.length} / ${allPrompts.length} 条 · 一键复制即用`;
    }

    if (list.length === 0) {
      grid.innerHTML = `
        <div class="life-empty-state" style="grid-column: 1 / -1;">
          <span class="empty-emoji">🔍</span>
          <div>
            <strong>${isEn ? 'No matching prompts' : '没有找到匹配的 Prompt'}</strong>
            <p>${isEn ? 'Try another keyword or clear filters.' : '换个关键词或点「全部」看看吧 ✨'}</p>
          </div>
        </div>
      `;
      return;
    }

    grid.innerHTML = '';
    list.forEach(p => {
      const card = document.createElement('article');
      card.className = 'prompt-card life-card';
      card.dataset.promptId = p.id;

      const cm = CAT_META[p.category] || { icon: '💡', label: p.category || 'Prompt', label_en: 'Prompt', cls: 'pcat-engineering' };
      const title = esc(pick(p, 'title'));
      const why = esc(pick(p, 'why'));
      const effect = esc(pick(p, 'effect'));
      const models = Array.isArray(p.models) ? p.models : [];
      const tags = (isEn && Array.isArray(p.tags_en)) ? p.tags_en : (Array.isArray(p.tags) ? p.tags : []);
      const promptText = String(p.prompt || '');
      const isLong = promptText.length > 220 || promptText.split('\n').length > 6;

      const origHref = safeUrl(p.original_url);
      const aihotHref = safeUrl(p.aihot_url);
      const repoHref = safeUrl(p.repo_url);

      const linksHtml = [
        origHref ? `<a class="prompt-link-chip" href="${origHref}" target="_blank" rel="noopener">🔗 ${isEn ? 'Original Source' : '原文出处'} ↗</a>` : '',
        aihotHref ? `<a class="prompt-link-chip prompt-link-aihot" href="${aihotHref}" target="_blank" rel="noopener">🔥 ${isEn ? 'AIHOT Card' : 'AIHOT 解读'} ↗</a>` : '',
        repoHref ? `<a class="prompt-link-chip prompt-link-repo" href="${repoHref}" target="_blank" rel="noopener">💻 ${isEn ? 'GitHub Repo' : '开源仓库'} ↗</a>` : ''
      ].filter(Boolean).join('');

      card.innerHTML = `
        <div class="prompt-card-top">
          <span class="post-cat-badge ${cm.cls}">${cm.icon} ${isEn ? cm.label_en : cm.label}</span>
          <span class="prompt-source-badge">${esc(p.source || '')}</span>
          <span class="post-date-pill">${esc((p.date || '').replace(/-/g, '.'))}</span>
          ${p.featured ? `<span class="prompt-star-badge">⭐ ${isEn ? 'Pick' : '精选'}</span>` : ''}
        </div>
        <h3 class="prompt-card-title">${title}</h3>
        ${why ? `<p class="prompt-why">${why}</p>` : ''}
        ${effect ? `
          <div class="prompt-effect-box">
            <strong>🎯 ${isEn ? 'Real-World Effect' : '实测效果 / 案例'}</strong>
            <p>${effect}</p>
          </div>
        ` : ''}
        <div class="prompt-code-wrap${isLong ? ' is-collapsed' : ''}">
          <div class="prompt-code-head">
            <span>${isEn ? 'Prompt Template' : 'Prompt 原文 / 模板'}</span>
            <div class="prompt-code-actions">
              ${isLong ? `<button type="button" class="prompt-expand-btn">${isEn ? 'Expand' : '展开全文'}</button>` : ''}
              <button type="button" class="prompt-copy-btn">📋 ${isEn ? 'Copy' : '复制'}</button>
            </div>
          </div>
          <pre class="prompt-code-box"><code>${esc(promptText)}</code></pre>
        </div>
        <div class="prompt-card-foot">
          <div class="prompt-links-row">${linksHtml}</div>
          <div class="prompt-meta-tags">
            ${models.map(m => `<span class="prompt-model-chip">${esc(m)}</span>`).join('')}
            ${tags.map(t => `<span class="post-tag">#${esc(t)}</span>`).join('')}
          </div>
        </div>
      `;

      const copyBtn = card.querySelector('.prompt-copy-btn');
      if (copyBtn) copyBtn.addEventListener('click', () => copyPrompt(promptText, copyBtn));

      const expandBtn = card.querySelector('.prompt-expand-btn');
      const wrap = card.querySelector('.prompt-code-wrap');
      if (expandBtn && wrap) {
        expandBtn.addEventListener('click', () => {
          const collapsed = wrap.classList.toggle('is-collapsed');
          expandBtn.textContent = collapsed
            ? (isEn ? 'Expand' : '展开全文')
            : (isEn ? 'Collapse' : '收起');
        });
      }

      grid.appendChild(card);
    });
  }

  async function init() {
    const grid = document.getElementById('prompts-grid');
    if (!grid) return;
    try {
      const res = await fetch(DATA_URL, { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      allPrompts = Array.isArray(data) ? data : [];
    } catch (err) {
      console.error('Failed to load prompts.json:', err);
      allPrompts = [];
    }

    const searchInput = document.getElementById('prompt-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        searchQuery = searchInput.value;
        renderGrid();
      });
    }

    renderStatsAndBars();
    renderGrid();

    window.addEventListener('yaya-lang-change', () => {
      renderStatsAndBars();
      renderGrid();
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
