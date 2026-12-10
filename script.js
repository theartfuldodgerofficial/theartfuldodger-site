/* ============================================================
   THE ARTFUL DODGER — interactions
   ============================================================ */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Shared audio state — the player module fills this in; the hero
     canvas reads it so the visualizer follows the real audio. */
  var audioState = { el: null, ctx: null, analyser: null, freq: null, playing: false };

  /* ---------- Spectrum canvas (fake analyzer) ---------- */
  var canvas = document.getElementById('spectrum');
  if (canvas && !reduceMotion) {
    var ctx = canvas.getContext('2d');
    var W, H, bars, particles;
    var CYAN = '0, 229, 255', MAG = '255, 45, 120';

    /* Pause the loop while the hero is off-screen (battery). */
    var heroVisible = true;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) { heroVisible = entries[0].isIntersecting; }, { threshold: 0 }).observe(canvas);
    }

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      /* Cap the bar count — more bars cost frames, not beauty. */
      var n = Math.min(72, Math.max(48, Math.floor(W / 14)));
      bars = [];
      for (var i = 0; i < n; i++) {
        bars.push({ v: Math.random(), target: Math.random(), speed: 0.02 + Math.random() * 0.06, hue: Math.random() });
      }
      particles = [];
      for (var j = 0; j < 36; j++) {
        particles.push({
          x: Math.random() * W, y: Math.random() * H,
          r: 0.6 + Math.random() * 1.8,
          vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25,
          c: Math.random() < 0.5 ? CYAN : MAG, a: 0.15 + Math.random() * 0.4
        });
      }
    }

    function beat(t) {
      // slow 128bpm-ish pulse for the low end
      return 0.5 + 0.5 * Math.sin(t * 0.0042);
    }

    function draw(t) {
      requestAnimationFrame(draw);
      if (!heroVisible) return;
      ctx.clearRect(0, 0, W, H);
      var bw = W / bars.length;
      var b = beat(t);

      /* Real audio when the player is running, idle drift otherwise. */
      var real = audioState.playing && audioState.analyser && audioState.freq;
      if (real) audioState.analyser.getByteFrequencyData(audioState.freq);

      for (var i = 0; i < bars.length; i++) {
        var bar = bars[i];
        var pos = i / bars.length;
        var amp;
        if (real) {
          var target = audioState.freq[Math.floor(pos * (audioState.freq.length - 1))] / 255;
          bar.v += (target - bar.v) * 0.25;
          amp = bar.v;
        } else {
          if (Math.random() < 0.06) bar.target = Math.random();
          bar.v += (bar.target - bar.v) * bar.speed;
          /* low-end emphasis on the left, pulsing with the beat */
          amp = bar.v * (1 - pos * 0.55) * (0.35 + b * 0.65);
        }
        var h = Math.max(3, amp * H * 0.52);
        var x = i * bw + bw * 0.22, w = bw * 0.56;
        var y = H - h;
        var col = bar.hue < 0.72 ? CYAN : MAG;
        /* Solid fills only — no per-frame gradients (frame-budget killer). */
        ctx.fillStyle = 'rgba(' + col + ',' + (0.25 + amp * 0.6).toFixed(3) + ')';
        ctx.fillRect(x, y, w, h);
        /* peak cap */
        ctx.fillStyle = 'rgba(' + col + ',0.9)';
        ctx.fillRect(x, y, w, 2);
      }

      for (var p = 0; p < particles.length; p++) {
        var pt = particles[p];
        pt.x += pt.vx; pt.y += pt.vy;
        if (pt.x < 0) pt.x = W; if (pt.x > W) pt.x = 0;
        if (pt.y < 0) pt.y = H; if (pt.y > H) pt.y = 0;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + pt.c + ',' + pt.a + ')';
        ctx.fill();
      }
    }

    resize();
    window.addEventListener('resize', resize);
    requestAnimationFrame(draw);
  }

  /* ---------- Hero title boot-up (phase 1) ---------- */
  /* Splits the hero name into per-letter spans so they can arrive one by
     one on load (~1s total). Text nodes only — the <br> stays untouched,
     spaces stay plain spaces. No-JS or reduced-motion: the name stays
     plain readable text, nothing is hidden. */
  var heroTitle = document.querySelector('.hero-title');
  if (heroTitle && !reduceMotion) {
    var letterIndex = 0;
    Array.prototype.slice.call(heroTitle.childNodes).forEach(function (node) {
      if (node.nodeType !== 3) return;
      var frag = document.createDocumentFragment();
      node.textContent.split('').forEach(function (ch) {
        if (ch === ' ') { frag.appendChild(document.createTextNode(' ')); return; }
        var span = document.createElement('span');
        span.className = 'boot-letter';
        span.textContent = ch;
        span.style.setProperty('--boot-delay', (letterIndex * 0.045) + 's');
        letterIndex++;
        frag.appendChild(span);
      });
      heroTitle.replaceChild(frag, node);
    });
  }

  /* ---------- Hero glitch bursts (phase 3: interaction only) ---------- */
  /* Was an automatic 4.2s interval; now fires only when the visitor hovers
     or taps the name — never on its own. */
  var title = document.querySelector('.glitch');
  if (title && !reduceMotion) {
    var fireGlitch = function () {
      if (title.classList.contains('glitching')) return;
      title.classList.add('glitching');
      setTimeout(function () { title.classList.remove('glitching'); }, 480);
    };
    title.addEventListener('mouseenter', fireGlitch);
    title.addEventListener('click', fireGlitch);
  }

  /* ---------- Reveal on scroll ---------- */
  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('visible'); });
  }

  /* ---------- Stat count-up ---------- */
  var counters = document.querySelectorAll('[data-count]');
  function countUp(el) {
    var target = parseInt(el.getAttribute('data-count'), 10);
    var dur = 1400, t0 = null;
    function step(ts) {
      if (!t0) t0 = ts;
      var p = Math.min((ts - t0) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(eased * target);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ('IntersectionObserver' in window && !reduceMotion) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { countUp(e.target); cio.unobserve(e.target); }
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { cio.observe(el); });
  } else {
    counters.forEach(function (el) { el.textContent = el.getAttribute('data-count'); });
  }

  /* ---------- Mobile nav ---------- */
  var toggle = document.getElementById('navToggle');
  var links = document.querySelector('.nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      toggle.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    links.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        links.classList.remove('open');
        toggle.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---------- Sticky player + interactive tracklist ---------- */
  var trackRows = Array.prototype.slice.call(document.querySelectorAll('.tracklist li.playable'));
  var playlist = trackRows.map(function (row) {
    return {
      row: row,
      src: row.getAttribute('data-audio'),
      title: row.getAttribute('data-title'),
      num: row.getAttribute('data-num'),
      sub: row.getAttribute('data-sub')
    };
  });
  var playerBar = document.getElementById('player');
  var playerTitle = document.getElementById('playerTitle');
  var playerSub = document.getElementById('playerSub');
  var playBtn = document.getElementById('playerPlay');
  var prevBtn = document.getElementById('playerPrev');
  var nextBtn = document.getElementById('playerNext');
  var closeBtn = document.getElementById('playerClose');
  var seek = document.getElementById('playerSeek');
  var timeEl = document.getElementById('playerTime');
  var miniCanvas = document.getElementById('playerSpectrum');
  var miniCtx = miniCanvas ? miniCanvas.getContext('2d') : null;
  var originalTitle = document.title;

  var audio = new Audio();
  audio.preload = 'metadata';
  audioState.el = audio;
  var current = -1;
  var seeking = false;

  function fmt(s) {
    if (!isFinite(s)) return '0:00';
    s = Math.max(0, Math.floor(s));
    return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
  }

  function updateTitle() {
    if (current >= 0 && !audio.paused) {
      document.title = '♪ ' + playlist[current].title + ' — The Artful Dodger';
    } else {
      document.title = originalTitle;
    }
  }

  /* Web Audio analyser — built on the first user gesture only, so the
     hero canvas and the player strip can follow the real audio. */
  function ensureAnalyser() {
    if (audioState.ctx || reduceMotion) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioState.ctx = new AC();
      var src = audioState.ctx.createMediaElementSource(audio);
      audioState.analyser = audioState.ctx.createAnalyser();
      audioState.analyser.fftSize = 256;
      audioState.freq = new Uint8Array(audioState.analyser.frequencyBinCount);
      src.connect(audioState.analyser);
      audioState.analyser.connect(audioState.ctx.destination);
    } catch (e) {
      audioState.ctx = null;
      audioState.analyser = null;
    }
  }

  function setRowState() {
    playlist.forEach(function (t, i) {
      var selected = i === current;
      t.row.classList.toggle('playing', selected);
      t.row.classList.toggle('paused', selected && audio.paused);
      var icon = t.row.querySelector('.t-play-icon');
      if (icon) icon.textContent = (selected && !audio.paused) ? '❚❚' : '▶';
    });
  }

  function showPlayer() {
    if (!playerBar) return;
    playerBar.hidden = false;
    requestAnimationFrame(function () { playerBar.classList.add('visible'); });
  }

  function loadTrack(i, autoplay) {
    if (i < 0 || i >= playlist.length) return;
    current = i;
    var t = playlist[i];
    ensureAnalyser();
    if (audioState.ctx && audioState.ctx.state === 'suspended') audioState.ctx.resume();
    if (audio.getAttribute('src') !== t.src) audio.src = t.src;
    if (playerTitle) playerTitle.textContent = t.title;
    if (playerSub) playerSub.textContent = t.sub || ('Dead Reckoning · Track ' + t.num + ' · The Artful Dodger');
    showPlayer();
    setRowState();
    updateTitle();
    if (autoplay) audio.play().catch(function () {});
  }

  function togglePlay() {
    if (current < 0) { loadTrack(playlist.length - 1, true); return; } /* latest first: Silence */
    ensureAnalyser();
    if (audioState.ctx && audioState.ctx.state === 'suspended') audioState.ctx.resume();
    if (audio.paused) { audio.play().catch(function () {}); } else { audio.pause(); }
  }

  function step(dir) {
    if (current < 0) { loadTrack(0, true); return; }
    loadTrack((current + dir + playlist.length) % playlist.length, true);
  }

  audio.addEventListener('play', function () {
    audioState.playing = true;
    if (playBtn) playBtn.textContent = '❚❚';
    setRowState(); updateTitle();
  });
  audio.addEventListener('pause', function () {
    audioState.playing = false;
    if (playBtn) playBtn.textContent = '▶';
    setRowState(); updateTitle();
  });
  audio.addEventListener('ended', function () { step(1); });
  audio.addEventListener('loadedmetadata', function () {
    if (timeEl) timeEl.textContent = fmt(audio.currentTime) + ' / ' + fmt(audio.duration);
  });
  audio.addEventListener('timeupdate', function () {
    if (!seeking && audio.duration && seek) {
      var pct = (audio.currentTime / audio.duration) * 100;
      seek.value = Math.round(pct * 10);
      seek.style.background = 'linear-gradient(90deg, var(--cyan) ' + pct + '%, rgba(255,255,255,0.16) ' + pct + '%)';
    }
    if (timeEl) timeEl.textContent = fmt(audio.currentTime) + ' / ' + fmt(audio.duration);
  });
  if (seek) {
    seek.addEventListener('input', function () {
      seeking = true;
      if (audio.duration) audio.currentTime = (seek.value / 1000) * audio.duration;
    });
    seek.addEventListener('change', function () { seeking = false; });
  }
  if (playBtn) playBtn.addEventListener('click', togglePlay);
  if (prevBtn) prevBtn.addEventListener('click', function () { step(-1); });
  if (nextBtn) nextBtn.addEventListener('click', function () { step(1); });
  if (closeBtn) closeBtn.addEventListener('click', function () {
    audio.pause();
    if (playerBar) {
      playerBar.classList.remove('visible');
      setTimeout(function () { playerBar.hidden = true; }, 380);
    }
  });

  playlist.forEach(function (t, i) {
    function activate() {
      if (current === i && !audio.paused) { audio.pause(); } else { loadTrack(i, true); }
    }
    t.row.addEventListener('click', function (e) {
      if (e.target.closest('a')) return;
      activate();
    });
    t.row.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(); }
    });
  });

  /* Hero "Play Silence" — the one-release, one-action gesture. */
  var heroPlay = document.getElementById('heroPlay');
  if (heroPlay) {
    heroPlay.addEventListener('click', function () {
      var num = heroPlay.getAttribute('data-play-num');
      var idx = -1;
      playlist.forEach(function (t, i) { if (t.num === num) idx = i; });
      if (idx < 0) idx = playlist.length - 1; /* latest first */
      if (current === idx && !audio.paused) { audio.pause(); } else { loadTrack(idx, true); }
    });
  }

  /* Video facade — click to load the YouTube iframe (one embed, on demand). */
  var facade = document.getElementById('videoFacade');
  if (facade) {
    facade.addEventListener('click', function () {
      var id = facade.getAttribute('data-video');
      var frame = document.createElement('iframe');
      frame.src = 'https://www.youtube.com/embed/' + id + '?autoplay=1&rel=0';
      frame.title = 'That\u2019s When I Reach for the Kill Switch \u2014 The Artful Dodger (official music video)';
      frame.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share');
      frame.setAttribute('allowfullscreen', '');
      frame.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;border:0;';
      facade.replaceWith(frame);
    });
  }

  /* Mini spectrum strip inside the player bar. */
  if (miniCanvas && miniCtx && !reduceMotion) {
    (function drawMini() {
      requestAnimationFrame(drawMini);
      var w = miniCanvas.width, h = miniCanvas.height;
      miniCtx.clearRect(0, 0, w, h);
      var n = 24, bw = w / n;
      /* One analyser read per frame — never one per bar. */
      var live = audioState.playing && audioState.analyser && audioState.freq;
      if (live) audioState.analyser.getByteFrequencyData(audioState.freq);
      for (var i = 0; i < n; i++) {
        var v;
        if (live) {
          v = audioState.freq[Math.floor(i / n * audioState.freq.length)] / 255;
        } else {
          v = 0.08 + 0.05 * Math.sin(Date.now() * 0.001 + i * 0.7);
        }
        var bh = Math.max(2, v * h);
        miniCtx.fillStyle = 'rgba(0, 229, 255, 0.85)';
        miniCtx.fillRect(i * bw + 1, h - bh, bw - 2, bh);
      }
    })();
  }

  /* Tab-title trick: now playing while away, hold the line when idle. */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      document.title = (current >= 0 && !audio.paused)
        ? '♪ ' + playlist[current].title + ' — The Artful Dodger'
        : '// hold the line — The Artful Dodger';
    } else {
      updateTitle();
    }
  });

  /* ---------- Scroll progress + back-to-top ---------- */
  var progress = document.getElementById('scrollProgress');
  var toTop = document.getElementById('toTop');
  function onScroll() {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    if (progress) progress.style.transform = 'scaleX(' + (max > 0 ? h.scrollTop / max : 0) + ')';
    if (toTop) toTop.classList.toggle('show', h.scrollTop > 600);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (toTop) toTop.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  });

  /* ---------- Custom cursor (desktop, fine pointer only) ---------- */
  var finePointer = window.matchMedia('(pointer: fine)').matches;
  var dot = document.getElementById('cursorDot');
  var ring = document.getElementById('cursorRing');
  if (finePointer && !reduceMotion && dot && ring) {
    document.documentElement.classList.add('has-cursor');
    var mx = -100, my = -100, rx = -100, ry = -100;
    document.addEventListener('mousemove', function (e) {
      mx = e.clientX; my = e.clientY;
      dot.style.left = mx + 'px'; dot.style.top = my + 'px';
    });
    (function cursorLoop() {
      rx += (mx - rx) * 0.14; ry += (my - ry) * 0.14;
      ring.style.left = rx + 'px'; ring.style.top = ry + 'px';
      requestAnimationFrame(cursorLoop);
    })();
    document.addEventListener('mouseover', function (e) {
      var t = e.target.closest('a, button, input, [role="button"], .playable');
      ring.classList.toggle('grow', !!t);
    });
  }

  /* ---------- Album-as-object tilt (featured art) ---------- */
  var featuredArt = document.querySelector('.release-featured .release-art');
  if (featuredArt && finePointer && !reduceMotion) {
    featuredArt.addEventListener('mousemove', function (e) {
      var r = featuredArt.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - 0.5;
      var py = (e.clientY - r.top) / r.height - 0.5;
      featuredArt.style.transform = 'perspective(900px) rotateY(' + (px * 6) + 'deg) rotateX(' + (-py * 6) + 'deg)';
    });
    featuredArt.addEventListener('mouseleave', function () { featuredArt.style.transform = ''; });
  }

  /* ---------- Magnetic hero button ---------- */
  var heroBtn = document.querySelector('.hero-actions .btn-primary');
  if (heroBtn && finePointer && !reduceMotion) {
    heroBtn.addEventListener('mousemove', function (e) {
      var r = heroBtn.getBoundingClientRect();
      var dx = (e.clientX - (r.left + r.width / 2)) * 0.18;
      var dy = (e.clientY - (r.top + r.height / 2)) * 0.3;
      heroBtn.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    });
    heroBtn.addEventListener('mouseleave', function () { heroBtn.style.transform = ''; });
  }

  /* ---------- Easter eggs: Konami + console greeting ---------- */
  var toast = document.getElementById('toast');
  var toastTimer = null;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 2600);
  }
  var KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  var konamiPos = 0;
  var typed = '';
  document.addEventListener('keydown', function (e) {
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    konamiPos = (k === KONAMI[konamiPos]) ? konamiPos + 1 : (k === KONAMI[0] ? 1 : 0);
    if (konamiPos === KONAMI.length) {
      konamiPos = 0;
      var on = document.body.classList.toggle('konami');
      showToast(on ? 'TRANSMISSION // OPERATOR MODE' : 'TRANSMISSION // STANDARD MODE');
    }
    /* Typed word: "silence" — the forest takes it all back. */
    if (e.key.length === 1 && /[a-z]/i.test(e.key)) {
      typed = (typed + e.key.toLowerCase()).slice(-7);
      if (typed === 'silence') {
        typed = '';
        showToast('THE FOREST TAKES IT ALL BACK');
        document.body.classList.add('quiet');
        setTimeout(function () { document.body.classList.remove('quiet'); }, 3200);
      }
    } else if (e.key.length > 1) {
      typed = '';
    }
  });
  if (window.console) {
    console.log('%cTHE ARTFUL DODGER — no face. no name. just the work.', 'color:#00e5ff;font-family:monospace;');
    console.log('%c↑↑↓↓←→←→BA', 'color:#ff2d78;font-family:monospace;');
    console.log('%ctype "silence" — or find /transmission.html', 'color:#6b6b76;font-family:monospace;');
  }

  /* ---------- Footer year ---------- */
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();
