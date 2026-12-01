/*
 * M2 Comunicação — intro do topo: uma cabeça de IA em malha wireframe neon diz
 * "Olá! Bem-vindo à M2 Comunicação." e depois converge para o centro, virando o logo M2.
 *
 * Visual: a cabeça vem de um escaneamento 3D real (assets/m2-head.bin, gerado a partir do
 * modelo "Infinite, 3D Head Scan" de Lee Perry-Smith — CC BY 3.0, ver Termos de Uso). Sobre ele
 * são traçadas curvas de nível horizontais e verticais (como um mapa topográfico), desenhadas num
 * <canvas> com brilho neon nas cores do site, olhos acesos e triângulos luminosos em volta.
 * Só as linhas viradas para quem olha aparecem.
 *
 * Coreografia (princípios de animação do Emil Kowalski):
 *   Malha (principal)        0ms       ~1100ms  linhas acendem numa onda de cima p/ baixo, atrasos decrescentes, ease-out forte
 *   Triângulos (decoração)   0ms       600ms    só opacidade, junto com a malha
 *   Legenda (apoio)          com a voz 400ms    opacidade + 8px de subida, sincronizada ao início da fala
 *   Boca / brilho            durante a fala     mandíbula desce e a malha pulsa conforme o volume real da voz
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
  var HEAD_SRC = '/assets/m2-head.bin';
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
  if (seen || !window.HTMLCanvasElement || !window.fetch) { setLogo(LOGO_SHOW.replace(/transition:[^}]*/, 'transition:none')); return; }
  if (reduce) { setLogo(LOGO_FADE); return; }

  // com JS ativo, quem controla a hora de mostrar o logo é este script (sem o fallback de tempo)
  setLogo(LOGO_HIDDEN);
  var safety = setTimeout(function () { setLogo(LOGO_SHOW); }, 20000);

  // ---------------------------------------------------------------- estilos
  var CSS =
    '#m2-ai{position:absolute;inset:0;z-index:5;cursor:pointer}' +
    '#m2-ai canvas{position:absolute;inset:0;width:100%;height:100%;filter:drop-shadow(0 0 5px rgba(167,139,250,.85))}' +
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

  // ---------------------------------------------------------------- modelo 3D
  // m2-head.bin: 'M2H1', nV (u32), nI (u32), escala (f32), posições Int16[nV*3], normais Int8[nV*3], índices Uint16[nI]
  // Coordenadas do modelo: y para cima, rosto para +z; queixo ≈ y -1, nariz ≈ y 1, topo ≈ y 4, pescoço até y -4.
  function decodeHead(buf) {
    var dv = new DataView(buf);
    if (dv.getUint32(0, true) !== 0x3148324d) throw new Error('m2-head.bin inválido');
    var nV = dv.getUint32(4, true), nI = dv.getUint32(8, true), S = dv.getFloat32(12, true);
    var off = 16;
    var qp = new Int16Array(buf, off, nV * 3); off += nV * 6;
    var qn = new Int8Array(buf, off, nV * 3); off += nV * 3; if (off % 2) off++;
    var idx = new Uint16Array(buf, off, nI);
    var P = new Float32Array(nV * 3), N = new Float32Array(nV * 3);
    for (var i = 0; i < nV * 3; i++) { P[i] = qp[i] / 32767 * S; N[i] = qn[i] / 127; }
    return { P: P, N: N, I: idx, nV: nV };
  }

  var COLORS = 10, LEVELS = 8;
  var K = 0.44, Y0 = 1.0;   // escala e centro vertical para o espaço do desenho (cabeça ≈ 2.2 de altura)

  // Traça curvas de nível horizontais (altura) e verticais (ângulo em volta da cabeça) sobre os triângulos
  function buildContours(h, nY, nPhi) {
    var P = h.P, N = h.N, I = h.I;
    var stepY = 8 / nY, stepPhi = Math.PI * 2 / nPhi;
    var seg = [];   // x1,y1,z1,x2,y2,z2,nx,ny,nz,col,delay,fade,jaw1,jaw2
    function vtx(k) { return [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]]; }
    function jawW(p) {      // quanto este ponto acompanha a mandíbula (abaixo da boca, na frente)
      return smooth(-0.3, -0.85, p[1]) * smooth(-1.75, -1.2, p[1]) * gauss(p[0], 0, 0.95, 1) * smooth(0.6, 1.4, p[2]);
    }
    function emit(a, b, n) {
      var my = (a[1] + b[1]) / 2;
      var fade = smooth(-2.15, -1.45, my);                     // pescoço some embaixo; ombros ficam de fora
      if (fade <= 0.02) return;
      if (n[2] * 0.7 + Math.abs(n[0]) * 0.72 < -0.05) return;  // nuca: nunca fica virada para quem olha
      var top = clamp01((4 - my) / 7.5);
      seg.push(
        a[0] * K, (a[1] - Y0) * K, a[2] * K, b[0] * K, (b[1] - Y0) * K, b[2] * K,
        n[0], n[1], n[2],
        Math.min(COLORS - 1, Math.floor(top * COLORS)),
        0.5 * (1 - Math.pow(1 - top, 2)),                      // onda de cima para baixo, atrasos decrescentes
        fade,
        jawW(a), jawW(b)
      );
    }
    function slice(p, v, levels0, step, n) {
      // p: 3 vértices; v: valor do campo em cada um; corta nos níveis múltiplos de step
      var lo = Math.min(v[0], v[1], v[2]), hi = Math.max(v[0], v[1], v[2]);
      for (var L = Math.ceil((lo - levels0) / step) * step + levels0; L < hi; L += step) {
        var pts = [];
        for (var e = 0; e < 3; e++) {
          var a = e, b = (e + 1) % 3, va = v[a] - L, vb = v[b] - L;
          if ((va < 0) !== (vb < 0)) {
            var t = va / (va - vb);
            pts.push([p[a][0] + (p[b][0] - p[a][0]) * t, p[a][1] + (p[b][1] - p[a][1]) * t, p[a][2] + (p[b][2] - p[a][2]) * t]);
          }
        }
        if (pts.length === 2) emit(pts[0], pts[1], n);
      }
    }
    for (var t = 0; t < I.length; t += 3) {
      var ia = I[t], ib = I[t + 1], ic = I[t + 2];
      var p = [vtx(ia), vtx(ib), vtx(ic)];
      // normal do triângulo, orientada como as normais do modelo
      var ux = p[1][0] - p[0][0], uy = p[1][1] - p[0][1], uz = p[1][2] - p[0][2];
      var wx = p[2][0] - p[0][0], wy = p[2][1] - p[0][1], wz = p[2][2] - p[0][2];
      var nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      var nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      var mx = N[ia * 3] + N[ib * 3] + N[ic * 3], my = N[ia * 3 + 1] + N[ib * 3 + 1] + N[ic * 3 + 1], mz = N[ia * 3 + 2] + N[ib * 3 + 2] + N[ic * 3 + 2];
      // descarta o interior da boca e das narinas (superfícies internas do escaneamento)
      var gx = (p[0][0] + p[1][0] + p[2][0]) / 3, gy = (p[0][1] + p[1][1] + p[2][1]) / 3, gz = (p[0][2] + p[1][2] + p[2][2]) / 3;
      if (mz < 0 && gz > 0.5) continue;                                                  // virado para dentro, na frente do rosto
      if (Math.abs(gx + 0.05) < 0.9 && gy > -0.38 && gy < 0.06 && gz < 2.0 && gz > 0) continue;   // dentes e fundo da boca
      if (nx * mx + ny * my + nz * mz < 0) { nx = -nx; ny = -ny; nz = -nz; }
      var n = [nx, ny, nz];
      if (Math.abs(ny) < 0.72) slice(p, [p[0][1], p[1][1], p[2][1]], 0, stepY, n);   // linhas horizontais (pula superfícies quase planas, como os lábios)
      var ph = [Math.atan2(p[0][0], p[0][2]), Math.atan2(p[1][0], p[1][2]), Math.atan2(p[2][0], p[2][2])];
      if (Math.max(ph[0], ph[1], ph[2]) - Math.min(ph[0], ph[1], ph[2]) < Math.PI) slice(p, ph, 0, stepPhi, n);   // linhas verticais
    }
    // olhos: centro de cada globo ocular no modelo
    var eyes = [[-0.55, 1.8, 1.9], [0.45, 1.82, 1.9]].map(function (e) { return [e[0] * K, (e[1] - Y0) * K, e[2] * K]; });
    return { S: new Float32Array(seg), n: seg.length / 14, eyes: eyes };
  }

  // degradê ciano → roxo → rosa (cores do site)
  var STOPS = [[56, 189, 248], [139, 92, 246], [236, 72, 153]];
  function gradient(t) {
    var k = t < 0.5 ? 0 : 1, l = t < 0.5 ? t * 2 : (t - 0.5) * 2;
    var a = STOPS[k], b = STOPS[k + 1];
    return [a[0] + (b[0] - a[0]) * l, a[1] + (b[1] - a[1]) * l, a[2] + (b[2] - a[2]) * l];
  }
  var CORE = [];
  for (var ci = 0; ci < COLORS; ci++) {
    var base = gradient(ci / (COLORS - 1));
    for (var li = 0; li < LEVELS; li++) {
      var lv = (li + 1) / LEVELS, wm = lv * 0.4;
      var rgb = Math.round(base[0] + (255 - base[0]) * wm) + ',' + Math.round(base[1] + (255 - base[1]) * wm) + ',' + Math.round(base[2] + (255 - base[2]) * wm);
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
      // baixa o modelo e traça as linhas antes, num momento ocioso, para não travar o primeiro quadro
      var mesh = null, visible = false;
      fetch(HEAD_SRC).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(function (buf) {
        var head = decodeHead(buf);
        (window.requestIdleCallback || function (fn) { return setTimeout(fn, 50); })(function () {
          mesh = window.innerWidth < 700 ? buildContours(head, 52, 66) : buildContours(head, 66, 90);
          if (visible) play(box, mesh);
        });
      }).catch(function () { clearTimeout(safety); setLogo(LOGO_SHOW); });
      var io = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        visible = true;
        if (mesh) play(box, mesh);
      }, { threshold: 0.45 });
      io.observe(box);
    });
  }

  function play(box, mesh) {
    if (document.getElementById('m2-ai')) return;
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
    var S = mesh.S, nS = mesh.n;

    // posição projetada das pontas de cada linha (recalculada a cada quadro)
    var AX = new Float32Array(nS), AY = new Float32Array(nS), BX = new Float32Array(nS), BY = new Float32Array(nS);
    // lotes de desenho: uma cor + um nível de brilho por lote (um stroke por lote, não por linha)
    var NB = COLORS * LEVELS, BA = [], bn = new Int32Array(NB);
    for (var k = 0; k < NB; k++) BA.push(new Uint32Array(nS));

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

      var yaw = -0.35 + Math.sin(now / 2800) * 0.42;   // gira devagar de um lado para o outro
      var pitch = 0.06 + Math.sin(now / 3900) * 0.05;
      var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      var scale = Math.min(W, H) * 0.25, cx = W / 2, cyy = H * 0.42 + (H * 0.08) * outP;
      var shrink = 1 - outP * 0.92, jawDrop = open * 0.09, pulse = 1 + open * 0.35;

      function proj(x, y, z, out, i) {
        var x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
        var y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
        var persp = 3.6 / (3.6 - z2);
        out[0][i] = cx + x1 * scale * persp;
        out[1][i] = cyy - y1 * scale * persp;
      }
      var OA = [AX, AY], OB = [BX, BY];

      bn.fill(0);
      for (var i = 0, o = 0; i < nS; i++, o += 14) {
        var delay = S[o + 10];
        var inP = phase === 'in' ? easeOut(clamp01((el - delay) / 0.6)) : 1;
        if (inP <= 0) continue;
        // normal → visibilidade e luz
        var nx = S[o + 6], ny = S[o + 7], nz = S[o + 8];
        var nx1 = nx * cy + nz * sy, nz1 = -nx * sy + nz * cy;
        var ny1 = ny * cp - nz1 * sp, nz2 = ny * sp + nz1 * cp;
        var face = smooth(-0.05, 0.3, nz2);                  // linhas de trás somem (sem "atravessar" a cabeça)
        if (face <= 0) continue;
        var diff = Math.max(0, nx1 * -0.45 + ny1 * 0.5 + nz2 * 0.74);
        var light = (0.32 + 0.7 * diff * diff + 0.3 * Math.pow(1 - nz2, 3)) * pulse;
        var alpha = Math.min(1, light) * face * inP * (1 - outP) * S[o + 11];
        var lvl = Math.min(LEVELS - 1, Math.floor(alpha * LEVELS));
        if (lvl < 1) continue;
        var spread = (1 + (1 - inP) * 0.1) * shrink, lift = (1 - inP) * 0.16;
        proj(S[o] * spread, (S[o + 1] - S[o + 12] * jawDrop - lift) * shrink, S[o + 2] * spread, OA, i);
        proj(S[o + 3] * spread, (S[o + 4] - S[o + 13] * jawDrop - lift) * shrink, S[o + 5] * spread, OB, i);
        var bi = S[o + 9] * LEVELS + lvl;
        BA[bi][bn[bi]++] = i;
      }

      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      // linhas finas e nítidas; o brilho neon vem do filtro CSS do canvas
      ctx.lineWidth = 0.9 * dpr;
      for (var bb = 0; bb < NB; bb++) {
        var count = bn[bb];
        if (!count) continue;
        ctx.strokeStyle = CORE[bb];
        ctx.beginPath();
        var list = BA[bb];
        for (var c = 0; c < count; c++) {
          var si = list[c];
          ctx.moveTo(AX[si], AY[si]);
          ctx.lineTo(BX[si], BY[si]);
        }
        ctx.stroke();
      }

      // olhos acesos
      var eyeA = (phase === 'in' ? clamp01((el - 0.5) / 0.5) : 1) * (1 - outP);
      for (var q = 0; q < 2; q++) {
        var e3 = mesh.eyes[q];
        var ex1 = e3[0] * cy + e3[2] * sy, ez1 = -e3[0] * sy + e3[2] * cy;
        var ey1 = e3[1] * cp - ez1 * sp, ez2 = e3[1] * sp + ez1 * cp;
        // cada olho "olha" um pouco para fora; some quando a cabeça gira e ele fica de costas
        var enx = q ? 0.35 : -0.35, enz = 0.94;
        var ea = eyeA * smooth(0.15, 0.5, -enx * sy + enz * cy);
        if (ea < 0.05) continue;
        var ps = 3.6 / (3.6 - ez2), ex = cx + ex1 * scale * ps * shrink, ey = cyy - ey1 * scale * ps * shrink;
        var rr = scale * 0.09;
        var g = ctx.createRadialGradient(ex, ey, 0, ex, ey, rr);
        g.addColorStop(0, 'rgba(224,242,254,' + (0.95 * ea).toFixed(3) + ')');
        g.addColorStop(0.28, 'rgba(56,189,248,' + (0.5 * ea).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.fillStyle = g;
        ctx.fillRect(ex - rr, ey - rr, rr * 2, rr * 2);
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
