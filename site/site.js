(function () {
  'use strict';
  var LANGS = ['en', 'ko', 'zh', 'ja'];
  var dict = window.HB_I18N;
  var repo = (window.HB_SITE && window.HB_SITE.repo) || '';
  var SERVERS = [['asia', 8], ['america', -5], ['europe', 1], ['tw', 8]];
  var RESET = 6, DAY_START = 6, NIGHT_START = 18;
  var lang = 'en', server = 'america', release = null;

  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function d(k) { return (dict[lang] && dict[lang][k]) || dict.en[k] || ''; }
  function fmt(k, vars) { return d(k).replace(/\{(\w+)\}/g, function (m, x) { return x in vars ? vars[x] : m; }); }

  function pickLang() {
    var q = new URLSearchParams(location.search).get('lang');
    var nav = (navigator.language || '').slice(0, 2);
    return [q, store('pp-lang'), nav].filter(function (l) { return LANGS.indexOf(l) >= 0; })[0] || 'en';
  }

  // ---- stars (fixed positions so they don't jump on reload) ----
  var stars = '';
  for (var i = 0; i < 40; i++) {
    var r = (i % 4) * 0.05 + 0.08;
    stars += '<circle cx="' + (((i * 53) % 97) + 1.5) + '" cy="' + (((i * 29) % 56) + 2) + '" r="' + r + '" fill="#fff" opacity="' + (0.3 + (i % 5) * 0.12) + '"/>';
  }
  document.getElementById('stars').innerHTML = stars;

  // ---- live server clock ----
  function pt(hr, R) { var t = (hr / 24) * 2 * Math.PI + Math.PI / 2; return [100 + R * Math.cos(t), 100 + R * Math.sin(t)]; }
  function drawClock() {
    var utc = SERVERS.filter(function (s) { return s[0] === server; })[0][1];
    var now = new Date(Date.now() + utc * 3600000);
    var hh = now.getUTCHours(), mm = now.getUTCMinutes();
    var hr = hh + mm / 60, isDay = hh >= DAY_START && hh < NIGHT_START;
    var R = 86, s = pt(DAY_START, R), e = pt(NIGHT_START, R), p = pt(hr, R);
    var ticks = [0, 6, 12, 18].map(function (h) { var q = pt(h, 70); return '<text class="tick" x="' + q[0] + '" y="' + (q[1] + 3.5) + '" text-anchor="middle">' + h + '</text>'; }).join('');
    document.getElementById('orbit').innerHTML =
      '<circle class="ring" cx="100" cy="100" r="' + R + '"/>' +
      '<path class="dayarc" d="M' + s[0] + ' ' + s[1] + ' A' + R + ' ' + R + ' 0 0 1 ' + e[0] + ' ' + e[1] + '"/>' + ticks +
      '<circle class="planet" cx="' + p[0] + '" cy="' + p[1] + '" r="11"/>' +
      '<path class="sprout" d="M' + p[0] + ' ' + (p[1] - 2) + 'v-7M' + p[0] + ' ' + (p[1] - 6) + 'c-2.6-3-5-1.4-5 .6M' + p[0] + ' ' + (p[1] - 7) + 'c2.4-2.8 4.8-1.4 4.8.5"/>';
    document.getElementById('now').textContent = (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
    document.getElementById('phase').textContent = d('server.' + server) + ' · ' + d(isDay ? 'clock.day' : 'clock.night');
    var left = ((RESET * 60 - (hh * 60 + mm)) + 1440) % 1440 || 1440;
    document.getElementById('left').textContent = Math.floor(left / 60) + ':' + ('0' + (left % 60)).slice(-2);
  }
  function drawServers() {
    var box = document.getElementById('srv');
    box.textContent = '';
    SERVERS.forEach(function (s) {
      var b = document.createElement('button');
      b.textContent = d('server.' + s[0]);
      b.className = s[0] === server ? 'on' : '';
      b.setAttribute('aria-pressed', s[0] === server ? 'true' : 'false');
      b.onclick = function () { server = s[0]; store('pp-server', server); drawServers(); drawClock(); };
      box.appendChild(b);
    });
  }

  function apply(l) {
    lang = l;
    document.documentElement.lang = l === 'zh' ? 'zh-CN' : l;
    document.title = d('meta.title');
    document.querySelectorAll('[data-i18n]').forEach(function (el) { var v = d(el.getAttribute('data-i18n')); if (v) el.textContent = v; });
    document.querySelectorAll('.langs button').forEach(function (b) { b.classList.toggle('on', b.dataset.lang === l); b.setAttribute('aria-pressed', b.dataset.lang === l ? 'true' : 'false'); });
    ['today', 'cooking', 'neighbors'].forEach(function (t, i) { var img = document.getElementById('shot-' + (i + 1)); img.src = 'img/' + l + '-' + t + '.png'; img.alt = d('shot.' + t); });
    drawServers(); drawClock(); renderVersion();
  }

  function renderVersion() {
    if (!release) return;
    document.getElementById('vtxt').textContent = fmt('hero.version', { v: release.tag_name });
    document.getElementById('ver').hidden = false;
  }

  var releases = 'https://github.com/' + repo + '/releases';
  document.getElementById('dl').href = releases + '/latest';
  document.getElementById('all').href = releases;
  document.getElementById('src').href = 'https://github.com/' + repo;
  fetch('https://api.github.com/repos/' + repo + '/releases/latest').then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    if (!j) return;
    release = j;
    var exe = (j.assets || []).filter(function (a) { return /\.exe$/i.test(a.name); })[0];
    if (exe) document.getElementById('dl').href = exe.browser_download_url;
    renderVersion();
  }).catch(function () { /* the button still opens the releases page */ });

  document.querySelectorAll('.langs button').forEach(function (b) { b.onclick = function () { store('pp-lang', b.dataset.lang); apply(b.dataset.lang); }; });
  lang = pickLang();
  server = store('pp-server') || (['ko', 'zh', 'ja'].indexOf(lang) >= 0 ? 'asia' : 'america');
  apply(lang);
  setInterval(drawClock, 15000);
})();
