// life-widgets.js — Interactive 3D Orthographic Trajectory Globe,
// Dual-Mode Activity Calendar (Heatmap + Month), and /Now Status Strip for /me/

(function() {
  const DEG = Math.PI / 180;

  function esc(text) {
    const d = document.createElement('div');
    d.textContent = text == null ? '' : String(text);
    return d.innerHTML;
  }

  function isDarkMode() {
    return document.documentElement.getAttribute('data-theme') === 'dark';
  }

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function getLang() {
    return window.SiteI18n ? SiteI18n.getLang('zh') : 'zh';
  }

  function pick(obj, field) {
    return window.SiteI18n ? SiteI18n.pick(obj, field, getLang()) : (obj[field] || '');
  }

  // =========================================================================
  // Widget C: /Now Currently Status Strip (inspired by nownownow.com)
  // =========================================================================
  function mountNowStrip(containerId, currently) {
    const el = document.getElementById(containerId);
    if (!el || !currently) return;

    function renderNow() {
      const isEn = getLang() === 'en';
      const items = [
        { icon: '📍', label: isEn ? 'Location' : '所在位置', val: pick(currently, 'location') || 'San Diego, CA' },
        { icon: '🏓', label: isEn ? 'Playing' : '常玩运动', val: pick(currently, 'playing') || 'Badminton · Table Tennis' },
        { icon: '🧭', label: isEn ? 'Exploring' : '正在探索', val: pick(currently, 'exploring') || 'AI Agent Skills' },
        { icon: '📖', label: isEn ? 'Reading' : '最近在读', val: pick(currently, 'reading') || 'Make It Stick' }
      ];

      el.innerHTML = `
        <div class="section-head" style="margin-top:0.2rem;">
          <h2>${isEn ? '/now · Currently' : '/now · 此刻状态'}</h2>
          <span>${isEn ? 'Updated ' : '更新于 '}${esc(currently.updated || '2026.12')}</span>
        </div>
        <div class="now-strip">
          ${items.map(it => `
            <div class="now-pill-card">
              <span class="now-icon">${it.icon}</span>
              <div class="now-body">
                <div class="now-label">${esc(it.label)}</div>
                <div class="now-val">${esc(it.val)}</div>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }

    renderNow();
    window.addEventListener('yaya-lang-change', renderNow);
  }

  // =========================================================================
  // Widget A: Interactive 3D Orthographic Trajectory Globe (Self-contained)
  // =========================================================================
  function mountLifeGlobe(containerId, lifeData) {
    const container = document.getElementById(containerId);
    if (!container || !lifeData || !Array.isArray(lifeData.places)) return;

    const places = lifeData.places;
    const routes = lifeData.routes || [];
    const placeMap = {};
    places.forEach(p => { placeMap[p.id] = p; });

    const TYPE_META = {
      study: { color: '#6366f1', label: '🎓 求学', label_en: '🎓 Study' },
      home: { color: '#f97316', label: '🏠 家 & 实习', label_en: '🏠 Home & Intern' },
      conference: { color: '#0ea5e9', label: '🎤 学术会议', label_en: '🎤 Conference' },
      travel: { color: '#ec4899', label: '✈️ 旅行足迹', label_en: '✈️ Travel' }
    };

    const uniqueCountries = new Set(places.map(p => p.country_en || p.country)).size;

    function syncGlobeChromeText() {
      const isEn = getLang() === 'en';
      const hint = container.querySelector('.globe-hint');
      if (hint) hint.textContent = isEn ? 'Drag to rotate 3D globe · Click a city for memories' : '拖拽旋转 3D 地球 · 点击城市查看回忆';
      const camGlobal = container.querySelector('[data-cam="-15,24"]');
      const camNA = container.querySelector('[data-cam="-106,36"]');
      const camCN = container.querySelector('[data-cam="110,33"]');
      if (camGlobal) camGlobal.textContent = isEn ? '🌏 Global' : '🌏 环游视角';
      if (camNA) camNA.textContent = isEn ? '🇺🇸 N. America' : '🇺🇸 北美';
      if (camCN) camCN.textContent = isEn ? '🇨🇳 China' : '🇨🇳 中国';
      const stats = container.querySelector('.globe-stats-row');
      if (stats) {
        stats.innerHTML = isEn
          ? `<span class="globe-stat-pill">📍 ${places.length} Cities</span><span class="globe-stat-pill">🌍 ${uniqueCountries} Countries</span><span class="globe-stat-pill">🛫 ${routes.length} Routes</span>`
          : `<span class="globe-stat-pill">📍 ${places.length} 城市</span><span class="globe-stat-pill">🌍 ${uniqueCountries} 国家</span><span class="globe-stat-pill">🛫 ${routes.length} 条轨迹</span>`;
      }
    }

    container.innerHTML = `
      <div class="globe-card">
        <div class="globe-canvas-col">
          <div class="globe-canvas-wrap">
            <canvas class="globe-canvas" aria-label="Interactive 3D travel trajectory globe"></canvas>
            <div class="globe-hint">拖拽旋转 3D 地球 · 点击城市查看回忆</div>
          </div>
          <div class="globe-controls">
            <button type="button" class="globe-btn active" data-cam="-15,24">🌏 环游视角</button>
            <button type="button" class="globe-btn" data-cam="-106,36">🇺🇸 北美</button>
            <button type="button" class="globe-btn" data-cam="110,33">🇨🇳 中国</button>
            <button type="button" class="globe-btn" data-toggle-spin="1">⏸ 暂停</button>
          </div>
        </div>

        <div class="globe-info-col">
          <div class="globe-stats-row">
            <span class="globe-stat-pill">📍 ${places.length} 城市</span>
            <span class="globe-stat-pill">🌍 ${uniqueCountries} 国家</span>
            <span class="globe-stat-pill">🛫 ${routes.length} 条轨迹</span>
          </div>

          <div class="globe-memory-card" id="${containerId}-memory"></div>

          <div class="globe-city-chips" role="list" aria-label="Footprint cities">
            ${places.map(p => {
              const tm = TYPE_META[p.type] || TYPE_META.travel;
              return `<button type="button" class="city-chip" data-city-id="${esc(p.id)}">
                <span class="city-dot" style="background:${tm.color}"></span>
                <span>${esc(p.name)}</span>
              </button>`;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    const canvas = container.querySelector('.globe-canvas');
    const ctx = canvas.getContext('2d');
    const memBox = container.querySelector(`#${containerId}-memory`);
    const continents = window.WORLD_CONTINENTS || [];

    // Camera state (center lon/lat in degrees)
    let rotLon = -117.23;
    let rotLat = 32;
    let targetLon = null;
    let targetLat = null;
    let autoSpin = !prefersReducedMotion();
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let selectedId = places[0] ? places[0].id : null;
    let hoveredId = null;
    let projectedPins = [];
    let animTime = 0;
    let w = 0, h = 0, dpr = 1;

    function updateSpinBtn() {
      const btn = container.querySelector('[data-toggle-spin]');
      const isEn = getLang() === 'en';
      if (btn) btn.textContent = autoSpin ? (isEn ? '⏸ Pause' : '⏸ 暂停') : (isEn ? '▶ Spin' : '▶ 旋转');
    }

    function renderMemory(id) {
      const p = placeMap[id];
      if (!p || !memBox) return;
      const isEn = getLang() === 'en';
      const tm = TYPE_META[p.type] || TYPE_META.travel;
      const tmLabel = isEn ? tm.label_en : tm.label;
      const connected = routes
        .filter(r => r.from === id || r.to === id)
        .map(r => {
          const otherId = r.from === id ? r.to : r.from;
          const other = placeMap[otherId];
          return other ? `${other.name} (${r.label})` : '';
        })
        .filter(Boolean);

      memBox.innerHTML = `
        <div class="mem-top">
          <span class="mem-type-badge" style="color:${tm.color}; border-color:${tm.color}40; background:${tm.color}18;">${tmLabel}</span>
          <span class="mem-year">${esc(p.year || '')}</span>
        </div>
        <h3 class="mem-city">${esc(p.name)}</h3>
        <div class="mem-country">${esc(pick(p, 'country'))} · ${p.lat.toFixed(2)}°, ${p.lng.toFixed(2)}°</div>
        <p class="mem-note">${esc(pick(p, 'note'))}</p>
        ${connected.length ? `<div class="mem-routes">${isEn ? '🛫 Connected routes: ' : '🛫 连接航线：'}${connected.map(esc).join(' · ')}</div>` : ''}
      `;

      container.querySelectorAll('.city-chip').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-city-id') === id);
      });
    }

    function focusCity(id) {
      const p = placeMap[id];
      if (!p) return;
      selectedId = id;
      targetLon = p.lng;
      targetLat = Math.max(-62, Math.min(62, p.lat));
      autoSpin = false;
      updateSpinBtn();
      renderMemory(id);
    }

    function normalizeDeltaLon(target, current) {
      let d = ((target - current + 540) % 360) - 180;
      return d;
    }

    // Spherical projection helpers
    function toVec(latDeg, lngDeg) {
      const lat = latDeg * DEG;
      const lng = lngDeg * DEG;
      return [
        Math.cos(lat) * Math.cos(lng),
        Math.sin(lat),
        Math.cos(lat) * Math.sin(lng)
      ];
    }

    function projectVec(v, cx, cy, R) {
      const lam = rotLon * DEG;
      const phi = rotLat * DEG;
      // Rotate around Y by -lam (so rotLon faces +X), then around Z by -phi
      const cosL = Math.cos(-lam), sinL = Math.sin(-lam);
      const x1 = v[0] * cosL - v[2] * sinL;
      const z1 = v[0] * sinL + v[2] * cosL;
      const y1 = v[1];

      const cosP = Math.cos(-phi), sinP = Math.sin(-phi);
      const depth = x1 * cosP - y1 * sinP;
      const y2 = x1 * sinP + y1 * cosP;

      return {
        x: cx + z1 * R,
        y: cy - y2 * R,
        depth: depth
      };
    }

    function project(lat, lng, cx, cy, R) {
      return projectVec(toVec(lat, lng), cx, cy, R);
    }

    function slerpVec(a, b, t) {
      const dot = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
      const omega = Math.acos(dot);
      if (omega < 0.001) return a.slice();
      const s = Math.sin(omega);
      const k1 = Math.sin((1 - t) * omega) / s;
      const k2 = Math.sin(t * omega) / s;
      return [
        a[0] * k1 + b[0] * k2,
        a[1] * k1 + b[1] * k2,
        a[2] * k1 + b[2] * k2
      ];
    }

    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      w = Math.max(260, rect.width);
      h = Math.max(260, Math.min(370, w * 0.88));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
    }

    function drawContinent(ring, cx, cy, R, fillStyle, strokeStyle) {
      // Sample points with hemisphere clipping
      let started = false;
      ctx.beginPath();
      for (let i = 0; i <= ring.length; i++) {
        const pt = ring[i % ring.length];
        const p = project(pt[1], pt[0], cx, cy, R);
        if (p.depth >= -0.02) {
          if (!started) {
            ctx.moveTo(p.x, p.y);
            started = true;
          } else {
            ctx.lineTo(p.x, p.y);
          }
        } else if (started) {
          // Clamp hidden edge point onto horizon rim for cleaner polygon fill
          const dx = p.x - cx, dy = p.y - cy;
          const len = Math.hypot(dx, dy) || 1;
          ctx.lineTo(cx + (dx / len) * R, cy + (dy / len) * R);
        }
      }
      if (started) {
        ctx.closePath();
        ctx.fillStyle = fillStyle;
        ctx.fill();
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = 0.85;
        ctx.stroke();
      }
    }

    function draw() {
      animTime += 0.016;

      if (targetLon !== null && targetLat !== null) {
        const dLon = normalizeDeltaLon(targetLon, rotLon);
        const dLat = targetLat - rotLat;
        rotLon += dLon * 0.1;
        rotLat += dLat * 0.1;
        if (Math.abs(dLon) < 0.15 && Math.abs(dLat) < 0.15) {
          rotLon = targetLon;
          rotLat = targetLat;
          targetLon = null;
          targetLat = null;
        }
      } else if (autoSpin && !dragging) {
        rotLon = (rotLon + 0.18 + 540) % 360 - 180;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2;
      const R = Math.min(w, h) * 0.415;
      const dark = isDarkMode();

      // 1. Outer Aurora Atmosphere Halo
      const halo = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.18);
      if (dark) {
        halo.addColorStop(0, 'rgba(244, 114, 182, 0.25)');
        halo.addColorStop(0.5, 'rgba(139, 92, 246, 0.12)');
        halo.addColorStop(1, 'rgba(12, 10, 20, 0)');
      } else {
        halo.addColorStop(0, 'rgba(249, 115, 22, 0.2)');
        halo.addColorStop(0.5, 'rgba(236, 72, 153, 0.1)');
        halo.addColorStop(1, 'rgba(255, 250, 245, 0)');
      }
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.18, 0, Math.PI * 2);
      ctx.fill();

      // 2. Ocean Sphere Shading
      const ocean = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.32, R * 0.08, cx, cy, R);
      if (dark) {
        ocean.addColorStop(0, '#1e293b');
        ocean.addColorStop(0.58, '#0f172a');
        ocean.addColorStop(1, '#090716');
      } else {
        ocean.addColorStop(0, '#e0f2fe');
        ocean.addColorStop(0.62, '#c7d2fe');
        ocean.addColorStop(1, '#a5b4fc');
      }
      ctx.fillStyle = ocean;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();

      // Clip interior features to sphere disk
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R - 0.5, 0, Math.PI * 2);
      ctx.clip();

      // 3. Subtle Graticule Lines
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.13)' : 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = 0.7;
      for (let lat = -60; lat <= 60; lat += 30) {
        ctx.beginPath();
        let active = false;
        for (let lng = -180; lng <= 180; lng += 6) {
          const p = project(lat, lng, cx, cy, R);
          if (p.depth >= 0) {
            if (!active) { ctx.moveTo(p.x, p.y); active = true; }
            else ctx.lineTo(p.x, p.y);
          } else active = false;
        }
        ctx.stroke();
      }
      for (let lng = -180; lng < 180; lng += 30) {
        ctx.beginPath();
        let active = false;
        for (let lat = -84; lat <= 84; lat += 6) {
          const p = project(lat, lng, cx, cy, R);
          if (p.depth >= 0) {
            if (!active) { ctx.moveTo(p.x, p.y); active = true; }
            else ctx.lineTo(p.x, p.y);
          } else active = false;
        }
        ctx.stroke();
      }

      // 4. Continents
      const landFill = dark ? 'rgba(167, 139, 250, 0.28)' : 'rgba(255, 255, 255, 0.86)';
      const landStroke = dark ? 'rgba(244, 114, 182, 0.42)' : 'rgba(99, 102, 241, 0.28)';
      for (let i = 0; i < continents.length; i++) {
        drawContinent(continents[i], cx, cy, R, landFill, landStroke);
      }

      ctx.restore(); // End sphere clip

      // Subtle rim stroke
      ctx.strokeStyle = dark ? 'rgba(244, 114, 182, 0.35)' : 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();

      // 5. Great-Circle Trajectory Arcs + Moving Light Pulse
      routes.forEach((route, rIdx) => {
        const from = placeMap[route.from];
        const to = placeMap[route.to];
        if (!from || !to) return;
        const va = toVec(from.lat, from.lng);
        const vb = toVec(to.lat, to.lng);
        const steps = 40;

        // Calculate great-circle separation to scale arc height gracefully
        const dot = Math.max(-1, Math.min(1, va[0]*vb[0] + va[1]*vb[1] + va[2]*vb[2]));
        const distAngle = Math.acos(dot);
        const maxLift = Math.min(0.24, 0.05 + distAngle * 0.1);

        ctx.beginPath();
        let active = false;
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const v = slerpVec(va, vb, t);
          const lift = 1 + maxLift * Math.sin(Math.PI * t);
          const p = projectVec([v[0]*lift, v[1]*lift, v[2]*lift], cx, cy, R);
          if (p.depth >= -0.05) {
            if (!active) { ctx.moveTo(p.x, p.y); active = true; }
            else ctx.lineTo(p.x, p.y);
          } else {
            active = false;
          }
        }
        const arcGrad = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
        arcGrad.addColorStop(0, '#f97316');
        arcGrad.addColorStop(0.5, '#ec4899');
        arcGrad.addColorStop(1, '#6366f1');
        ctx.strokeStyle = arcGrad;
        ctx.lineWidth = 1.9;
        ctx.setLineDash([4, 3]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Animated journey pulse dot along the arc
        const pulseT = (animTime * 0.32 + rIdx * 0.19) % 1;
        const pv = slerpVec(va, vb, pulseT);
        const pLift = 1 + maxLift * Math.sin(Math.PI * pulseT);
        const pp = projectVec([pv[0]*pLift, pv[1]*pLift, pv[2]*pLift], cx, cy, R);
        if (pp.depth >= 0) {
          ctx.beginPath();
          ctx.fillStyle = dark ? '#fef08a' : '#f97316';
          ctx.shadowColor = dark ? '#f472b6' : '#ec4899';
          ctx.shadowBlur = 8;
          ctx.arc(pp.x, pp.y, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      });

      // 6. Glowing City Pins & Labels
      projectedPins = [];
      places.forEach(p => {
        const pt = project(p.lat, p.lng, cx, cy, R);
        if (pt.depth < 0) return;
        const tm = TYPE_META[p.type] || TYPE_META.travel;
        const isSel = p.id === selectedId;
        const isHov = p.id === hoveredId;

        // Animated pulse halo
        const pulse = (Math.sin(animTime * 3.2 + p.lat) + 1) * 0.5;
        const haloR = (isSel ? 11 : 7) + pulse * 4;
        ctx.beginPath();
        ctx.fillStyle = tm.color + (isSel ? '48' : '28');
        ctx.arc(pt.x, pt.y, haloR, 0, Math.PI * 2);
        ctx.fill();

        // Pin core
        ctx.beginPath();
        ctx.fillStyle = tm.color;
        ctx.arc(pt.x, pt.y, isSel || isHov ? 5.6 : 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Label for selected, hovered, or well-facing cities
        if (isSel || isHov || pt.depth > 0.38) {
          ctx.font = (isSel ? '700 11.5px ' : '600 10.5px ') + '"Plus Jakarta Sans", sans-serif';
          const shortName = p.name.split('/')[0].trim();
          const tx = pt.x + 8;
          const ty = pt.y + 4;
          ctx.lineWidth = 3;
          ctx.strokeStyle = dark ? 'rgba(12, 10, 20, 0.82)' : 'rgba(255, 255, 255, 0.9)';
          ctx.strokeText(shortName, tx, ty);
          ctx.fillStyle = dark ? '#f8fafc' : '#1e1b4b';
          ctx.fillText(shortName, tx, ty);
        }

        projectedPins.push({ id: p.id, x: pt.x, y: pt.y });
      });

      ctx.restore();
      if (!prefersReducedMotion()) {
        requestAnimationFrame(draw);
      }
    }

    function findPinAt(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      const mx = clientX - rect.left;
      const my = clientY - rect.top;
      for (let i = projectedPins.length - 1; i >= 0; i--) {
        const pin = projectedPins[i];
        if (Math.hypot(mx - pin.x, my - pin.y) < 14) return pin.id;
      }
      return null;
    }

    // Pointer drag & click handlers
    let dragMoved = false;
    canvas.addEventListener('pointerdown', e => {
      dragging = true;
      dragMoved = false;
      targetLon = null;
      targetLat = null;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener('pointermove', e => {
      if (dragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        if (Math.hypot(dx, dy) > 2) dragMoved = true;
        rotLon = (rotLon - dx * 0.42 + 540) % 360 - 180;
        rotLat = Math.max(-62, Math.min(62, rotLat + dy * 0.35));
        lastX = e.clientX;
        lastY = e.clientY;
      } else {
        hoveredId = findPinAt(e.clientX, e.clientY);
        canvas.style.cursor = hoveredId ? 'pointer' : 'grab';
      }
    });

    canvas.addEventListener('pointerup', e => {
      if (dragging && !dragMoved) {
        const pinId = findPinAt(e.clientX, e.clientY);
        if (pinId) focusCity(pinId);
      }
      dragging = false;
    });

    // Controls: camera presets + spin toggle + city chips
    container.querySelectorAll('[data-cam]').forEach(btn => {
      btn.addEventListener('click', () => {
        const parts = btn.getAttribute('data-cam').split(',').map(Number);
        targetLon = parts[0];
        targetLat = parts[1];
        container.querySelectorAll('[data-cam]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        if (prefersReducedMotion()) {
          rotLon = parts[0]; rotLat = parts[1]; targetLon = null; targetLat = null; draw();
        }
      });
    });

    container.querySelector('[data-toggle-spin]').addEventListener('click', () => {
      autoSpin = !autoSpin;
      updateSpinBtn();
    });

    container.querySelectorAll('.city-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        focusCity(btn.getAttribute('data-city-id'));
        if (prefersReducedMotion()) {
          rotLon = placeMap[selectedId].lng;
          rotLat = placeMap[selectedId].lat;
          targetLon = null; targetLat = null;
          draw();
        }
      });
    });

    window.addEventListener('resize', () => { resize(); if (prefersReducedMotion()) draw(); }, { passive: true });
    window.addEventListener('yaya-lang-change', () => {
      syncGlobeChromeText();
      updateSpinBtn();
      renderMemory(selectedId);
    });
    resize();
    syncGlobeChromeText();
    renderMemory(selectedId);
    updateSpinBtn();
    draw();
  }

  // =========================================================================
  // Widget B: Dual-Mode Activity Calendar (Icon Month View + Heatmap + GCal Sync)
  // =========================================================================
  const ACTIVITY_ICON_RULES = [
    // Sports
    { re: /网球|tennis/i, icon: '🎾', cat: 'sports' },
    { re: /攀岩|抱石|climb|boulder/i, icon: '🧗', cat: 'sports' },
    { re: /羽毛球|羽球|badminton/i, icon: '🏸', cat: 'sports' },
    { re: /乒乓|table\s*tennis|ping\s*pong/i, icon: '🏓', cat: 'sports' },
    { re: /滑冰|溜冰|花滑|skat/i, icon: '⛸️', cat: 'sports' },
    { re: /徒步|爬山|登山|hik|trail/i, icon: '🥾', cat: 'sports' },
    { re: /跑步|慢跑|夜跑|马拉松|run|jog/i, icon: '🏃', cat: 'sports' },
    { re: /游泳|swim/i, icon: '🏊', cat: 'sports' },
    { re: /瑜伽|普拉提|拉伸|yoga|pilates/i, icon: '🧘', cat: 'sports' },
    { re: /骑行|单车|自行车|cycl|bike/i, icon: '🚴', cat: 'sports' },
    { re: /滑雪|雪场|ski|snowboard/i, icon: '🎿', cat: 'sports' },
    { re: /健身|撸铁|力量|核心|gym|workout|fitness/i, icon: '💪', cat: 'sports' },
    // Social & Dining
    { re: /聚餐|火锅|烧烤|烤肉|约饭|晚饭|午饭|干饭|brunch|dinner|lunch|hotpot|bbq|ramen|sushi|meal/i, icon: '🍽️', cat: 'social' },
    { re: /咖啡|coffee|cafe|下午茶|奶茶|tea\s*chat/i, icon: '☕', cat: 'social' },
    { re: /喝酒|微醺|酒局|酒吧|聚会|派对|party|drinks|bar|pub/i, icon: '🍻', cat: 'social' },
    { re: /生日|庆生|birthday|cake/i, icon: '🎂', cat: 'social' },
    { re: /演唱会|音乐会|livehouse|ktv|演出|concert|gig/i, icon: '🎤', cat: 'social' },
    { re: /桌游|剧本杀|密室|狼人杀|board\s*game/i, icon: '🎲', cat: 'social' },
    // Culture & Travel
    { re: /电影|影院|首映|movie|cinema|film/i, icon: '🎬', cat: 'social' },
    { re: /看展|展览|美术馆|博物馆|画展|museum|gallery|exhibition/i, icon: '🏛️', cat: 'travel' },
    { re: /摄影|拍照|扫街|photo/i, icon: '📷', cat: 'travel' },
    { re: /飞机|航班|出行|出差|旅行|旅游|flight|trip|travel/i, icon: '✈️', cat: 'travel' },
    // Mind & Craft
    { re: /zpd|认知边界/i, icon: '🧠', cat: 'zpd' },
    { re: /写作|文章|博客|随笔|blog|essay|write/i, icon: '✍️', cat: 'writing' },
    { re: /读书|阅读|书单|book|read/i, icon: '📚', cat: 'reading' }
  ];

  function resolveActivityIcon(entry, catInfo) {
    if (entry && entry.icon) return entry.icon;
    const text = [entry.title, entry.title_en, entry.note, entry.note_en, entry.type].filter(Boolean).join(' ');
    for (let i = 0; i < ACTIVITY_ICON_RULES.length; i++) {
      if (ACTIVITY_ICON_RULES[i].re.test(text)) return ACTIVITY_ICON_RULES[i].icon;
    }
    const ci = catInfo[entry.category] || catInfo.exploring;
    return ci ? ci.icon : '✨';
  }

  function mountLifeCalendar(containerId, lifeData, posts, options) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const opts = options || {};
    let activeFilter = opts.defaultFilter || 'all';
    let viewMode = opts.defaultView || 'month';
    const nowLocal = new Date();
    const todayMidnight = new Date(nowLocal.getFullYear(), nowLocal.getMonth(), nowLocal.getDate());
    let currentMonth = new Date(todayMidnight.getFullYear(), todayMidnight.getMonth(), 1);
    let selectedDate = null;

    const CAT_INFO = {
      all: { icon: '✨', label: '全部', label_en: 'All', color: '#ec4899' },
      sports: { icon: '🏃‍♀️', label: '运动', label_en: 'Sports', color: '#ec4899' },
      social: { icon: '🍽️', label: '聚餐社交', label_en: 'Social', color: '#f59e0b' },
      exploring: { icon: '🧭', label: '探索', label_en: 'Exploring', color: '#8b5cf6' },
      writing: { icon: '✍️', label: '文章', label_en: 'Writing', color: '#f97316' },
      zpd: { icon: '🧠', label: '认知边界', label_en: 'ZPD Daily', color: '#6366f1' },
      travel: { icon: '🌏', label: '足迹', label_en: 'Travel', color: '#0ea5e9' },
      reading: { icon: '📚', label: '读书', label_en: 'Reading', color: '#0d9488' }
    };

    // Merge calendarLogs + posts.json entries into a unified list
    const allLogs = [];
    if (lifeData && Array.isArray(lifeData.calendarLogs)) {
      lifeData.calendarLogs.forEach(item => {
        const entry = {
          date: item.date,
          time: item.time || '',
          category: CAT_INFO[item.category] ? item.category : 'exploring',
          icon: item.icon || '',
          title: item.title || '',
          title_en: item.title_en || item.title || '',
          note: item.note || '',
          note_en: item.note_en || item.note || '',
          intensity: item.intensity || 2,
          source: item.source || '',
          url: ''
        };
        entry.icon = resolveActivityIcon(entry, CAT_INFO);
        allLogs.push(entry);
      });
    }
    if (Array.isArray(posts)) {
      posts.forEach(p => {
        if (!p.date) return;
        let cat = p.category;
        if (cat === 'articles') cat = 'writing';
        if (cat === 'zpd') cat = 'zpd';
        if (cat === 'life' || cat === 'links') cat = 'travel';
        if (cat === 'media' || cat === 'projects') cat = 'exploring';
        const entry = {
          date: String(p.date).slice(0, 10),
          time: '',
          category: CAT_INFO[cat] ? cat : 'exploring',
          type: p.type || '',
          icon: p.icon || '',
          title: p.title || '',
          title_en: p.title_en || p.title || '',
          note: p.excerpt || '',
          note_en: p.excerpt_en || p.excerpt || '',
          intensity: 3,
          source: 'posts',
          url: (p.markdown || (p.content && p.content.trim())) ? `article-detail.html?id=${encodeURIComponent(p.id)}` : (p.url || '')
        };
        entry.icon = resolveActivityIcon(entry, CAT_INFO);
        allLogs.push(entry);
      });
    }

    function getFilteredMap() {
      const map = {};
      allLogs.forEach(entry => {
        if (activeFilter !== 'all' && entry.category !== activeFilter) return;
        if (!map[entry.date]) map[entry.date] = [];
        map[entry.date].push(entry);
      });
      return map;
    }

    function fmtKey(d) {
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    function renderDayDetail(map) {
      const detail = container.querySelector('.day-detail-box');
      if (!detail) return;
      const isEn = getLang() === 'en';
      if (!selectedDate) {
        detail.innerHTML = `<span class="day-detail-empty">${isEn ? 'Click any square or date to inspect logs for that day ✨' : '点击任意格子或日期，查看当天的运动、探索、写作或足迹记录 ✨'}</span>`;
        return;
      }
      const list = map[selectedDate] || [];
      if (list.length === 0) {
        detail.innerHTML = `<div class="day-detail-head"><strong>${esc(selectedDate)}</strong> · <span>${isEn ? 'Rest & recharge day ☕' : '休息充电日 ☕'}</span></div>`;
        return;
      }
      detail.innerHTML = `
        <div class="day-detail-head"><strong>${esc(selectedDate)}</strong> · <span>${isEn ? `${list.length} ${list.length === 1 ? 'entry' : 'entries'}` : `共 ${list.length} 条记录`}</span></div>
        <div class="day-detail-items">
          ${list.map(item => {
            const ci = CAT_INFO[item.category] || CAT_INFO.exploring;
            const icon = item.icon || ci.icon;
            const itemTitle = pick(item, 'title');
            const itemNote = pick(item, 'note');
            const titleHtml = item.url
              ? `<a href="${esc(item.url)}"${item.url.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${esc(itemTitle)} ↗</a>`
              : esc(itemTitle);
            return `<div class="day-detail-item">
              <span class="day-icon-badge" style="border-color:${ci.color}40;background:${ci.color}18">${esc(icon)}</span>
              <div>
                <div class="day-item-title">${item.time ? `<span class="day-time-pill">${esc(item.time)}</span> ` : ''}${titleHtml}</div>
                ${itemNote ? `<div class="day-item-note">${esc(itemNote)}</div>` : ''}
              </div>
            </div>`;
          }).join('')}
        </div>
      `;
    }

    function renderHeatmap(map) {
      // Last 26 weeks ending on the Saturday on or after max(2026-12-26, today)
      const baselineEnd = new Date(2026, 11, 26);
      const base = todayMidnight > baselineEnd ? new Date(todayMidnight) : new Date(baselineEnd);
      const end = new Date(base);
      const daysUntilSat = (6 - end.getDay() + 7) % 7;
      end.setDate(end.getDate() + daysUntilSat);
      const start = new Date(end);
      start.setDate(end.getDate() - (26 * 7 - 1));
      // Align start to Sunday
      start.setDate(start.getDate() - start.getDay());

      const weeks = [];
      const monthHeaders = [];
      let lastMonth = -1;
      let cursor = new Date(start);
      let wIdx = 0;

      while (cursor <= end) {
        const col = [];
        for (let dow = 0; dow < 7; dow++) {
          const dCopy = new Date(cursor);
          const key = fmtKey(dCopy);
          if (dow === 0 && dCopy.getMonth() !== lastMonth) {
            lastMonth = dCopy.getMonth();
            monthHeaders.push({ wIdx, label: dCopy.toLocaleString('en-US', { month: 'short' }) });
          }
          const entries = map[key] || [];
          let level = 0;
          if (entries.length > 0) {
            const maxInt = Math.max.apply(null, entries.map(e => e.intensity || 2));
            level = Math.min(4, Math.max(1, maxInt));
          }
          col.push({ key, entries, level, future: dCopy > todayMidnight });
          cursor.setDate(cursor.getDate() + 1);
        }
        weeks.push(col);
        wIdx++;
      }

      const monthRow = weeks.map((_, i) => {
        const mh = monthHeaders.find(m => m.wIdx === i);
        return `<span>${mh ? mh.label : ''}</span>`;
      }).join('');

      const isEn = getLang() === 'en';
      const colsHtml = weeks.map(col => `
        <div class="hm-col">
          ${col.map(c => {
            const sel = c.key === selectedDate ? ' is-selected' : '';
            const preview = c.entries.slice(0, 2).map(e => `${e.icon || ''} ${pick(e, 'title')}`).join(' · ');
            const tip = c.entries.length
              ? `${c.key} · ${preview}${c.entries.length > 2 ? ` (+${c.entries.length - 2})` : ''}`
              : (isEn ? `${c.key}: Rest day` : `${c.key}: 休息日`);
            return `<button type="button" class="heatmap-cell lv-${c.level}${sel}${c.future ? ' is-future' : ''}" data-date="${c.key}" data-tip="${esc(tip)}" aria-label="${esc(tip)}"></button>`;
          }).join('')}
        </div>
      `).join('');

      return `
        <div class="hm-scroll">
          <div class="hm-months">
            <span class="hm-weekday-spacer"></span>
            <div class="hm-months-track">${monthRow}</div>
          </div>
          <div class="hm-body">
            <div class="hm-weekdays">
              <span></span><span>Mon</span><span></span><span>Wed</span><span></span><span>Fri</span><span></span>
            </div>
            <div class="heatmap-grid">${colsHtml}</div>
          </div>
        </div>
        <div class="hm-legend">
          <span>${isEn ? 'Less' : '少'}</span>
          <i class="heatmap-cell lv-0"></i>
          <i class="heatmap-cell lv-1"></i>
          <i class="heatmap-cell lv-2"></i>
          <i class="heatmap-cell lv-3"></i>
          <i class="heatmap-cell lv-4"></i>
          <span>${isEn ? 'More' : '多'}</span>
        </div>
      `;
    }

    function renderMonthView(map) {
      const isEn = getLang() === 'en';
      const y = currentMonth.getFullYear();
      const m = currentMonth.getMonth();
      const firstDow = new Date(y, m, 1).getDay();
      const daysInMonth = new Date(y, m + 1, 0).getDate();
      const label = isEn
        ? currentMonth.toLocaleString('en-US', { month: 'long', year: 'numeric' })
        : `${y} 年 ${m + 1} 月`;

      let cells = '';
      for (let i = 0; i < firstDow; i++) {
        cells += `<div class="month-day is-empty"></div>`;
      }
      for (let d = 1; d <= daysInMonth; d++) {
        const key = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const entries = map[key] || [];
        const sel = key === selectedDate ? ' is-selected' : '';
        const isToday = key === fmtKey(todayMidnight) ? ' is-today' : '';
        // Show distinct activity emoji icons directly on the day cell (up to 3 + overflow count)
        const icons = entries.map(e => e.icon || (CAT_INFO[e.category] && CAT_INFO[e.category].icon) || '✨');
        const visibleIcons = icons.slice(0, 3);
        const overflow = icons.length > 3 ? `<span class="month-icon-more">+${icons.length - 3}</span>` : '';
        const tip = entries.length
          ? `${key} · ${entries.map(e => `${e.icon || ''} ${pick(e, 'title')}`).join(' · ')}`
          : '';
        cells += `<button type="button" class="month-day${entries.length ? ' has-log' : ''}${sel}${isToday}" data-date="${key}"${tip ? ` data-tip="${esc(tip)}"` : ''}>
          <span class="month-num">${d}</span>
          <span class="month-icons">${visibleIcons.map(ic => `<span class="month-emoji">${esc(ic)}</span>`).join('')}${overflow}</span>
        </button>`;
      }

      const dows = isEn ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['日', '一', '二', '三', '四', '五', '六'];

      return `
        <div class="month-nav">
          <button type="button" class="globe-btn" data-month-delta="-1">${isEn ? '← Prev' : '← 上月'}</button>
          <strong>${label}</strong>
          <button type="button" class="globe-btn" data-month-delta="1">${isEn ? 'Next →' : '下月 →'}</button>
        </div>
        <div class="month-dow-row">
          ${dows.map(d => `<span>${d}</span>`).join('')}
        </div>
        <div class="month-grid">${cells}</div>
        <div class="cal-icon-legend">
          <span>🎾 ${isEn ? 'Tennis' : '网球'}</span>
          <span>🧗 ${isEn ? 'Climbing' : '攀岩'}</span>
          <span>🏸 ${isEn ? 'Badminton' : '羽毛球'}</span>
          <span>🏓 ${isEn ? 'Ping-Pong' : '乒乓球'}</span>
          <span>🍽️ ${isEn ? 'Dinner' : '聚餐'}</span>
          <span>☕ ${isEn ? 'Coffee' : '咖啡'}</span>
          <span>🎬 ${isEn ? 'Movie' : '电影'}</span>
          <span>🏛️ ${isEn ? 'Exhibit' : '看展'}</span>
          <span>✈️ ${isEn ? 'Travel' : '出行'}</span>
        </div>
      `;
    }

    function render() {
      const isEn = getLang() === 'en';
      const map = getFilteredMap();
      const activeDays = Object.keys(map).length;
      const totalLogs = Object.values(map).reduce((s, arr) => s + arr.length, 0);
      const cityCount = (lifeData && Array.isArray(lifeData.places)) ? lifeData.places.length : 0;

      if (!selectedDate && activeDays > 0) {
        const sorted = Object.keys(map).sort();
        selectedDate = sorted[sorted.length - 1];
      }

      container.innerHTML = `
        <div class="calendar-card">
          <div class="cal-top-bar">
            <div class="cal-filters">
              ${Object.keys(CAT_INFO).map(k => {
                const c = CAT_INFO[k];
                return `<button type="button" class="life-filter-btn${activeFilter === k ? ' active' : ''}" data-cal-filter="${k}">${c.icon} ${isEn ? c.label_en : c.label}</button>`;
              }).join('')}
            </div>
            <div class="cal-view-switch">
              <button type="button" class="globe-btn${viewMode === 'month' ? ' active' : ''}" data-cal-view="month">${isEn ? '📅 Icons' : '📅 图标月历'}</button>
              <button type="button" class="globe-btn${viewMode === 'heatmap' ? ' active' : ''}" data-cal-view="heatmap">${isEn ? '🔥 Heatmap' : '🔥 热力图'}</button>
            </div>
          </div>

          <div class="cal-stats-row">
            <span class="globe-stat-pill">✨ ${activeDays} ${isEn ? 'Active Days' : '活跃天数'}</span>
            <span class="globe-stat-pill">📝 ${totalLogs} ${isEn ? 'Logs' : '条记录'}</span>
            <span class="globe-stat-pill">🌍 ${cityCount} ${isEn ? 'Cities' : '足迹城市'}</span>
          </div>

          <div class="cal-body-stage">
            ${viewMode === 'heatmap' ? renderHeatmap(map) : renderMonthView(map)}
          </div>

          <div class="day-detail-box"></div>
          <div class="calendar-tooltip" role="tooltip"></div>
        </div>
      `;

      renderDayDetail(map);

      // Events
      container.querySelectorAll('[data-cal-filter]').forEach(btn => {
        btn.addEventListener('click', () => {
          activeFilter = btn.getAttribute('data-cal-filter');
          selectedDate = null;
          render();
        });
      });

      container.querySelectorAll('[data-cal-view]').forEach(btn => {
        btn.addEventListener('click', () => {
          viewMode = btn.getAttribute('data-cal-view');
          render();
        });
      });

      container.querySelectorAll('[data-month-delta]').forEach(btn => {
        btn.addEventListener('click', () => {
          const d = parseInt(btn.getAttribute('data-month-delta'), 10);
          currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + d, 1);
          render();
        });
      });

      const tooltip = container.querySelector('.calendar-tooltip');
      container.querySelectorAll('[data-date]').forEach(cell => {
        cell.addEventListener('click', () => {
          selectedDate = cell.getAttribute('data-date');
          container.querySelectorAll('.is-selected').forEach(x => x.classList.remove('is-selected'));
          cell.classList.add('is-selected');
          renderDayDetail(map);
        });

        const tip = cell.getAttribute('data-tip');
        if (tip && tooltip) {
          cell.addEventListener('mouseenter', e => {
            tooltip.textContent = tip;
            tooltip.classList.add('show');
            const cRect = container.querySelector('.calendar-card').getBoundingClientRect();
            const tRect = e.currentTarget.getBoundingClientRect();
            tooltip.style.left = Math.min(cRect.width - 210, Math.max(8, tRect.left - cRect.left - 20)) + 'px';
            tooltip.style.top = (tRect.top - cRect.top - 36) + 'px';
          });
          cell.addEventListener('mouseleave', () => tooltip.classList.remove('show'));
        }
      });
    }

    render();
    window.addEventListener('yaya-lang-change', render);
  }

  window.LifeWidgets = {
    mountNowStrip,
    mountLifeGlobe,
    mountLifeCalendar
  };
})();
