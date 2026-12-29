// art-tech-fx.js — Art + Tech Visual Engine (Kimi-inspired Cosmic Minimalism)
// Modules:
//   1. Synaptic Neural Network Canvas (layered nodes, glowing axon pulses, click shockwaves)
//   2. Live Electromagnetic Signal Wave / Oscilloscope Canvas (harmonic multi-wave + cursor field)
//   3. Neural Streaming Typewriter with Subtle Glyph Decode (bilingual EN / 中文)
(function() {
  const prefersReduced = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const isDarkTheme = () =>
    document.documentElement.getAttribute('data-theme') === 'dark';

  const getLang = (fallback) =>
    window.SiteI18n ? window.SiteI18n.getLang(fallback || 'en') : (fallback || 'en');

  // Shared global energy state so clicking Fire Pulse or switching wave mode excites both Wave + Neural Net
  const fxState = {
    mode: 'pulse', // 'pulse' | 'orbit' | 'calm'
    energyBoost: 0,
    pulseListeners: []
  };

  function triggerGlobalPulse(originX, originY) {
    fxState.energyBoost = Math.min(2.2, fxState.energyBoost + 1.35);
    fxState.pulseListeners.forEach(fn => {
      try { fn(originX, originY); } catch (_) {}
    });
  }

  // =========================================================================
  // 1. Synaptic Neural Network Canvas (Axon Pulses + Click Cascades)
  // =========================================================================
  function initSynapticNetwork(canvasId, options) {
    const canvas = document.getElementById(canvasId || 'neural-canvas');
    if (!canvas || !canvas.getContext || prefersReduced()) return;

    const opts = Object.assign({ variant: 'academic' }, options || {});
    const ctx = canvas.getContext('2d');
    let width = 0, height = 0, dpr = 1;
    const mouse = { x: -9999, y: -9999, active: false };
    let nodes = [];
    let pulses = [];
    let ripples = [];
    let frame = 0;

    function palette() {
      const dark = isDarkTheme();
      if (opts.variant === 'life') {
        return dark
          ? {
              node: '251, 146, 60',
              nodeAlt: '244, 114, 182',
              edge: '244, 114, 182',
              pulse: '#fde047',
              pulseGlow: 'rgba(251, 146, 60, 0.9)',
              ripple: '244, 114, 182'
            }
          : {
              node: '234, 88, 12',
              nodeAlt: '219, 39, 119',
              edge: '236, 72, 153',
              pulse: '#f97316',
              pulseGlow: 'rgba(236, 72, 153, 0.75)',
              ripple: '249, 115, 22'
            };
      }
      return dark
        ? {
            node: '129, 140, 248',
            nodeAlt: '56, 189, 248',
            edge: '56, 189, 248',
            pulse: '#7dd3fc',
            pulseGlow: 'rgba(129, 140, 248, 0.95)',
            ripple: '56, 189, 248'
          }
        : {
            node: '79, 70, 229',
            nodeAlt: '14, 165, 233',
            edge: '99, 102, 241',
            pulse: '#0ea5e9',
            pulseGlow: 'rgba(79, 70, 229, 0.75)',
            ripple: '79, 70, 229'
          };
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = width < 768 ? 26 : 54;
      nodes = [];
      for (let i = 0; i < targetCount; i++) {
        const depth = 0.55 + Math.random() * 0.75;
        nodes.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.36 * depth,
          vy: (Math.random() - 0.5) * 0.36 * depth,
          r: (1.5 + Math.random() * 2.1) * depth,
          depth,
          alt: Math.random() > 0.55,
          charge: Math.random() * 0.4,
          phase: Math.random() * Math.PI * 2
        });
      }
      pulses = [];
    }

    function spawnPulse(aIdx, bIdx, speedBoost) {
      if (pulses.length > 42) return;
      pulses.push({
        from: aIdx,
        to: bIdx,
        t: 0,
        speed: (0.016 + Math.random() * 0.016) * (speedBoost || 1)
      });
    }

    function fireAt(cx, cy) {
      const x = cx != null ? cx : width * (0.25 + Math.random() * 0.5);
      const y = cy != null ? cy : height * (0.2 + Math.random() * 0.45);
      ripples.push({ x, y, r: 8, maxR: Math.min(width, 320), alpha: 0.65 });

      const nearby = [];
      for (let i = 0; i < nodes.length; i++) {
        const d = Math.hypot(nodes[i].x - x, nodes[i].y - y);
        if (d < 240) {
          nodes[i].charge = 1;
          nearby.push({ idx: i, d });
        }
      }
      nearby.sort((a, b) => a.d - b.d);
      const seeds = nearby.slice(0, 6);
      for (let s = 0; s < seeds.length; s++) {
        const aIdx = seeds[s].idx;
        for (let j = 0; j < nodes.length; j++) {
          if (j === aIdx) continue;
          const dist = Math.hypot(nodes[aIdx].x - nodes[j].x, nodes[aIdx].y - nodes[j].y);
          if (dist < 185) {
            spawnPulse(aIdx, j, 1.35);
            if (Math.random() > 0.45) break;
          }
        }
      }
    }

    fxState.pulseListeners.push(fireAt);

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('mousemove', e => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
    }, { passive: true });
    window.addEventListener('mouseout', () => {
      mouse.x = -9999;
      mouse.y = -9999;
      mouse.active = false;
    });
    document.addEventListener('click', e => {
      if (e.target.closest('a, button, input, iframe, .cmd-modal, .lightbox-dialog')) return;
      triggerGlobalPulse(e.clientX, e.clientY);
    });

    resize();

    function draw() {
      frame++;
      ctx.clearRect(0, 0, width, height);
      const pal = palette();
      const speedScale = fxState.mode === 'calm' ? 0.48 : (fxState.mode === 'orbit' ? 1.15 : 1.0);
      const connectDist = width < 768 ? 130 : 165;
      fxState.energyBoost *= 0.965;

      // Ambient spontaneous synaptic firing
      const fireInterval = fxState.mode === 'calm' ? 56 : 24;
      if (frame % fireInterval === 0 && nodes.length > 2) {
        const aIdx = Math.floor(Math.random() * nodes.length);
        let bestJ = -1;
        let bestD = connectDist;
        for (let j = 0; j < nodes.length; j++) {
          if (j === aIdx) continue;
          const d = Math.hypot(nodes[aIdx].x - nodes[j].x, nodes[aIdx].y - nodes[j].y);
          if (d < bestD) { bestD = d; bestJ = j; }
        }
        if (bestJ >= 0) {
          nodes[aIdx].charge = Math.max(nodes[aIdx].charge, 0.85);
          spawnPulse(aIdx, bestJ, 1.0);
        }
      }

      // Draw click shockwave ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += 4.2;
        rp.alpha *= 0.945;
        if (rp.alpha < 0.02 || rp.r > rp.maxR) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.strokeStyle = `rgba(${pal.ripple}, ${rp.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Update nodes & draw synaptic edges
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        if (fxState.mode === 'orbit') {
          const cx = width * 0.5, cy = height * 0.45;
          const dx = a.x - cx, dy = a.y - cy;
          const ang = 0.0012 * a.depth;
          a.x = cx + dx * Math.cos(ang) - dy * Math.sin(ang) + a.vx * 0.35;
          a.y = cy + dx * Math.sin(ang) + dy * Math.cos(ang) + a.vy * 0.35;
        } else {
          a.x += a.vx * (speedScale + fxState.energyBoost * 0.45);
          a.y += a.vy * (speedScale + fxState.energyBoost * 0.45);
        }
        if (a.x < -10) a.x = width + 10;
        if (a.x > width + 10) a.x = -10;
        if (a.y < -10) a.y = height + 10;
        if (a.y > height + 10) a.y = -10;

        a.charge *= 0.968;

        // Receptive field near cursor
        if (mouse.active) {
          const mdx = mouse.x - a.x;
          const mdy = mouse.y - a.y;
          const md = Math.hypot(mdx, mdy);
          if (md < 165 && md > 1) {
            a.x += (mdx / md) * 0.28;
            a.y += (mdy / md) * 0.28;
            a.charge = Math.max(a.charge, (1 - md / 165) * 0.92);
            ctx.beginPath();
            ctx.strokeStyle = `rgba(${pal.edge}, ${(0.28 * (1 - md / 165)).toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.stroke();
          }
        }

        // Synaptic connections
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < connectDist) {
            const proximity = 1 - dist / connectDist;
            const excitation = Math.max(a.charge, b.charge);
            const alpha = proximity * (0.14 + excitation * 0.22);
            ctx.beginPath();
            ctx.strokeStyle = `rgba(${pal.edge}, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 0.75 + excitation * 0.65;
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // Draw glowing axon pulses
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i];
        const a = nodes[p.from];
        const b = nodes[p.to];
        if (!a || !b) { pulses.splice(i, 1); continue; }
        p.t += p.speed * (speedScale + fxState.energyBoost * 0.35);
        if (p.t >= 1) {
          b.charge = 1;
          // 28% chance of secondary relay hop
          if (Math.random() < 0.28 && pulses.length < 36) {
            for (let k = 0; k < nodes.length; k++) {
              if (k === p.to || k === p.from) continue;
              if (Math.hypot(b.x - nodes[k].x, b.y - nodes[k].y) < connectDist) {
                spawnPulse(p.to, k, 0.95);
                break;
              }
            }
          }
          pulses.splice(i, 1);
          continue;
        }

        const x = a.x + (b.x - a.x) * p.t;
        const y = a.y + (b.y - a.y) * p.t;
        const tailT = Math.max(0, p.t - 0.22);
        const tx = a.x + (b.x - a.x) * tailT;
        const ty = a.y + (b.y - a.y) * tailT;

        const grad = ctx.createLinearGradient(tx, ty, x, y);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(1, pal.pulse);
        ctx.beginPath();
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.1;
        ctx.moveTo(tx, ty);
        ctx.lineTo(x, y);
        ctx.stroke();

        ctx.save();
        ctx.shadowColor = pal.pulseGlow;
        ctx.shadowBlur = 10;
        ctx.fillStyle = pal.pulse;
        ctx.beginPath();
        ctx.arc(x, y, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw neurons with breathing + excited halos
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const breathe = 0.5 + 0.5 * Math.sin(frame * 0.025 + n.phase);
        const rgb = n.alt ? pal.nodeAlt : pal.node;
        const alpha = 0.38 + breathe * 0.22 + n.charge * 0.4;
        const radius = n.r + n.charge * 1.4;

        if (n.charge > 0.25) {
          ctx.beginPath();
          ctx.fillStyle = `rgba(${rgb}, ${(n.charge * 0.22).toFixed(3)})`;
          ctx.arc(n.x, n.y, radius * 3.1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.fillStyle = `rgba(${rgb}, ${Math.min(1, alpha).toFixed(3)})`;
        ctx.arc(n.x, n.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      requestAnimationFrame(draw);
    }

    draw();
  }

  // =========================================================================
  // 2. Live Electromagnetic Signal Wave / Oscilloscope Ribbon (电波)
  // =========================================================================
  function initSignalWave(containerId, options) {
    const host = document.getElementById(containerId);
    if (!host) return;
    const opts = Object.assign({ variant: 'academic', defaultLang: 'en' }, options || {});

    const canvas = host.querySelector('canvas');
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    const freqEl = host.querySelector('[data-wave-freq]');
    const modeBtns = host.querySelectorAll('[data-wave-mode]');
    const fireBtn = host.querySelector('[data-wave-fire]');

    let w = 0, h = 0, dpr = 1;
    let time = 0;
    let pointerX = 0.5; // normalized 0..1
    let pointerActive = false;
    let scrollEnergy = 0;
    let lastScrollY = window.scrollY;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(200, rect.width);
      h = Math.max(64, rect.height);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('scroll', () => {
      const dy = Math.abs(window.scrollY - lastScrollY);
      lastScrollY = window.scrollY;
      scrollEnergy = Math.min(1.4, scrollEnergy + dy * 0.008);
    }, { passive: true });

    canvas.addEventListener('mousemove', e => {
      const r = canvas.getBoundingClientRect();
      pointerX = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      pointerActive = true;
    }, { passive: true });
    canvas.addEventListener('mouseleave', () => { pointerActive = false; });
    canvas.addEventListener('click', e => {
      triggerGlobalPulse(e.clientX, e.clientY);
    });

    modeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        fxState.mode = btn.getAttribute('data-wave-mode') || 'pulse';
        modeBtns.forEach(b => b.classList.toggle('active', b === btn));
        triggerGlobalPulse();
      });
    });

    if (fireBtn) {
      fireBtn.addEventListener('click', e => {
        const r = fireBtn.getBoundingClientRect();
        triggerGlobalPulse(r.left + r.width / 2, r.top + r.height / 2);
      });
    }

    resize();

    function waveColors() {
      const dark = isDarkTheme();
      if (opts.variant === 'life') {
        return dark
          ? ['rgba(251, 146, 60, 0.92)', 'rgba(244, 114, 182, 0.78)', 'rgba(253, 224, 71, 0.55)', 'rgba(192, 132, 252, 0.42)']
          : ['rgba(234, 88, 12, 0.85)', 'rgba(219, 39, 119, 0.72)', 'rgba(245, 158, 11, 0.58)', 'rgba(139, 92, 246, 0.42)'];
      }
      return dark
        ? ['rgba(56, 189, 248, 0.95)', 'rgba(129, 140, 248, 0.82)', 'rgba(192, 132, 252, 0.65)', 'rgba(52, 211, 153, 0.48)']
        : ['rgba(79, 70, 229, 0.85)', 'rgba(14, 165, 233, 0.78)', 'rgba(139, 92, 246, 0.58)', 'rgba(16, 185, 129, 0.46)'];
    }

    const layers = [
      { freq: 0.015, amp: 16, speed: 0.042, phase: 0, width: 2.1 },
      { freq: 0.023, amp: 11, speed: -0.031, phase: 1.4, width: 1.5 },
      { freq: 0.035, amp: 7.5, speed: 0.056, phase: 2.7, width: 1.15 },
      { freq: 0.010, amp: 19, speed: 0.022, phase: 4.1, width: 0.9 }
    ];

    function renderWave(staticOnly) {
      ctx.clearRect(0, 0, w, h);
      const colors = waveColors();
      const midY = h * 0.52;
      scrollEnergy *= 0.94;
      const modeMult = fxState.mode === 'calm' ? 0.55 : (fxState.mode === 'orbit' ? 1.25 : 1.0);
      const energy = modeMult + scrollEnergy * 0.55 + fxState.energyBoost * 0.45;
      if (!staticOnly) time += 0.95 * modeMult;

      // Subtle calibration centerline & vertical frequency ticks
      const tickColor = isDarkTheme() ? 'rgba(148, 163, 184, 0.16)' : 'rgba(100, 116, 139, 0.16)';
      ctx.strokeStyle = tickColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(w, midY);
      ctx.stroke();

      const tickStep = 36;
      for (let x = 18; x < w; x += tickStep) {
        const major = (x % (tickStep * 4)) < tickStep;
        ctx.beginPath();
        ctx.moveTo(x, midY - (major ? 6 : 3));
        ctx.lineTo(x, midY + (major ? 6 : 3));
        ctx.stroke();
      }

      // Draw harmonic waves
      layers.forEach((L, idx) => {
        ctx.beginPath();
        ctx.strokeStyle = colors[idx];
        ctx.lineWidth = L.width;
        if (idx === 0) {
          ctx.shadowColor = colors[0];
          ctx.shadowBlur = 10;
        } else {
          ctx.shadowBlur = 0;
        }

        const step = 4;
        for (let x = 0; x <= w; x += step) {
          const nx = x / w;
          // Hanning-style edge taper so waves breathe gracefully out of the edges
          const envelope = Math.sin(nx * Math.PI);
          // Cursor magnetic field boost
          let field = 1;
          if (pointerActive) {
            const dist = Math.abs(nx - pointerX);
            field += Math.exp(-dist * dist * 34) * 0.95;
          }
          const carrier = Math.sin(x * L.freq * (fxState.mode === 'orbit' ? 1.35 : 1) + time * L.speed + L.phase);
          const harmonic = Math.cos(x * L.freq * 0.48 - time * L.speed * 0.6 + idx);
          const y = midY + (carrier * 0.72 + harmonic * 0.28) * L.amp * envelope * Math.min(1.9, energy) * field;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
      ctx.shadowBlur = 0;

      // Glowing signal carrier dot riding wave 0
      const dotNx = ((time * 0.0045) % 1);
      const dx = dotNx * w;
      const env = Math.sin(dotNx * Math.PI);
      const L0 = layers[0];
      const dy = midY + (Math.sin(dx * L0.freq + time * L0.speed) * 0.72 + Math.cos(dx * L0.freq * 0.48 - time * L0.speed * 0.6) * 0.28) * L0.amp * env * Math.min(1.9, energy);
      ctx.save();
      ctx.shadowColor = colors[0];
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(dx, dy, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (freqEl && Math.floor(time) % 12 === 0) {
        const hz = (1.8 + energy * 0.75 + (pointerActive ? 0.6 : 0)).toFixed(2);
        freqEl.textContent = hz + ' Hz';
      }

      if (!staticOnly) requestAnimationFrame(() => renderWave(false));
    }

    renderWave(prefersReduced());
  }

  // =========================================================================
  // 3. Neural Streaming Typewriter + Subtle Glyph Decode (打字机 + 解码)
  // =========================================================================
  function initStreamingTypewriter(config) {
    const el = document.getElementById(config.textId);
    if (!el) return;
    const counterEl = config.counterId ? document.getElementById(config.counterId) : null;
    const triggerEl = config.triggerId ? document.getElementById(config.triggerId) : null;
    const GLYPHS = '01アイウエオカキクケコ∑∆λΩ░▒▓';

    let pIdx = 0;
    let cIdx = 0;
    let deleting = false;
    let timer = null;
    let decodeFrame = 0;

    function phrases() {
      const lang = getLang(config.defaultLang || 'en');
      return (config.phrases && config.phrases[lang]) || (config.phrases && config.phrases.en) || [];
    }

    function updateCounter() {
      if (!counterEl) return;
      const list = phrases();
      counterEl.textContent = String((pIdx % list.length) + 1).padStart(2, '0') + '/' + String(list.length).padStart(2, '0');
    }

    function setInstant(idx) {
      const list = phrases();
      if (!list.length) return;
      pIdx = idx % list.length;
      cIdx = list[pIdx].length;
      el.textContent = list[pIdx];
      deleting = true;
      updateCounter();
    }

    function schedule(delay) {
      if (timer) clearTimeout(timer);
      timer = setTimeout(tick, delay);
    }

    function tick() {
      const list = phrases();
      if (!list.length) return;
      const current = list[pIdx % list.length];
      updateCounter();

      if (deleting) {
        cIdx = Math.max(0, cIdx - 2);
        el.textContent = current.slice(0, cIdx);
        if (cIdx <= 0) {
          deleting = false;
          pIdx = (pIdx + 1) % list.length;
          decodeFrame = 0;
          updateCounter();
          schedule(260);
          return;
        }
        schedule(22);
      } else {
        cIdx++;
        // Show 1 subtle scrambled decode glyph at the streaming tip (LLM token feel)
        if (cIdx < current.length) {
          decodeFrame++;
          const glitch = GLYPHS[(decodeFrame + cIdx) % GLYPHS.length];
          el.textContent = current.slice(0, cIdx) + glitch;
          schedule(36);
        } else {
          el.textContent = current;
          deleting = true;
          schedule(2400);
        }
      }
    }

    setInstant(0);

    if (triggerEl) {
      triggerEl.addEventListener('click', () => {
        const list = phrases();
        if (!list.length) return;
        pIdx = (pIdx + 1) % list.length;
        cIdx = 0;
        deleting = false;
        triggerGlobalPulse();
        if (prefersReduced()) {
          setInstant(pIdx);
        } else {
          schedule(60);
        }
      });
    }

    window.addEventListener('yaya-lang-change', () => {
      setInstant(0);
      if (!prefersReduced()) schedule(1600);
    });

    if (!prefersReduced()) {
      schedule(1900);
    }
  }

  // Subtle hover cipher-decode micro-interaction on elements with [data-scramble]
  function initScrambleMicroFX() {
    if (prefersReduced()) return;
    const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/·';
    document.querySelectorAll('[data-scramble]').forEach(el => {
      let running = false;
      el.addEventListener('mouseenter', () => {
        if (running) return;
        const original = el.textContent;
        if (!original || original.length > 36) return;
        running = true;
        let step = 0;
        const id = setInterval(() => {
          step += 1.5;
          el.textContent = original
            .split('')
            .map((ch, idx) => {
              if (ch === ' ' || idx < step) return ch;
              return CHARS[Math.floor(Math.random() * CHARS.length)];
            })
            .join('');
          if (step >= original.length) {
            clearInterval(id);
            el.textContent = original;
            running = false;
          }
        }, 22);
      });
    });
  }

  window.ArtTechFX = {
    initSynapticNetwork,
    initSignalWave,
    initStreamingTypewriter,
    initScrambleMicroFX,
    triggerGlobalPulse
  };

  document.addEventListener('DOMContentLoaded', initScrambleMicroFX);
})();
