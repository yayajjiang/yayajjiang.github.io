// blog.js — Static JSON + Markdown renderer for Yaya's Life Space (/me/)

function escapeHtml(text) {
  if (text === null || text === undefined) return '';
  const div = document.createElement('div');
  div.textContent = String(text);
  return div.innerHTML;
}

function sanitizeUrl(url) {
  if (!url) return '';
  const trimmed = String(url).trim();
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('../') ||
    trimmed.startsWith('./') ||
    trimmed.startsWith('#')
  ) {
    return escapeHtml(trimmed);
  }
  return '#';
}

function formatDate(dateString) {
  if (!dateString) return '';
  const match = String(dateString).match(/^(\d{4})-(\d{2})(?:-(\d{2}))?/);
  if (match) return match[3] ? `${match[1]}.${match[2]}.${match[3]}` : `${match[1]}.${match[2]}`;
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return String(dateString);
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function currentLang() {
  return window.SiteI18n ? SiteI18n.getLang('zh') : 'zh';
}

function pickField(obj, field) {
  return window.SiteI18n ? SiteI18n.pick(obj, field, currentLang()) : (obj[field] || '');
}

function estimateReadTime(text) {
  const isEn = currentLang() === 'en';
  if (!text) return isEn ? '1 min read' : '1 分钟阅读';
  const cjkCount = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
  const wordCount = text.replace(/[\u4e00-\u9fa5]/g, ' ').trim().split(/\s+/).filter(Boolean).length;
  const mins = Math.max(1, Math.round(cjkCount / 320 + wordCount / 220));
  return isEn ? `${mins} min read` : `${mins} 分钟阅读`;
}

const CATEGORY_META = {
  articles: { label: '文章', label_en: 'Blog', icon: '✍️', cls: 'cat-articles' },
  zpd: { label: '认知边界', label_en: 'ZPD Daily', icon: '🧠', cls: 'cat-zpd' },
  aesthetics: { label: '每日美学', label_en: 'Aesthetics', icon: '✦', cls: 'cat-aesthetics' },
  classics: { label: '温故知新', label_en: 'Timeless Classics', icon: '🏮', cls: 'cat-classics' },
  meaning: { label: 'AI与人的价值', label_en: 'Human Value', icon: '🕊️', cls: 'cat-meaning' },
  wellness: { label: '身心与食养', label_en: 'Body & Mind', icon: '🌿', cls: 'cat-wellness' },
  wealth: { label: '金融与自管', label_en: 'Finance & Self', icon: '🪙', cls: 'cat-wealth' },
  lifehacks: { label: '生活小巧思', label_en: 'Life Craft', icon: '✨', cls: 'cat-lifehacks' },
  picks: { label: '每日艺文馆', label_en: 'Daily Picks', icon: '🎨', cls: 'cat-picks' },
  weekly: { label: '每周合辑', label_en: 'Weekly', icon: '🧭', cls: 'cat-weekly' },
  sports: { label: '运动', label_en: 'Sports', icon: '🏃‍♀️', cls: 'cat-sports' },
  exploring: { label: '探索', label_en: 'Exploring', icon: '🧭', cls: 'cat-exploring' },
  life: { label: '日常', label_en: 'Daily', icon: '🌿', cls: 'cat-life' },
  reading: { label: '读书', label_en: 'Reading', icon: '📚', cls: 'cat-reading' },
  media: { label: '影视', label_en: 'Media', icon: '🎬', cls: 'cat-media' },
  links: { label: '链接', label_en: 'Links', icon: '🔗', cls: 'cat-links' },
  projects: { label: '项目', label_en: 'Projects', icon: '🛠️', cls: 'cat-projects' }
};

function getSportTypeMeta(type) {
  const map = {
    'table-tennis': { icon: '🏓', label: '乒乓球', label_en: 'Table Tennis' },
    'badminton': { icon: '🏸', label: '羽毛球', label_en: 'Badminton' },
    'tennis': { icon: '🎾', label: '网球', label_en: 'Tennis' },
    'skating': { icon: '⛸️', label: '滑冰', label_en: 'Skating' },
    'hiking': { icon: '🥾', label: '徒步', label_en: 'Hiking' },
    'fitness': { icon: '💪', label: '训练', label_en: 'Training' }
  };
  const m = map[type] || { icon: '🏃‍♀️', label: type || '运动', label_en: type || 'Sports' };
  return { icon: m.icon, label: currentLang() === 'en' ? m.label_en : m.label };
}

function getExploringTypeMeta(type) {
  const map = {
    'learning': { icon: '🔥', label: '在学', label_en: 'Learning' },
    'building': { icon: '🧪', label: '在折腾', label_en: 'Tinkering' },
    'curious': { icon: '🌱', label: '好奇清单', label_en: 'Curious' }
  };
  const m = map[type] || { icon: '🧭', label: type || '探索', label_en: type || 'Exploring' };
  return { icon: m.icon, label: currentLang() === 'en' ? m.label_en : m.label };
}

function getMediaTypeEmoji(type) {
  const emojiMap = { movie: '🎬', tv: '📺', documentary: '🎥', anime: '🎌' };
  return emojiMap[type] || '🎬';
}

// Inline Markdown formatter (input must already be HTML-escaped)
function formatInlineMarkdown(line) {
  let out = line;
  // Inline code placeholders so formatting doesn't touch code contents
  const codeTokens = [];
  out = out.replace(/`([^`]+)`/g, function(_, code) {
    const idx = codeTokens.push(`<code>${code}</code>`) - 1;
    return `\u0000CODE${idx}\u0000`;
  });
  const tagTokens = [];
  out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, function(_, alt, url) {
    const idx = tagTokens.push(`<img src="${sanitizeUrl(url)}" alt="${alt}" style="max-width:100%;border-radius:12px;margin:0.6rem 0;">`) - 1;
    return `\u0000TAG${idx}\u0000`;
  });
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function(_, text, url) {
    const isExt = /^https?:\/\//.test(url);
    const idx = tagTokens.push(`<a href="${sanitizeUrl(url)}"${isExt ? ' target="_blank" rel="noopener"' : ''}>${text}</a>`) - 1;
    return `\u0000TAG${idx}\u0000`;
  });
  // Auto-link remaining bare http(s) URLs outside code/existing links
  out = out.replace(/(https?:\/\/[^\s<>"'`]+)/g, function(rawUrl) {
    const trimmed = rawUrl.replace(/[.,;:!?)\]]+$/, '');
    const suffix = rawUrl.slice(trimmed.length);
    return `<a href="${sanitizeUrl(trimmed)}" target="_blank" rel="noopener">${trimmed}</a>${suffix}`;
  });
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/__([^_]+)__/g, '<strong>$1</strong>');
  out = out.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
  out = out.replace(/\u0000TAG(\d+)\u0000/g, function(_, idx) {
    return tagTokens[parseInt(idx, 10)] || '';
  });
  out = out.replace(/\u0000CODE(\d+)\u0000/g, function(_, idx) {
    return codeTokens[parseInt(idx, 10)] || '';
  });
  return out;
}

// Clean block-level Markdown parser (supports headings, lists, blockquotes, tables, collapsible details, hr, code blocks, paragraphs)
function parseMarkdown(md) {
  if (!md) return '';
  const src = String(md).replace(/\r\n/g, '\n');

  // Extract fenced code blocks first (with language header & one-click copy button)
  const blocks = [];
  let withPlaceholders = src.replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, function(_, lang, code) {
    const cleanCode = code.replace(/\n$/, '');
    const langLabel = lang ? escapeHtml(lang.toUpperCase()) : 'CODE';
    const html =
      `<div class="md-code-block">` +
        `<div class="md-code-header">` +
          `<span class="md-code-lang">${langLabel}</span>` +
          `<button type="button" class="md-code-copy" onclick="copyCodeBlock(this)">Copy</button>` +
        `</div>` +
        `<pre><code${lang ? ` class="lang-${escapeHtml(lang)}"` : ''}>${escapeHtml(cleanCode)}</code></pre>` +
      `</div>`;
    const idx = blocks.push(html) - 1;
    return `\n\n\u0000BLOCK${idx}\u0000\n\n`;
  });

  // Extract <details ...><summary>...</summary>...</details> blocks for collapsible answer keys
  withPlaceholders = withPlaceholders.replace(
    /<details(?:\s+class="([^"]*)")?\s*>\s*<summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/gi,
    function(_, _cls, summary, inner) {
      const safeSummary = formatInlineMarkdown(escapeHtml(summary.trim()));
      const renderedInner = parseMarkdown(inner.trim());
      const idx = blocks.push(
        `<details class="zpd-answer-box"><summary>${safeSummary}</summary><div class="zpd-answer-inner">${renderedInner}</div></details>`
      ) - 1;
      return `\n\n\u0000BLOCK${idx}\u0000\n\n`;
    }
  );

  const chunks = withPlaceholders.split(/\n{2,}/);
  const htmlParts = [];

  for (const rawChunk of chunks) {
    const chunk = rawChunk.trim();
    if (!chunk) continue;

    // Extracted block placeholder (code block or collapsible details)
    const blockMatch = chunk.match(/^\u0000BLOCK(\d+)\u0000$/);
    if (blockMatch) {
      htmlParts.push(blocks[parseInt(blockMatch[1], 10)]);
      continue;
    }

    // Horizontal rule (ornamental editorial divider)
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(chunk)) {
      htmlParts.push('<hr class="editorial-hr">');
      continue;
    }

    const lines = chunk.split('\n');

    // Standalone image line rendered as editorial <figure> with caption
    if (lines.length === 1) {
      const figMatch = chunk.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
      if (figMatch) {
        const cap = escapeHtml(figMatch[1]);
        const url = sanitizeUrl(figMatch[2]);
        htmlParts.push(
          `<figure class="editorial-figure"><img src="${url}" alt="${cap}" loading="lazy">${cap ? `<figcaption>${cap}</figcaption>` : ''}</figure>`
        );
        continue;
      }
      const h4 = chunk.match(/^####\s+(.+)$/);
      const h3 = chunk.match(/^###\s+(.+)$/);
      const h2 = chunk.match(/^##\s+(.+)$/);
      const h1 = chunk.match(/^#\s+(.+)$/);
      if (h4) { htmlParts.push(`<h4>${formatInlineMarkdown(escapeHtml(h4[1]))}</h4>`); continue; }
      if (h3) { htmlParts.push(`<h3>${formatInlineMarkdown(escapeHtml(h3[1]))}</h3>`); continue; }
      if (h2) { htmlParts.push(`<h2>${formatInlineMarkdown(escapeHtml(h2[1]))}</h2>`); continue; }
      if (h1) { htmlParts.push(`<h1>${formatInlineMarkdown(escapeHtml(h1[1]))}</h1>`); continue; }
    }

    // Markdown pipe table (header + separator + 1+ rows)
    if (
      lines.length >= 2 &&
      lines[0].includes('|') &&
      /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(lines[1])
    ) {
      const splitRow = (row) => row.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      const headers = splitRow(lines[0]);
      const bodyRows = lines.slice(2).filter(l => l.includes('|')).map(splitRow);
      const thead = `<thead><tr>${headers.map(h => `<th>${formatInlineMarkdown(escapeHtml(h))}</th>`).join('')}</tr></thead>`;
      const tbody = `<tbody>${bodyRows.map(r => `<tr>${headers.map((_, i) => `<td>${formatInlineMarkdown(escapeHtml(r[i] || ''))}</td>`).join('')}</tr>`).join('')}</tbody>`;
      htmlParts.push(`<div class="md-table-wrap"><table>${thead}${tbody}</table></div>`);
      continue;
    }

    // Blockquote & Obsidian/GitHub-style Callouts (> [!NOTE], [!TIP], [!IMPORTANT], [!WARNING], [!QUOTE])
    if (lines.every(l => /^\s*>\s?/.test(l))) {
      const stripped = lines.map(l => l.replace(/^\s*>\s?/, ''));
      const calloutMatch = stripped[0].match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|QUOTE)\]\s*(.*)$/i);
      if (calloutMatch) {
        const kind = calloutMatch[1].toLowerCase();
        const icons = { note: '📝', tip: '💡', important: '✦', warning: '⚠️', quote: '❝' };
        const labels = { note: 'Note', tip: 'Tip', important: 'Key Insight', warning: 'Watch Out', quote: 'Quote' };
        const customTitle = calloutMatch[2] ? formatInlineMarkdown(escapeHtml(calloutMatch[2])) : labels[kind];
        const bodyLines = stripped.slice(1).map(l => formatInlineMarkdown(escapeHtml(l))).join('<br>');
        htmlParts.push(
          `<aside class="editorial-callout callout-${kind}"><div class="callout-title"><span>${icons[kind]}</span><span>${customTitle}</span></div>${bodyLines ? `<div class="callout-body">${bodyLines}</div>` : ''}</aside>`
        );
      } else {
        const inner = stripped.map(l => formatInlineMarkdown(escapeHtml(l))).join('<br>');
        htmlParts.push(`<blockquote>${inner}</blockquote>`);
      }
      continue;
    }

    // Unordered list
    if (lines.every(l => /^\s*[-*]\s+/.test(l))) {
      const items = lines.map(l => `<li>${formatInlineMarkdown(escapeHtml(l.replace(/^\s*[-*]\s+/, '')))}</li>`).join('');
      htmlParts.push(`<ul>${items}</ul>`);
      continue;
    }

    // Ordered list
    if (lines.every(l => /^\s*\d+\.\s+/.test(l))) {
      const items = lines.map(l => `<li>${formatInlineMarkdown(escapeHtml(l.replace(/^\s*\d+\.\s+/, '')))}</li>`).join('');
      htmlParts.push(`<ol>${items}</ol>`);
      continue;
    }

    // Mixed chunk containing heading followed by paragraph/lines
    const firstH = lines[0].match(/^(#{1,4})\s+(.+)$/);
    if (firstH) {
      const lvl = firstH[1].length;
      htmlParts.push(`<h${lvl}>${formatInlineMarkdown(escapeHtml(firstH[2]))}</h${lvl}>`);
      const rest = lines.slice(1).join('\n').trim();
      if (rest) {
        htmlParts.push(parseMarkdown(rest));
      }
      continue;
    }

    // Standard paragraph
    htmlParts.push(`<p>${lines.map(l => formatInlineMarkdown(escapeHtml(l))).join('<br>')}</p>`);
  }

  return htmlParts.join('\n');
}

function copyCodeBlock(btn) {
  const wrap = btn && btn.closest('.md-code-block');
  const codeEl = wrap && wrap.querySelector('pre code');
  if (!codeEl || !navigator.clipboard) return;
  navigator.clipboard.writeText(codeEl.textContent).then(() => {
    const prev = btn.textContent;
    btn.textContent = currentLang() === 'en' ? '✓ Copied' : '✓ 已复制';
    setTimeout(() => { btn.textContent = prev; }, 1600);
  });
}

function countWordsAndChars(text) {
  if (!text) return 0;
  const cjk = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
  const words = text.replace(/[\u4e00-\u9fa5]/g, ' ').trim().split(/\s+/).filter(Boolean).length;
  return cjk + words;
}

function createPostElement(post) {
  const postItem = document.createElement('div');
  postItem.className = 'post-item life-card';
  postItem.dataset.postId = post.id;

  const dateText = formatDate(post.date);
  const title = escapeHtml(pickField(post, 'title') || 'Untitled');
  const excerpt = escapeHtml(pickField(post, 'excerpt') || '');
  const catMeta = CATEGORY_META[post.category] || { label: post.category || '动态', label_en: post.category || 'Post', icon: '✨', cls: 'cat-life' };
  const catLabel = currentLang() === 'en' ? (catMeta.label_en || catMeta.label) : catMeta.label;

  let badgeHTML = `<span class="post-cat-badge ${catMeta.cls}">${catMeta.icon} ${catLabel}</span>`;
  let titleHTML = title;
  let extraHTML = '';

  const hasDetail = Boolean(post.markdown || (post.content && String(post.content).trim()));

  if (post.category === 'links') {
    const safeUrl = sanitizeUrl(post.url || '#');
    titleHTML = `<a href="${safeUrl}" target="_blank" rel="noopener">${title} ↗</a>`;
  } else if (post.category === 'reading') {
    const author = post.author ? ` · ${escapeHtml(post.author)}` : '';
    const rating = post.rating ? ` ${'⭐'.repeat(Math.min(5, Math.max(1, parseInt(post.rating, 10) || 0)))}` : '';
    titleHTML = hasDetail
      ? `<a href="article-detail.html?id=${encodeURIComponent(post.id)}">${title}</a>${author}${rating}`
      : `${title}${author}${rating}`;
  } else if (post.category === 'media') {
    const typeEmoji = getMediaTypeEmoji(post.type);
    const rating = post.rating ? ` ${'⭐'.repeat(Math.min(5, Math.max(1, parseInt(post.rating, 10) || 0)))}` : '';
    titleHTML = `${typeEmoji} ${title}${rating}`;
  } else if (post.category === 'projects') {
    const safeUrl = sanitizeUrl(post.url || '');
    titleHTML = safeUrl ? `<a href="${safeUrl}" target="_blank" rel="noopener">${title} ↗</a>` : title;
    if (post.tech) extraHTML += `<p class="tech-stack">🛠 ${escapeHtml(post.tech)}</p>`;
  } else if (post.category === 'sports') {
    const sm = getSportTypeMeta(post.type);
    badgeHTML = `<span class="post-cat-badge cat-sports">${sm.icon} ${escapeHtml(sm.label)}</span>`;
    if (hasDetail) {
      titleHTML = `<a href="article-detail.html?id=${encodeURIComponent(post.id)}">${title}</a>`;
    }
  } else if (post.category === 'exploring') {
    const em = getExploringTypeMeta(post.type);
    badgeHTML = `<span class="post-cat-badge cat-exploring">${em.icon} ${escapeHtml(em.label)}</span>`;
    if (hasDetail) {
      titleHTML = `<a href="article-detail.html?id=${encodeURIComponent(post.id)}">${title}</a>`;
    }
  } else if (post.category === 'zpd') {
    postItem.dataset.domain = post.domain || '';
    const diff = post.difficulty ? escapeHtml(post.difficulty) : '';
    const dom = post.domain ? escapeHtml(post.domain) : '';
    if (diff || dom) {
      const label = [diff, dom].filter(Boolean).join(' · ');
      extraHTML = `<div class="zpd-meta-row"><span class="zpd-meta-pill">🎯 ${label}</span></div>` + extraHTML;
    }
    if (hasDetail) {
      titleHTML = `<a href="article-detail.html?id=${encodeURIComponent(post.id)}">${title}</a>`;
    }
  } else if (['aesthetics', 'classics', 'meaning', 'wellness', 'wealth', 'lifehacks', 'picks', 'weekly'].includes(post.category)) {
    const defaultPillar = {
      classics: 'yijing',
      meaning: 'existential',
      wellness: 'nutrition',
      wealth: 'finance',
      lifehacks: 'space',
      picks: 'gallery',
      weekly: 'synthesis',
      aesthetics: 'philosophy'
    }[post.category] || 'philosophy';
    postItem.dataset.pillar = post.pillar || defaultPillar;
    postItem.dataset.domain = pickField(post, 'domain') || '';
    const concept = pickField(post, 'concept');
    const dom = pickField(post, 'domain');
    const metaParts = [];
    const pillClsMap = {
      classics: 'cls-concept-pill',
      meaning: 'mng-concept-pill',
      wellness: 'wl-concept-pill',
      wealth: 'wf-concept-pill',
      lifehacks: 'lh-concept-pill',
      picks: 'pk-concept-pill',
      weekly: 'wk-concept-pill',
      aesthetics: 'aes-concept-pill'
    };
    const pillIconMap = {
      classics: '📜',
      meaning: '🕊️',
      wellness: '🌿',
      wealth: '🪙',
      lifehacks: '✨',
      picks: '🎨',
      weekly: '🧭',
      aesthetics: '✦'
    };
    const pillCls = pillClsMap[post.category] || 'aes-concept-pill';
    const pillIcon = pillIconMap[post.category] || '✦';
    if (concept) metaParts.push(`<span class="${pillCls}">${pillIcon} ${escapeHtml(concept)}</span>`);
    if (dom) metaParts.push(`<span class="aes-domain-pill">${escapeHtml(dom)}</span>`);
    if (Array.isArray(post.palette) && post.palette.length > 0) {
      const dots = post.palette
        .filter(c => /^#[0-9a-fA-F]{3,8}$/.test(String(c).trim()))
        .map(c => `<span class="aes-swatch-dot" style="background:${escapeHtml(c)}" title="${escapeHtml(c)}"></span>`)
        .join('');
      if (dots) metaParts.push(`<span class="aes-swatch-strip" aria-label="Color palette">${dots}</span>`);
    }
    if (metaParts.length > 0) {
      extraHTML = `<div class="aes-meta-row">${metaParts.join('')}</div>` + extraHTML;
    }
    if (hasDetail) {
      titleHTML = `<a href="article-detail.html?id=${encodeURIComponent(post.id)}">${title}</a>`;
    }
  } else if (hasDetail) {
    titleHTML = `<a href="article-detail.html?id=${encodeURIComponent(post.id)}">${title}</a>`;
  }

  const tagsList = (currentLang() === 'en' && Array.isArray(post.tags_en)) ? post.tags_en : post.tags;
  if (Array.isArray(tagsList) && tagsList.length > 0) {
    extraHTML += `<div class="post-tags">${tagsList.map(t => `<span class="post-tag">#${escapeHtml(t)}</span>`).join('')}</div>`;
  }

  let stageHTML = '';
  if (post.stage) {
    const stageMap = {
      seedling: { icon: '🌱', label: 'Seedling', cls: 'garden-seedling' },
      budding: { icon: '🌿', label: 'Budding', cls: 'garden-budding' },
      evergreen: { icon: '🌳', label: 'Evergreen', cls: 'garden-evergreen' }
    };
    const sm = stageMap[post.stage];
    if (sm) stageHTML = `<span class="garden-badge ${sm.cls}">${sm.icon} ${sm.label}</span>`;
  }

  let readBadgeHTML = '';
  try {
    const j = JSON.parse(localStorage.getItem('yaya-daily-journal') || '{}');
    if (j && j[post.id] && j[post.id].read) {
      readBadgeHTML = `<span class="read-done-pill">${currentLang() === 'en' ? '✓ Read' : '✓ 已读'}</span>`;
    }
  } catch (_) {}

  postItem.innerHTML = `
    <div class="post-meta-col">
      <span class="post-date-pill">${dateText}</span>
      ${badgeHTML}
      ${stageHTML}
      ${readBadgeHTML}
    </div>
    <div class="post-content">
      <h3>${titleHTML}</h3>
      ${excerpt ? `<p class="post-excerpt">${excerpt}</p>` : ''}
      ${extraHTML}
    </div>
  `;

  return postItem;
}

async function loadPosts(category = 'all') {
  const postListContainer = document.querySelector('.post-list');
  if (!postListContainer) return;

  postListContainer.innerHTML = '';

  const posts = await DataLayer.getPosts(category);
  if (!posts || posts.length === 0) {
    const isEn = currentLang() === 'en';
    postListContainer.innerHTML = `
      <div class="life-empty-state">
        <span class="empty-emoji">🐣</span>
        <div>
          <strong>${isEn ? 'No entries yet' : '暂时还没有内容'}</strong>
          <p>${isEn ? 'Add an entry to <code>me/data/posts.json</code> (or a Markdown file in <code>me/posts/</code>) to publish ✨' : '在 <code>me/data/posts.json</code> 里加一条记录（或写个 <code>me/posts/*.md</code>）即可自动展示 ✨'}</p>
        </div>
      </div>
    `;
    return;
  }

  const postsToShow = category === 'all' ? posts.slice(0, 12) : posts;
  postsToShow.forEach(post => {
    postListContainer.appendChild(createPostElement(post));
  });
}

document.addEventListener('DOMContentLoaded', async function() {
  if (document.getElementById('article-content')) return;
  if (document.getElementById('editorial-essay-list')) return; // handled by editorial hub

  const category = document.body.getAttribute('data-category') || 'all';
  await loadPosts(category);

  window.addEventListener('yaya-lang-change', function() {
    loadPosts(category);
  });
});
