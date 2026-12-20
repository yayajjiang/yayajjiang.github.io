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

function estimateReadTime(text) {
  if (!text) return '1 分钟阅读';
  const cjkCount = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
  const wordCount = text.replace(/[\u4e00-\u9fa5]/g, ' ').trim().split(/\s+/).filter(Boolean).length;
  const mins = Math.max(1, Math.round(cjkCount / 320 + wordCount / 220));
  return `${mins} 分钟阅读`;
}

const CATEGORY_META = {
  articles: { label: '文章', icon: '✍️', cls: 'cat-articles' },
  sports: { label: '运动', icon: '🏃‍♀️', cls: 'cat-sports' },
  exploring: { label: '探索', icon: '🧭', cls: 'cat-exploring' },
  life: { label: '日常', icon: '🌿', cls: 'cat-life' },
  reading: { label: '读书', icon: '📚', cls: 'cat-reading' },
  media: { label: '影视', icon: '🎬', cls: 'cat-media' },
  links: { label: '链接', icon: '🔗', cls: 'cat-links' },
  projects: { label: '项目', icon: '🛠️', cls: 'cat-projects' }
};

function getSportTypeMeta(type) {
  const map = {
    'table-tennis': { icon: '🏓', label: '乒乓球' },
    'badminton': { icon: '🏸', label: '羽毛球' },
    'tennis': { icon: '🎾', label: '网球' },
    'skating': { icon: '⛸️', label: '滑冰' },
    'hiking': { icon: '🥾', label: '徒步' },
    'fitness': { icon: '💪', label: '训练' }
  };
  return map[type] || { icon: '🏃‍♀️', label: type || '运动' };
}

function getExploringTypeMeta(type) {
  const map = {
    'learning': { icon: '🔥', label: '在学' },
    'building': { icon: '🧪', label: '在折腾' },
    'curious': { icon: '🌱', label: '好奇清单' }
  };
  return map[type] || { icon: '🧭', label: type || '探索' };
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
  out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, function(_, alt, url) {
    return `<img src="${sanitizeUrl(url)}" alt="${alt}" style="max-width:100%;border-radius:12px;margin:0.6rem 0;">`;
  });
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function(_, text, url) {
    const isExt = /^https?:\/\//.test(url);
    return `<a href="${sanitizeUrl(url)}"${isExt ? ' target="_blank" rel="noopener"' : ''}>${text}</a>`;
  });
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/__([^_]+)__/g, '<strong>$1</strong>');
  out = out.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
  out = out.replace(/\u0000CODE(\d+)\u0000/g, function(_, idx) {
    return codeTokens[parseInt(idx, 10)] || '';
  });
  return out;
}

// Clean block-level Markdown parser (supports headings, lists, blockquotes, hr, code blocks, paragraphs)
function parseMarkdown(md) {
  if (!md) return '';
  const src = String(md).replace(/\r\n/g, '\n');

  // Extract fenced code blocks first
  const blocks = [];
  const withPlaceholders = src.replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, function(_, lang, code) {
    const idx = blocks.push(`<pre><code${lang ? ` class="lang-${escapeHtml(lang)}"` : ''}>${escapeHtml(code.replace(/\n$/, ''))}</code></pre>`) - 1;
    return `\n\n\u0000BLOCK${idx}\u0000\n\n`;
  });

  const chunks = withPlaceholders.split(/\n{2,}/);
  const htmlParts = [];

  for (const rawChunk of chunks) {
    const chunk = rawChunk.trim();
    if (!chunk) continue;

    // Fenced code block placeholder
    const blockMatch = chunk.match(/^\u0000BLOCK(\d+)\u0000$/);
    if (blockMatch) {
      htmlParts.push(blocks[parseInt(blockMatch[1], 10)]);
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(chunk)) {
      htmlParts.push('<hr>');
      continue;
    }

    const lines = chunk.split('\n');

    // Heading (single line)
    if (lines.length === 1) {
      const h3 = chunk.match(/^###\s+(.+)$/);
      const h2 = chunk.match(/^##\s+(.+)$/);
      const h1 = chunk.match(/^#\s+(.+)$/);
      if (h3) { htmlParts.push(`<h3>${formatInlineMarkdown(escapeHtml(h3[1]))}</h3>`); continue; }
      if (h2) { htmlParts.push(`<h2>${formatInlineMarkdown(escapeHtml(h2[1]))}</h2>`); continue; }
      if (h1) { htmlParts.push(`<h1>${formatInlineMarkdown(escapeHtml(h1[1]))}</h1>`); continue; }
    }

    // Blockquote
    if (lines.every(l => /^\s*>\s?/.test(l))) {
      const inner = lines.map(l => formatInlineMarkdown(escapeHtml(l.replace(/^\s*>\s?/, '')))).join('<br>');
      htmlParts.push(`<blockquote>${inner}</blockquote>`);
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
    const firstH = lines[0].match(/^(#{1,3})\s+(.+)$/);
    if (firstH) {
      const lvl = firstH[1].length;
      htmlParts.push(`<h${lvl}>${formatInlineMarkdown(escapeHtml(firstH[2]))}</h${lvl}>`);
      const rest = lines.slice(1).join('\n').trim();
      if (rest) {
        htmlParts.push(`<p>${rest.split('\n').map(l => formatInlineMarkdown(escapeHtml(l))).join('<br>')}</p>`);
      }
      continue;
    }

    // Standard paragraph
    htmlParts.push(`<p>${lines.map(l => formatInlineMarkdown(escapeHtml(l))).join('<br>')}</p>`);
  }

  return htmlParts.join('\n');
}

function createPostElement(post) {
  const postItem = document.createElement('div');
  postItem.className = 'post-item life-card';
  postItem.dataset.postId = post.id;

  const dateText = formatDate(post.date);
  const title = escapeHtml(post.title || 'Untitled');
  const excerpt = escapeHtml(post.excerpt || '');
  const catMeta = CATEGORY_META[post.category] || { label: post.category || '动态', icon: '✨', cls: 'cat-life' };

  let badgeHTML = `<span class="post-cat-badge ${catMeta.cls}">${catMeta.icon} ${catMeta.label}</span>`;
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
  } else if (hasDetail) {
    titleHTML = `<a href="article-detail.html?id=${encodeURIComponent(post.id)}">${title}</a>`;
  }

  if (Array.isArray(post.tags) && post.tags.length > 0) {
    extraHTML += `<div class="post-tags">${post.tags.map(t => `<span class="post-tag">#${escapeHtml(t)}</span>`).join('')}</div>`;
  }

  postItem.innerHTML = `
    <div class="post-meta-col">
      <span class="post-date-pill">${dateText}</span>
      ${badgeHTML}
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
    postListContainer.innerHTML = `
      <div class="life-empty-state">
        <span class="empty-emoji">🐣</span>
        <div>
          <strong>暂时还没有内容</strong>
          <p>在 <code>me/data/posts.json</code> 里加一条记录（或写个 <code>me/posts/*.md</code>）即可自动展示 ✨</p>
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
  // article-detail.html handles its own loading inline
  if (document.getElementById('article-content')) return;

  const category = document.body.getAttribute('data-category') || 'all';
  await loadPosts(category);
});
