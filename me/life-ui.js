// life-ui.js — Theme sync, ambient spotlight, filter pills & specular sheen for /me/

(function() {
  // Sync Dark/Light theme using the exact same localStorage key as the Academic homepage
  function syncThemeIcon() {
    var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    var icon = document.getElementById('theme-icon');
    if (icon) {
      icon.textContent = isDark ? '☀️' : '🌙';
    }
  }

  function toggleTheme(evt) {
    var apply = function() {
      var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      if (isDark) {
        document.documentElement.removeAttribute('data-theme');
        localStorage.setItem('yaya-theme', 'light');
      } else {
        document.documentElement.setAttribute('data-theme', 'dark');
        localStorage.setItem('yaya-theme', 'dark');
      }
      syncThemeIcon();
    };
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (typeof document.startViewTransition === 'function' && !reduced) {
      var x = (evt && typeof evt.clientX === 'number' && evt.clientX > 0) ? evt.clientX : window.innerWidth - 48;
      var y = (evt && typeof evt.clientY === 'number' && evt.clientY > 0) ? evt.clientY : 36;
      var endR = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      var t = document.startViewTransition(apply);
      t.ready.then(function() {
        document.documentElement.animate(
          { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + endR.toFixed(1) + 'px at ' + x + 'px ' + y + 'px)'] },
          { duration: 540, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' }
        );
      }).catch(function() {});
    } else {
      apply();
    }
  }

  window.syncThemeIcon = syncThemeIcon;
  window.toggleTheme = toggleTheme;

  // Ambient cursor spotlight
  document.addEventListener('mousemove', function(e) {
    document.documentElement.style.setProperty('--mouse-x', e.clientX + 'px');
    document.documentElement.style.setProperty('--mouse-y', e.clientY + 'px');
  }, { passive: true });

  // Fixed scroll progress bar
  window.addEventListener('scroll', function() {
    var bar = document.getElementById('scroll-progress');
    if (!bar) return;
    var docH = document.documentElement.scrollHeight - window.innerHeight;
    var pct = docH > 0 ? Math.min(100, Math.max(0, (window.scrollY / docH) * 100)) : 0;
    bar.style.width = pct + '%';
  }, { passive: true });

  document.addEventListener('DOMContentLoaded', function() {
    syncThemeIcon();

    // Subtle specular sheen + light tilt on glass Bento cards
    var fine = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (fine) {
      document.querySelectorAll('.bento-card, .life-card, .life-hero-card').forEach(function(card) {
        card.addEventListener('mousemove', function(e) {
          var rect = card.getBoundingClientRect();
          card.style.setProperty('--mx', (e.clientX - rect.left) + 'px');
          card.style.setProperty('--my', (e.clientY - rect.top) + 'px');
          if (!reduced && card.classList.contains('tilt-enabled')) {
            var rx = ((e.clientY - rect.top) / rect.height - 0.5) * -3.5;
            var ry = ((e.clientX - rect.left) / rect.width - 0.5) * 3.5;
            card.style.transform = 'perspective(900px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) translateY(-3px)';
          }
        });
        card.addEventListener('mouseleave', function() {
          card.style.transform = '';
        });
      });
    }

    // Client-side filter chips on Sports / Exploring pages
    var filterBar = document.querySelector('.life-filter-bar');
    if (filterBar) {
      filterBar.addEventListener('click', function(e) {
        var btn = e.target.closest('button[data-life-filter]');
        if (!btn) return;
        var val = btn.getAttribute('data-life-filter');
        filterBar.querySelectorAll('button[data-life-filter]').forEach(function(b) {
          b.classList.toggle('active', b === btn);
        });
        document.querySelectorAll('.bento-filter-item').forEach(function(item) {
          var tags = (item.getAttribute('data-tags') || '').split(/\s+/);
          var show = val === 'all' || tags.indexOf(val) !== -1;
          item.classList.toggle('is-hidden', !show);
        });
      });
    }
  });
})();
