// data-layer.js — Zero-database static JSON + Markdown loader for Yaya's Life Space

(function() {
  const DATA_URL = 'data/posts.json';
  let cachePromise = null;

  function sortByDateDesc(posts) {
    return posts.slice().sort((a, b) => {
      const da = new Date(a.date || 0).getTime();
      const db = new Date(b.date || 0).getTime();
      return db - da;
    });
  }

  async function loadAll() {
    if (!cachePromise) {
      cachePromise = fetch(DATA_URL, { cache: 'no-cache' })
        .then(res => {
          if (!res.ok) throw new Error('Failed to load ' + DATA_URL + ' (' + res.status + ')');
          return res.json();
        })
        .then(list => Array.isArray(list) ? sortByDateDesc(list) : [])
        .catch(err => {
          console.error('Error loading posts.json:', err);
          return [];
        });
    }
    return cachePromise;
  }

  const DataLayer = {
    async loadAll() {
      return loadAll();
    },

    async getPosts(category = 'all') {
      const all = await loadAll();
      if (!category || category === 'all') return all;
      return all.filter(p => p.category === category);
    },

    async getPost(id, lang) {
      const all = await loadAll();
      const found = all.find(p => String(p.id) === String(id));
      if (!found) return null;

      const post = Object.assign({}, found);
      const useEn = lang === 'en';
      const mdPath = useEn && post.markdown_en ? post.markdown_en : post.markdown;
      if (mdPath) {
        try {
          const res = await fetch(mdPath, { cache: 'no-cache' });
          if (res.ok) {
            post.content = await res.text();
          } else {
            console.warn('Failed to fetch markdown:', mdPath, res.status);
          }
        } catch (err) {
          console.warn('Exception fetching markdown:', mdPath, err);
        }
      }
      return post;
    },

    // Lightweight browser-local heart toggle (no backend required)
    getLikes(postId) {
      const pid = String(postId);
      let likedList = [];
      try {
        likedList = JSON.parse(localStorage.getItem('life_liked_posts') || '[]');
      } catch (_) {}
      const liked = likedList.includes(pid);
      return { count: liked ? 1 : 0, likes: liked ? 1 : 0, liked };
    },

    toggleLike(postId) {
      const pid = String(postId);
      let likedList = [];
      try {
        likedList = JSON.parse(localStorage.getItem('life_liked_posts') || '[]');
      } catch (_) {}

      const exists = likedList.includes(pid);
      if (exists) {
        likedList = likedList.filter(id => id !== pid);
      } else {
        likedList.push(pid);
      }
      try {
        localStorage.setItem('life_liked_posts', JSON.stringify(likedList));
      } catch (_) {}
      const liked = !exists;
      return { count: liked ? 1 : 0, likes: liked ? 1 : 0, liked };
    }
  };

  window.DataLayer = DataLayer;
})();
