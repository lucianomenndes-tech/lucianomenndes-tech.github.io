/*
 * M2 Comunicação — intro do topo: um rosto holográfico de IA "fala" e depois dá lugar ao logo M2.
 *
 * - Começa quando o círculo do logo fica visível na tela (no celular, só ao rolar até ele).
 * - Toca uma vez por sessão do navegador; clicar no rosto pula direto para o logo.
 * - Quem ativou "reduzir movimento" no sistema vê o logo direto.
 * - O logo fica escondido pela <style id="m2-ai-pre"> do index.html até a intro terminar.
 */
(function () {
  var LINES = [
    'Olá! Eu sou a inteligência da M2.',
    'Vamos transformar atenção em resultado.'
  ];
  var SEEN_KEY = 'm2-ai-intro-seen';
  var LOGO_SHOW = '.hero-logo-lockup{opacity:1;transform:none;transition:opacity .9s ease,transform .9s cubic-bezier(.2,.8,.2,1)}';

  var pre = document.getElementById('m2-ai-pre');
  function showLogo() { if (pre) pre.textContent = LOGO_SHOW; }

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var seen = false;
  try { seen = sessionStorage.getItem(SEEN_KEY) === '1'; } catch (e) {}
  if (reduce || seen) { showLogo(); return; }

  // com JS ativo, quem controla a hora de mostrar o logo é este script (sem o fallback de tempo)
  if (pre) pre.textContent = '.hero-logo-lockup{opacity:0;transform:scale(.6)}';
  var safety = setTimeout(showLogo, 15000);

  var CSS =
    '#m2-ai{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;align-items:center;justify-content:center;' +
    'gap:3%;cursor:pointer;opacity:0;transform:scale(.92);transition:opacity .6s ease,transform .6s ease,filter .6s ease}' +
    '#m2-ai.on{opacity:1;transform:none}' +
    '#m2-ai.out{opacity:0;transform:scale(1.18);filter:blur(10px)}' +
    '#m2-ai .m2ai-face{width:62%;height:auto;overflow:visible;' +
    'filter:drop-shadow(0 0 6px rgba(236,72,153,.7)) drop-shadow(0 0 22px rgba(34,211,238,.35))}' +
    '#m2-ai .m2ai-draw{stroke-dasharray:1;stroke-dashoffset:1}' +
    '#m2-ai.on .m2ai-draw{animation:m2ai-draw 1.3s cubic-bezier(.4,0,.2,1) forwards}' +
    '#m2-ai.on .m2ai-d2{animation-delay:.25s}#m2-ai.on .m2ai-d3{animation-delay:.5s}' +
    '#m2-ai .m2ai-spin{transform-box:fill-box;transform-origin:center;animation:m2ai-spin 14s linear infinite}' +
    '#m2-ai .m2ai-spin.rev{animation-duration:22s;animation-direction:reverse}' +
    '#m2-ai .m2ai-scan{animation:m2ai-scan 2.4s ease-in-out infinite}' +
    '#m2-ai .m2ai-eyes{transform-box:fill-box;transform-origin:center;animation:m2ai-blink 3.6s infinite}' +
    '#m2-ai .m2ai-dot{animation:m2ai-float 3s ease-in-out infinite}' +
    '#m2-ai .m2ai-wave{display:flex;align-items:center;gap:3px;height:22px}' +
    '#m2-ai .m2ai-wave span{width:3px;height:3px;border-radius:2px;background:linear-gradient(#22d3ee,#ec4899);transition:height .09s linear}' +
    '#m2-ai .m2ai-cap{max-width:88%;min-height:2.4em;padding:.45em 1em;border-radius:999px;text-align:center;' +
    'font:600 clamp(.78rem,2.4vw,1rem)/1.3 "Space Grotesk",Inter,system-ui,sans-serif;color:#f5f3fa;' +
    'background:rgba(20,10,35,.55);border:1px solid rgba(255,255,255,.12);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}' +
    '#m2-ai .m2ai-cur{display:inline-block;width:.5em;height:1em;margin-left:2px;vertical-align:-.12em;background:#ec4899;animation:m2ai-cur .8s steps(1) infinite}' +
    '@keyframes m2ai-draw{to{stroke-dashoffset:0}}' +
    '@keyframes m2ai-spin{to{transform:rotate(360deg)}}' +
    '@keyframes m2ai-scan{0%{transform:translateY(-30px);opacity:0}15%{opacity:.9}85%{opacity:.9}100%{transform:translateY(250px);opacity:0}}' +
    '@keyframes m2ai-blink{0%,46%,50%,100%{transform:scaleY(1)}48%{transform:scaleY(.1)}}' +
    '@keyframes m2ai-float{0%,100%{transform:translateY(0);opacity:.35}50%{transform:translateY(-6px);opacity:1}}' +
    '@keyframes m2ai-cur{50%{opacity:0}}';

  // Rosto em linhas de luz (coordenadas do rosto: 200x240, centralizado num quadro 300x300)
  var SVG =
    '<svg class="m2ai-face" viewBox="0 0 300 300" fill="none" stroke-linecap="round" stroke-linejoin="round">' +
    '<defs>' +
    '<linearGradient id="m2aiG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22d3ee"/><stop offset=".5" stop-color="#a855f7"/><stop offset="1" stop-color="#ec4899"/></linearGradient>' +
    '<linearGradient id="m2aiScan" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22d3ee" stop-opacity="0"/><stop offset=".5" stop-color="#22d3ee" stop-opacity=".55"/><stop offset="1" stop-color="#22d3ee" stop-opacity="0"/></linearGradient>' +
    '<clipPath id="m2aiHead"><path d="M100 18C150 18 168 62 166 110C164 160 140 205 100 222C60 205 36 160 34 110C32 62 50 18 100 18Z"/></clipPath>' +
    '</defs>' +
    // anéis HUD
    '<g stroke="url(#m2aiG)" opacity=".55">' +
    '<circle class="m2ai-spin" cx="150" cy="150" r="142" stroke-width="1.2" stroke-dasharray="6 10 40 10"/>' +
    '<circle class="m2ai-spin rev" cx="150" cy="150" r="130" stroke-width="2" stroke-dasharray="2 14" opacity=".8"/>' +
    '</g>' +
    '<g transform="translate(50 28)" stroke="url(#m2aiG)">' +
    // malha holográfica dentro da cabeça
    '<g clip-path="url(#m2aiHead)" stroke-width=".6" opacity=".35">' +
    '<ellipse cx="100" cy="120" rx="22" ry="104"/><ellipse cx="100" cy="120" rx="46" ry="104"/><ellipse cx="100" cy="120" rx="68" ry="104"/>' +
    '<path d="M30 50Q100 58 170 50M30 80Q100 88 170 80M30 140Q100 148 170 140M30 200Q100 208 170 200"/>' +
    '<rect class="m2ai-scan" x="20" y="0" width="160" height="26" fill="url(#m2aiScan)" stroke="none"/>' +
    '</g>' +
    // contorno, sobrancelhas, nariz, maçãs do rosto, pescoço
    '<g stroke-width="2">' +
    '<path class="m2ai-draw" pathLength="1" d="M100 18C150 18 168 62 166 110C164 160 140 205 100 222C60 205 36 160 34 110C32 62 50 18 100 18Z"/>' +
    '<path class="m2ai-draw m2ai-d2" pathLength="1" d="M56 92Q74 80 90 90M144 92Q126 80 110 90"/>' +
    '<path class="m2ai-draw m2ai-d2" pathLength="1" d="M100 106L95 144Q100 150 107 145"/>' +
    '<path class="m2ai-draw m2ai-d3" pathLength="1" d="M46 128Q58 162 80 198M154 128Q142 162 120 198" stroke-width="1" opacity=".6"/>' +
    '<path class="m2ai-draw m2ai-d3" pathLength="1" d="M78 214L72 240M122 214L128 240" stroke-width="1.4"/>' +
    '</g>' +
    // olhos (piscam)
    '<g class="m2ai-eyes">' +
    '<path class="m2ai-draw m2ai-d2" pathLength="1" stroke-width="1.8" d="M58 108Q75 97 92 108Q75 117 58 108ZM108 108Q125 97 142 108Q125 117 108 108Z"/>' +
    '<circle cx="75" cy="107.5" r="5" fill="#22d3ee" stroke="none"/><circle cx="125" cy="107.5" r="5" fill="#22d3ee" stroke="none"/>' +
    '<circle cx="75" cy="107.5" r="1.8" fill="#fff" stroke="none"/><circle cx="125" cy="107.5" r="1.8" fill="#fff" stroke="none"/>' +
    '</g>' +
    // boca (animada pela fala)
    '<path class="m2ai-mouth-in" d="M80 172Q100 169 120 172Q100 174 80 172Z" fill="rgba(236,72,153,.35)" stroke="none"/>' +
    '<path class="m2ai-draw m2ai-d3" pathLength="1" stroke-width="2" d="M78 172Q100 166 122 172"/>' +
    '<path class="m2ai-lip" stroke-width="2" d="M78 172Q100 176 122 172"/>' +
    '</g>' +
    // partículas
    '<g fill="#22d3ee" stroke="none">' +
    '<circle class="m2ai-dot" cx="38" cy="96" r="2"/><circle class="m2ai-dot" cx="262" cy="120" r="1.6" style="animation-delay:.6s"/>' +
    '<circle class="m2ai-dot" cx="60" cy="236" r="1.4" style="animation-delay:1.2s"/><circle class="m2ai-dot" cx="248" cy="62" r="2" fill="#ec4899" style="animation-delay:.3s"/>' +
    '<circle class="m2ai-dot" cx="232" cy="238" r="1.6" fill="#a855f7" style="animation-delay:1.6s"/><circle class="m2ai-dot" cx="72" cy="40" r="1.4" fill="#a855f7" style="animation-delay:.9s"/>' +
    '</g>' +
    '</svg>';

  function whenHydrated(el, cb) {
    var tries = 0;
    (function check() {
      var hydrated = Object.keys(el).some(function (k) { return k.indexOf('__reactFiber') === 0; });
      if (hydrated || tries++ > 60) cb(); else setTimeout(check, 100);
    })();
  }

  function start() {
    var lockup = document.querySelector('.hero-logo-lockup');
    if (!lockup) { showLogo(); return; }
    var box = lockup.closest('.aspect-square') || lockup.parentElement.parentElement;

    whenHydrated(lockup, function () {
      var io = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        play(box);
      }, { threshold: 0.45 });
      io.observe(box);
    });
  }

  function play(box) {
    if (!document.getElementById('m2-ai-css')) {
      var st = document.createElement('style');
      st.id = 'm2-ai-css';
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    var ov = document.createElement('div');
    ov.id = 'm2-ai';
    ov.setAttribute('aria-hidden', 'true');
    ov.title = 'Clique para pular';
    var bars = '';
    for (var i = 0; i < 21; i++) bars += '<span></span>';
    ov.innerHTML = SVG + '<div class="m2ai-wave">' + bars + '</div>' +
      '<div class="m2ai-cap"><span class="m2ai-txt"></span><span class="m2ai-cur"></span></div>';
    box.appendChild(ov);

    var txt = ov.querySelector('.m2ai-txt');
    var lip = ov.querySelector('.m2ai-lip');
    var inner = ov.querySelector('.m2ai-mouth-in');
    var waves = ov.querySelectorAll('.m2ai-wave span');
    var timers = [];
    var done = false;

    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    function mouth(open) {
      lip.setAttribute('d', 'M78 172Q100 ' + (176 + open * 1.6) + ' 122 172');
      inner.setAttribute('d', 'M80 172Q100 169 120 172Q100 ' + (174 + open * 1.5) + ' 80 172Z');
      for (var i = 0; i < waves.length; i++) {
        var mid = 1 - Math.abs(i - 10) / 11;
        waves[i].style.height = Math.max(3, open * (0.6 + Math.random()) * mid * 1.6) + 'px';
      }
    }

    function say(line, cb) {
      var i = 0;
      txt.textContent = '';
      (function next() {
        if (done) return;
        if (i >= line.length) { mouth(0); later(cb, 650); return; }
        var ch = line.charAt(i++);
        txt.textContent += ch;
        mouth(/[aeiouáéíóúãõâêô]/i.test(ch) ? 7 + Math.random() * 6 : (/\s|[.,!?]/.test(ch) ? 0 : 2 + Math.random() * 4));
        later(next, /[.,!?]/.test(ch) ? 220 : 42);
      })();
    }

    function finish() {
      if (done) return;
      done = true;
      timers.forEach(clearTimeout);
      clearTimeout(safety);
      try { sessionStorage.setItem(SEEN_KEY, '1'); } catch (e) {}
      ov.classList.add('out');
      showLogo();
      setTimeout(function () { ov.remove(); }, 700);
    }

    ov.addEventListener('click', finish);
    requestAnimationFrame(function () { ov.classList.add('on'); });

    var i = 0;
    later(function speakNext() {
      if (i >= LINES.length) { later(finish, 300); return; }
      say(LINES[i++], speakNext);
    }, 1100);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
