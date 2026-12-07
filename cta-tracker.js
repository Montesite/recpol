/* Ouvinte de CTAs — REFERÊNCIA para a tag nova (não está instalado em nenhum site).
 * Contrato de eventos: SPEC §7.3. Nomes e rótulos mostrados ao dono ficam em config['conversion_events'] do módulo.
 *
 * O que faz, sem mexer no HTML dos sites:
 *   link wa.me / api.whatsapp.com / whatsapp://  -> click_whatsapp
 *   link tel:                                     -> click_phone
 *   link mailto:                                  -> click_email
 *   link Google Maps / Waze                       -> click_map
 *   envio de <form>                               -> form_contato  (NÃO usar form_submit: é evento automático do GA4)
 *   qualquer elemento com data-track="nome"       -> evento "nome" (a..z, 0..9, _; começa com letra; até 40)
 *   window.ctaTrack('form_contato')              -> para formulários enviados por JS (chamar quando a confirmação aparecer)
 *
 * Privacidade: NUNCA envia href/telefone/e-mail/texto digitado. Só: cta_text (texto do botão, 40 car.) e cta_area
 * (header | nav | main | footer | page), e só quando o elemento não for um campo de formulário.
 *
 * Instalação (ver INSTALAR-TAG-EM-SITE-COM-ANALYTICS.md), ANTES deste arquivo:
 *   window.MONTESITE_TAG = {id: 'G-NOSSOID', mode: 'events' | 'full'};
 *   events: o site JÁ roda o nosso GA4 (gtag dele). Não chama config (evita 2º page_view); só envia eventos.
 *   full:   site com analytics próprio/GTM. Carrega gtag.js do NOSSO id numa camada própria (msLayer) e função própria:
 *           não toca no gtag/dataLayer do site. Se a página já tem um gtag.js com o nosso id, cai para 'events'.
 * Todo evento leva send_to = nosso id (não polui o GA do cliente). Nunca envia gtag('consent'): herda o banner do site.
 * Sem MONTESITE_TAG: comportamento antigo (gtag da página ou dataLayer, sem send_to) — só para teste.
 */
(function () {
  if (window.__ctaTracker) return;            // carregar 2× não duplica eventos
  window.__ctaTracker = true;

  var NAME_RE = /^[a-z][a-z0-9_]{0,39}$/;
  var RULES = [
    ['click_whatsapp', /^(https?:)?\/\/(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com|chat\.whatsapp\.com)(\/|$|\?)|^whatsapp:/i],
    ['click_phone',    /^tel:/i],
    ['click_email',    /^mailto:/i],
    ['click_map',      /^(https?:)?\/\/((www\.|maps\.)?google\.[a-z.]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps|(www\.)?waze\.com)(\/|$|\?)/i]
  ];
  var CFG = window.MONTESITE_TAG || {};
  var GA_ID = /^G-[A-Z0-9]{4,20}$/.test(String(CFG.id || '')) ? String(CFG.id) : '';
  var MODE = CFG.mode === 'full' ? 'full' : 'events';
  var LAYER = 'msLayer';
  var own = null;                              // função gtag própria (modo full)

  // modo full: camada e função próprias; 1 config por id por página, mesmo com vários scripts nossos
  function ownGtag() {
    if (own) return own;
    var reg = window.__msGA = window.__msGA || {};
    if (!reg[GA_ID]) {
      window[LAYER] = window[LAYER] || [];
      reg[GA_ID] = function () { window[LAYER].push(arguments); };   // gtag.js só entende `arguments`
      var s = document.createElement('script');
      s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID) + '&l=' + LAYER;
      document.head.appendChild(s);
      reg[GA_ID]('js', new Date());
      reg[GA_ID]('config', GA_ID, {send_page_view: CFG.pageview !== false});
    }
    return (own = reg[GA_ID]);
  }
  function hasPageScriptFor(id) {
    var l = document.getElementsByTagName('script');
    for (var i = 0; i < l.length; i++) {
      var u = l[i].src || '';
      if (u.indexOf('gtag/js') > -1 && u.indexOf('id=' + id) > -1 && u.indexOf('l=' + LAYER) < 0) return true;
    }
    return false;
  }
  if (GA_ID && MODE === 'full' && !hasPageScriptFor(GA_ID)) { try { ownGtag(); } catch (e) {} }   // page_view já na carga
  else if (GA_ID) MODE = 'events';

  var last = {};                               // anti duplo-clique: mesmo evento + mesmo elemento em < 1 s

  function classify(a) {
    var href = (a.getAttribute('href') || '').trim();
    for (var i = 0; i < RULES.length; i++) if (RULES[i][1].test(href)) return RULES[i][0];
    return null;
  }

  function area(el) {
    var p = el.closest ? el.closest('header,nav,main,footer') : null;
    return p ? p.tagName.toLowerCase() : 'page';
  }

  function send(name, el) {
    var now = Date.now(), key = name + '|' + (el && el.__ctaId || (el && (el.__ctaId = ++send.n)) || 0);
    if (last[key] && now - last[key] < 1000) return;
    last[key] = now;
    var params = {transport_type: 'beacon'};
    if (el && el.nodeType === 1 && !/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) {
      var t = (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40);
      if (t) params.cta_text = t;
    }
    params.cta_area = el ? area(el) : 'page';
    if (GA_ID) params.send_to = GA_ID;
    try {
      // gtag.js só entende objetos `arguments` no dataLayer (array comum seria ignorado em silêncio)
      var g = GA_ID && MODE === 'full' ? ownGtag()
        : typeof window.gtag === 'function' ? window.gtag : function () { (window.dataLayer = window.dataLayer || []).push(arguments); };
      g('event', name, params);
    } catch (e) { /* medir nunca pode quebrar o site */ }
  }
  send.n = 0;

  function onClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var tagged = t.closest('[data-track]');
    if (tagged) {
      var n = (tagged.getAttribute('data-track') || '').trim();
      if (NAME_RE.test(n)) { send(n, tagged); return; }   // data-track vale mais que a detecção automática
    }
    var a = t.closest('a[href]');
    if (!a) return;
    var name = classify(a);
    if (name) send(name, a);
  }

  // capture=true: ainda conta se o site chama stopPropagation; auxclick = botão do meio
  document.addEventListener('click', onClick, true);
  document.addEventListener('auxclick', function (e) { if (e.button === 1) onClick(e); }, true);
  document.addEventListener('submit', function (e) {   // 'submit' só dispara após a validação do navegador passar
    var f = e.target;
    if (f && f.tagName === 'FORM' && !f.hasAttribute('data-track-skip')) send('form_contato', f);
  }, true);

  window.ctaTrack = function (name, el) { if (NAME_RE.test(String(name))) send(name, el || null); };
})();
