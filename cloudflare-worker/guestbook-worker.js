// cloudflare-worker/guestbook-worker.js
// Free, Zero-Login Guestbook & Mood Check-in API on Cloudflare Workers + KV
// Bindings required in Cloudflare Dashboard:
//   - KV Namespace binding: GUESTBOOK_KV
//   - Optional Secret env var: ADMIN_TOKEN (for deleting spam notes)

const ALLOWED_ORIGINS = [
  'https://yayajjiang.github.io',
  'http://localhost:8765',
  'http://127.0.0.1:8765'
];

const ALLOWED_STICKERS = ['🤍', '🐣', '✨', '☕', '🌸', '🎾', '🕊️', '🌙'];
const ALLOWED_MOODS = ['sunny', 'calm', 'tired', 'inspired', 'hug'];
const MAX_NOTES = 120;

function corsHeaders(request) {
  const origin = request.headers.get('Origin') || '';
  const allow = ALLOWED_ORIGINS.includes(origin) ? origin : 'https://yayajjiang.github.io';
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Content-Type': 'application/json; charset=utf-8'
  };
}

function sanitizeText(str, maxLen) {
  return String(str || '')
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export default {
  async fetch(request, env) {
    const headers = corsHeaders(request);
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    // GET /notes — return all public notes + mood counts
    if (request.method === 'GET' && (path === '/notes' || path === '/')) {
      const notesRaw = await env.GUESTBOOK_KV.get('notes');
      const moodsRaw = await env.GUESTBOOK_KV.get('moods');
      const notes = notesRaw ? JSON.parse(notesRaw) : [];
      const moods = moodsRaw ? JSON.parse(moodsRaw) : { sunny: 0, calm: 0, tired: 0, inspired: 0, hug: 0 };
      return new Response(JSON.stringify({ notes, moods }), { headers });
    }

    // POST /notes — leave a new zero-login note
    if (request.method === 'POST' && path === '/notes') {
      const ip = request.headers.get('CF-Connecting-IP') || 'anon';
      const rlKey = `rl:${ip}`;
      if (await env.GUESTBOOK_KV.get(rlKey)) {
        return new Response(JSON.stringify({ error: 'Too fast — please wait 20 seconds.' }), { status: 429, headers });
      }

      let body = {};
      try { body = await request.json(); } catch (_) {}

      // Simple honeypot anti-bot field
      if (body.website) {
        return new Response(JSON.stringify({ ok: true }), { headers });
      }

      const message = sanitizeText(body.message, 240);
      if (!message) {
        return new Response(JSON.stringify({ error: 'Message cannot be empty.' }), { status: 400, headers });
      }
      const author = sanitizeText(body.author, 28) || 'Anonymous';
      const sticker = ALLOWED_STICKERS.includes(body.sticker) ? body.sticker : '🤍';

      const note = {
        id: 'n-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        sticker,
        author,
        message,
        date: new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10)
      };

      const existingRaw = await env.GUESTBOOK_KV.get('notes');
      const existing = existingRaw ? JSON.parse(existingRaw) : [];
      existing.unshift(note);
      await env.GUESTBOOK_KV.put('notes', JSON.stringify(existing.slice(0, MAX_NOTES)));
      await env.GUESTBOOK_KV.put(rlKey, '1', { expirationTtl: 20 });

      return new Response(JSON.stringify({ ok: true, note }), { status: 201, headers });
    }

    // POST /mood — one-tap mood resonance
    if (request.method === 'POST' && path === '/mood') {
      let body = {};
      try { body = await request.json(); } catch (_) {}
      const mood = body.mood;
      if (!ALLOWED_MOODS.includes(mood)) {
        return new Response(JSON.stringify({ error: 'Invalid mood' }), { status: 400, headers });
      }
      const moodsRaw = await env.GUESTBOOK_KV.get('moods');
      const moods = moodsRaw ? JSON.parse(moodsRaw) : { sunny: 0, calm: 0, tired: 0, inspired: 0, hug: 0 };
      moods[mood] = (moods[mood] || 0) + 1;
      await env.GUESTBOOK_KV.put('moods', JSON.stringify(moods));
      return new Response(JSON.stringify({ ok: true, moods }), { headers });
    }

    // DELETE /notes/:id — admin moderation
    if (request.method === 'DELETE' && path.startsWith('/notes/')) {
      const auth = request.headers.get('Authorization') || '';
      if (!env.ADMIN_TOKEN || auth !== `Bearer ${env.ADMIN_TOKEN}`) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers });
      }
      const id = path.slice('/notes/'.length);
      const existingRaw = await env.GUESTBOOK_KV.get('notes');
      const existing = existingRaw ? JSON.parse(existingRaw) : [];
      const filtered = existing.filter(n => n.id !== id);
      await env.GUESTBOOK_KV.put('notes', JSON.stringify(filtered));
      return new Response(JSON.stringify({ ok: true, remaining: filtered.length }), { headers });
    }

    return new Response(JSON.stringify({ error: 'Not found' }), { status: 404, headers });
  }
};
