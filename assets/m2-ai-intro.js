/*
 * M2 Comunicação — intro do topo: um rosto 3D feito de partículas de luz diz
 * "Olá! Bem-vindo à M2 Comunicação." e depois converge para o centro, virando o logo M2.
 *
 * Coreografia (seguindo os princípios de animação do Emil Kowalski):
 *   Rosto (principal)    0ms     ~1100ms  partículas sobem e acendem numa onda de cima p/ baixo, atrasos decrescentes, ease-out forte
 *   Poeira (decoração)   0ms     600ms    só opacidade, junto com o rosto
 *   Legenda (apoio)      com a voz 400ms  opacidade + 8px de subida, sincronizada ao início da fala
 *   Boca                 durante a fala   abre conforme o volume real da voz
 *   Saída do rosto       fim da fala +300ms  700ms  partículas convergem p/ o centro e apagam (ease-in-out, movimento na tela)
 *   Logo M2              saída +250ms     700ms  opacidade + scale(.92 → 1), ease-out forte — sobreposto à saída (crossfade)
 *   Legenda (saída)      junto com a saída 200ms  só opacidade
 *
 * - A voz (assets/m2-ai-voz.mp3) toca se o navegador permitir som automático; se não,
 *   aparece o botão "Ouvir" e a boca acompanha a legenda.
 * - Começa quando o círculo do logo fica visível; toca uma vez por sessão; clique pula.
 * - "Reduzir movimento" no sistema: sem rosto, o logo só aparece com um fade.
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
    '#m2-ai .m2ai-bottom{position:absolute;left:0;right:0;bottom:9%;display:flex;flex-direction:column;align-items:center;gap:10px;' +
    'opacity:0;transform:translateY(8px);transition:opacity .4s ' + EASE_OUT + ',transform .4s ' + EASE_OUT + '}' +
    '#m2-ai.talk .m2ai-bottom{opacity:1;transform:none}' +
    '#m2-ai.out .m2ai-bottom{opacity:0;transform:none;transition:opacity .2s ease-out}' +
    '#m2-ai .m2ai-cap{max-width:86%;min-height:2.3em;padding:.45em 1.1em;border-radius:999px;text-align:center;' +
    'font:600 clamp(.8rem,2.4vw,1.02rem)/1.3 "Space Grotesk",Inter,system-ui,sans-serif;color:#f5f3fa;' +
    'background:rgba(20,10,35,.55);border:1px solid rgba(255,255,255,.12);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}' +
    '#m2-ai .m2ai-sound{cursor:pointer;border:1px solid rgba(255,255,255,.2);border-radius:999px;padding:6px 14px;' +
    'font:600 12px Inter,system-ui,sans-serif;color:#fff;background:linear-gradient(90deg,#6d28d9,#db2777);box-shadow:0 6px 20px rgba(219,39,119,.35);' +
    'transition:transform .16s ease-out}' +
    '#m2-ai .m2ai-sound:active{transform:scale(.97)}' +
    '#m2-ai .m2ai-sound[hidden]{display:none}';

  // ---------------------------------------------------------------- geometria do rosto
  function gauss(dx, dy, sx, sy) { return Math.exp(-(dx * dx) / (2 * sx * sx) - (dy * dy) / (2 * sy * sy)); }
  function smooth(a, b, x) { var t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function easeOut(x) { return 1 - Math.pow(1 - x, 5); }               // equivalente prático ao cubic-bezier(0.23,1,0.32,1)
  function easeInOut(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }

  // Superfície da cabeça: lat -π/2 (queixo) .. π/2 (topo); lon 0 = frente (+z)
  function surface(lat, lon) {
    var y = Math.sin(lat), r = Math.cos(lat);
    var sx = Math.sin(lon) * r, sz = Math.cos(lon) * r;
    // silhueta: testa larga, maçãs largas, mandíbula afinando até o queixo
    var w = y > -0.1 ? 0.76 - Math.max(0, y - 0.5) * 0.42 : 0.76 - Math.pow(-0.1 - y, 1.7) * 0.46;
    var front = sz > 0 ? Math.pow(sz, 0.62) : sz;     // frente mais achatada, como um rosto real
    var X = sx * w, Y = y * 1.1, Z = front * w * 1.0;

    var f = Math.pow(Math.max(0, sz), 1.5);           // peso das feições (só na frente)
    var u = X / 0.76, v = Y, au = Math.abs(u);
    Z -= f * 0.21 * gauss(au - 0.34, v - 0.13, 0.12, 0.075);   // órbitas dos olhos
    Z += f * 0.03 * gauss(au - 0.34, v - 0.12, 0.05, 0.03);    // globo ocular
    Z += f * 0.09 * gauss(au - 0.3, v - 0.3, 0.2, 0.045);      // sobrancelhas
    var t = smooth(0.26, -0.22, v);                            // nariz: cresce da raiz até a ponta
    if (v < 0.28 && v > -0.3) Z += f * (0.04 + 0.22 * t * t) * gauss(u, 0, 0.07 + 0.07 * t, 1) * smooth(-0.3, -0.2, v);
    Z += f * 0.07 * gauss(au - 0.12, v + 0.22, 0.05, 0.045);   // asas do nariz
    Z -= f * 0.05 * gauss(au - 0.2, v + 0.3, 0.07, 0.06);      // sulco ao lado do nariz
    Z += f * 0.06 * gauss(au - 0.47, v + 0.03, 0.14, 0.1);     // maçãs do rosto
    Z += f * 0.1 * gauss(u, v + 0.42, 0.17, 0.035);            // lábio superior
    Z += f * 0.1 * gauss(u, v + 0.53, 0.15, 0.04);             // lábio inferior
    Z -= f * 0.06 * gauss(u, v + 0.47, 0.2, 0.013);            // linha da boca
    Z -= f * 0.04 * gauss(u, v + 0.62, 0.15, 0.03);            // vinco abaixo do lábio
    Z += f * 0.09 * gauss(u, v + 0.82, 0.16, 0.08);            // queixo
    return { x: X, y: Y, z: Z, u: u, v: v, front: sz };
  }

  var COLORS = 12;   // faixas do degradê
  var LEVELS = 10;   // níveis de brilho (cada combinação vira um lote de desenho)

  function buildFace(rings) {
    var pts = [], e = 0.004;
    for (var i = 0; i < rings; i++) {
      var lat = -Math.PI / 2 * 0.97 + (Math.PI * 0.97) * (i + 0.5) / rings;
      var perRing = Math.max(6, Math.round(rings * 1.25 * Math.cos(lat)));   // mesma densidade em toda a cabeça
      for (var j = 0; j < perRing; j++) {
        var lon = -1.95 + 3.9 * (j + Math.random() * 0.6) / perRing;          // só a "máscara" da frente
        var isFace = Math.abs(lon) < 0.75 && lat > -1.25 && lat < 0.55;
        for (var rep = 0; rep < (isFace ? 3 : 1); rep++) {                     // rosto com 3x mais pontos
          if (rep) lon += (Math.random() - 0.5) * 3.9 / perRing;
          var la = lat + (Math.random() - 0.5) * (Math.PI / rings) * (rep ? 1 : 0.6);
          var p = surface(la, lon);
          // normal da superfície (para iluminar como um objeto 3D)
          var a = surface(la + e, lon), b = surface(la, lon + e);
          var ax = a.x - p.x, ay = a.y - p.y, az = a.z - p.z, bx = b.x - p.x, by = b.y - p.y, bz = b.z - p.z;
          var nx = by * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by * ax;
          var nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
          nx /= nl; ny /= nl; nz /= nl;
          if (nx * p.x + ny * p.y + nz * p.z < 0) { nx = -nx; ny = -ny; nz = -nz; }
          // onda de entrada de cima para baixo, com atrasos que diminuem (lê como onda, não como fila)
          var top = clamp01((1.1 - p.y) / 2.2);
          pts.push({
            x: p.x, y: p.y, z: p.z, nx: nx, ny: ny, nz: nz,
            jaw: smooth(-0.46, -0.6, p.v) * gauss(p.u, 0, 0.5, 1) * (p.front > 0 ? 1 : 0.3),
            col: Math.min(COLORS - 1, Math.floor((1 - top) * COLORS)),
            delay: 0.45 * (1 - Math.pow(1 - top, 2)) + Math.random() * 0.06
          });
        }
      }
    }
    return pts;
  }

  // degradê ciano → roxo → rosa (cores do site); pontos mais iluminados clareiam em direção ao branco
  var STOPS = [[34, 211, 238], [168, 85, 247], [236, 72, 153]];
  function gradient(t) {
    var k = t < 0.5 ? 0 : 1, l = t < 0.5 ? t * 2 : (t - 0.5) * 2;
    var a = STOPS[k], b = STOPS[k + 1];
    return [a[0] + (b[0] - a[0]) * l, a[1] + (b[1] - a[1]) * l, a[2] + (b[2] - a[2]) * l];
  }
  var FILLS = [];
  for (var ci = 0; ci < COLORS; ci++) {
    var base = gradient(ci / (COLORS - 1));
    for (var li = 0; li < LEVELS; li++) {
      var lv = (li + 1) / LEVELS, wmix = lv * 0.55;
      FILLS.push('rgba(' + Math.round(base[0] + (255 - base[0]) * wmix) + ',' + Math.round(base[1] + (255 - base[1]) * wmix) + ',' +
        Math.round(base[2] + (255 - base[2]) * wmix) + ',' + Math.min(1, lv * 1.05).toFixed(2) + ')');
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
      // monta os pontos do rosto antes, num momento ocioso, para não travar o primeiro quadro
      var pts = null;
      var build = function () { if (!pts) pts = buildFace(window.innerWidth < 700 ? 72 : 94); };
      (window.requestIdleCallback || function (fn) { return setTimeout(fn, 200); })(build);
      var io = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        build();
        play(box, pts);
      }, { threshold: 0.45 });
      io.observe(box);
    });
  }

  function play(box, pts) {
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
    var dust = [];
    for (var d = 0; d < 70; d++) dust.push({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, s: Math.random() * 0.6 + 0.2, p: Math.random() * 6.28 });

    // lotes de desenho reaproveitados a cada quadro (um fillStyle por lote, não por ponto)
    var NB = COLORS * LEVELS;
    var bx = [], by = [], bs = [], bn = new Int32Array(NB);
    for (var k = 0; k < NB; k++) { bx.push(new Float32Array(pts.length)); by.push(new Float32Array(pts.length)); bs.push(new Float32Array(pts.length)); }

    var dpr = Math.min(window.devicePixelRatio || 1, 2), W = 0, H = 0;
    function resize() {
      var r = box.getBoundingClientRect();
      W = canvas.width = Math.round(r.width * dpr);
      H = canvas.height = Math.round(r.height * dpr);
    }
    resize();
    window.addEventListener('resize', resize);

    // ---- fases: 'in' (onda de entrada + fala) → 'out' (converge para o centro enquanto o logo entra)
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
      later(function () { setLogo(LOGO_SHOW); }, 250);   // o logo entra enquanto o rosto converge (sobreposição)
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

      var yaw = -1.0 + Math.sin(now / 2600) * 0.1;   // de 3/4, balançando devagar
      var pitch = 0.08 + Math.sin(now / 3700) * 0.04;
      var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      var scale = Math.min(W, H) * 0.3, cx = W / 2 + scale * 0.16 * (1 - outP), cyy = H * 0.44 + (H * 0.06) * outP;
      var size = Math.max(1, 1.25 * dpr);

      bn.fill(0);
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        var inP = phase === 'in' ? easeOut(clamp01((el - p.delay) / 0.65)) : 1;
        if (inP <= 0) continue;
        // entrada: sobe de leve e "fecha" de um pouco mais largo; saída: converge para o centro
        var spread = 1 + (1 - inP) * 0.12, shrink = 1 - outP * 0.92;
        var x = p.x * spread * shrink, y = (p.y - p.jaw * open * 0.12 - (1 - inP) * 0.22) * shrink, z = p.z * spread * shrink;
        var x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
        var y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
        var persp = 3.2 / (3.2 - z2);
        // iluminação: luz vinda da frente-esquerda-alto + brilho nas bordas (silhueta)
        var nx1 = p.nx * cy + p.nz * sy, nz1 = -p.nx * sy + p.nz * cy;
        var ny1 = p.ny * cp - nz1 * sp, nz2 = p.ny * sp + nz1 * cp;
        var diff = Math.pow(Math.max(0, nx1 * -0.55 + ny1 * 0.35 + nz2 * 0.76), 2.4);
        var rim = 1 - Math.abs(nz2); rim = rim * rim * rim;
        var light = (0.22 + 1.0 * diff + 0.6 * rim) * (nz2 > -0.1 ? 1 : 0.12) * inP * (1 - outP);
        var lvl = Math.min(LEVELS - 1, Math.floor(light * LEVELS));
        if (lvl < 1) continue;
        var bi = p.col * LEVELS + lvl, n = bn[bi]++;
        bx[bi][n] = cx + x1 * scale * persp;
        by[bi][n] = cyy - y1 * scale * persp;
        bs[bi][n] = size * persp * (0.65 + 0.9 * diff);
      }

      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      for (var b = 0; b < NB; b++) {
        var count = bn[b];
        if (!count) continue;
        ctx.fillStyle = FILLS[b];
        ctx.beginPath();
        var X = bx[b], Y = by[b], S = bs[b];
        for (var j = 0; j < count; j++) ctx.rect(X[j], Y[j], S[j], S[j]);
        ctx.fill();
      }

      // poeira flutuando em volta (decoração: só opacidade)
      var dustA = phase === 'in' ? clamp01(el / 0.6) : 1 - outP;
      ctx.fillStyle = 'rgba(200,180,255,' + (0.22 * dustA).toFixed(3) + ')';
      ctx.beginPath();
      for (var q = 0; q < dust.length; q++) {
        var dd = dust[q];
        var s2 = size * 1.4 * dd.s;
        ctx.rect(cx + dd.x * W * 0.45, cyy + (dd.y * 0.45 + Math.sin(now / 1400 + dd.p) * 0.02) * H, s2, s2);
      }
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    raf = requestAnimationFrame(frame);
    later(speak, 1100);   // a fala começa quando a onda de entrada assenta
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
