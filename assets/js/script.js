document.addEventListener('DOMContentLoaded', function () {

  var terminal = document.getElementById('terminal');
  var terminalText = document.getElementById('terminal-text');
  var terminalContent = document.getElementById('terminal-content');
  var video = document.getElementById('myVideo');
  var card = document.getElementById('blurred-box');

  var userAgent = navigator.userAgent;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  video.pause();

  var started = false;
  var mediaStarted = false;

  function startMedia() {
    if (mediaStarted) return;
    mediaStarted = true;
    video.src = './assets/graficos/video.mp4';
    video.play().catch(function () {});
  }

  var PROMPT = 'kami@arch:~$ ';
  var typeSpeed = window.innerWidth < 768 ? 12 : 24;
  var state = { ip: 'resolviendo...', entered: false };
  var ipLineEl = null;
  var currentLine = null;

  var cursor = document.createElement('span');
  cursor.className = 'term-cursor';
  cursor.textContent = '█';

  function scrollDown() {
    terminalContent.scrollTop = terminalContent.scrollHeight;
  }

  function newLine(cls) {
    currentLine = document.createElement('div');
    currentLine.className = 't-line' + (cls ? ' ' + cls : '');
    var txt = document.createElement('span');
    currentLine.appendChild(txt);
    currentLine.appendChild(cursor);
    terminalText.appendChild(currentLine);
    currentLine._txt = txt;
    scrollDown();
    return currentLine;
  }

  function setLine(s) { currentLine._txt.textContent = s; }
  function addChar(c) { currentLine._txt.textContent += c; scrollDown(); }

  function typeBlip() {
    var ctx = window._kamiCtx;
    if (!ctx || ctx.state !== 'running') return;
    try {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'square';
      o.frequency.value = 380 + Math.random() * 90;
      g.gain.value = 0.015;
      o.connect(g); g.connect(ctx.destination);
      o.start();
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.03);
      o.stop(ctx.currentTime + 0.04);
    } catch (e) {}
  }

  function typeText(text, sound, done) {
    newLine();
    var chars = Array.from(text), i = 0;
    (function tick() {
      if (state.entered) return;
      if (i < chars.length) {
        addChar(chars[i++]);
        if (sound) typeBlip();
        setTimeout(tick, typeSpeed);
      } else { done(); }
    })();
  }

  function printLine(text, cls, done) {
    newLine(cls);
    setLine(text);
    if (cls === 'ip-line') ipLineEl = currentLine;
    done();
  }

  function loaderLine(label, done) {
    newLine('out-line');
    var total = 14, pct = 0;
    (function tick() {
      if (state.entered) return;
      if (pct >= 100) { setLine(label + ' [' + '█'.repeat(total) + '] OK'); done(); return; }
      var filled = Math.round(total * pct / 100);
      setLine(label + ' [' + '█'.repeat(filled) + '░'.repeat(total - filled) + '] ' + pct + '%');
      pct = Math.min(100, pct + Math.floor(Math.random() * 12) + 7);
      setTimeout(tick, 80);
    })();
  }

  function getSystemInfo() {
    var ua = userAgent, browser = 'Unknown';
    if (/Edg\//.test(ua)) browser = 'Edge';
    else if (/OPR\//.test(ua) || /Opera/.test(ua)) browser = 'Opera';
    else if (/Chrome\//.test(ua)) browser = 'Chrome';
    else if (/Firefox\//.test(ua)) browser = 'Firefox';
    else if (/Safari\//.test(ua)) browser = 'Safari';
    var tz = '—';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {}
    return {
      browser: browser,
      screen: window.screen.width + 'x' + window.screen.height,
      tz: tz,
      lang: navigator.language || '—'
    };
  }

  function runIntro() {
    terminalText.style.textAlign = 'left';
    terminalText.style.whiteSpace = 'pre-wrap';

    var info = getSystemInfo();
    newLine('ascii')._txt.textContent = getAsciiArt();

    var steps = [
      function (n) { typeText(PROMPT + 'whoami', true, n); },
      function (n) { printLine('→ Unknown visitor', 'out-line', n); },
      function (n) { typeText(PROMPT + 'curl ifconfig.me', true, n); },
      function (n) { printLine('IP: ' + state.ip, 'ip-line', n); },
      function (n) { typeText(PROMPT + 'neofetch', true, n); },
      function (n) { printLine('OS:        ' + getOS(), 'out-line', n); },
      function (n) { printLine('Browser:   ' + info.browser, 'out-line', n); },
      function (n) { printLine('Screen:    ' + info.screen, 'out-line', n); },
      function (n) { printLine('Timezone:  ' + info.tz, 'out-line', n); },
      function (n) { printLine('Language: ' + info.lang, 'out-line', n); },
      function (n) { typeText(PROMPT + 'cat bio.txt', true, n); },
      function (n) { loaderLine('Loading profile', n); },
      function () { finishIntro(); }
    ];
    var i = 0;
    (function next() {
      if (state.entered) return;
      if (i < steps.length) steps[i++](next);
    })();
  }

  function finishIntro() {
    newLine('prompt-final');
    setLine(PROMPT);
    var hint = document.createElement('div');
    hint.className = 'term-hint';
    hint.textContent = '› Auto-entering...';
    terminalText.appendChild(hint);
    scrollDown();
    setTimeout(enter, 1200);
  }

  function showCard() {
    terminal.classList.add('closing');
    setTimeout(function () { terminal.style.display = 'none'; }, 400);
    card.style.display = 'flex';
    card.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg)';
    var player = document.getElementById('music-player');
    if (player) player.style.display = 'flex';
    var controls = document.getElementById('controls');
    if (controls) controls.style.display = 'flex';
  }

  function enter() {
    if (state.entered) return;
    state.entered = true;
    terminal.classList.add('closing');
    setTimeout(function () { terminal.style.display = 'none'; }, 400);
    showCard();
  }

  function fetchIP() {
    var settled = false;
    function set(ip) {
      if (settled) return;
      settled = true;
      state.ip = ip;
      if (ipLineEl) ipLineEl._txt.textContent = 'IP: ' + ip;
    }
    setTimeout(function () { set('127.0.0.1'); }, 2500);
    fetch('https://api.ipify.org?format=json')
      .then(function (r) { return r.json(); })
      .then(function (d) { set(d.ip || '127.0.0.1'); })
      .catch(function () { set('127.0.0.1'); });
  }

  function getOS() {
    if (/Windows/.test(userAgent)) return getWindows();
    if (/Macintosh/.test(userAgent)) return getMac();
    if (/Android/.test(userAgent)) { var a = userAgent.match(/Android ([\d.]+)/); return a ? 'Android ' + a[1] : 'Android'; }
    if (/iPhone|iPad|iPod/.test(userAgent)) return getIOS();
    if (/Linux/.test(userAgent)) return 'Linux';
    return 'Desconocido';
  }
  function getWindows() {
    var v = (userAgent.match(/Windows NT ([\d.]+)/ || [])[1]);
    var map = { '5.1': 'XP', '6.0': 'Vista', '6.1': '7', '6.2': '8', '6.3': '8.1', '10.0': '10', '11.0': '11' };
    return map[v] ? 'Windows ' + map[v] : 'Windows';
  }
  function getMac() {
    var v = (userAgent.match(/Mac OS X ([\d_]+)/ || [])[1]);
    return v ? 'macOS ' + v.replace(/_/g, '.') : 'macOS';
  }
  function getIOS() {
    var v = (userAgent.match(/OS ([\d_]+)/ || [])[1]);
    return v ? 'iOS ' + v.replace(/_/g, '.') : 'iOS';
  }

  function centerTerminal() {
    terminal.style.left = (window.innerWidth - terminal.offsetWidth) / 2 + 'px';
    terminal.style.top = (window.innerHeight - terminal.offsetHeight) / 2 + 'px';
  }

  function getAsciiArt() {
    return `

             ██╗ █████╗
   ███═╗    ███║██╔══██╗
 ███████    ╚██║╚█████╔╝
 ╚═███═╝     ██║██╔══██╗
   ╚═╝       ██║╚█████╔╝
             ╚═╝ ╚════╝

        `;
  }

  centerTerminal();
  window.addEventListener('resize', centerTerminal);

  (function () {
    var titles = ['@', '@K', '@Ka', '@Kam', '@Kami'];
    var i = 0;
    setInterval(function () {
      document.title = titles[i];
      i = (i + 1) % titles.length;
    }, 1000);
  })();

  var overlay = document.getElementById('start-overlay');

  if (overlay) {
    overlay.addEventListener('click', function () {
      if (started) return;
      started = true;
      overlay.classList.add('hide');
      setTimeout(function () { overlay.style.display = 'none'; }, 500);
      startMedia();
      setTimeout(function () {
        var muteBtn = document.getElementById('mp-mute');
        if (muteBtn) muteBtn.click();
      }, 600);
      if (reduceMotion) {
        state.entered = true;
        terminal.style.display = 'none';
        showCard();
      } else {
        fetchIP();
        runIntro();
        document.addEventListener('keydown', enter);
        document.addEventListener('click', enter);
      }
    });
  }

  if (reduceMotion) {
    state.entered = true;
    terminal.style.display = 'none';
    showCard();
  }

  if (!reduceMotion) {
    card.addEventListener('mousemove', function (e) {
      var r = card.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width;
      var py = (e.clientY - r.top) / r.height;
      card.style.transform = 'perspective(900px) rotateX(' + ((0.5 - py) * 8 * 2) + 'deg) rotateY(' + ((px - 0.5) * 8 * 2) + 'deg)';
      card.style.setProperty('--mx', px * 100 + '%');
      card.style.setProperty('--my', py * 100 + '%');
    });
    card.addEventListener('mouseleave', function () {
      card.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg)';
    });
  }

  (function () {
    var el = document.getElementById('view-count');
    if (!el) return;
    var countEl = el;
    countEl.textContent = '...';

    fetch('https://count.aniketgautam0040.workers.dev/')
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d.count) {
          countEl.textContent = Number(d.count).toLocaleString();
        } else {
          throw new Error('No count in response');
        }
      })
      .catch(function () {
        var n = parseInt(localStorage.getItem('kami_views') || '0', 10) + 1;
        localStorage.setItem('kami_views', n);
        countEl.textContent = n.toLocaleString();
      });
  })();

  (function () {
    var el = document.getElementById('user-description');
    if (!el) return;
    var chars = Array.from('ᴶᵁˢᵀ ᴬᴺᴼᵀᴴᴱᴿ ˢᴵᴰᴱ ᶜᴴᴬᴿᴬᶜᵀᴱᴿ ᵂᴵᵀᴴ ᴹᴬᴵᴺ ᶜᴴᴬᴿᴬᶜᵀᴱᴿ ᴰᴿᴱᴬᴹˢ');
    var i = 0, dir = 1;
    el.textContent = '';
    (function tick() {
      el.textContent = chars.slice(0, i).join('');
      i += dir;
      var delay = 90;
      if (i > chars.length) { dir = -1; i = chars.length; delay = 2200; }
      else if (i < 0) { dir = 1; i = 0; delay = 700; }
      setTimeout(tick, delay);
    })();
  })();

  (function () {
    var canvas = document.getElementById('particles');
    if (!canvas || reduceMotion) return;
    var ctx = canvas.getContext('2d');
    var flakes = [], COUNT = 110, snowing = true;

    function resize() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
    resize();
    window.addEventListener('resize', resize);

    function makeFlake(initial) {
      var d = Math.random();
      return {
        x: Math.random() * canvas.width,
        y: initial ? Math.random() * canvas.height : -10,
        r: d * 2.4 + 0.6,
        speed: d * 0.7 + 0.15,
        drift: Math.random() * 0.8 + 0.2,
        sway: Math.random() * 0.012 + 0.004,
        phase: Math.random() * Math.PI * 2,
        alpha: d * 0.55 + 0.2
      };
    }
    for (var k = 0; k < COUNT; k++) flakes.push(makeFlake(true));

    var btn = document.getElementById('snow-toggle');
    if (btn) btn.addEventListener('click', function () {
      snowing = !snowing;
      btn.classList.toggle('off', !snowing);
      if (snowing) while (flakes.length < COUNT) flakes.push(makeFlake(false));
    });

    (function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.shadowColor = 'rgba(255,255,255,0.9)';
      for (var i = flakes.length - 1; i >= 0; i--) {
        var f = flakes[i];
        f.y += f.speed;
        f.phase += f.sway;
        f.x += Math.sin(f.phase) * f.drift;
        if (f.y - f.r > canvas.height) {
          if (snowing) flakes[i] = makeFlake(false);
          else flakes.splice(i, 1);
          continue;
        }
        if (f.x < -10) f.x = canvas.width + 10;
        if (f.x > canvas.width + 10) f.x = -10;
        ctx.globalAlpha = f.alpha;
        ctx.shadowBlur = f.r * 2.5;
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
      requestAnimationFrame(draw);
    })();
  })();

  (function () {
    if (reduceMotion) return;
    var last = 0;
    document.addEventListener('mousemove', function (e) {
      var now = Date.now();
      if (now - last < 40) return;
      last = now;
      var arrow = document.createElement('div');
      arrow.className = 'trail-dot';
      arrow.style.left = e.clientX + 'px';
      arrow.style.top = e.clientY + 'px';
      document.body.appendChild(arrow);
      setTimeout(function () { arrow.remove(); }, 600);
    });
  })();

  if (!reduceMotion) {
    document.addEventListener('mousemove', function (e) {
      var x = (e.clientX / window.innerWidth - 0.5) * 18;
      var y = (e.clientY / window.innerHeight - 0.5) * 18;
      video.style.transform = 'scale(1.08) translate(' + -x + 'px,' + -y + 'px)';
    });
  }

  (function () {
    var toggle = document.getElementById('mp-toggle');
    var mute = document.getElementById('mp-mute');
    var progress = document.getElementById('mp-progress');
    var viz = document.getElementById('mp-viz');

    var ctx2, analyser2, data2, bars2 = [];
    if (viz) for (var i = 0; i < 18; i++) { var b = document.createElement('span'); viz.appendChild(b); bars2.push(b); }

    function initAudio() {
      if (ctx2) return;
      try {
        ctx2 = new (window.AudioContext || window.webkitAudioContext)();
        var src = ctx2.createMediaElementSource(video);
        analyser2 = ctx2.createAnalyser();
        analyser2.fftSize = 64;
        data2 = new Uint8Array(analyser2.frequencyBinCount);
        src.connect(analyser2);
        analyser2.connect(ctx2.destination);
        window._kamiCtx = ctx2;
        window._kamiAnalyser = analyser2;
        (function drawViz() {
          requestAnimationFrame(drawViz);
          if (!analyser2) return;
          analyser2.getByteFrequencyData(data2);
          for (var i = 0; i < bars2.length; i++) bars2[i].style.height = (4 + (data2[i] || 0) / 255 * 24) + 'px';
        })();
      } catch (e) {}
    }

    if (toggle) toggle.addEventListener('click', function () {
      initAudio();
      if (ctx2 && ctx2.state === 'suspended') ctx2.resume();
      if (video.paused) video.play(); else video.pause();
    });

    function sync() {
      if (toggle) toggle.innerHTML = '<i class="fa-solid fa-' + (video.paused ? 'play' : 'pause') + '"></i>';
    }
    video.addEventListener('play', sync);
    video.addEventListener('pause', sync);

    if (mute) mute.addEventListener('click', function () {
      video.muted = !video.muted;
      mute.innerHTML = '<i class="fa-solid fa-' + (video.muted ? 'volume-xmark' : 'volume-high') + '"></i>';
    });

    video.addEventListener('timeupdate', function () {
      if (video.duration && progress) progress.style.width = video.currentTime / video.duration * 100 + '%';
    });

    document.querySelectorAll('.links a').forEach(function (a) {
      a.addEventListener('mouseenter', function () {
        if (!ctx2) return;
        var o = ctx2.createOscillator(), g = ctx2.createGain();
        o.type = 'sine';
        o.frequency.value = 660;
        g.gain.value = 0.04;
        o.connect(g); g.connect(ctx2.destination);
        o.start();
        g.gain.exponentialRampToValueAtTime(0.0001, ctx2.currentTime + 0.15);
        o.stop(ctx2.currentTime + 0.16);
      });
    });
  })();

  (function () {
    var el = document.getElementById('local-time');
    if (!el) return;
    function update() {
      try {
        el.textContent = new Intl.DateTimeFormat('es-ES', {
          hour: '2-digit', minute: '2-digit', second: '2-digit'
        }).format(new Date());
      } catch (e) { el.textContent = new Date().toLocaleTimeString(); }
    }
    update();
    setInterval(update, 1000);
  })();

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) video.pause();
    else if (terminal.style.display === 'none') video.play().catch(function () {});
  });
});
