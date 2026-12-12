/* Koekoek Creative · site.js */
(function () {
  'use strict';
  var html = document.documentElement;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var rustig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Casespagina: filter Alle | Online marketing | Medewerkers ---------- */
  var FILTERS = ['alle', 'groei', 'medewerkers'];
  var filterKnoppen = $$('.filter [data-filter]');
  function zetFilter(f, opties) {
    opties = opties || {};
    if (FILTERS.indexOf(f) < 0) return;
    var wissel = html.getAttribute('data-actief') !== f;
    html.setAttribute('data-actief', f);
    filterKnoppen.forEach(function (k) { k.setAttribute('aria-pressed', k.getAttribute('data-filter') === f ? 'true' : 'false'); });
    if (opties.hash !== false && history.replaceState) history.replaceState(null, '', f === 'alle' ? location.pathname + location.search : '#' + f);
    if (wissel && !rustig) {
      html.classList.remove('wisselt');
      void html.offsetWidth;
      html.classList.add('wisselt');
      setTimeout(function () { html.classList.remove('wisselt'); }, 700);
    }
    if (wissel) { toonZichtbare(); window.dispatchEvent(new Event('scroll')); }
  }
  if (filterKnoppen.length) {
    document.addEventListener('click', function (e) {
      var el = e.target.closest('[data-filter]');
      if (!el) return;
      var doel = el.getAttribute('href');
      zetFilter(el.getAttribute('data-filter'), { hash: !doel });
      if (doel && doel.charAt(0) === '#' && $(doel)) {
        e.preventDefault();
        requestAnimationFrame(function () { $(doel).scrollIntoView({ behavior: rustig ? 'auto' : 'smooth', block: 'start' }); });
      }
    });
    window.addEventListener('hashchange', function () {
      var h = location.hash.replace('#', '');
      if (h === 'groei' || h === 'medewerkers') zetFilter(h, { hash: false });
    });
  }

  /* ---------- Mobiel menu ---------- */
  var toggle = $('.nav__toggle');
  var menu = $('#mobielmenu');
  function sluitMenu() {
    if (!menu || menu.hidden) return;
    menu.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Menu openen');
    document.body.style.overflow = '';
  }
  if (toggle && menu) {
    toggle.addEventListener('click', function () {
      if (!menu.hidden) return sluitMenu();
      menu.hidden = false;
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', 'Menu sluiten');
      document.body.style.overflow = 'hidden';
    });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) sluitMenu(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') sluitMenu(); });
  }

  /* ---------- Logo-marquee: lijst verdubbelen voor een naadloze lus ---------- */
  var spoorEl = $('.marquee__spoor');
  if (spoorEl && !rustig) {
    $$('li', spoorEl).forEach(function (li) {
      var kopie = li.cloneNode(true);
      kopie.setAttribute('aria-hidden', 'true');
      $$('img', kopie).forEach(function (img) { img.alt = ''; });
      spoorEl.appendChild(kopie);
    });
  }

  /* ---------- Entree bij scrollen ---------- */
  var fades = $$('.fade');
  // kaarten in hetzelfde raster komen na elkaar binnen
  $$('.dgrid, .rkaarten, .kgrid, .tijdlijn, .strijd__kaarten, .overtuiging, .reviews__grid').forEach(function (raster) {
    $$(':scope > .fade', raster).forEach(function (el, i) { el.style.setProperty('--d', Math.min(i, 5) * 0.07 + 's'); });
  });
  var kijker = null;
  if ('IntersectionObserver' in window && !rustig) {
    kijker = new IntersectionObserver(function (items) {
      items.forEach(function (it) {
        if (!it.isIntersecting) return;
        it.target.classList.add('is-zichtbaar');
        kijker.unobserve(it.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    fades.forEach(function (el) { kijker.observe(el); });
  } else {
    fades.forEach(function (el) { el.classList.add('is-zichtbaar'); });
  }
  // na een filterwissel: wat nu in beeld staat meteen tonen
  function toonZichtbare() {
    var h = window.innerHeight;
    fades.forEach(function (el) {
      if (el.classList.contains('is-zichtbaar')) return;
      var r = el.getBoundingClientRect();
      if (r.width && r.top < h && r.bottom > 0) el.classList.add('is-zichtbaar');
    });
  }
  window.addEventListener('beforeprint', function () { fades.forEach(function (el) { el.classList.add('is-zichtbaar'); }); });

  /* ---------- Stelling: woord voor woord ---------- */
  var zin = $('[data-woorden]');
  var sectie = zin && zin.closest('.stelling');
  var woorden = [];
  if (zin) {
    var tekst = zin.textContent.trim().split(/\s+/);
    zin.setAttribute('aria-label', tekst.join(' '));
    zin.textContent = '';
    tekst.forEach(function (w, i) {
      var s = document.createElement('span');
      s.className = 'w'; s.textContent = w; s.setAttribute('aria-hidden', 'true');
      zin.appendChild(s);
      if (i < tekst.length - 1) zin.appendChild(document.createTextNode(' '));
      woorden.push(s);
    });
  }
  var bezig = false;
  function opScroll() {
    bezig = false;
    if (!sectie || rustig) return;
    var r = sectie.getBoundingClientRect();
    var bereik = r.height - window.innerHeight;
    var p = bereik > 0 ? Math.min(1, Math.max(0, (-r.top + window.innerHeight * 0.25) / (bereik + window.innerHeight * 0.1))) : 1;
    var aan = Math.round(p * woorden.length);
    woorden.forEach(function (w, i) { w.classList.toggle('is-aan', i < aan); });
  }
  window.addEventListener('scroll', function () { if (!bezig) { bezig = true; requestAnimationFrame(opScroll); } }, { passive: true });
  opScroll();

  /* ---------- Werkwijze: fases ---------- */
  var fases = $$('.fase');
  function zetFase(f) {
    fases.forEach(function (x) { var aan = x === f; x.classList.toggle('is-actief', aan); x.setAttribute('aria-selected', aan ? 'true' : 'false'); });
  }
  fases.forEach(function (f) {
    f.addEventListener('click', function () { zetFase(f); });
    f.addEventListener('mouseenter', function () { if (window.matchMedia('(hover: hover) and (min-width: 821px)').matches) zetFase(f); });
    f.addEventListener('focus', function () { zetFase(f); });
  });

  /* ---------- Optellende getallen ---------- */
  function tel(el) {
    var doel = parseInt(el.getAttribute('data-tel'), 10);
    var punt = el.hasAttribute('data-punt');
    var fmt = function (n) { return punt ? n.toLocaleString('nl-NL') : String(n); };
    if (rustig || !doel) { el.textContent = fmt(doel); return; }
    var start = null, duur = 1300;
    function stap(t) {
      if (start === null) start = t;
      var p = Math.min(1, (t - start) / duur);
      el.textContent = fmt(Math.round(doel * (1 - Math.pow(1 - p, 4))));
      if (p < 1) requestAnimationFrame(stap);
    }
    requestAnimationFrame(stap);
  }
  if ('IntersectionObserver' in window) {
    var teller = new IntersectionObserver(function (items) {
      items.forEach(function (it) { if (it.isIntersecting) { tel(it.target); teller.unobserve(it.target); } });
    }, { threshold: 0.6 });
    $$('[data-tel]').forEach(function (el) { teller.observe(el); });
  }

  /* ---------- Video's: pas laden en spelen als ze in beeld zijn ---------- */
  var videos = $$('video.lui');
  if ('IntersectionObserver' in window && !rustig) {
    var film = new IntersectionObserver(function (items) {
      items.forEach(function (it) {
        var v = it.target;
        if (it.isIntersecting) {
          if (!v.src) v.src = v.getAttribute('data-src');
          var p = v.play(); if (p && p.catch) p.catch(function () { /* autoplay geweigerd: poster blijft staan */ });
        } else if (v.src) { v.pause(); }
      });
    }, { threshold: 0.25 });
    videos.forEach(function (v) { film.observe(v); });
  }

  /* ---------- Hero: wisselende functie in de kop ---------- */
  var rol = $('.rol');
  if (rol && rol.getAttribute('data-rol')) {
    var rolWoorden = rol.getAttribute('data-rol').split('|');
    var rolNu = 0;
    var rolHuidig = $('.rol__woord', rol);
    var rolVolgende = function () {
      if (document.hidden) return;
      rolNu = (rolNu + 1) % rolWoorden.length;
      var van = rol.getBoundingClientRect().width;
      var oud = rolHuidig;
      var nieuw = document.createElement('span');
      nieuw.className = 'rol__woord is-in';
      nieuw.textContent = rolWoorden[rolNu];
      oud.classList.remove('is-in');
      oud.classList.add('is-uit');
      rol.appendChild(nieuw);
      rol.style.width = '';
      var naar = rol.getBoundingClientRect().width;
      rol.style.width = van + 'px';
      void rol.offsetWidth;
      rol.style.width = naar + 'px';
      rolHuidig = nieuw;
      setTimeout(function () {
        if (oud.parentNode) oud.parentNode.removeChild(oud);
        nieuw.classList.remove('is-in');
        rol.style.width = '';
      }, rustig ? 950 : 520);
    };
    setInterval(rolVolgende, rustig ? 3200 : 1600);
  }

  /* ---------- Hero: verhalen in de telefoon ---------- */
  $$('[data-verhaal]').forEach(function (tel) {
    var dias = $$('.verhaal__dia', tel);
    var balken = $$('.verhaal__balken i', tel);
    var naamEl = $('.verhaal__naam', tel);
    var avatarEl = $('.verhaal__avatar', tel);
    var verhaal = $('.verhaal', tel);
    if (dias.length < 2) return;
    var duur = rustig ? 5200 : 3400;
    var vi = 0, timer = null, zichtbaar = true;
    if (rustig) verhaal.classList.add('verhaal--rustig');
    verhaal.style.setProperty('--duur', duur + 'ms');
    var zetBalken = function () {
      balken.forEach(function (b, j) {
        b.classList.remove('is-loopt');
        b.classList.toggle('is-vol', j < vi);
      });
      void verhaal.offsetWidth;
      if (balken[vi]) balken[vi].classList.add('is-loopt');
    };
    var naar = function (j) {
      var oud = dias[vi];
      vi = j;
      oud.classList.remove('is-aan');
      if (!rustig) {
        oud.classList.add('is-uit');
        setTimeout(function () {
          oud.style.transition = 'none';
          oud.classList.remove('is-uit');
          void oud.offsetWidth;
          oud.style.transition = '';
        }, 720);
      }
      dias[vi].classList.add('is-aan');
      var naam = dias[vi].getAttribute('data-naam') || '';
      if (naamEl) naamEl.textContent = naam;
      if (avatarEl) {
        var logo = dias[vi].getAttribute('data-logo');
        if (logo) {
          var beeld = $('img', avatarEl) || avatarEl.appendChild(document.createElement('img'));
          if (avatarEl.firstChild !== beeld) { avatarEl.textContent = ''; avatarEl.appendChild(beeld); }
          beeld.alt = '';
          if (beeld.getAttribute('src') !== logo) beeld.src = logo;
        } else { avatarEl.textContent = naam.charAt(0); }
      }
      zetBalken();
    };
    var plan = function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        if (zichtbaar && !document.hidden) naar((vi + 1) % dias.length);
        plan();
      }, duur);
    };
    zetBalken();
    plan();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (items) { zichtbaar = items[0].isIntersecting; }, { threshold: 0.2 }).observe(tel);
    }
  });

  /* ---------- Hero: lichte parallax op muis en scroll ---------- */
  var podium = $('[data-podium]');
  if (podium && !rustig) {
    var heroEl = podium.closest('.hero') || podium;
    var doelX = 0, doelY = 0, nuX = 0, nuY = 0, pRaf = null;
    var pStap = function () {
      nuX += (doelX - nuX) * 0.07;
      nuY += (doelY - nuY) * 0.07;
      podium.style.setProperty('--px', nuX.toFixed(4));
      podium.style.setProperty('--py', nuY.toFixed(4));
      pRaf = (Math.abs(doelX - nuX) > 0.002 || Math.abs(doelY - nuY) > 0.002) ? requestAnimationFrame(pStap) : null;
    };
    var pStart = function () { if (!pRaf) pRaf = requestAnimationFrame(pStap); };
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      heroEl.addEventListener('pointermove', function (e) {
        var r = heroEl.getBoundingClientRect();
        doelX = ((e.clientX - r.left) / r.width - 0.5) * 2;
        doelY = ((e.clientY - r.top) / r.height - 0.5) * 2;
        pStart();
      });
      heroEl.addEventListener('pointerleave', function () { doelX = 0; doelY = 0; pStart(); });
    }
    var sRaf = null;
    window.addEventListener('scroll', function () {
      if (sRaf) return;
      sRaf = requestAnimationFrame(function () {
        sRaf = null;
        var h = heroEl.offsetHeight || 1;
        podium.style.setProperty('--sy', Math.max(0, Math.min(1, window.scrollY / h)).toFixed(4));
      });
    }, { passive: true });
  }

  /* ---------- Hero: zoekadvertenties wisselen in de zoekkaart ---------- */
  $$('[data-serp]').forEach(function (serp) {
    var ads = $$('.serp__ad', serp);
    var vraagEl = $('.serp__vraag', serp);
    if (ads.length < 2) return;
    var si = 0, sZichtbaar = true, typ = null;
    var typVraag = function (tekst) {
      clearInterval(typ);
      if (rustig) { vraagEl.textContent = tekst; return; }
      var n = 0;
      vraagEl.textContent = '';
      typ = setInterval(function () {
        n++;
        vraagEl.textContent = tekst.slice(0, n);
        if (n >= tekst.length) clearInterval(typ);
      }, 34);
    };
    setInterval(function () {
      if (!sZichtbaar || document.hidden) return;
      ads[si].classList.remove('is-aan');
      si = (si + 1) % ads.length;
      ads[si].classList.add('is-aan');
      typVraag(ads[si].getAttribute('data-vraag') || '');
    }, rustig ? 7000 : 4600);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (items) { sZichtbaar = items[0].isIntersecting; }, { threshold: 0.2 }).observe(serp);
    }
  });

  /* ---------- Dialogen: terugbelverzoek, kennismaking, quiz ---------- */
  var openDialoog = function (d) {
    if (!d || d.open) return;
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
    var veld = $('.quiz__stap:not([hidden]) input, input:not([type="hidden"]):not([name="bot-field"]), textarea', d);
    if (veld && veld.type !== 'radio') veld.focus();
  };
  var sluitDialoog = function (d) { if (d.close) d.close(); else d.removeAttribute('open'); };
  document.addEventListener('click', function (e) {
    var open = e.target.closest('[data-open]');
    if (open) { e.preventDefault(); openDialoog(document.getElementById(open.getAttribute('data-open'))); return; }
    // de knop in de video-uitleg verwijst naar #terugbellen
    var anker = e.target.closest('a[href="#terugbellen"]');
    if (anker && $('#terugbel')) { e.preventDefault(); openDialoog($('#terugbel')); return; }
    var d = e.target.closest('dialog.terugbel');
    if (d && (e.target.closest('[data-sluit]') || e.target === d)) sluitDialoog(d);
  });

  /* ---------- Formulieren: Netlify Forms, verzonden met fetch ---------- */
  var lokaal = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === 'file:';
  $$('form[data-form]').forEach(function (form) {
    var stappen = $$('.quiz__stap', form);
    var nu = 0;
    var controleer = function (scope) {
      var goed = true;
      $$('input, textarea', scope).forEach(function (veld) {
        if (veld.type === 'hidden' || veld.type === 'radio' || veld.name === 'bot-field') return;
        var w = (veld.value || '').trim();
        var fout = (veld.required && !w) ||
          (veld.type === 'tel' && w && w.replace(/\D/g, '').length < 8) ||
          (veld.type === 'email' && w && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(w));
        veld.classList.toggle('is-fout', !!fout);
        if (fout && goed) { veld.focus(); goed = false; }
      });
      $$('fieldset[data-verplicht]', scope).forEach(function (groep) {
        var gekozen = !!$('input:checked', groep);
        groep.classList.toggle('is-fout', !gekozen);
        if (!gekozen && goed) { var eerste = $('input', groep); if (eerste) eerste.focus(); goed = false; }
      });
      return goed;
    };
    var toon = function (i, focus) {
      nu = i;
      stappen.forEach(function (stap, n) { stap.hidden = n !== i; });
      var laatste = i === stappen.length - 1;
      var tel = $('[data-voortgang]', form); if (tel) tel.textContent = laatste ? 'Je gegevens' : 'Vraag ' + (i + 1) + ' van ' + (stappen.length - 1);
      var balk = $('.quiz__balk i', form); if (balk) balk.style.width = ((i + 1) / stappen.length * 100) + '%';
      var vorige = $('[data-vorige]', form); if (vorige) vorige.hidden = i === 0;
      var volgende = $('[data-volgende]', form); if (volgende) volgende.hidden = laatste;
      var verstuur = $('[data-verstuur]', form); if (verstuur) verstuur.hidden = !laatste;
      if (focus) { var veld = $('input:not([type="radio"]), textarea', stappen[i]) || $('input:checked', stappen[i]) || $('input', stappen[i]); if (veld) veld.focus(); }
    };
    var verder = function () { if (nu < stappen.length - 1 && controleer(stappen[nu])) toon(nu + 1, true); };
    if (stappen.length) {
      toon(0, false);
      form.addEventListener('click', function (e) {
        if (e.target.closest('[data-volgende]')) verder();
        if (e.target.closest('[data-vorige]') && nu > 0) toon(nu - 1, true);
      });
      // een keuze aanklikken gaat vanzelf door naar de volgende vraag
      form.addEventListener('click', function (e) {
        var keuze = e.target.closest('.quiz__stap[data-auto] label');
        if (keuze && e.target.tagName === 'INPUT') setTimeout(verder, 260);
      });
      form.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && e.target.tagName === 'INPUT' && nu < stappen.length - 1) { e.preventDefault(); verder(); }
      });
    }
    var klaar = function () {
      form.classList.add('is-klaar');
      var paneel = $('[data-klaar]', form);
      if (paneel) { paneel.hidden = false; paneel.focus(); }
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.classList.contains('is-bezig')) return;
      if (stappen.length && nu < stappen.length - 1) { verder(); return; }
      if (!controleer(stappen.length ? stappen[nu] : form)) return;
      var fout = $('[data-fout]', form); if (fout) fout.hidden = true;
      // lokale preview: Netlify is er niet, dus alleen de bedankstap tonen
      if (lokaal) { klaar(); return; }
      form.classList.add('is-bezig');
      fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(new FormData(form)).toString()
      }).then(function (r) {
        if (!r.ok) throw new Error('status ' + r.status);
        klaar();
      }).catch(function () {
        if (fout) fout.hidden = false;
      }).then(function () { form.classList.remove('is-bezig'); });
    });
    // na het sluiten van een dialoog begint het formulier weer vooraan
    var dialoog = form.closest('dialog');
    if (dialoog) dialoog.addEventListener('close', function () {
      if (!form.classList.contains('is-klaar')) return;
      form.reset(); form.classList.remove('is-klaar');
      var paneel = $('[data-klaar]', form); if (paneel) paneel.hidden = true;
      if (stappen.length) toon(0, false);
    });
  });

  /* ---------- Font-vergelijking: ?font=franklin blijft staan bij doorklikken ---------- */
  if (html.classList.contains('font-franklin')) {
    $$('a[href]').forEach(function (a) {
      var doel = a.getAttribute('href');
      if (!/^(index|medewerkers|cases)\.html/.test(doel)) return;
      var delen = doel.split('#');
      a.setAttribute('href', delen[0] + (delen[0].indexOf('?') < 0 ? '?' : '&') + 'font=franklin' + (delen[1] ? '#' + delen[1] : ''));
    });
  }

  /* ---------- Start ---------- */
  var jaar = $('#jaar'); if (jaar) jaar.textContent = new Date().getFullYear();
  if (filterKnoppen.length) zetFilter(html.getAttribute('data-actief') || 'alle', { hash: false });
})();
