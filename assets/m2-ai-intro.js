/*
 * M2 Comunicação — intro do topo: uma cabeça de IA em malha wireframe neon diz
 * "Olá! Bem-vindo à M2 Comunicação." e depois converge para o centro, virando o logo M2.
 *
 * Visual: malha de linhas (latitude/longitude) sobre uma cabeça 3D com nariz, olhos, boca,
 * queixo e pescoço, desenhada num <canvas> com brilho neon nas cores do site, olhos acesos e
 * triângulos luminosos flutuando em volta. Só as linhas viradas para quem olha aparecem.
 *
 * Coreografia (princípios de animação do Emil Kowalski):
 *   Malha (principal)        0ms       ~1100ms  linhas acendem numa onda de cima p/ baixo, atrasos decrescentes, ease-out forte
 *   Triângulos (decoração)   0ms       600ms    só opacidade, junto com a malha
 *   Legenda (apoio)          com a voz 400ms    opacidade + 8px de subida, sincronizada ao início da fala
 *   Boca                     durante a fala     abre conforme o volume real da voz
 *   Saída da malha           fim da fala +300ms 700ms  converge p/ o centro e apaga (ease-in-out)
 *   Logo M2                  saída +250ms 700ms opacidade + scale(.92 → 1), ease-out forte — sobreposto à saída
 *
 * - A voz (assets/m2-ai-voz.mp3) toca se o navegador permitir som automático; se não,
 *   aparece o botão "Ouvir" e a boca acompanha a legenda.
 * - Começa quando o círculo do logo fica visível; toca uma vez por sessão; clique pula.
 * - "Reduzir movimento" no sistema: sem a cabeça, o logo só aparece com um fade.
 * - O logo fica escondido pela <style id="m2-ai-pre"> do index.html até a intro terminar.
 */
(function () {
  var LINE = 'Olá! Bem-vindo à M2 Comunicação.';
  var VOICE_SRC = '/assets/m2-ai-voz.mp3';
  var SEEN_KEY = 'm2-ai-intro-seen';
  var EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
  var LOGO_HIDDEN = '.hero-logo-lockup{opacity:0;transform:scale(.92)}';
  var LOGO_SHOW = '.hero-logo-lockup{opacity:1;transform:none;transition:opacity .7s ' + EASE_OUT + ',transform .7s ' + EASE_OUT + '}';
  var LOGO_FADE = '.hero-logo-lockup{opacity:1;transition:opacity .4s ease}';

  var pre = document.getElementById('m2-ai-pre');
  function setLogo(css) { if (pre) pre.textContent = css; }

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var seen = false;
  try { seen = sessionStorage.getItem(SEEN_KEY) === '1'; } catch (e) {}
  if (seen || !window.HTMLCanvasElement) { setLogo(LOGO_SHOW.replace(/transition:[^}]*/, 'transition:none')); return; }
  if (reduce) { setLogo(LOGO_FADE); return; }

  // com JS ativo, quem controla a hora de mostrar o logo é este script (sem o fallback de tempo)
  setLogo(LOGO_HIDDEN);
  var safety = setTimeout(function () { setLogo(LOGO_SHOW); }, 20000);

  // ---------------------------------------------------------------- estilos
  var CSS =
    '#m2-ai{position:absolute;inset:0;z-index:5;cursor:pointer}' +
    '#m2-ai canvas{position:absolute;inset:0;width:100%;height:100%}' +
    '#m2-ai .m2ai-bottom{position:absolute;left:0;right:0;bottom:7%;display:flex;flex-direction:column;align-items:center;gap:10px;' +
    'opacity:0;transform:translateY(8px);transition:opacity .4s ' + EASE_OUT + ',transform .4s ' + EASE_OUT + '}' +
    '#m2-ai.talk .m2ai-bottom{opacity:1;transform:none}' +
    '#m2-ai.out .m2ai-bottom{opacity:0;transform:none;transition:opacity .2s ease-out}' +
    '#m2-ai .m2ai-cap{max-width:86%;min-height:2.3em;padding:.45em 1.1em;border-radius:999px;text-align:center;' +
    'font:600 clamp(.8rem,2.4vw,1.02rem)/1.3 "Space Grotesk",Inter,system-ui,sans-serif;color:#f5f3fa;' +
    'background:rgba(20,10,35,.6);border:1px solid rgba(255,255,255,.12);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}' +
    '#m2-ai .m2ai-sound{cursor:pointer;border:1px solid rgba(255,255,255,.2);border-radius:999px;padding:6px 14px;' +
    'font:600 12px Inter,system-ui,sans-serif;color:#fff;background:linear-gradient(90deg,#6d28d9,#db2777);box-shadow:0 6px 20px rgba(219,39,119,.35);' +
    'transition:transform .16s ease-out}' +
    '#m2-ai .m2ai-sound:active{transform:scale(.97)}' +
    '#m2-ai .m2ai-sound[hidden]{display:none}';

  // ---------------------------------------------------------------- utilidades
  function gauss(dx, dy, sx, sy) { return Math.exp(-(dx * dx) / (2 * sx * sx) - (dy * dy) / (2 * sy * sy)); }
  function smooth(a, b, x) { var t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function easeOut(x) { return 1 - Math.pow(1 - x, 5); }               // equivalente prático ao cubic-bezier(0.23,1,0.32,1)
  function easeInOut(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }

  // ---------------------------------------------------------------- geometria
  // Cabeça: lat -π/2 (queixo) .. π/2 (topo); lon 0 = frente (+z)
  function head(lat, lon) {
    var y = Math.sin(lat), r = Math.cos(lat);
    var sx = Math.sin(lon) * r, sz = Math.cos(lon) * r;
    var w = y > -0.1 ? 0.76 - Math.max(0, y - 0.35) * 0.16 : 0.76 - Math.pow(-0.1 - y, 1.7) * 0.44;
    var front = sz > 0 ? Math.pow(sz, 0.62) : sz * 1.18;     // frente mais achatada; nuca um pouco mais funda
    var X = sx * w, Y = y > 0 ? y * 0.98 : y * 1.1, Z = front * w;

    var f = Math.pow(Math.max(0, sz), 1.5);                  // peso das feições (só na frente)
    var u = X / 0.76, v = Y, au = Math.abs(u);
    Z -= f * 0.21 * gauss(au - 0.34, v - 0.13, 0.12, 0.075);   // órbitas dos olhos
    Z += f * 0.03 * gauss(au - 0.34, v - 0.12, 0.05, 0.03);    // globo ocular
    Z += f * 0.09 * gauss(au - 0.3, v - 0.3, 0.2, 0.045);      // sobrancelhas
    var t = smooth(0.26, -0.22, v);                            // nariz
    if (v < 0.28 && v > -0.3) Z += f * (0.04 + 0.22 * t * t) * gauss(u, 0, 0.07 + 0.07 * t, 1) * smooth(-0.3, -0.2, v);
    Z += f * 0.07 * gauss(au - 0.12, v + 0.22, 0.05, 0.045);   // asas do nariz
    Z -= f * 0.05 * gauss(au - 0.2, v + 0.3, 0.07, 0.06);      // sulco ao lado do nariz
    Z += f * 0.06 * gauss(au - 0.47, v + 0.03, 0.14, 0.1);     // maçãs do rosto
    Z += f * 0.1 * gauss(u, v + 0.42, 0.17, 0.035);            // lábio superior
    Z += f * 0.1 * gauss(u, v + 0.53, 0.15, 0.04);             // lábio inferior
    Z -= f * 0.06 * gauss(u, v + 0.47, 0.2, 0.013);            // linha da boca
    Z -= f * 0.04 * gauss(u, v + 0.62, 0.15, 0.03);            // vinco abaixo do lábio
    Z += f * 0.09 * gauss(u, v + 0.82, 0.16, 0.08);            // queixo
    // orelhas (pequeno volume nas laterais)
    var ear = gauss(Math.abs(lon) - Math.PI / 2, v - 0.02, 0.16, 0.16);
    X += Math.sign(sx) * 0.07 * ear;
    return { x: X, y: Y, z: Z, u: u, v: v, front: sz };
  }

  // Pescoço: cilindro que entra por baixo da cabeça e se abre um pouco embaixo
  function neck(k, lon) {
    var y = -0.84 - k * 0.72, rad = 0.33 + Math.pow(k, 2) * 0.16;
    return { x: Math.sin(lon) * rad, y: y, z: Math.cos(lon) * rad * 0.9 - 0.26, u: 0, v: y, front: Math.cos(lon) };
  }

  var COLORS = 10, LEVELS = 8;

  // Monta os vértices (com normal) e as arestas da malha
  function buildMesh(nLat, nLon) {
    var V = [], E = [], e = 0.004;
    function addVert(p, q, r) {
      var ax = q.x - p.x, ay = q.y - p.y, az = q.z - p.z, bx = r.x - p.x, by = r.y - p.y, bz = r.z - p.z;
      var nx = by * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by * ax;
      var nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      var cxp = p.x, czp = p.z + 0.06;
      if (nx * cxp + ny * p.y + nz * czp < 0) { nx = -nx; ny = -ny; nz = -nz; }
      var top = clamp01((1.1 - p.y) / 2.7);
      V.push({
        x: p.x, y: p.y, z: p.z, nx: nx, ny: ny, nz: nz,
        jaw: smooth(-0.46, -0.6, p.v) * gauss(p.u, 0, 0.5, 1) * (p.front > 0 ? 1 : 0.3) * (p.y > -0.95 ? 1 : 0),
        col: Math.min(COLORS - 1, Math.floor(top * COLORS)),
        delay: 0.5 * (1 - Math.pow(1 - top, 2))           // onda de cima para baixo, atrasos decrescentes
      });
      return V.length - 1;
    }
    // cabeça
    var grid = [];
    for (var i = 0; i <= nLat; i++) {
      var lat = -Math.PI / 2 * 0.96 + Math.PI * 0.96 * i / nLat, row = [];
      for (var j = 0; j < nLon; j++) {
        var lon = -Math.PI + 2 * Math.PI * j / nLon;
        row.push(addVert(head(lat, lon), head(lat + e, lon), head(lat, lon + e)));
      }
      grid.push(row);
    }
    for (i = 0; i <= nLat; i++) for (j = 0; j < nLon; j++) {
      E.push(grid[i][j], grid[i][(j + 1) % nLon]);                     // linhas horizontais
      if (i < nLat) E.push(grid[i][j], grid[i + 1][j]);                 // linhas verticais
    }
    // pescoço
    var nNeck = Math.round(nLat * 0.28), ng = [];
    for (i = 0; i <= nNeck; i++) {
      var k = i / nNeck, nrow = [];
      for (j = 0; j < nLon; j++) {
        var ln = -Math.PI + 2 * Math.PI * j / nLon;
        nrow.push(addVert(neck(k, ln), neck(k, ln), neck(k, ln + e)));
        var vv = V[V.length - 1];
        vv.nx = Math.sin(ln); vv.ny = 0; vv.nz = Math.cos(ln);           // normal do cilindro
        vv.fade = 1 - k;                                                // o pescoço some aos poucos embaixo
      }
      ng.push(nrow);
    }
    for (i = 0; i <= nNeck; i++) for (j = 0; j < nLon; j++) {
      if (i > 0) E.push(ng[i][j], ng[i][(j + 1) % nLon]);
      if (i < nNeck) E.push(ng[i][j], ng[i + 1][j]);
    }
    // olhos: vértices mais próximos do centro de cada órbita
    var eyes = [-0.34, 0.34].map(function (eu) {
      var best = 0, bd = 1e9;
      for (var m = 0; m < V.length; m++) {
        var vt = V[m];
        if (vt.nz < 0.3) continue;
        var dx = vt.x / 0.76 - eu, dy = vt.y - 0.13, dd = dx * dx + dy * dy;
        if (dd < bd) { bd = dd; best = m; }
      }
      return best;
    });
    return { V: V, E: new Uint32Array(E), eyes: eyes };
  }

  // degradê ciano → roxo → rosa (cores do site)
  var STOPS = [[56, 189, 248], [139, 92, 246], [236, 72, 153]];
  function gradient(t) {
    var k = t < 0.5 ? 0 : 1, l = t < 0.5 ? t * 2 : (t - 0.5) * 2;
    var a = STOPS[k], b = STOPS[k + 1];
    return [a[0] + (b[0] - a[0]) * l, a[1] + (b[1] - a[1]) * l, a[2] + (b[2] - a[2]) * l];
  }
  var GLOW = [], CORE = [];
  for (var ci = 0; ci < COLORS; ci++) {
    var base = gradient(ci / (COLORS - 1));
    for (var li = 0; li < LEVELS; li++) {
      var lv = (li + 1) / LEVELS, wm = lv * 0.35;
      var rgb = Math.round(base[0] + (255 - base[0]) * wm) + ',' + Math.round(base[1] + (255 - base[1]) * wm) + ',' + Math.round(base[2] + (255 - base[2]) * wm);
      GLOW.push('rgba(' + base.map(Math.round).join(',') + ',' + (lv * 0.22).toFixed(3) + ')');
      CORE.push('rgba(' + rgb + ',' + Math.min(1, lv * 1.1).toFixed(3) + ')');
    }
  }

  // ---------------------------------------------------------------- início
  function whenHydrated(el, cb) {
    var tries = 0;
    (function check() {
      var ok = Object.keys(el).some(function (k) { return k.indexOf('__reactFiber') === 0; });
      if (ok || tries++ > 60) cb(); else setTimeout(check, 100);
    })();
  }

  function start() {
    var lockup = document.querySelector('.hero-logo-lockup');
    if (!lockup) { setLogo(LOGO_SHOW); return; }
    var box = lockup.closest('.aspect-square') || lockup.parentElement.parentElement;
    whenHydrated(lockup, function () {
      // monta a malha antes, num momento ocioso, para não travar o primeiro quadro
      var mesh = null;
      var build = function () { if (!mesh) mesh = window.innerWidth < 700 ? buildMesh(48, 64) : buildMesh(62, 88); };
      (window.requestIdleCallback || function (fn) { return setTimeout(fn, 200); })(build);
      var io = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        build();
        play(box, mesh);
      }, { threshold: 0.45 });
      io.observe(box);
    });
  }

  function play(box, mesh) {
    if (!document.getElementById('m2-ai-css')) {
      var st = document.createElement('style');
      st.id = 'm2-ai-css';
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    var ov = document.createElement('div');
    ov.id = 'm2-ai';
    ov.title = 'Clique para pular';
    ov.innerHTML = '<canvas aria-hidden="true"></canvas>' +
      '<div class="m2ai-bottom"><div class="m2ai-cap" aria-live="polite"><span class="m2ai-txt"></span></div>' +
      '<button type="button" class="m2ai-sound" hidden>🔊 Ouvir</button></div>';
    box.appendChild(ov);

    var canvas = ov.querySelector('canvas');
    var ctx = canvas.getContext('2d');
    var txt = ov.querySelector('.m2ai-txt');
    var soundBtn = ov.querySelector('.m2ai-sound');
    var V = mesh.V, E = mesh.E, nV = V.length;

    // posição projetada e intensidade de cada vértice, recalculadas a cada quadro
    var PX = new Float32Array(nV), PY = new Float32Array(nV), PA = new Float32Array(nV);
    // lotes de desenho: uma cor + um nível de brilho por lote (um stroke por lote, não por linha)
    var NB = COLORS * LEVELS, maxSeg = E.length / 2;
    var BA = [], bn = new Int32Array(NB);
    for (var k = 0; k < NB; k++) BA.push(new Uint32Array(maxSeg));

    // triângulos luminosos em volta (decoração)
    var tris = [];
    for (var t = 0; t < 5; t++) tris.push({ a: t / 5 * Math.PI * 2 + 0.4, r: 0.4 + (t % 2) * 0.05, s: 0.8 + (t % 3) * 0.2, p: t * 1.3 });

    var dpr = Math.min(window.devicePixelRatio || 1, 2), W = 0, H = 0;
    function resize() {
      var r = box.getBoundingClientRect();
      W = canvas.width = Math.round(r.width * dpr);
      H = canvas.height = Math.round(r.height * dpr);
    }
    resize();
    window.addEventListener('resize', resize);

    var phase = 'in', phaseStart = performance.now(), open = 0, targetOpen = 0, done = false, raf = 0;
    var timers = [];
    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }

    // ---- voz + leitura do volume para mexer a boca
    var audio = new Audio(VOICE_SRC);
    audio.preload = 'auto';
    var analyser = null, buf = null, voiceOn = false, ac = null;
    function hookAnalyser() {
      if (ac && ac.state === 'suspended') ac.resume();
      if (analyser) return;
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        ac = new AC();
        var src = ac.createMediaElementSource(audio);
        analyser = ac.createAnalyser();
        analyser.fftSize = 512;
        buf = new Uint8Array(analyser.fftSize);
        src.connect(analyser); analyser.connect(ac.destination);
        if (ac.state === 'suspended') ac.resume();
      } catch (e) { analyser = null; }
    }
    function voiceLevel() {
      if (!analyser || audio.paused) return 0;
      analyser.getByteTimeDomainData(buf);
      var sum = 0;
      for (var i = 0; i < buf.length; i++) { var v = (buf[i] - 128) / 128; sum += v * v; }
      return Math.min(1, Math.sqrt(sum / buf.length) * 5);
    }

    // ---- legenda (no ritmo da voz quando houver som; senão, no próprio ritmo)
    var typeTimer = 0;
    function type(totalMs) {
      clearInterval(typeTimer);
      var i = 0, step = Math.max(25, totalMs / LINE.length);
      txt.textContent = '';
      typeTimer = setInterval(function () {
        if (i >= LINE.length) { clearInterval(typeTimer); if (!voiceOn) targetOpen = 0; return; }
        var ch = LINE.charAt(i++);
        txt.textContent += ch;
        if (!voiceOn) targetOpen = /[aeiouáéíóúãõâêô]/i.test(ch) ? 0.6 + Math.random() * 0.4 : (/[\s.,!?]/.test(ch) ? 0 : 0.25);
      }, step);
    }

    function startVoice() {
      voiceOn = true;
      type((audio.duration || 3) * 900);
      audio.onended = function () { later(finish, 300); };
    }

    function speak() {
      ov.classList.add('talk');
      var p = null;
      try { hookAnalyser(); audio.currentTime = 0; p = audio.play(); } catch (e) {}
      if (p && p.then) {
        p.then(startVoice).catch(function () {
          // navegador bloqueou som automático: legenda + botão "Ouvir", com tempo para clicar
          soundBtn.hidden = false;
          type(2600);
          later(function () { if (!voiceOn) finish(); }, 7500);
        });
      } else {
        type(2600);
        later(finish, 4000);
      }
    }

    soundBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      soundBtn.hidden = true;
      timers.forEach(clearTimeout); timers = [];
      hookAnalyser();
      audio.currentTime = 0;
      audio.play().then(startVoice).catch(function () { later(finish, 600); });
    });

    function finish() {
      if (done) return;
      done = true;
      timers.forEach(clearTimeout);
      clearInterval(typeTimer);
      clearTimeout(safety);
      try { sessionStorage.setItem(SEEN_KEY, '1'); } catch (e) {}
      targetOpen = 0;
      phase = 'out'; phaseStart = performance.now();
      ov.classList.add('out');
      later(function () { setLogo(LOGO_SHOW); }, 250);   // o logo entra enquanto a malha converge (sobreposição)
      setTimeout(function () {
        cancelAnimationFrame(raf);
        window.removeEventListener('resize', resize);
        try { audio.pause(); } catch (e) {}
        ov.remove();
      }, 900);
    }
    ov.addEventListener('click', finish);

    // ---- desenho
    function frame(now) {
      raf = requestAnimationFrame(frame);
      var el = (now - phaseStart) / 1000;
      var outP = phase === 'out' ? easeInOut(clamp01(el / 0.7)) : 0;

      if (voiceOn) targetOpen = voiceLevel();
      open += (targetOpen - open) * 0.35;

      var yaw = -0.3 + Math.sin(now / 2800) * 0.38;    // gira devagar de um lado para o outro
      var pitch = 0.1 + Math.sin(now / 3900) * 0.05;
      var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      var scale = Math.min(W, H) * 0.27, cx = W / 2, cyy = H * 0.4 + (H * 0.1) * outP;
      var shrink = 1 - outP * 0.92;

      // vértices: posição na tela + intensidade (só o que está virado para quem olha)
      for (var i = 0; i < nV; i++) {
        var p = V[i];
        var inP = phase === 'in' ? easeOut(clamp01((el - p.delay) / 0.6)) : 1;
        var spread = 1 + (1 - inP) * 0.1;
        var x = p.x * spread * shrink, y = (p.y - p.jaw * open * 0.12 - (1 - inP) * 0.18) * shrink, z = p.z * spread * shrink;
        var x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
        var y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
        var persp = 3.4 / (3.4 - z2);
        PX[i] = cx + x1 * scale * persp;
        PY[i] = cyy - y1 * scale * persp;
        var nx1 = p.nx * cy + p.nz * sy, nz1 = -p.nx * sy + p.nz * cy;
        var ny1 = p.ny * cp - nz1 * sp, nz2 = p.ny * sp + nz1 * cp;
        var face = smooth(-0.08, 0.35, nz2) * (p.y < -0.72 ? smooth(-0.85, -0.4, ny1) : 1);   // somem as linhas de trás e as de baixo do queixo
        var diff = Math.max(0, nx1 * -0.45 + ny1 * 0.5 + nz2 * 0.74);
        var light = 0.3 + 0.75 * diff * diff + 0.35 * Math.pow(1 - Math.abs(nz2), 3);
        PA[i] = Math.min(1, light) * face * inP * (1 - outP) * (p.fade === undefined ? 1 : p.fade);
      }

      // arestas em lotes
      bn.fill(0);
      for (var s = 0, ns = E.length; s < ns; s += 2) {
        var a = E[s], b = E[s + 1];
        var alpha = PA[a] < PA[b] ? PA[a] : PA[b];
        var lvl = Math.min(LEVELS - 1, Math.floor(alpha * LEVELS));
        if (lvl < 1) continue;
        var bi = V[a].col * LEVELS + lvl;
        BA[bi][bn[bi]++] = s;
      }

      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      // 1ª passada: brilho largo e suave; 2ª: linha fina e nítida
      for (var pass = 0; pass < 2; pass++) {
        ctx.lineWidth = (pass ? 0.9 : 4) * dpr;
        var styles = pass ? CORE : GLOW;
        for (var bb = 0; bb < NB; bb++) {
          var count = bn[bb];
          if (!count) continue;
          ctx.strokeStyle = styles[bb];
          ctx.beginPath();
          var list = BA[bb];
          for (var c = 0; c < count; c++) {
            var si = list[c], va = E[si], vb = E[si + 1];
            ctx.moveTo(PX[va], PY[va]);
            ctx.lineTo(PX[vb], PY[vb]);
          }
          ctx.stroke();
        }
      }

      // olhos acesos
      for (var q = 0; q < 2; q++) {
        var ei = mesh.eyes[q], ea = PA[ei];
        if (ea < 0.05) continue;
        var rr = scale * 0.11;
        var g = ctx.createRadialGradient(PX[ei], PY[ei], 0, PX[ei], PY[ei], rr);
        g.addColorStop(0, 'rgba(224,242,254,' + (0.9 * ea).toFixed(3) + ')');
        g.addColorStop(0.3, 'rgba(56,189,248,' + (0.45 * ea).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.fillStyle = g;
        ctx.fillRect(PX[ei] - rr, PY[ei] - rr, rr * 2, rr * 2);
      }

      // triângulos luminosos flutuando em volta, apontando para a cabeça (decoração: só opacidade)
      var triA = (phase === 'in' ? clamp01(el / 0.6) : 1 - outP) * 0.8;
      if (triA > 0.01) {
        for (var m = 0; m < tris.length; m++) {
          var tr = tris[m], ang = tr.a + now / 9000;
          var tx = W / 2 + Math.cos(ang) * W * tr.r, ty = H * 0.44 + Math.sin(ang) * H * tr.r * 0.9 + Math.sin(now / 1300 + tr.p) * 4 * dpr;
          var dir = Math.atan2(H * 0.44 - ty, W / 2 - tx), sz = 9 * dpr * tr.s;
          ctx.save();
          ctx.translate(tx, ty); ctx.rotate(dir);
          ctx.beginPath(); ctx.moveTo(sz, 0); ctx.lineTo(-sz * 0.7, sz * 0.7); ctx.lineTo(-sz * 0.7, -sz * 0.7); ctx.closePath();
          ctx.fillStyle = 'rgba(99,102,241,' + (0.25 * triA).toFixed(3) + ')';
          ctx.shadowColor = 'rgba(56,189,248,' + triA.toFixed(3) + ')';
          ctx.shadowBlur = 14 * dpr;
          ctx.fill();
          ctx.lineWidth = 1.2 * dpr;
          ctx.strokeStyle = 'rgba(125,211,252,' + triA.toFixed(3) + ')';
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    raf = requestAnimationFrame(frame);
    later(speak, 1100);   // a fala começa quando a onda de entrada assenta
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
