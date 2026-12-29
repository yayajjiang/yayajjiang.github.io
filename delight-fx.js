// delight-fx.js — Playful, Warm, Zero-Dependency Micro-Interactions
// 1. Pentatonic Wind-Chime Web Audio Synth (muted by default)
// 2. Circular View-Transition Theme Reveal
// 3. Duck Logo 3-Click Secret Easter Egg
// 4. Living Beijing Time-of-Day Greeting
// 5. Spring-Physics High-Five / Sparkle Burst Button
(function() {
  const prefersReduced = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const getLang = () =>
    window.SiteI18n ? window.SiteI18n.getLang('en') : 'en';

  // -------------------------------------------------------------------------
  // 1. Pentatonic Wind-Chime Synth (Pure Web Audio API, muted by default)
  // -------------------------------------------------------------------------
  let audioCtx = null;
  let soundEnabled = false;
  // Warm C-major pentatonic frequencies (Hz) across layers
  const LAYER_NOTES = [
    [523.25, 587.33, 659.25, 783.99], // Layer 0: C5, D5, E5, G5
    [659.25, 783.99, 880.00, 1046.50], // Layer 1: E5, G5, A5, C6
    [783.99, 880.00, 1046.50],         // Layer 2: G5, A5, C6
    [1046.50, 1318.51]                 // Layer 3 (Love & Peace): C6 + E6 warm chord
  ];

  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, delay, duration, gainPeak) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    harm.type = 'triangle';
    harm.frequency.setValueAtTime(freq * 2, now);

    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.08, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak || 0.065, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (duration || 1.1));

    osc.connect(gain);
    harm.connect(harmGain);
    harmGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    harm.start(now);
    osc.stop(now + (duration || 1.15));
    harm.stop(now + (duration || 1.15));
  }

  function playChime(layerIdx, nodeIdx) {
    if (!soundEnabled) return;
    const bank = LAYER_NOTES[Math.min(LAYER_NOTES.length - 1, Math.max(0, layerIdx || 0))];
    if (layerIdx === 3) {
      // Soft two-note bloom for Love & Peace
      playTone(bank[0], 0, 1.35, 0.055);
      playTone(bank[1], 0.09, 1.45, 0.04);
    } else {
      const freq = bank[(nodeIdx || 0) % bank.length];
      playTone(freq, 0, 0.95, 0.055);
    }
  }

  function playSoftClick() {
    if (!soundEnabled) return;
    playTone(880, 0, 0.14, 0.032);
  }

  function toggleSound() {
    soundEnabled = !soundEnabled;
    const btn = document.getElementById('sound-toggle');
    if (btn) {
      btn.textContent = soundEnabled ? '🔊' : '🔇';
      btn.classList.toggle('sound-on', soundEnabled);
      btn.setAttribute('aria-pressed', String(soundEnabled));
    }
    if (soundEnabled) {
      ensureAudio();
      playTone(523.25, 0, 0.45, 0.045);
      playTone(659.25, 0.09, 0.55, 0.045);
      playTone(783.99, 0.18, 0.75, 0.045);
    }
  }

  // -------------------------------------------------------------------------
  // 2. Circular View-Transition Theme Reveal
  // -------------------------------------------------------------------------
  function toggleThemeWithRipple(evt, applyThemeFn) {
    const canVT = typeof document.startViewTransition === 'function' && !prefersReduced();
    if (!canVT) {
      applyThemeFn();
      playSoftClick();
      return;
    }

    const x = evt && typeof evt.clientX === 'number' && evt.clientX > 0 ? evt.clientX : window.innerWidth - 48;
    const y = evt && typeof evt.clientY === 'number' && evt.clientY > 0 ? evt.clientY : 36;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = document.startViewTransition(() => {
      applyThemeFn();
    });

    transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius.toFixed(1)}px at ${x}px ${y}px)`
          ]
        },
        {
          duration: 560,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)'
        }
      );
    }).catch(() => {});
    playSoftClick();
  }

  // -------------------------------------------------------------------------
  // 3. Duck Logo 3-Click Secret Easter Egg
  // -------------------------------------------------------------------------
  const DUCK_QUOTES = {
    en: [
      'Take a deep breath — you\'re doing great 🐣',
      'May your day be gentle, curious & bright ✨',
      'Love & peace from Beijing 🏮🤍',
      'You found the secret duck! Have a lovely day 🌟'
    ],
    zh: [
      '深呼吸一下，你已经做得很棒啦 🐣',
      '愿今天对你温柔以待，保持好奇 ✨',
      '来自北京的一份爱与和平 🏮🤍',
      '被你发现隐藏小鸭子彩蛋啦，祝天天开心 🌟'
    ]
  };

  function spawnFloatingIcons(emojis, count) {
    if (prefersReduced()) return;
    for (let i = 0; i < count; i++) {
      const span = document.createElement('span');
      span.className = 'delight-float-item';
      span.textContent = emojis[i % emojis.length];
      span.style.left = (12 + Math.random() * 76) + 'vw';
      span.style.animationDuration = (2.6 + Math.random() * 1.8).toFixed(2) + 's';
      span.style.animationDelay = (i * 0.08).toFixed(2) + 's';
      span.style.fontSize = (1.1 + Math.random() * 0.7).toFixed(2) + 'rem';
      document.body.appendChild(span);
      setTimeout(() => span.remove(), 5000);
    }
  }

  function initDuckEasterEgg() {
    const logo = document.querySelector('.brand-duck-logo');
    if (!logo) return;
    let clicks = 0;
    let resetTimer = null;
    let bubbleEl = null;
    let hideTimer = null;

    logo.addEventListener('click', e => {
      clicks++;
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => { clicks = 0; }, 1600);
      if (clicks >= 3) {
        e.preventDefault();
        e.stopPropagation();
        clicks = 0;
        const lang = getLang();
        const list = DUCK_QUOTES[lang] || DUCK_QUOTES.en;
        const msg = list[Math.floor(Math.random() * list.length)];

        if (!bubbleEl) {
          bubbleEl = document.createElement('div');
          bubbleEl.className = 'duck-secret-bubble';
          document.body.appendChild(bubbleEl);
        }
        const rect = logo.getBoundingClientRect();
        bubbleEl.textContent = msg;
        bubbleEl.style.left = Math.max(12, Math.min(window.innerWidth - 280, rect.left)) + 'px';
        bubbleEl.style.top = (rect.bottom + 10) + 'px';
        bubbleEl.classList.add('show');
        clearTimeout(hideTimer);
        hideTimer = setTimeout(() => bubbleEl.classList.remove('show'), 3600);

        spawnFloatingIcons(['🐣', '✨', '🤍', '🌸', '🕊️'], 12);
        playChime(3, 0);
      }
    });
  }

  // -------------------------------------------------------------------------
  // 4. Living Beijing Time-of-Day Greeting
  // -------------------------------------------------------------------------
  function updateBeijingTimeGreeting() {
    const clockEl = document.getElementById('beijing-clock');
    const greetEl = document.getElementById('beijing-greeting');
    if (!clockEl && !greetEl) return;
    try {
      const now = new Date();
      const timeStr = now.toLocaleTimeString('en-GB', {
        timeZone: 'Asia/Shanghai',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      });
      if (clockEl) clockEl.textContent = timeStr + ' CST';
      if (greetEl) {
        const hour = parseInt(timeStr.split(':')[0], 10);
        const isZh = getLang() === 'zh';
        let text = '';
        if (hour >= 5 && hour < 12) {
          text = isZh ? '早安 ☀️' : 'Morning light ☀️';
        } else if (hour >= 12 && hour < 18) {
          text = isZh ? '午后好 ☕' : 'Afternoon ☕';
        } else if (hour >= 18 && hour < 22) {
          text = isZh ? '傍晚微风 🌆' : 'Evening glow 🌆';
        } else {
          text = isZh ? '夜深记得早点休息 🌙' : 'Late-night stars — rest well 🌙';
        }
        greetEl.textContent = text;
      }
    } catch (_) {}
  }

  // -------------------------------------------------------------------------
  // 5. Spring-Physics High-Five / Sparkle Burst
  // -------------------------------------------------------------------------
  function burstSparkles(originEl) {
    if (prefersReduced() || !originEl) return;
    const rect = originEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const colors = ['#6366f1', '#38bdf8', '#c084fc', '#f472b6', '#fbbf24'];

    for (let i = 0; i < 14; i++) {
      const dot = document.createElement('span');
      dot.className = 'sparkle-particle';
      const angle = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.35;
      const dist = 34 + Math.random() * 44;
      dot.style.left = cx + 'px';
      dot.style.top = cy + 'px';
      dot.style.background = colors[i % colors.length];
      dot.style.setProperty('--dx', (Math.cos(angle) * dist).toFixed(1) + 'px');
      dot.style.setProperty('--dy', (Math.sin(angle) * dist - 14).toFixed(1) + 'px');
      document.body.appendChild(dot);
      setTimeout(() => dot.remove(), 750);
    }
  }

  function initHighFive() {
    const btn = document.getElementById('highfive-btn');
    const countEl = document.getElementById('highfive-count');
    const whisperEl = document.getElementById('highfive-whisper');
    if (!btn || !countEl) return;

    let count = parseInt(localStorage.getItem('yaya-highfives') || '0', 10) || 0;
    countEl.textContent = count > 0 ? String(count) : '';

    function renderWhisper(c) {
      if (!whisperEl) return;
      const isZh = getLang() === 'zh';
      if (c === 1) whisperEl.textContent = isZh ? '收到你的击掌啦 ✨' : 'High-five received ✨';
      else if (c === 3) whisperEl.textContent = isZh ? '把这份爱与和平回传给你 🤍' : 'Sending love & peace back to you 🤍';
      else if (c === 5) whisperEl.textContent = isZh ? '点亮了 5 束光，谢谢你的温柔 🌟' : '5× warmth — you made this corner brighter 🌟';
      else if (c >= 10) whisperEl.textContent = isZh ? '能量满格！愿你今天超级顺利 🐣✨' : 'Full warmth! Wishing you a wonderful day 🐣✨';
      else whisperEl.textContent = isZh ? '谢谢你的鼓励 ✨' : 'Thank you for the warmth ✨';
    }

    btn.addEventListener('click', () => {
      count++;
      try { localStorage.setItem('yaya-highfives', String(count)); } catch (_) {}
      countEl.textContent = String(count);
      btn.classList.remove('is-popping');
      void btn.offsetWidth;
      btn.classList.add('is-popping');
      burstSparkles(btn);
      playChime(count % 4, count);
      renderWhisper(count);
    });
  }

  window.DelightFX = {
    playChime,
    playSoftClick,
    toggleSound,
    toggleThemeWithRipple,
    isSoundOn: () => soundEnabled
  };

  document.addEventListener('DOMContentLoaded', () => {
    initDuckEasterEgg();
    initHighFive();
    updateBeijingTimeGreeting();
    setInterval(updateBeijingTimeGreeting, 30000);
    window.addEventListener('yaya-lang-change', updateBeijingTimeGreeting);
  });
})();
