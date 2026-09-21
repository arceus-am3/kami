document.addEventListener('DOMContentLoaded', function () {
  var video = document.getElementById('myVideo');
  var card = document.getElementById('blurred-box');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  video.muted = true;
  video.play().catch(function () {});
  card.style.display = 'grid';

  (function () {
    var titles = ['@', '@K', '@Ka', '@Kam', '@Kami'];
    var index = 0;
    setInterval(function () {
      document.title = titles[index];
      index = (index + 1) % titles.length;
    }, 1000);
  })();

  if (!reduceMotion) {
    card.addEventListener('mousemove', function (event) {
      var rect = card.getBoundingClientRect();
      var px = (event.clientX - rect.left) / rect.width;
      var py = (event.clientY - rect.top) / rect.height;
      card.style.transform = 'perspective(900px) rotateX(' + ((0.5 - py) * 5) + 'deg) rotateY(' + ((px - 0.5) * 5) + 'deg)';
    });
    card.addEventListener('mouseleave', function () {
      card.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg)';
    });
  }

  (function () {
    var countEl = document.getElementById('view-count');
    if (!countEl) return;
    fetch('https://count.aniketgautam0040.workers.dev/')
      .then(function (response) { return response.json(); })
      .then(function (data) { countEl.textContent = Number(data.count || 0).toLocaleString(); })
      .catch(function () { countEl.textContent = '0'; });
  })();

  (function () {
    var headerTime = document.getElementById('header-time');
    function updateTime() {
      headerTime.textContent = new Intl.DateTimeFormat('en-GB', {
        hour: '2-digit', minute: '2-digit', second: '2-digit'
      }).format(new Date());
    }
    updateTime();
    setInterval(updateTime, 1000);
  })();

  (function () {
    var soundToggle = document.getElementById('sound-toggle');
    function syncMuteButton() {
      var muted = video.muted;
      var label = muted ? 'Activar sonido' : 'Silenciar sonido';
      soundToggle.innerHTML = '<i class="fa-solid fa-' + (muted ? 'volume-xmark' : 'volume-high') + '"></i>';
      soundToggle.title = label;
      soundToggle.setAttribute('aria-label', label);
    }
    soundToggle.addEventListener('click', function () {
      video.muted = !video.muted;
      syncMuteButton();
    });
    video.addEventListener('volumechange', syncMuteButton);
    syncMuteButton();
  })();

  (function () {
    var grid = document.getElementById('edit-grid');
    var pagination = document.querySelector('.pagination');
    var edits = [];
    var currentPage = 1;
    var lastPageSize = 0;
    var client;

    // Until Supabase returns published rows, the edit area intentionally stays empty.
    grid.innerHTML = '';
    pagination.innerHTML = '';

    function pageSize() { return window.innerWidth <= 700 ? 5 : 12; }
    function escapeHtml(value) {
      return String(value || '').replace(/[&<>'"]/g, function (character) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[character];
      });
    }
    function safeUrl(value) {
      try {
        var url = new URL(value);
        return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
      } catch (error) { return ''; }
    }
    function platformLink(url, platform) {
      var href = safeUrl(url);
      if (!href) return '';
      var icon = platform === 'instagram' ? 'instagram' : 'youtube';
      var label = platform === 'instagram' ? 'Watch on Instagram' : 'Watch on YouTube';
      return '<a class="edit-platform" href="' + escapeHtml(href) + '" target="_blank" rel="noreferrer" aria-label="' + label + '"><i class="fa-brands fa-' + icon + '"></i></a>';
    }
    function render() {
      var size = pageSize();
      var totalPages = Math.ceil(edits.length / size);
      if (!totalPages) {
        grid.innerHTML = '';
        pagination.innerHTML = '';
        return;
      }
      if (currentPage > totalPages) currentPage = totalPages;
      var pageEdits = edits.slice((currentPage - 1) * size, currentPage * size);
      grid.innerHTML = pageEdits.map(function (edit) {
        var thumbnail = safeUrl(edit.thumbnail_url);
        var instagram = platformLink(edit.instagram_url, 'instagram');
        var youtube = platformLink(edit.youtube_url, 'youtube');
        var actions = instagram + youtube;
        var rotation = Number(edit.thumbnail_rotation) || 0;
        rotation = Math.max(-360, Math.min(360, rotation));
        var isQuarterTurn = Math.abs(rotation % 180) === 90;
        return '<article class="edit-card" tabindex="0" role="button" aria-label="Show watch links" data-has-links="' + Boolean(actions) + '">' +
          '<div class="edit-thumb">' +
            (thumbnail ? '<img class="edit-thumb-image' + (isQuarterTurn ? ' rotated-portrait' : '') + '" src="' + escapeHtml(thumbnail) + '" alt="" loading="lazy" style="--thumbnail-rotation:' + rotation + 'deg">' : '') +
            (actions ? '<div class="edit-actions"><div class="edit-action-icons">' + actions + '</div></div>' : '') +
          '</div>' +
          '<div class="edit-card-info"><h3>' + escapeHtml(edit.title) + '</h3></div>' +
        '</article>';
      }).join('');
      pagination.innerHTML = totalPages > 1 ? Array.from({ length: totalPages }, function (_, index) {
        var number = index + 1;
        return '<button class="page-button' + (number === currentPage ? ' active' : '') + '" type="button" data-page="' + number + '">' + number + '</button>';
      }).join('') + '<button class="next-page" type="button" data-next="true">Next <i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>' : '';
    }
    function loadEdits() {
      if (!client) return;
      client.from('edits').select('id,title,thumbnail_url,thumbnail_rotation,link_url,instagram_url,youtube_url,created_at')
        .eq('published', true).order('created_at', { ascending: false })
        .then(function (result) {
          if (result.error) { console.warn('Unable to load edits:', result.error.message); return; }
          edits = result.data || [];
          render();
        });
    }

    pagination.addEventListener('click', function (event) {
      var pageButton = event.target.closest('[data-page]');
      if (pageButton) { currentPage = Number(pageButton.dataset.page); render(); return; }
      if (event.target.closest('[data-next]')) {
        var pages = Math.ceil(edits.length / pageSize());
        currentPage = currentPage === pages ? 1 : currentPage + 1;
        render();
      }
    });
    grid.addEventListener('click', function (event) {
      var cardEl = event.target.closest('.edit-card');
      if (!cardEl || cardEl.dataset.hasLinks !== 'true' || event.target.closest('.edit-platform')) return;
      grid.querySelectorAll('.edit-card.links-visible').forEach(function (openCard) {
        if (openCard !== cardEl) openCard.classList.remove('links-visible');
      });
      cardEl.classList.toggle('links-visible');
    });
    grid.addEventListener('keydown', function (event) {
      if ((event.key === 'Enter' || event.key === ' ') && event.target.classList.contains('edit-card') && event.target.dataset.hasLinks === 'true') {
        event.preventDefault();
        event.target.click();
      }
    });
    window.addEventListener('resize', function () {
      if (lastPageSize !== pageSize()) { lastPageSize = pageSize(); currentPage = 1; render(); }
    });

    lastPageSize = pageSize();
    if (window.supabase && !window.SUPABASE_URL.startsWith('PASTE_') && !window.SUPABASE_ANON_KEY.startsWith('PASTE_')) {
      client = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
      loadEdits();
      client.channel('public:edits')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'edits' }, loadEdits)
        .subscribe();
    }
  })();

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) video.pause();
    else video.play().catch(function () {});
  });
});
