/*
 * M2 Comunicação — aviso de cookies (LGPD), Google Tag Manager e eventos de lead.
 *
 * O GTM só é carregado depois que o visitante clica em "Aceitar".
 * A escolha fica salva no navegador; para mudar, use window.m2Cookies.open().
 */
(function () {
  var GTM_ID = 'GTM-NVDNFCLT';
  var STORAGE_KEY = 'm2-cookie-consent'; // 'granted' | 'denied'

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }

  // Consent Mode v2: tudo negado até o visitante aceitar
  gtag('consent', 'default', {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied'
  });

  function readChoice() {
    try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
  }
  function saveChoice(value) {
    try { localStorage.setItem(STORAGE_KEY, value); } catch (e) {}
  }

  var gtmLoaded = false;
  function loadGTM() {
    if (gtmLoaded) return;
    gtmLoaded = true;
    gtag('consent', 'update', {
      analytics_storage: 'granted',
      ad_storage: 'granted',
      ad_user_data: 'granted',
      ad_personalization: 'granted'
    });
    gtag('js', new Date());
    window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtm.js?id=' + GTM_ID;
    document.head.appendChild(s);
  }

  // ---- Eventos de lead (ficam na fila do dataLayer; só são enviados se o GTM carregar) ----
  // GTM-NVDNFCLT é a Tag do Google criada pelo Analytics (G-MVF4W0CDZJ): ela lê
  // comandos gtag('event', ...), não eventos no formato dataLayer.push({event}).
  function pushLead(source, extra) {
    var params = { lead_source: source };
    for (var k in extra) params[k] = extra[k];
    gtag('event', 'generate_lead', params);
  }

  // Cliques em qualquer link do WhatsApp (botão flutuante, "Falar no WhatsApp", rodapé)
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="wa.me/"]');
    if (a) pushLead('botao_whatsapp', { link_text: (a.textContent || '').trim().slice(0, 60) });
  }, true);

  // Formulário: o site abre o WhatsApp via window.open só quando os campos são válidos
  var originalOpen = window.open;
  window.open = function (url) {
    if (typeof url === 'string' && url.indexOf('wa.me/') !== -1) {
      var servico = document.querySelector('form [name="servico"]');
      pushLead('formulario', { servico: servico ? servico.value : '' });
    }
    return originalOpen.apply(window, arguments);
  };

  // ---- Aviso de cookies ----
  var CSS =
    '#m2-cookie{position:fixed;left:16px;right:16px;bottom:16px;z-index:9999;max-width:440px;' +
    'padding:18px 20px;border-radius:20px;border:1px solid rgba(255,255,255,.12);' +
    'background:rgba(24,14,38,.92);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);' +
    'box-shadow:0 20px 50px rgba(0,0,0,.45);color:#f5f3fa;font:14px/1.55 Inter,system-ui,sans-serif}' +
    '#m2-cookie p{margin:0 0 14px;color:#cfc8dc}' +
    '#m2-cookie a{color:#f472b6;text-decoration:underline}' +
    '#m2-cookie .m2c-actions{display:flex;gap:10px;justify-content:flex-end}' +
    '#m2-cookie button{cursor:pointer;border-radius:999px;padding:9px 18px;font:600 13px Inter,system-ui,sans-serif;' +
    'border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:#f5f3fa}' +
    '#m2-cookie button:hover{background:rgba(255,255,255,.12)}' +
    '#m2-cookie .m2c-ok{border:0;color:#fff;background:linear-gradient(90deg,#6d28d9,#db2777,#f97316)}' +
    '#m2-cookie .m2c-ok:hover{filter:brightness(1.1)}';

  function showBanner() {
    if (document.getElementById('m2-cookie')) return;
    if (!document.getElementById('m2-cookie-css')) {
      var st = document.createElement('style');
      st.id = 'm2-cookie-css';
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    var box = document.createElement('div');
    box.id = 'm2-cookie';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Aviso de cookies');
    box.innerHTML =
      '<p>Usamos cookies do Google para entender como o site é usado e melhorar sua experiência. ' +
      'Você pode aceitar ou recusar. <a href="/politica-de-privacidade.html">Saiba mais</a></p>' +
      '<div class="m2c-actions">' +
      '<button type="button" data-choice="denied">Recusar</button>' +
      '<button type="button" data-choice="granted" class="m2c-ok">Aceitar</button>' +
      '</div>';
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-choice]');
      if (!b) return;
      var choice = b.getAttribute('data-choice');
      saveChoice(choice);
      box.remove();
      if (choice === 'granted') {
        loadGTM();
      } else if (gtmLoaded) {
        // mudou de ideia nesta visita: para de coletar a partir de agora
        gtag('consent', 'update', {
          analytics_storage: 'denied',
          ad_storage: 'denied',
          ad_user_data: 'denied',
          ad_personalization: 'denied'
        });
      }
    });
    document.body.appendChild(box);
  }

  // Permite reabrir o aviso (link na Política de Privacidade)
  window.m2Cookies = { open: showBanner };

  var choice = readChoice();
  if (choice === 'granted') {
    loadGTM();
  } else if (!choice) {
    // espera o site terminar de montar antes de mostrar o aviso
    var later = function () { setTimeout(showBanner, 1200); };
    if (document.readyState === 'complete') later();
    else window.addEventListener('load', later);
  }
})();
