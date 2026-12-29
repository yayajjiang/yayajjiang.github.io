// people-network.js — Universal Human-Centered Neural Network Animation ("Love & Peace")
// A general neural network expressing that technology should value human needs, feelings, love & peace.
(function() {
  const prefersReduced = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isDark = () =>
    document.documentElement.getAttribute('data-theme') === 'dark';
  const getLang = () =>
    window.SiteI18n ? window.SiteI18n.getLang('en') : 'en';

  // 4-Layer Neural Network: Human Needs -> Understanding -> Shared Warmth -> Love & Peace
  const LAYERS = [
    {
      x: 0.12,
      nodes: [
        { id: 'empathy',   label: 'Empathy',   label_zh: '共情', note: 'Every meaningful system begins with feeling what another person feels.', note_zh: '一切有意义的技术，都始于看见并理解另一个人的感受。' },
        { id: 'curiosity', label: 'Curiosity', label_zh: '好奇', note: 'Wonder keeps both science and humanity gentle and alive.', note_zh: '好奇心让我们在探索未知时，依然保持温柔与鲜活。' },
        { id: 'belonging', label: 'Belonging', label_zh: '归属', note: 'No one is an isolated node; we thrive when we feel seen and welcomed.', note_zh: '没有人是一座孤岛，被看见与被接纳是人的基本需求。' },
        { id: 'dignity',   label: 'Dignity',   label_zh: '尊严', note: 'Good technology respects human agency, pace, and vulnerability.', note_zh: '好的技术尊重人的主体性、节奏与脆弱。' }
      ]
    },
    {
      x: 0.39,
      nodes: [
        { id: 'listening', label: 'Listening', label_zh: '倾听', note: 'Before optimizing or answering, pause and truly listen.', note_zh: '在给出答案之前，先安静地听见真实的诉求。' },
        { id: 'trust',     label: 'Trust',     label_zh: '信任', note: 'Trust is built slowly through honesty, transparency, and care.', note_zh: '信任来自坦诚、透明与日复一日的真诚相待。' },
        { id: 'kindness',  label: 'Kindness',  label_zh: '善意', note: 'Small acts of kindness propagate further than any algorithm.', note_zh: '微小的善意，比任何算法都能传播得更远。' },
        { id: 'resonance', label: 'Resonance', label_zh: '共鸣', note: 'When two minds meet with sincerity, quiet sparks become light.', note_zh: '当两颗心真诚相遇，微小的火花便会汇聚成光。' }
      ]
    },
    {
      x: 0.66,
      nodes: [
        { id: 'warmth',    label: 'Warmth',    label_zh: '温度', note: 'Intelligence without warmth is cold; craft is how we bring heart into code.', note_zh: '没有温度的智能是冰冷的，审美与用心赋予技术温度。' },
        { id: 'harmony',   label: 'Harmony',   label_zh: '共生', note: 'Humanity and technology are at their best in quiet, respectful harmony.', note_zh: '人与技术最美的状态，是彼此尊重、和谐共生。' },
        { id: 'hope',      label: 'Hope',      label_zh: '希望', note: 'We build for a gentler, more open, and more compassionate tomorrow.', note_zh: '我们创造工具，是为了走向一个更温柔、更包容的明天。' }
      ]
    },
    {
      x: 0.89,
      nodes: [
        { id: 'lovepeace', label: 'Love & Peace', label_zh: '爱与和平', isOutput: true, note: 'Above all models and metrics: value human needs, feelings, love, and peace.', note_zh: '在所有模型与指标之上：珍视人的需求与感受，愿世界充满爱与和平。' }
      ]
    }
  ];

  function layerColor(layerIdx, dark) {
    if (layerIdx === 0) return dark ? '#38bdf8' : '#0ea5e9'; // sky cyan (needs)
    if (layerIdx === 1) return dark ? '#818cf8' : '#4f46e5'; // indigo (understanding)
    if (layerIdx === 2) return dark ? '#c084fc' : '#8b5cf6'; // soft violet (warmth)
    return dark ? '#f472b6' : '#ec4899';                     // warm rose (love & peace)
  }

  function initPeopleNetwork(containerId) {
    const host = document.getElementById(containerId);
    if (!host) return;

    const canvas = host.querySelector('.people-net-canvas');
    const detailEl = host.querySelector('.people-net-detail');
    const pulseBtn = host.querySelector('[data-love-pulse]');
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');

    let w = 0, h = 0, dpr = 1;
    let hoveredId = null;
    let selectedId = 'lovepeace';
    let time = 0;

    // Flatten nodes & build full layered synaptic connections
    const nodes = [];
    const nodeMap = {};
    const edges = [];

    LAYERS.forEach((layer, lIdx) => {
      const count = layer.nodes.length;
      layer.nodes.forEach((n, idx) => {
        const ry = count === 1 ? 0.5 : (0.18 + (idx / (count - 1)) * 0.64);
        const obj = Object.assign({}, n, {
          layerIdx: lIdx,
          rx: layer.x,
          ry,
          r: n.isOutput ? 14 : 8.5,
          x: 0, y: 0,
          phase: lIdx * 1.4 + idx * 0.9,
          charge: n.isOutput ? 0.8 : 0.25
        });
        nodes.push(obj);
        nodeMap[obj.id] = obj;
      });
    });

    for (let l = 0; l < LAYERS.length - 1; l++) {
      LAYERS[l].nodes.forEach(a => {
        LAYERS[l + 1].nodes.forEach(b => {
          edges.push({ from: a.id, to: b.id, layerIdx: l });
        });
      });
    }

    const pulses = [];
    const ripples = [];

    function spawnPulse(fromId, toId, speed) {
      if (pulses.length > 24) return;
      pulses.push({
        from: fromId,
        to: toId,
        t: 0,
        speed: speed || (0.0042 + Math.random() * 0.0032)
      });
    }

    // Forward propagation wave from a node (or all input nodes) toward Love & Peace
    function fireForwardWave(startId) {
      const starts = startId ? [startId] : LAYERS[0].nodes.map(n => n.id);
      starts.forEach(id => {
        const n = nodeMap[id];
        if (!n) return;
        n.charge = 1;
        ripples.push({ x: n.x, y: n.y, r: n.r + 2, maxR: 85, alpha: 0.65, color: layerColor(n.layerIdx, isDark()) });
        if (n.layerIdx === LAYERS.length - 1) {
          // From Love & Peace, gently radiate warmth back across layer 2
          edges.filter(e => e.to === id).forEach(e => spawnPulse(id, e.from, 0.0068));
        } else {
          edges.filter(e => e.from === id).forEach(e => spawnPulse(e.from, e.to, 0.0062));
        }
      });
    }

    function updateDetail(id) {
      if (!detailEl) return;
      const n = nodeMap[id] || nodeMap.lovepeace;
      const isZh = getLang() === 'zh';
      const name = isZh ? (n.label_zh || n.label) : n.label;
      const note = isZh ? (n.note_zh || n.note) : n.note;
      const col = layerColor(n.layerIdx, isDark());
      detailEl.innerHTML =
        `<span class="people-detail-dot" style="background:${col}"></span>` +
        `<strong class="people-detail-name">${name}</strong>` +
        `<span class="people-detail-sep">·</span>` +
        `<span class="people-detail-role">${note}</span>`;
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(280, rect.width);
      h = Math.max(230, rect.height);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      nodes.forEach(n => {
        n.x = n.rx * w;
        n.y = n.ry * h;
      });
    }

    function findNodeAt(mx, my) {
      for (let i = nodes.length - 1; i >= 0; i--) {
        const n = nodes[i];
        if (Math.hypot(mx - n.x, my - n.y) <= n.r + 14) return n.id;
      }
      return null;
    }

    canvas.addEventListener('mousemove', e => {
      const r = canvas.getBoundingClientRect();
      const hit = findNodeAt(e.clientX - r.left, e.clientY - r.top);
      canvas.style.cursor = hit ? 'pointer' : 'default';
      if (hit !== hoveredId) {
        hoveredId = hit;
        if (hit) {
          nodeMap[hit].charge = 1;
          updateDetail(hit);
        } else {
          updateDetail(selectedId);
        }
      }
    });

    canvas.addEventListener('mouseleave', () => {
      hoveredId = null;
      canvas.style.cursor = 'default';
      updateDetail(selectedId);
    });

    canvas.addEventListener('click', e => {
      const r = canvas.getBoundingClientRect();
      const hit = findNodeAt(e.clientX - r.left, e.clientY - r.top);
      if (hit) {
        selectedId = hit;
        updateDetail(hit);
        fireForwardWave(hit);
        if (window.DelightFX) {
          const n = nodeMap[hit];
          DelightFX.playChime(n.layerIdx, LAYERS[n.layerIdx].nodes.findIndex(x => x.id === hit));
        }
      } else {
        fireForwardWave(null);
        if (window.DelightFX) DelightFX.playChime(0, 0);
      }
    });

    if (pulseBtn) {
      pulseBtn.addEventListener('click', () => {
        fireForwardWave(null);
        if (window.DelightFX) {
          DelightFX.playChime(0, 0);
          setTimeout(() => DelightFX.playChime(1, 1), 200);
          setTimeout(() => DelightFX.playChime(3, 0), 420);
        }
      });
    }

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('yaya-lang-change', () => updateDetail(hoveredId || selectedId));

    resize();
    updateDetail(selectedId);

    function draw(staticOnly) {
      ctx.clearRect(0, 0, w, h);
      const dark = isDark();
      const isZh = getLang() === 'zh';
      if (!staticOnly) time += 0.016;

      // Gentle breathing vertical float (slow, calm, meditative)
      nodes.forEach(n => {
        const floatY = staticOnly ? 0 : Math.sin(time * 0.45 + n.phase) * (n.isOutput ? 2.5 : 4);
        n.x = n.rx * w;
        n.y = n.ry * h + floatY;
        n.charge = Math.max(n.isOutput ? 0.5 : 0.16, n.charge * 0.985);
      });

      // Continuous calm forward signal propagation
      if (!staticOnly && Math.random() < 0.022) {
        const startLayer = LAYERS[0].nodes;
        const pickNode = startLayer[Math.floor(Math.random() * startLayer.length)];
        const nextEdges = edges.filter(e => e.from === pickNode.id);
        if (nextEdges.length) {
          const e = nextEdges[Math.floor(Math.random() * nextEdges.length)];
          pickNode.charge = Math.max(pickNode.charge, 0.8);
          spawnPulse(e.from, e.to);
        }
      }

      const focusId = hoveredId;

      // Draw smooth cubic Bezier synaptic edges between layers
      edges.forEach(e => {
        const a = nodeMap[e.from];
        const b = nodeMap[e.to];
        const isAdj = !focusId || e.from === focusId || e.to === focusId;
        const midX = (a.x + b.x) / 2;

        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.bezierCurveTo(midX, a.y, midX, b.y, b.x, b.y);
        if (focusId && isAdj) {
          ctx.strokeStyle = layerColor(e.layerIdx, dark) + (dark ? '88' : '70');
          ctx.lineWidth = 1.6;
        } else if (isAdj) {
          ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(99, 102, 241, 0.15)';
          ctx.lineWidth = 1;
        } else {
          ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.05)' : 'rgba(148, 163, 184, 0.07)';
          ctx.lineWidth = 0.8;
        }
        ctx.stroke();
      });

      // Draw propagating light pulses along Bezier curves (cascading layer -> layer -> Love & Peace)
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i];
        const a = nodeMap[p.from];
        const b = nodeMap[p.to];
        if (!a || !b) { pulses.splice(i, 1); continue; }
        p.t += p.speed;
        if (p.t >= 1) {
          b.charge = 1;
          if (b.isOutput) {
            ripples.push({ x: b.x, y: b.y, r: b.r + 2, maxR: 62, alpha: 0.55, color: layerColor(3, dark) });
            if (window.DelightFX && p.speed > 0.0055) DelightFX.playChime(3, 0);
          } else if (b.layerIdx > a.layerIdx) {
            // Cascade forward to next layer
            const nextList = edges.filter(e => e.from === b.id);
            if (nextList.length) {
              const nextEdge = nextList[Math.floor(Math.random() * nextList.length)];
              spawnPulse(nextEdge.from, nextEdge.to, p.speed * 1.04);
            }
          }
          pulses.splice(i, 1);
          continue;
        }

        const midX = (a.x + b.x) / 2;
        const t = p.t, u = 1 - t;
        const px = u*u*u*a.x + 3*u*u*t*midX + 3*u*t*t*midX + t*t*t*b.x;
        const py = u*u*u*a.y + 3*u*u*t*a.y  + 3*u*t*t*b.y  + t*t*t*b.y;

        const col = layerColor(b.layerIdx, dark);
        ctx.save();
        ctx.shadowColor = col;
        ctx.shadowBlur = 11;
        ctx.fillStyle = dark ? '#ffffff' : col;
        ctx.beginPath();
        ctx.arc(px, py, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw gentle empathy ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += 1.05;
        rp.alpha *= 0.97;
        if (rp.alpha < 0.02 || rp.r > rp.maxR) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = rp.alpha;
        ctx.strokeStyle = rp.color;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw neurons & clean labels
      const compact = w < 560;
      nodes.forEach(n => {
        const col = layerColor(n.layerIdx, dark);
        const isFocus = n.id === hoveredId || n.id === selectedId;
        const radius = n.r * (compact ? 0.82 : 1) + (isFocus ? 1.8 : 0);

        ctx.save();
        // Luminous halo
        const auraR = radius * (2.2 + n.charge * 0.9);
        const grad = ctx.createRadialGradient(n.x, n.y, radius * 0.3, n.x, n.y, auraR);
        grad.addColorStop(0, col + (dark ? '60' : '45'));
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(n.x, n.y, auraR, 0, Math.PI * 2);
        ctx.fill();

        // Neuron body
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(n.x, n.y, radius, 0, Math.PI * 2);
        ctx.fill();

        // Specular highlight
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath();
        ctx.arc(n.x - radius * 0.28, n.y - radius * 0.28, radius * 0.26, 0, Math.PI * 2);
        ctx.fill();

        if (isFocus) {
          ctx.strokeStyle = dark ? '#ffffff' : col;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(n.x, n.y, radius + 4, 0, Math.PI * 2);
          ctx.stroke();
        }

        const label = isZh ? (n.label_zh || n.label) : n.label;
        ctx.font = (n.isOutput ? '700 12px ' : '600 11px ') + '"Plus Jakarta Sans", "Noto Sans SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = dark ? 'rgba(241, 245, 249, 0.92)' : 'rgba(15, 23, 42, 0.86)';
        ctx.fillText(label, n.x, n.y + radius + 15);
        ctx.restore();
      });

      if (!staticOnly) requestAnimationFrame(() => draw(false));
    }

    draw(prefersReduced());
  }

  window.PeopleNetwork = { init: initPeopleNetwork };
})();
