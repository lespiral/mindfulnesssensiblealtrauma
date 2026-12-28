// Mindfulness Sensible al Trauma · menú del mòbil, capçalera amb ombra, aparició suau dels blocs i vídeos que es carreguen en clicar
(function () {
  window.msatMoviment = true;

  var bar = document.querySelector('.topbar');
  var btn = document.querySelector('.menu-btn');
  if (bar) {
    var onScroll = function () { bar.classList.toggle('is-scrolled', window.scrollY > 8); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }
  if (bar && btn) {
    btn.addEventListener('click', function () {
      var open = bar.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-label', open ? btn.getAttribute('data-label-close') : btn.getAttribute('data-label-open'));
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && bar.classList.contains('is-open')) { btn.click(); btn.focus(); }
    });
  }

  // Els blocs apareixen suaument quan arriben a la pantalla (amb «reduir moviment», ja hi són)
  var els = document.querySelectorAll('.reveal');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) {
    Array.prototype.forEach.call(els, function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { threshold: 0.06, rootMargin: '0px 0px -30px 0px' });
    Array.prototype.forEach.call(els, function (el) { io.observe(el); });
  }

  // L'exercici d'ancoratge: el cercle s'obre i es tanca a poc a poc (data-seconds) només quan la persona prem «Empezar».
  // No dona cap instrucció sobre la respiració: només acompanya la mirada. «Parar» el deixa quiet.
  Array.prototype.forEach.call(document.querySelectorAll('[data-anchor]'), function (box) {
    var circle = box.querySelector('.anchor__circle');
    var label = box.querySelector('.anchor__label');
    var btn = box.querySelector('.anchor__btn');
    var phases = (box.getAttribute('data-phases') || '').split('|');
    var ms = (parseFloat(box.getAttribute('data-seconds')) || 5) * 1000;
    var timer = null, open = false;
    function step() {
      open = !open;
      circle.classList.toggle('is-open', open);
      label.textContent = open ? phases[0] : (phases[1] || phases[0]);
    }
    function stop() {
      clearInterval(timer); timer = null; open = false;
      circle.classList.remove('is-open');
      label.textContent = label.getAttribute('data-idle');
      btn.textContent = btn.getAttribute('data-start');
    }
    btn.addEventListener('click', function () {
      if (timer) { stop(); return; }
      btn.textContent = btn.getAttribute('data-stop');
      step();
      timer = setInterval(step, ms);
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden && timer) stop(); });
  });

  // Formulari de contacte: envia al servei (Apps Script) i només diu «enviado» si respon {ok:true}.
  // No desa res al navegador i envia sense galetes. Si falla, el que s'ha escrit es conserva.
  Array.prototype.forEach.call(document.querySelectorAll('[data-contact-form]'), function (box) {
    if (!window.fetch || !window.URLSearchParams || !window.FormData) return;
    var form = box.querySelector('form');
    var send = form.querySelector('[type=submit]');
    var status = form.querySelector('.cform__status');
    var done = box.querySelector('.cform__done');
    var email = box.getAttribute('data-email');
    var fields = ['nom', 'email', 'telefon', 'privacitat'].map(function (n) { return form.elements[n]; });
    var label = send.textContent, loaded = Date.now(), busy = false;
    var failText = 'Ahora mismo no hemos podido enviar el mensaje. Tus datos siguen aquí. Escríbenos a ' + email + '.';

    var fallback = document.querySelector('[data-form-fallback]');
    if (fallback) fallback.hidden = true;
    box.hidden = false;

    function valid(el) {
      if (el.type === 'checkbox') return el.checked;
      var v = el.value.trim();
      if (el.type === 'tel') {
        // De 9 a 15 xifres; s'admeten espais, +, guions, punts i parèntesis
        var n = v.replace(/\D/g, '').length;
        return /^[0-9+().\s-]+$/.test(v) && n >= 9 && n <= 15;
      }
      return el.type === 'email' ? /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) : v !== '';
    }
    function mark(el, ok) {
      var p = document.getElementById(el.id + '-e');
      p.hidden = ok;
      // data-bad: missatge quan hi ha alguna cosa escrita però no és vàlida
      p.textContent = ok ? '' : (el.value.trim() && p.getAttribute('data-bad')) || p.getAttribute('data-msg');
      if (ok) el.removeAttribute('aria-invalid'); else el.setAttribute('aria-invalid', 'true');
    }
    fields.forEach(function (el) {
      el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', function () {
        if (el.hasAttribute('aria-invalid') && valid(el)) mark(el, true);
      });
    });

    function finish(message) {
      busy = false;
      send.disabled = false;
      send.textContent = label;
      status.textContent = message;
    }
    function result(data) {
      if (data && data.ok === true) {
        var mail = form.elements.email.value.trim();
        done.textContent = 'Mensaje enviado. Te hemos enviado un correo de confirmación a ' + mail + '. Si no lo ves, mira la carpeta de spam.';
        // Casilla opcional del boletín: solo el correo, al formulario público de Brevo, y solo si el mensaje se ha enviado bien.
        // Sin cookies (credentials: omit). Brevo envía el correo de confirmación del alta.
        var news = document.getElementById('cf-butlleti');
        if (news && news.checked && (news.getAttribute('data-brevo') || '').indexOf('https://') === 0) {
          var d = new URLSearchParams({ EMAIL: mail, OPT_IN: '1', email_address_check: '', locale: 'en' });
          fetch(news.getAttribute('data-brevo'), { method: 'POST', mode: 'no-cors', credentials: 'omit', keepalive: true, body: d }).catch(function () {});
          done.textContent += ' ' + news.getAttribute('data-ok');
        }
        form.hidden = true;
        done.hidden = false;
        done.focus();
        return;
      }
      var code = data && data.error;
      if (code === 'dades') finish('Revisa los campos marcados.');
      else if (code === 'privacitat') finish('Marca la casilla de privacidad para poder enviar.');
      else if (code === 'limit') finish('Hemos recibido demasiados envíos seguidos. Vuelve a probarlo dentro de un rato o escríbenos a ' + email + '.');
      else finish(failText);
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (busy) return;
      var first = null;
      fields.forEach(function (el) { var ok = valid(el); mark(el, ok); if (!ok && !first) first = el; });
      if (first) { status.textContent = 'Revisa los campos marcados.'; first.focus(); return; }
      busy = true;
      status.textContent = '';
      send.disabled = true;
      send.textContent = 'Enviando…';
      // El servei ignora els enviaments fets abans de 3 segons
      setTimeout(function () {
        form.elements.t.value = Math.floor((Date.now() - loaded) / 1000);
        var ctl = window.AbortController ? new AbortController() : null;
        var timer = ctl && setTimeout(function () { ctl.abort(); }, 30000);
        fetch(box.getAttribute('data-endpoint'), {
          method: 'POST', body: new URLSearchParams(new FormData(form)),
          credentials: 'omit', signal: ctl ? ctl.signal : undefined
        }).then(function (r) { return r.json(); })
          .then(result, function () { finish(failText); })
          .then(function () { clearTimeout(timer); });
      }, Math.max(0, 3000 - (Date.now() - loaded)));
    });

    // Els botons «Escríbenos» de les targetes porten al formulari.
    // Sense formulari (o sense JavaScript) continuen obrint el correu.
    Array.prototype.forEach.call(document.querySelectorAll('[data-to-form] a'), function (a) {
      a.addEventListener('click', function (e) {
        if (form.hidden) return;
        e.preventDefault();
        var section = box.closest('section');
        var title = section.querySelector('h2');
        title.setAttribute('tabindex', '-1');
        title.focus({ preventScroll: true });
        section.scrollIntoView();
      });
    });
  });

  // Vídeos de YouTube: la imatge es canvia pel vídeo en clicar (la pàgina no carrega YouTube fins aleshores)
  Array.prototype.forEach.call(document.querySelectorAll('[data-yt]'), function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + a.getAttribute('data-yt') + '?autoplay=1&rel=0';
      f.title = a.getAttribute('aria-label') || 'Vídeo';
      f.allow = 'autoplay; encrypted-media; picture-in-picture';
      f.allowFullscreen = true;
      a.replaceWith(f);
    });
  });
})();
