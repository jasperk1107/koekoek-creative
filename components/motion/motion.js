/* Koekoek Creative · motion-componenten
   Vult elke <div data-motion="..."> met een animatie. Zie README.md.
   Geen afhankelijkheden: vanilla JS, CSS-animaties en requestAnimationFrame. */
(function () {
  'use strict';

  var script = document.currentScript;
  var BASE = script && script.src ? new URL('.', script.src).href : new URL('components/motion/', document.baseURI).href;
  var MEDIA = BASE + 'media/';
  var SITE = new URL('../../', BASE).href;
  var REDUCE = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var instances = [];

  /* ---------- hulpjes ---------- */
  function $(root, sel) { return root.querySelector(sel); }
  function $$(root, sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); }
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function noop() {}
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function reflow(el) { return el.offsetWidth; }

  function Clock(frame) {
    var raf = 0, last = 0, on = false;
    function loop(now) {
      if (!on) return;
      var dt = now - last; last = now;
      if (dt > 1500) dt = 16;
      frame(dt);
      raf = requestAnimationFrame(loop);
    }
    this.start = function () { if (on) return; on = true; last = performance.now(); raf = requestAnimationFrame(loop); };
    this.stop = function () { on = false; cancelAnimationFrame(raf); };
  }

  function Timeline() { this.cues = []; this.t = 0; this.i = 0; this.dur = 0; }
  Timeline.prototype.at = function (t, fn) { this.cues.push({ t: t, fn: fn }); if (t > this.dur) this.dur = t; };
  Timeline.prototype.seek = function (t) { this.t = t; this.i = 0; while (this.i < this.cues.length && this.cues[this.i].t < t) this.i++; };
  Timeline.prototype.step = function (dt) {
    this.t += dt;
    while (this.i < this.cues.length && this.cues[this.i].t <= this.t) this.cues[this.i++].fn();
    return this.t >= this.dur;
  };

  function timeNow() { var d = new Date(); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function dateNow() {
    try { return new Intl.DateTimeFormat('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()); }
    catch (e) { return ''; }
  }

  function fitPhone(phone) {
    function fit() { var w = phone.clientWidth; if (w) phone.style.setProperty('--km-s', (w / 414).toFixed(4)); }
    fit();
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(phone); else window.addEventListener('resize', fit);
  }

  function hydrate(el) {
    $$(el, '[data-km-src]').forEach(function (n) { n.src = n.getAttribute('data-km-src'); n.removeAttribute('data-km-src'); });
    $$(el, '[data-km-bg]').forEach(function (n) { n.style.backgroundImage = 'url("' + n.getAttribute('data-km-bg') + '")'; n.removeAttribute('data-km-bg'); });
  }

  /* Kiest de lichte of donkere toon aan de hand van de tekstkleur rond het component:
     witte tekst betekent een donkere achtergrond. data-tone="dark" of "light" op de mount zet dit vast. */
  function autoTone(el) {
    if (el.hasAttribute('data-tone') || !el.parentElement) return;
    var m = /rgba?\(([^)]+)\)/.exec(getComputedStyle(el.parentElement).color);
    if (!m) return;
    var p = m[1].split(',').map(parseFloat);
    var lum = (0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]) / 255;
    el.setAttribute('data-tone', lum > 0.6 ? 'dark' : 'light');
  }

  /* ---------- iconen ---------- */
  var I = {
    signal: '<svg viewBox="0 0 18 12" aria-hidden="true"><rect y="8" width="3" height="4" rx=".8"/><rect x="5" y="5.5" width="3" height="6.5" rx=".8"/><rect x="10" y="3" width="3" height="9" rx=".8"/><rect x="15" width="3" height="12" rx=".8"/></svg>',
    wifi: '<svg viewBox="0 0 17 12" aria-hidden="true"><path d="M8.5 2.6c2.3 0 4.4.9 6 2.4l1.1-1.2A10.2 10.2 0 0 0 8.5 1 10.2 10.2 0 0 0 1.4 3.8l1.1 1.2a8.6 8.6 0 0 1 6-2.4Zm0 3.4c1.4 0 2.7.5 3.7 1.4l1.1-1.2a7 7 0 0 0-9.6 0l1.1 1.2c1-.9 2.3-1.4 3.7-1.4Zm0 3.2c-.8 0-1.5.3-2 .8l2 2.2 2-2.2c-.5-.5-1.2-.8-2-.8Z"/></svg>',
    batt: '<svg viewBox="0 0 27 12" aria-hidden="true"><rect x=".5" y=".5" width="22" height="11" rx="3.2" fill="none" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="19" height="8" rx="2"/><path d="M24 4v4c.8-.3 1.5-1.1 1.5-2S24.8 4.3 24 4Z" opacity=".5"/></svg>',
    mailFill: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 6.2h17c.6 0 1 .4 1 1v.5l-9.5 6-9.5-6v-.5c0-.6.4-1 1-1Zm-1 3.5 9.5 6 9.5-6v7.1c0 .6-.4 1-1 1h-17c-.6 0-1-.4-1-1V9.7Z"/></svg>',
    torch: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3h8v3l-2 3v11h-4V9L8 6V3ZM12 12.5v2"/></svg>',
    camera: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l1.5-2h7L17 8h3v11H4V8Z"/><circle cx="12" cy="13.3" r="3.3"/></svg>',
    x: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5 5 15"/></svg>',
    dots: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h.01M10 10h.01M16 10h.01" stroke-width="2.6"/></svg>',
    chevUp: '<svg viewBox="0 0 18 10" aria-hidden="true"><path d="M2 8l7-6 7 6"/></svg>',
    chevLeft: '<svg viewBox="0 0 11 18" aria-hidden="true"><path d="M9 2 2 9l7 7"/></svg>',
    phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h3.5l1.7 4.2-2.1 1.5a12 12 0 0 0 6.2 6.2l1.5-2.1 4.2 1.7V19a2 2 0 0 1-2 2C10.3 21 3 13.7 3 6a2 2 0 0 1 2-2Z"/></svg>',
    check: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>',
    upload: '<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M14 19V6M8.5 11.5 14 6l5.5 5.5M5 22h18"/></svg>',
    shield: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7.5 2.8v5.7c0 4.5-3 8-7.5 9.5-4.5-1.5-7.5-5-7.5-9.5V5.8L12 3Z"/><path d="M8.5 12.2l2.5 2.5 4.5-5"/></svg>',
    browser: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M3 9h18M6.5 6.8h.01M9 6.8h.01"/></svg>',
    megaphone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h3l8 4.5v-13L7 10H4Z"/><path d="M18 9.5a3.5 3.5 0 0 1 0 5M8 14.5V19"/></svg>',
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3.5 7.5 12 13.5l8.5-6"/></svg>',
    bolt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 3 5 13.5h6L10 21l8.5-11h-6L13 3Z"/></svg>',
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    arrow: '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3.5 9h11M10 4.5 14.5 9 10 13.5"/></svg>',
    play: '<svg class="km-i-play" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2l10 6-10 6z"/></svg>',
    pause: '<svg class="km-i-pause" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 2h3v12h-3zM9.5 2h3v12h-3z"/></svg>',
    replay: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 8a5.5 5.5 0 1 0 1.7-4M2.5 2v3h3"/></svg>',
    fb: '<svg viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M12 2a10 10 0 0 0-1.560 19.880v-6.990H7.9V12h2.540V9.8c0-2.5 1.490-3.890 3.780-3.890 1.090 0 2.240.2 2.240.2v2.460h-1.260c-1.240 0-1.630.77-1.630 1.560V12h2.770l-.44 2.890h-2.330v6.990A10 10 0 0 0 12 2Z"/></svg>',
    ig: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.9" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5.2"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.3" cy="6.7" r="1.1" fill="#fff" stroke="none"/></svg>'
  };

  function statusHTML() {
    return '<div class="km-status"><b data-km-tijd>' + timeNow() + '</b><span>' + I.signal + I.wifi + I.batt + '</span></div>';
  }
  function appIcon() { return '<span class="km-appicon">' + I.mailFill + '</span>'; }

  /* ================= 1. hero-sollicitanten ================= */
  function panes0(el) { return $$(el, '.km-st').map(function (p) { return $(p, 'video'); }); }
  function hero(el) {
    var functies = (el.getAttribute('data-functies') || 'Productiemedewerker|Verkoopadviseur|Timmerman|Operator|Monteur').split('|').slice(0, 5);
    var geleden = ['zojuist', '2 min geleden', '9 min geleden', '14 min geleden', '21 min geleden'];
    /* data-variant="meldingen" laat alleen het lockscreen met meldingen zien.
       Standaard ("proces") gaan er drie stories aan vooraf: de vacature-ads van ADG Emmen, BouwFix Noord en Raamtechniek Zwiers, met een tik op de knop van de laatste en daarna de vacaturewebsite. */
    var proces = el.getAttribute('data-variant') !== 'meldingen';
    var ST = [
      { video: 'ad-adg-emmen.mp4', poster: 'ad-adg-emmen-poster.webp', logo: 'logo-adg.svg', handle: 'ADG Groep', dur: 1900 },
      { img: 'ad-bouwfix-story.webp', logo: 'logo-bouwfix.webp', handle: 'BouwFix Noord', dur: 1900 },
      { img: 'ad-zwiers-story.webp', logo: 'logo-zwiers.webp', handle: 'Raamtechniek Zwiers', dur: 2250 }
    ];
    var TAP = [96, 553];
    el.classList.add('km', 'km-hero');
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', proces
      ? 'Telefoon met drie vacature-advertenties en een vacaturewebsite, gevolgd door ' + functies.length + ' meldingen "Nieuwe sollicitant"'
      : 'Telefoon waarop ' + functies.length + ' meldingen "Nieuwe sollicitant" binnenkomen');
    autoTone(el);
    var stories = '';
    if (proces && !REDUCE) {
      stories = '<div class="km-stories is-on">' + ST.map(function (c, i) {
        return '<div class="km-st' + (i ? '' : ' is-on') + '">' + (c.video
          ? '<video class="km-story__vid" muted playsinline preload="none" poster="' + MEDIA + c.poster + '"></video>'
          : '<img class="km-story__vid km-story__img" data-km-src="' + MEDIA + c.img + '" alt="">') + '<div class="km-story__shade"></div>' +
          '<div class="km-story__head"><span class="km-story__ava"><img src="' + MEDIA + c.logo + '" alt=""></span><span class="km-story__who"><b>' + c.handle + '</b><small>Gesponsord</small></span>' +
          '<svg class="km-story__x" viewBox="0 0 20 20"><path d="M5 5l10 10M15 5 5 15"/></svg></div></div>';
      }).join('') + '<div class="km-story__bars">' + ST.map(function (c) { return '<span style="--bd:' + c.dur + 'ms"><i></i></span>'; }).join('') + '</div>' +
        '<div class="km-story__foot">' + I.chevUp + '<span>Meer informatie</span></div></div>' +
        '<div class="km-ch km-ch--site"><div class="km-browser">' + I.x + '<b>Productiemedewerker bij Raamtechniek Zwiers</b>' + I.dots + '</div>' +
        '<div class="km-view"><div class="km-page km-page--lp is-on"><img data-km-src="' + MEDIA + 'lp-zwiers.webp" alt=""></div></div></div>' +
        '<div class="km-tap"></div>';
    }
    el.innerHTML =
      '<div class="km-hero__in" aria-hidden="true"><div class="km-phone km-anim"><div class="km-stage">' +
      '<div class="km-lock__wall"></div>' + statusHTML() +
      '<div class="km-lock__date"></div><div class="km-lock__time"></div>' +
      '<div class="km-notes">' + functies.map(function () {
        return '<div class="km-note">' + appIcon() + '<span class="km-note__txt"><b>Nieuwe sollicitant</b><span></span></span></div>';
      }).join('') + '</div>' +
      '<div class="km-lock__foot"><i>' + I.torch + '</i><i>' + I.camera + '</i></div>' + stories +
      '<div class="km-island"></div><div class="km-home"></div></div></div>' +
      '<div class="km-badge' + (stories ? ' is-off' : '') + '">' + appIcon() + '<b class="km-badge__n">0</b></div></div>';

    var phone = $(el, '.km-phone'), notes = $$(el, '.km-note'), badge = $(el, '.km-badge__n'), badgeBox = $(el, '.km-badge');
    var count = 0;
    fitPhone(phone);

    function klok() {
      $(el, '.km-lock__date').textContent = dateNow();
      $(el, '.km-lock__time').textContent = timeNow();
      $(el, '[data-km-tijd]').textContent = timeNow();
    }
    function label() {
      for (var j = 0; j < count; j++) {
        var pos = count - 1 - j;
        notes[j].style.setProperty('--y', pos * 96 + 'px');
        $(notes[j], '.km-note__txt span').textContent = functies[j] + ' · ' + geleden[pos];
      }
    }
    function arrive(silent) {
      if (count >= notes.length) return;
      count++;
      label();
      notes[count - 1].classList.add('is-in');
      badgeBox.classList.remove('is-off');
      badge.textContent = count;
      badge.classList.add('is-on');
      if (silent) return;
      badge.classList.remove('is-pop'); reflow(badge); badge.classList.add('is-pop');
      phone.classList.remove('km-tick'); reflow(phone); phone.classList.add('km-tick');
    }
    function reset() {
      count = 0;
      phone.classList.add('km-noanim');
      notes.forEach(function (n) { n.classList.remove('is-in', 'is-out'); n.style.setProperty('--y', '0px'); });
      if (stories) {
        panes.forEach(function (p, k) { p.classList.toggle('is-on', k === 0); p.classList.remove('is-past'); });
        bars.forEach(function (b) { b.classList.remove('is-run', 'is-vol'); });
        tap.classList.remove('is-on', 'is-down'); tap.style.transform = '';
        site.classList.remove('is-on', 'is-away'); lp.style.transform = '';
        stage.classList.remove('km-stage--light');
      }
      reflow(phone); phone.classList.remove('km-noanim');
      klok();
    }
    klok();

    if (REDUCE) {
      el.classList.add('km-static');
      for (var k = 0; k < notes.length; k++) arrive(true);
      return { play: noop, pause: noop, ratio: 0 };
    }

    /* stories */
    var box = $(el, '.km-stories'), panes = $$(el, '.km-st'), vids = panes0(el), bars = $$(el, '.km-story__bars span'), tap = $(el, '.km-tap');
    var site = $(el, '.km-ch--site'), lp = site ? $(site, '.km-page--lp img') : null, stage = $(el, '.km-stage');
    var fase = -1, playing = false, geladen = [];
    function vplay(i) {
      if (!vids[i]) return;
      if (!geladen[i]) { vids[i].src = MEDIA + ST[i].video; geladen[i] = true; }
      try { vids[i].currentTime = 0; } catch (e) {}
      if (playing) { var p = vids[i].play(); if (p && p.catch) p.catch(noop); }
    }
    function story(i) {
      fase = i;
      box.classList.add('is-on');
      panes.forEach(function (p, k) { p.classList.toggle('is-on', k === i); p.classList.toggle('is-past', k < i); });
      bars.forEach(function (b, k) { b.classList.toggle('is-vol', k < i); b.classList.remove('is-run'); });
      reflow(bars[i]); bars[i].classList.add('is-run');
      vids.forEach(function (v, k) { if (v && k !== i) v.pause(); });
      vplay(i);
    }
    /* Na de tik schuift de vacaturewebsite kort in beeld, daarna volgt het lockscreen met de meldingen. */
    function naarSite() {
      fase = -1;
      tap.classList.remove('is-on', 'is-down');
      vids.forEach(function (v) { if (v) v.pause(); });
      site.classList.add('is-on');
      stage.classList.add('km-stage--light');
    }
    function uitSite() {
      phone.classList.add('km-noanim'); box.classList.remove('is-on'); reflow(phone); phone.classList.remove('km-noanim');
      site.classList.add('is-away');
      stage.classList.remove('km-stage--light');
    }

    var tl = new Timeline(), T0 = 0, eind;
    if (stories) {
      tl.at(0, function () { badgeBox.classList.add('is-off'); badge.classList.remove('is-on', 'is-pop'); story(0); });
      tl.at(1900, function () { story(1); });
      tl.at(3800, function () { story(2); });
      tl.at(5300, function () { tap.style.transform = 'translate(' + TAP[0] + 'px,' + TAP[1] + 'px)'; tap.classList.add('is-on'); });
      tl.at(5800, function () { tap.classList.remove('is-down'); reflow(tap); tap.classList.add('is-down'); });
      tl.at(6050, naarSite);
      tl.at(6750, function () { lp.style.transform = 'translateY(-250px)'; });
      tl.at(8350, uitSite);
      T0 = 8450;
      [550, 1400, 2150, 2800, 3400].slice(0, notes.length).forEach(function (t) { tl.at(T0 + t, function () { arrive(false); }); });
      eind = T0 + 7200;
    } else {
      [600, 2000, 3200, 4250, 5200].slice(0, notes.length).forEach(function (t) { tl.at(t, function () { arrive(false); }); });
      eind = 10200;
    }
    notes.forEach(function (n, j) { tl.at(eind + j * 70, function () { notes[notes.length - 1 - j].classList.add('is-out'); }); });
    tl.at(eind + 100, function () { badge.classList.remove('is-on', 'is-pop'); if (stories) badgeBox.classList.add('is-off'); });
    tl.at(eind + 1000, reset);
    tl.at(eind + 1500, noop);
    var clock = new Clock(function (dt) { if (tl.step(dt)) tl.seek(0); });
    if (stories) hydrate(el);
    return {
      ratio: 0.3,
      tl: tl,
      play: function () {
        if (playing) return;
        playing = true; el.classList.remove('km-paused'); clock.start();
        if (stories && fase >= 0 && vids[fase] && geladen[fase]) { var p = vids[fase].play(); if (p && p.catch) p.catch(noop); }
      },
      pause: function () { playing = false; el.classList.add('km-paused'); clock.stop(); if (stories) vids.forEach(function (v) { if (v) v.pause(); }); }
    };
  }

  /* ================= 3 en 4. flows ================= */
  var FLOWS = {
    'flow-intechneau': {
      label: 'Van advertentie tot sollicitant bij Intechneau',
      brand: 'Intechneau', handle: 'intechneau', logo: 'logo-intechneau.webp',
      video: 'ad-intechneau.mp4', poster: 'ad-intechneau-poster.webp', adTap: [113, 593],
      title: 'Monteur gezocht bij Intechneau!', accent: '#306eb1',
      lp: 'lp-intechneau.webp', lpH: 3080, lpTap: 2987,
      quiz: [
        { img: 'int-q1.webp', sel: 'int-q1-sel.webp', multi: [[222, 64], [382, 80]], next: [195, 602] },
        { img: 'int-q2.webp', tap: [105, 315], box: [24, 228, 163, 174] },
        { img: 'int-q3.webp', tap: [105, 525], box: [24, 438, 163, 174] }
      ],
      form: { img: 'int-form.webp', fields: [[253, 'Daan K.'], [325, 'daan@voorbeeld.nl'], [397, '06 12 34 56 78']], tap: [195, 497], box: [24, 468, 342, 58] },
      mail: {
        from: 'Vacaturewebsite Intechneau', subject: 'Nieuwe sollicitant: Installatiemonteur', note: 'Daan K. · 3-5 jaar ervaring',
        rows: [['Naam', 'Daan K.'], ['Ervaring', '3-5 jaar'], ['32-40 uur per week', 'Ja'], ['Zoekt', 'Goede voorwaarden, afwisselend werk'], ['Telefoon', '06 12 34 56 78']],
        call: 'Bel Daan'
      },
      steps: ['Advertentie', 'Vacaturewebsite', 'Sollicitant in je mailbox']
    },
    'flow-adg': {
      label: 'Van advertentie tot sollicitant bij ADG Groep in Veendam',
      brand: 'ADG Groep', handle: 'adggroep', logo: 'logo-adg.svg',
      video: 'ad-adg-veendam.mp4', poster: 'ad-adg-veendam-poster.webp', adTap: [137, 490],
      title: 'Vacature verkoopadviseur Veendam', accent: '#238942',
      lp: 'lp-adg.webp', lpH: 3145, lpTap: 3052,
      quiz: [
        { img: 'adg-q1.webp', sel: 'adg-q1-sel.webp', multi: [[269, 80], [461, 80]], next: [195, 681] },
        { img: 'adg-q2.webp', tap: [105, 308], box: [24, 221, 163, 174] },
        { img: 'adg-q3.webp', tap: [285, 329], box: [203, 242, 163, 174] },
        { img: 'adg-q4.webp', tap: [195, 277], box: [24, 245, 342, 64] }
      ],
      form: { img: 'adg-form.webp', fields: [[293, 'Ruben V.'], [365, 'ruben@voorbeeld.nl'], [437, '06 12 34 56 78'], [509, '14-03-1991']], tap: [195, 608], box: [24, 580, 342, 56] },
      extra: { head: 'adg-header.webp', file: 'cv-ruben.pdf' },
      mail: {
        from: 'Vacatureformulier ADG Groep', subject: 'Nieuwe sollicitant: Verkoopadviseur Veendam', note: 'Ruben V. · heeft auto\'s verkocht',
        rows: [['Naam', 'Ruben V.'], ['Verkoopervaring', 'Auto\'s verkocht'], ['40 uur en zaterdag', 'Ja'], ['Nederlands', 'Vloeiend'], ['Bijlage', 'cv-ruben.pdf']],
        call: 'Bel Ruben'
      },
      steps: ['Advertentie', 'Vacatureformulier', 'Sollicitant in je mailbox']
    },
    'flow-bouwfix': {
      label: 'Geanimeerde vacature-advertentie van BouwFix Noord',
      brand: 'BouwFix Noord', handle: 'bouwfixnoord', logo: 'logo-bouwfix.webp',
      video: 'ad-bouwfix.mp4', poster: 'ad-bouwfix-poster.webp',
      pills: ['Hoogeveen', 'Bouwfix Noord zoekt', 'onderhoudsmonteur: ‘Sleutel jij thuis graag?’'],
      caption: 'Vacature-advertentie voor BouwFix Noord'
    }
  };

  function flow(el, cfg) {
    var hasSite = !!cfg.lp;
    var VIEW = 753, TOP = 91;
    var videoSrc = el.getAttribute('data-video') || (MEDIA + cfg.video);
    var posterSrc = el.getAttribute('data-poster') || (MEDIA + cfg.poster);
    var showPills = cfg.pills && el.getAttribute('data-overlay') !== 'off';
    el.classList.add('km', 'km-flow');
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', cfg.label);
    el.style.setProperty('--km-accent', cfg.accent || '#064746');
    autoTone(el);

    var s = '<div class="km-flow__phone" aria-hidden="true"><div class="km-phone km-anim"><div class="km-stage">';
    /* a. advertentie */
    s += '<div class="km-ch km-ch--ad is-on">' +
      '<video class="km-story__vid" muted playsinline preload="none" poster="' + esc(posterSrc) + '"' + (hasSite ? '' : ' loop') + '></video>' +
      '<div class="km-story__shade"></div><div class="km-story__bar"><i></i></div>' +
      '<div class="km-story__head"><span class="km-story__ava"><img data-km-src="' + MEDIA + cfg.logo + '" alt=""></span>' +
      '<span class="km-story__who"><b>' + esc(cfg.handle) + '</b><small>Gesponsord</small></span><svg class="km-story__x" viewBox="0 0 20 20"><path d="M5 5l10 10M15 5 5 15"/></svg></div>' +
      (showPills ? '<div class="km-story__pills">' + cfg.pills.map(function (p, i) { return '<span style="--i:' + i + '">' + esc(p) + '</span>'; }).join('') + '</div>' : '') +
      '<div class="km-story__foot">' + I.chevUp + '<span>Meer informatie</span></div></div>';

    if (hasSite) {
      /* b. vacaturewebsite */
      s += '<div class="km-ch km-ch--site"><div class="km-browser">' + I.x + '<b>' + esc(cfg.title) + '</b>' + I.dots + '</div><div class="km-view">' +
        '<div class="km-page km-page--lp is-on" data-p="lp"><img data-km-src="' + MEDIA + cfg.lp + '" alt=""></div>';
      cfg.quiz.forEach(function (q, i) {
        s += '<div class="km-page" data-p="q' + i + '"><img data-km-src="' + MEDIA + q.img + '" alt="">';
        (q.multi || []).forEach(function (m) {
          s += '<div class="km-clip" style="top:' + m[0] + 'px;height:' + m[1] + 'px"><img data-km-src="' + MEDIA + q.sel + '" alt="" style="top:-' + m[0] + 'px"></div>';
        });
        if (q.box) s += '<div class="km-flash" style="left:' + q.box[0] + 'px;top:' + q.box[1] + 'px;width:' + q.box[2] + 'px;height:' + q.box[3] + 'px"></div>';
        s += '</div>';
      });
      s += '<div class="km-page" data-p="form"><img data-km-src="' + MEDIA + cfg.form.img + '" alt="">' +
        cfg.form.fields.map(function (f) { return '<div class="km-field" style="top:' + (f[0] + 7) + 'px"></div>'; }).join('') +
        '<div class="km-flash" style="left:' + cfg.form.box[0] + 'px;top:' + cfg.form.box[1] + 'px;width:' + cfg.form.box[2] + 'px;height:' + cfg.form.box[3] + 'px"></div></div>';
      if (cfg.extra) {
        s += '<div class="km-page km-extra" data-p="extra"><div class="km-extra__head" data-km-bg="' + MEDIA + cfg.extra.head + '"></div><div class="km-extra__in">' +
          '<h3>Bijna klaar!</h3><p>Vul hier in alle rust je sollicitatie aan.</p>' +
          '<div class="km-extra__drop">' + I.upload + 'Sleep of upload je bestand<div class="km-extra__file">' + I.check.replace('<svg', '<svg style="width:20px;height:20px;stroke-width:2.4"') + esc(cfg.extra.file) + '</div></div>' +
          '<div class="km-extra__inp">Linkedin profiel</div><div class="km-extra__btn">Maak je sollicitatie compleet</div></div></div>';
      }
      s += '</div></div>';
      /* c. melding en mail */
      s += '<div class="km-ch km-ch--mail"><div class="km-lock__wall"></div><div class="km-lock__date"></div><div class="km-lock__time"></div>' +
        '<div class="km-mailnote">' + appIcon() + '<span class="km-note__txt"><b>' + esc(cfg.mail.subject) + '</b><span>' + esc(cfg.mail.note) + '</span></span></div>' +
        '<div class="km-sheet"><div class="km-sheet__top"><span>' + I.chevLeft + 'Inbox</span><em class="km-sheet__tag" style="font-style:normal">Voorbeeld</em></div>' +
        '<div class="km-sheet__from"><span class="km-sheet__logo"><img data-km-src="' + MEDIA + cfg.logo + '" alt=""></span><span><b>' + esc(cfg.mail.from) + '</b><small>aan jou · zojuist</small></span></div>' +
        '<h3>' + esc(cfg.mail.subject) + '</h3><dl>' +
        cfg.mail.rows.map(function (r, i) { return '<div style="--i:' + i + '"><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') +
        '</dl><div class="km-sheet__call">' + I.phone + esc(cfg.mail.call) + '</div></div></div>';
    }
    s += statusHTML() + '<div class="km-tap"></div><div class="km-island"></div><div class="km-home"></div></div></div></div>';
    if (hasSite) {
      s += '<ol class="km-steps">' + cfg.steps.map(function (t, i) {
        return '<li><button type="button" aria-label="Stap ' + (i + 1) + ': ' + esc(t) + '"><span class="km-steps__n">' + (i + 1) + '</span><span>' + esc(t) + '</span></button></li>';
      }).join('') + '</ol>';
      s += '<p class="km-sr">Animatie in drie stappen: de advertentie, de ' + esc(cfg.steps[1].toLowerCase()) + ' met een korte quiz, en de mail met de nieuwe sollicitant. De kandidaat in de mail is een voorbeeld.</p>';
    } else if (cfg.caption) {
      s += '<p class="km-flow__cap">' + esc(cfg.caption) + '</p>';
    }
    el.innerHTML = s;

    var phone = $(el, '.km-phone'), stage = $(el, '.km-stage'), video = $(el, 'video');
    var ad = $(el, '.km-ch--ad'), site = $(el, '.km-ch--site'), mail = $(el, '.km-ch--mail');
    var tap = $(el, '.km-tap'), stepEls = $$(el, '.km-steps li');
    var pages = {}, curPage = 'lp', cur = 0, loaded = false, playing = false;
    $$(el, '.km-page').forEach(function (p) { pages[p.getAttribute('data-p')] = p; });
    var lpImg = pages.lp ? $(pages.lp, 'img') : null;
    var lpMax = hasSite ? cfg.lpH - VIEW : 0;
    fitPhone(phone);

    function klok() {
      $$(el, '.km-lock__date').forEach(function (n) { n.textContent = dateNow(); });
      $$(el, '.km-lock__time, [data-km-tijd]').forEach(function (n) { n.textContent = timeNow(); });
    }
    klok();

    function playVideo() {
      if (!loaded) { video.src = videoSrc; loaded = true; }
      try { video.currentTime = 0; } catch (e) {}
      var p = video.play(); if (p && p.catch) p.catch(noop);
    }
    function setStep(k) {
      stepEls.forEach(function (li, i) { li.classList.toggle('is-done', i < k); li.classList.toggle('is-nu', i === k); });
    }
    function showCh(k) {
      cur = k;
      ad.classList.toggle('is-on', k < 2);
      if (site) { site.classList.toggle('is-on', k >= 1); site.classList.toggle('is-away', k === 2); }
      if (mail) mail.classList.toggle('is-on', k === 2);
      stage.classList.toggle('km-stage--light', k === 1);
      setStep(k);
    }
    function tapAt(x, y) { tap.classList.remove('is-down'); tap.style.transform = 'translate(' + x + 'px,' + y + 'px)'; tap.classList.add('is-on'); }
    function tapDown() { tap.classList.remove('is-down'); reflow(tap); tap.classList.add('is-down'); }
    function tapHide() { tap.classList.remove('is-on', 'is-down'); }
    function go(name) {
      if (pages[curPage]) { pages[curPage].classList.remove('is-on'); pages[curPage].classList.add('is-past'); }
      pages[name].classList.remove('is-past'); pages[name].classList.add('is-on');
      curPage = name;
    }
    function flash(page) { var f = $(pages[page], '.km-flash'); f.classList.remove('is-on'); reflow(f); f.classList.add('is-on'); }
    function resetSite() {
      if (!hasSite) return;
      lpImg.style.transform = '';
      Object.keys(pages).forEach(function (k) { pages[k].classList.remove('is-on', 'is-past'); });
      pages.lp.classList.add('is-on'); curPage = 'lp';
      $$(site, '.km-clip, .km-flash, .km-field, .km-extra__file').forEach(function (n) { n.classList.remove('is-on', 'is-typing'); });
      $$(site, '.km-field').forEach(function (n) { n.textContent = ''; });
    }
    function resetMail() {
      if (!mail) return;
      $(mail, '.km-mailnote').classList.remove('is-on', 'is-open');
      $(mail, '.km-sheet').classList.remove('is-on');
    }
    function hard(fn) { stage.classList.add('km-noanim'); fn(); reflow(stage); stage.classList.remove('km-noanim'); }
    function enterAd() {
      hard(function () { resetSite(); tapHide(); tap.style.transform = ''; });
      showCh(0);
      ad.classList.remove('is-run'); reflow(ad); ad.classList.add('is-run');
      klok();
      if (playing) playVideo();
    }
    function enterSite() { tapHide(); showCh(1); video.pause(); }
    function enterMail() {
      tapHide();
      hard(resetMail);
      showCh(2);
    }

    /* statische versie */
    function showStatic(k) {
      hard(function () { resetSite(); resetMail(); tapHide(); });
      showCh(k);
      if (k === 2) $(mail, '.km-sheet').classList.add('is-on');
    }
    stepEls.forEach(function (li, i) {
      $(li, 'button').addEventListener('click', function () {
        hydrate(el);
        if (REDUCE) { showStatic(i); return; }
        hard(function () { resetSite(); resetMail(); tapHide(); });
        tl.seek(marks[i]);
        inst.userPaused = false;
        inst.play();
      });
    });

    if (REDUCE) {
      el.classList.add('km-static');
      ad.classList.add('is-run');
      showStatic(0);
      return { play: noop, pause: noop, ratio: 0 };
    }

    /* tijdlijn */
    var tl = new Timeline(), T = 0, marks = [0, 0, 0];
    function cue(dt, fn) { T += dt; tl.at(T, fn); }
    function tapCue(x, y, fn, lead) {
      cue(lead || 300, function () { tapAt(x, y); });
      cue(520, tapDown);
      cue(240, fn || noop);
    }
    tl.at(0, enterAd);
    cue(800, resetMail);
    if (!hasSite) {
      cue(4200, noop);
    } else {
      cue(2900, function () { tapAt(cfg.adTap[0], cfg.adTap[1]); });
      cue(560, tapDown);
      cue(540, enterSite); marks[1] = T;
      cue(1100, function () { lpImg.style.transform = 'translateY(-' + lpMax + 'px)'; });
      cue(3200, function () { tapAt(195, TOP + cfg.lpTap - lpMax); });
      cue(520, tapDown);
      cue(300, function () { go('q0'); });
      cfg.quiz.forEach(function (q, i) {
        var next = i + 1 < cfg.quiz.length ? 'q' + (i + 1) : 'form';
        if (q.multi) {
          q.multi.forEach(function (m, j) {
            tapCue(195, TOP + m[0] + m[1] / 2, function () { $$(pages['q' + i], '.km-clip')[j].classList.add('is-on'); }, j ? 260 : 620);
          });
          tapCue(q.next[0], TOP + q.next[1], function () { go(next); }, 380);
        } else {
          tapCue(q.tap[0], TOP + q.tap[1], function () { flash('q' + i); }, 620);
          cue(330, function () { go(next); });
        }
      });
      cue(500, tapHide);
      cfg.form.fields.forEach(function (f, i) {
        var fld = function () { return $$(pages.form, '.km-field')[i]; };
        cue(i ? 180 : 200, function () { fld().classList.add('is-on', 'is-typing'); });
        f[1].split('').forEach(function (c, n) {
          cue(34, function () { fld().textContent = f[1].slice(0, n + 1); });
        });
        cue(120, function () { fld().classList.remove('is-typing'); });
      });
      tapCue(cfg.form.tap[0], TOP + cfg.form.tap[1], function () { flash('form'); }, 300);
      if (cfg.extra) {
        cue(330, function () { go('extra'); });
        tapCue(195, TOP + 247, function () { $(pages.extra, '.km-extra__file').classList.add('is-on'); }, 700);
        tapCue(195, TOP + 420, noop, 500);
      }
      cue(420, enterMail); marks[2] = T;
      cue(750, function () {
        $(mail, '.km-mailnote').classList.add('is-on');
        phone.classList.remove('km-tick'); reflow(phone); phone.classList.add('km-tick');
      });
      cue(1500, function () { tapAt(195, 308); });
      cue(520, tapDown);
      cue(240, function () { tapHide(); $(mail, '.km-mailnote').classList.add('is-open'); $(mail, '.km-sheet').classList.add('is-on'); });
      cue(4800, noop);
    }
    var clock = new Clock(function (dt) { if (tl.step(dt)) tl.seek(0); });
    var inst = {
      ratio: 0.3,
      userPaused: false,
      tl: tl,
      play: function () {
        if (playing) return;
        playing = true; el.classList.remove('km-paused'); clock.start();
        if (cur === 0) { if (!loaded) playVideo(); else { var p = video.play(); if (p && p.catch) p.catch(noop); } }
      },
      pause: function () { playing = false; el.classList.add('km-paused'); clock.stop(); video.pause(); }
    };
    return inst;
  }

  /* ================= 2. vsl ================= */
  function W(text, d, step, cls) {
    step = step || 100;
    return text.split(' ').map(function (w, i) {
      return '<span class="km-w' + (cls ? ' ' + cls : '') + '" style="--d:' + (d + i * step) + '">' + w + '</span>';
    }).join(' ');
  }
  function N(to, at, dur, dec, cls) {
    var n = parseFloat(String(to).replace(',', '.'));
    return '<span class="km-w km-num' + (cls ? ' ' + cls : '') + '" style="--d:' + at + '" data-to="' + n + '" data-at="' + at + '" data-dur="' + dur + '" data-dec="' + (dec || 0) + '">' + fmt(n, dec || 0) + '</span>';
  }
  function fmt(v, dec) {
    try { return v.toLocaleString('nl-NL', { minimumFractionDigits: dec, maximumFractionDigits: dec }); }
    catch (e) { return v.toFixed(dec).replace('.', ','); }
  }

  function vsl(el) {
    var nB = el.getAttribute('data-bedrijven') || '20';
    var nM = el.getAttribute('data-medewerkers') || '43';
    var hrefA = el.getAttribute('data-href-aanbod') || '#aanbod';
    var hrefT = el.getAttribute('data-href-terugbellen') || '#terugbellen';
    /* Belofte: concept van Claude, nog niet door agy (quotum op). Aanpasbaar via data-attributen. */
    var ctaA = esc(el.getAttribute('data-cta') || 'Gratis voorbeeldcampagne binnen 6 uur');
    var ctaB = esc(el.getAttribute('data-cta-2') || 'Terugbelverzoek Jasper');
    /* data-termijn="uit" haalt de termijn uit de belofte. */
    var metTermijn = el.getAttribute('data-termijn') !== 'uit';
    var belofte = esc(el.getAttribute('data-belofte') || (metTermijn ? 'Jouw vacature binnen 8 weken ingevuld.' : 'Wij vinden jouw volgende collega.'));
    var garantieA = esc(el.getAttribute('data-garantie') || 'Niemand aangenomen? Dan werken wij');
    var garantieB = esc(el.getAttribute('data-garantie-nadruk') || '100% gratis.');
    /* De garantie in twee regels: de vraag, en het antwoord met de nadruk in één stuk. */
    function gar(d, st) {
      var delen = garantieA.split('? '), h = '', t = d;
      if (delen.length === 2) { h = '<span class="km-line">' + W(delen[0] + '?', t, st) + '</span>'; t += delen[0].split(' ').length * st + 160; delen = [delen[1]]; }
      var rest = delen.join('? '), n = rest.split(' ').length;
      return h + '<span class="km-line">' + W(rest, t, st) + ' <span class="km-mark" style="--d:' + (t + n * st) + '">' + W(garantieB, t + n * st, st) + '</span></span>';
    }
    var logos = ['adg-groep', 'bouwfix-noord', 'eew', 'raamtechniek-zwiers', 'benning-bouw', 'intechneau'];

    function aanpak(n, titel, sub, vis) {
      var dots = ''; for (var i = 1; i <= 4; i++) dots += '<b' + (i === n ? ' class="is-nu"' : '') + '></b>';
      return '<div class="km-sc__in km-sc__in--duo"><div class="km-sc__txt"><p class="km-kick km-in" style="--d:60">Onze aanpak<i>' + dots + '</i></p>' +
        '<p class="km-mid">' + W(titel, 180, 110) + '</p><p class="km-sub km-in" style="--d:850">' + sub + '</p></div><div class="km-sc__vis"><div class="km-fit">' + vis + '</div></div></div>';
    }
    var radar = (function () {
      var pts = [[22, 30], [38, 17], [56, 23], [71, 35], [29, 52], [48, 43], [65, 55], [19, 68], [41, 71], [58, 77], [75, 65], [51, 60], [34, 36], [62, 40], [83, 48], [12, 46], [46, 28], [69, 22], [27, 80], [80, 30], [55, 90], [38, 58]];
      var hit = { 2: 1, 5: 1, 6: 1, 11: 1, 12: 1, 13: 1, 16: 1, 21: 1 };
      return '<div class="km-radar">' + pts.map(function (p, i) {
        return '<i' + (hit[i] ? ' class="is-hit"' : '') + ' style="--x:' + p[0] + '%;--y:' + p[1] + '%;--d:' + (hit[i] ? 1300 + i * 40 : 300 + i * 30) + '"></i>';
      }).join('') + '<span class="km-pop" style="--x:-6%;--y:9%;--d:1000">Kandidatenpoel</span><span class="km-pop" style="--x:62%;--y:80%;--d:1900">Persona\'s</span></div>';
    })();

    var scenes = [
      { id: 'bewijs', dur: 4600, bg: [8, 0, 0, 0], html:
        '<div class="km-sc__in"><div class="km-sc__txt"><p class="km-big">' +
        '<span class="km-line" data-dim style="--o:1500">' + N(nB, 120, 800, 0, 'km-acc') + ' ' + W('bedrijven.', 260) + '</span>' +
        '<span class="km-line" data-dim style="--o:3250">' + W('Meer dan', 1500, 100) + ' ' + N(nM, 1700, 900, 0, 'km-acc') + ' ' + W('nieuwe medewerkers.', 1820, 110) + '</span>' +
        '<span class="km-line km-acc">' + W('Zonder recruiter.', 3250, 150) + '</span></p>' +
        '<div class="km-logos">' + logos.map(function (l, i) { return '<img class="km-in" style="--d:' + (700 + i * 90) + '" data-km-src="' + SITE + 'img/logos/' + l + '.webp" alt="" onerror="this.remove()">'; }).join('') + '</div></div></div>' },
      { id: 'belofte', dur: 4500, bg: [-30, 12, 20, -10], html:
        '<div class="km-sc__in"><div class="km-sc__txt"><p class="km-big km-big--lang">' +
        '<span class="km-line">' + W(belofte, 100, 130) + '</span>' +
        gar(1700, 120) + '</p>' +
        '<p class="km-seal km-pop" style="--d:3100">' + I.shield + 'No cure, no pay</p></div></div>' },
      { id: 'plan', dur: 5200, bg: [-70, 30, 60, -30], html:
        '<div class="km-sc__in km-sc__in--smal"><div class="km-sc__txt"><ol class="km-plan">' +
        [[200, I.browser, 'Vacaturewebsite', 'met een korte quiz'], [1450, I.megaphone, 'Advertenties', 'op Facebook en Instagram'], [2700, I.mail, 'Sollicitanten', 'in je mailbox']].map(function (r) {
          return '<li class="km-in" style="--d:' + r[0] + '"><span class="km-plan__i">' + r[1] + '</span><div><b>' + r[2] + '</b><small>' + r[3] + '</small></div></li>';
        }).join('') + '</ol><p class="km-chipx km-pop" style="--d:3900">' + I.bolt + 'Vaak binnen 1 dag de eerste sollicitanten</p></div></div>' },
      { id: 'probleem', dur: 4000, bg: [-110, 10, 10, -20], html:
        '<div class="km-sc__in km-sc__in--duo"><div class="km-sc__txt"><p class="km-mid">' +
        '<span class="km-line" data-dim style="--o:2300">' + W('Je vacature staat al maanden op Indeed.', 100, 95) + '</span>' +
        '<span class="km-line km-wrn">' + W('Niemand reageert.', 2300, 160) + '</span></p></div>' +
        '<div class="km-sc__vis"><div class="km-fit"><div class="km-vac km-in" style="--d:450"><small><b>indeed</b><span>Vacature</span></small><b>Jouw vacature</b><i></i><i></i><i></i>' +
        '<div class="km-vac__foot"><span>Al maanden online</span><strong class="km-pop" style="--d:2400">0 reacties</strong></div></div></div></div></div>' },
      { id: 'overuren', dur: 3800, bg: [-60, 40, 80, -40], html:
        '<div class="km-sc__in km-sc__in--duo"><div class="km-sc__txt"><p class="km-mid">' +
        '<span class="km-line">' + W('Ondertussen draait je team overuren', 100, 100) + '</span>' +
        '<span class="km-line km-wrn">' + W('en blijft werk liggen.', 1900, 130) + '</span></p></div>' +
        '<div class="km-sc__vis"><div class="km-over"><svg class="km-clock km-in" style="--d:300" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/><path d="M50 9v6M50 85v6M9 50h6M85 50h6"/><line style="--d:500" x1="50" y1="50" x2="50" y2="28"/><line style="--d:500" x1="50" y1="50" x2="50" y2="15"/></svg>' +
        '<div class="km-pile">' + [0, 1, 2].map(function (i) { return '<div style="--i:' + i + ';--d:' + (1900 + i * 300) + '">Werkbon<i></i><i></i></div>'; }).join('') + '</div></div></div></div>' },
      { id: 'cijfers', dur: 5600, bg: [-20, 20, 30, 0], html:
        '<div class="km-sc__in km-sc__in--duo"><div class="km-sc__txt"><p class="km-sml">' +
        '<span class="km-line" data-dim style="--o:3300">' + W('Bijna de helft van Nederland staat open voor een andere baan, maar zoekt niet actief.', 100, 62) + '</span>' +
        '<span class="km-line km-wrn">' + W('Maar 1 op de 8 zoekt echt.', 3300, 110) + '</span></p></div>' +
        '<div class="km-sc__vis"><div class="km-bars">' +
        '<div class="km-bars__rij km-in" style="--d:900"><p class="km-bars__kop"><b>' + N(44, 1000, 1100, 0) + '%</b><span>staat open voor een andere baan</span></p><div class="km-bars__spoor"><i class="km-grow" style="--w:44%;--d:1000"></i></div></div>' +
        '<div class="km-bars__rij km-bars__rij--klein km-in" style="--d:3300"><p class="km-bars__kop"><b>' + N(12.8, 3400, 900, 1) + '%</b><span>zoekt actief</span></p><div class="km-bars__spoor"><i class="km-grow" style="--w:12.8%;--d:3400"></i></div></div>' +
        '</div></div></div><p class="km-src km-in" style="--d:1400">Bron: Intelligence Group, arbeidsmarktonderzoek Q3 2026</p>' },
      { id: 'social', dur: 4800, bg: [10, 10, 70, -30], html:
        '<div class="km-sc__in km-sc__in--duo"><div class="km-sc__txt"><p class="km-mid">' + W('Ze zitten wel elke dag op Facebook en Instagram.', 100, 95) + '</p></div>' +
        '<div class="km-sc__vis"><div style="width:100%"><div class="km-soc">' +
        '<div class="km-in" style="--d:1100">' + I.fb + '<b>' + N(7.2, 1200, 900, 1) + '</b><em>miljoen</em><span>Nederlanders openen dagelijks Facebook</span></div>' +
        '<div class="km-in" style="--d:1500">' + I.ig + '<b>' + N(6.2, 1600, 900, 1) + '</b><em>miljoen</em><span>openen dagelijks Instagram</span></div></div>' +
        '<p class="km-chipx km-pop" style="--d:2900">' + I.clock + 'Gemiddeld 2 uur per dag</p></div></div></div>' +
        '<p class="km-src km-in" style="--d:1400">Bron: Newcom, Nationale Social Media Onderzoek 2026</p>' },
      { id: 'onderzoek', dur: 3100, bg: [-50, 26, 40, -16], html: aanpak(1, 'Marktonderzoek', 'Hoe groot is de kandidatenpoel en welke persona\'s zitten erin?', radar) },
      { id: 'website', dur: 3100, bg: [-90, 14, 20, -30], html: aanpak(2, 'Profiel en vacaturetekst', 'Op een website waar we elke klik meten.',
        '<div class="km-web km-in" style="--d:350"><div class="km-web__bar"><i></i><i></i><i></i><span>werkenbij.jouwbedrijf.nl</span></div><div class="km-web__in"><div><small>Vacature</small><b>Jouw vacature, in de taal van je kandidaat</b><p><i></i><i></i></p><em>Solliciteer direct</em></div>' +
        '<div class="km-web__meet">' + [26, 34, 30, 48, 58, 74, 92].map(function (h, i) { return '<i style="--h:' + h + '%;--d:' + (1000 + i * 90) + '"></i>'; }).join('') + '</div></div></div>') },
      { id: 'quiz', dur: 3200, bg: [-40, 36, 70, -36], html: aanpak(3, 'Korte quizfunnel', 'Alleen wie aan je harde eisen voldoet, solliciteert.',
        '<div class="km-quiz km-in" style="--d:350"><small>Vraag 3 van 3</small><b>Hoeveel jaar ervaring neem je mee?</b><ul><li>1-2 jaar<i></i></li><li class="is-ja" style="--d:1500">3-5 jaar<i style="--d:1500">' + I.check + '</i></li><li>5+ jaar ervaring<i></i></li></ul></div>') },
      { id: 'ads', dur: 3100, bg: [0, 6, 30, -10], html: aanpak(4, 'Meta-ads die prikkelen', 'Op Facebook en Instagram, waar je kandidaat elke dag zit.',
        '<div class="km-fan">' + [['l', 'ad-bouwfix-feed.webp', 520], ['r', 'ad-zwiers-feed.webp', 700], ['m', 'ad-eew-feed.webp', 340]].map(function (c) {
          return '<span class="km-fan__c km-fan__c--' + c[0] + '"><i class="km-pop" style="--d:' + c[2] + '" data-km-bg="' + MEDIA + c[1] + '"></i></span>';
        }).join('') + '</div>') },
      { id: 'slot', dur: 3000, bg: [-30, 0, 40, -20], html:
        '<div class="km-sc__in km-slot"><div><p class="km-mid"><span class="km-line">' + W(belofte, 100, 110) + '</span>' +
        gar(850, 105) + '</p>' +
        '<div class="km-slot__acts"><a class="km-btn km-btn--mint km-in" style="--d:1750" href="' + esc(hrefA) + '">' + ctaA + I.arrow + '</a>' +
        '<a class="km-btn km-btn--lijn km-in" style="--d:1920" href="' + esc(hrefT) + '">' + I.phone + ctaB + '</a></div></div></div>' }
    ];
    var total = scenes.reduce(function (a, s) { return a + s.dur; }, 0);

    el.classList.add('km', 'km-vsl', 'is-idle', 'km-paused');
    el.setAttribute('role', 'region');
    el.setAttribute('aria-label', 'Uitleg in ' + Math.round(total / 1000) + ' seconden: zo vinden wij jouw volgende collega');
    el.innerHTML =
      '<div class="km-vsl__stage km-anim"><div class="km-vsl__bg"><i></i><i></i></div>' +
      scenes.map(function (s) { return '<section class="km-sc" data-sc="' + s.id + '" aria-hidden="true">' + s.html + '</section>'; }).join('') +
      '<button type="button" class="km-vsl__start" aria-label="Speel de uitleg af">' + I.play + '</button></div>' +
      '<div class="km-vsl__bar"><button type="button" class="km-vsl__play" aria-label="Afspelen">' + I.play + I.pause + '</button>' +
      '<div class="km-segs">' + scenes.map(function (s, i) { return '<button type="button" class="km-seg" style="--g:' + s.dur + '" aria-label="Ga naar deel ' + (i + 1) + ' van ' + scenes.length + '"><i><b></b></i></button>'; }).join('') + '</div>' +
      '<span class="km-vsl__tijd" aria-hidden="true"></span>' +
      '<button type="button" class="km-vsl__re" aria-label="Opnieuw afspelen">' + I.replay + '<span>Opnieuw</span></button></div>' +
      '<p class="km-sr">' + nB + ' bedrijven. Meer dan ' + nM + ' nieuwe medewerkers. Zonder recruiter. ' + belofte + ' ' + garantieA + ' ' + garantieB + ' ' +
      'Het plan: een vacaturewebsite met een korte quiz, advertenties op Facebook en Instagram en de sollicitanten in je mailbox, vaak binnen 1 dag de eerste. ' +
      'Je vacature staat al maanden op Indeed en niemand reageert. Ondertussen draait je team overuren en blijft werk liggen. ' +
      'Bijna de helft van Nederland, 44%, staat open voor een andere baan, maar zoekt niet actief. Maar 1 op de 8, 12,8%, zoekt echt. Bron: Intelligence Group, arbeidsmarktonderzoek Q3 2026. ' +
      'Ze zitten wel elke dag op Facebook en Instagram, gemiddeld 2 uur per dag: 7,2 miljoen Nederlanders openen dagelijks Facebook en 6,2 miljoen Instagram. Bron: Newcom, Nationale Social Media Onderzoek 2026. ' +
      'Onze aanpak: marktonderzoek, profiel en vacaturetekst op een meetbare website, een korte quizfunnel en Meta-ads.</p>';

    var stage = $(el, '.km-vsl__stage'), els = $$(el, '.km-sc'), segs = $$(el, '.km-seg');
    var playBtn = $(el, '.km-vsl__play'), tijd = $(el, '.km-vsl__tijd');
    var counters = els.map(function (s) {
      return $$(s, '[data-to]').map(function (n) {
        return { el: n, to: +n.getAttribute('data-to'), at: +n.getAttribute('data-at'), dur: +n.getAttribute('data-dur'), dec: +n.getAttribute('data-dec') };
      });
    });
    var idx = 0, t = 0, playing = false, ended = false;
    function fit() {
      var w = stage.clientWidth; if (!w) return;
      var z = w >= 720 ? Math.min(1.5, w / 830) : Math.min(1, w / 500);
      stage.style.setProperty('--km-z', Math.max(0.6, z).toFixed(3));
    }
    fit();
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(stage);

    function mmss(ms) { var s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
    function tick() {
      counters[idx].forEach(function (c) {
        var p = REDUCE ? 1 : clamp01((t - c.at) / c.dur);
        c.el.textContent = fmt(c.to * (1 - Math.pow(1 - p, 3)), c.dec);
      });
    }
    function ui() {
      var before = 0;
      segs.forEach(function (sg, k) {
        var p = k < idx ? 1 : k > idx ? 0 : (REDUCE ? 1 : clamp01(t / scenes[idx].dur));
        $(sg, 'b').style.setProperty('--p', p.toFixed(3));
        if (k < idx) before += scenes[k].dur;
      });
      tijd.textContent = mmss(before + Math.min(t, scenes[idx].dur)) + ' / ' + mmss(total);
    }
    function setScene(i, animate) {
      var prev = idx; idx = i; t = 0;
      els.forEach(function (s, k) {
        s.classList.remove('is-out');
        if (k !== i) { s.classList.remove('is-on'); s.setAttribute('aria-hidden', 'true'); }
      });
      if (animate && prev !== i && !REDUCE) els[prev].classList.add('is-out');
      var s = els[i];
      s.classList.remove('is-on'); reflow(s); s.classList.add('is-on');
      s.setAttribute('aria-hidden', i === scenes.length - 1 ? 'false' : 'true');
      var bg = scenes[i].bg;
      stage.style.setProperty('--bx', bg[0] + '%'); stage.style.setProperty('--by', bg[1] + '%');
      stage.style.setProperty('--cx', bg[2] + '%'); stage.style.setProperty('--cy', bg[3] + '%');
      tick(); ui();
    }
    function play() {
      if (REDUCE || playing) return;
      if (ended) { ended = false; setScene(0, false); }
      playing = true;
      el.classList.remove('is-idle', 'km-paused'); el.classList.add('is-playing');
      playBtn.setAttribute('aria-label', 'Pauzeren');
      clock.start();
    }
    function pause() {
      if (!playing) return;
      playing = false;
      el.classList.add('km-paused'); el.classList.remove('is-playing');
      playBtn.setAttribute('aria-label', 'Afspelen');
      clock.stop();
    }
    var clock = new Clock(function (dt) {
      t += dt;
      if (t >= scenes[idx].dur) {
        if (idx < scenes.length - 1) setScene(idx + 1, true);
        else { t = scenes[idx].dur; ended = true; pause(); ui(); return; }
      }
      tick(); ui();
    });
    var inst = {
      ratio: 0.45,
      userPaused: false,
      play: function () { if (!ended) play(); },
      pause: pause
    };
    function toggle() {
      hydrate(el);
      if (REDUCE) { setScene((idx + 1) % scenes.length, false); return; }
      if (playing) { inst.userPaused = true; pause(); } else { inst.userPaused = false; play(); }
    }
    playBtn.addEventListener('click', toggle);
    $(el, '.km-vsl__start').addEventListener('click', function (e) { e.stopPropagation(); toggle(); });
    stage.addEventListener('click', function (e) { if (!e.target.closest('a, button')) toggle(); });
    $(el, '.km-vsl__re').addEventListener('click', function () {
      hydrate(el); ended = false; setScene(0, false);
      if (!REDUCE) { inst.userPaused = false; play(); }
    });
    segs.forEach(function (sg, k) {
      sg.addEventListener('click', function () {
        hydrate(el); ended = false; setScene(k, true);
        if (!REDUCE) { inst.userPaused = false; play(); }
      });
    });

    setScene(0, false);
    if (REDUCE) {
      el.classList.add('km-static'); el.classList.remove('is-idle', 'km-paused');
      playBtn.setAttribute('aria-label', 'Volgende deel');
      $(el, '.km-vsl__re span').textContent = 'Begin';
    }
    return inst;
  }

  /* ================= 5. tool-bremer ================= */
  /* Het 3D-ontwerp van Bremer Dakkapellen: de breedte schuift van 2 naar 4 meter, het ontwerp beweegt mee,
     daarna schuift de offerte als PDF in beeld. De beelden komen uit de echte 3D-tool; de offerte is een voorbeeld zonder bedragen. */
  function tool(el) {
    var W = [200, 250, 300, 350, 400];
    el.classList.add('km', 'km-tool');
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', 'De 3D-tool van Bremer Dakkapellen: de dakkapel wordt breder gesleept van 2 naar 4 meter en de offerte verschijnt als PDF');
    el.innerHTML = '<div class="km-tool__stage km-anim" aria-hidden="true">' +
      W.map(function (w, i) { return '<img class="km-tool__f' + (i ? '' : ' is-on') + '" ' + (i ? 'data-km-src' : 'src') + '="' + MEDIA + 'bremer-' + w + '.webp" alt="">'; }).join('') +
      '<div class="km-tool__cur"></div><div class="km-tool__dim"></div>' +
      '<div class="km-tool__pdf"><div class="km-tool__kop"><img data-km-src="' + MEDIA + 'logo-bremer.svg" alt=""><em>Voorbeeld</em></div>' +
      '<h3>Offerte dakkapel</h3><dl>' +
      '<div style="--i:0"><dt>Breedte</dt><dd>4,00 m</dd></div>' +
      '<div style="--i:1"><dt>3D-ontwerp</dt><dd>Bijgevoegd</dd></div>' +
      '<div style="--i:2"><dt>Prijsindicatie</dt><dd><i></i></dd></div></dl>' +
      '<p class="km-tool__file">' + I.check + 'offerte-dakkapel.pdf</p></div></div>';

    var stage = $(el, '.km-tool__stage'), frames = $$(el, '.km-tool__f'), cur = $(el, '.km-tool__cur');
    function fit() { var w = el.clientWidth; if (w) stage.style.setProperty('--km-ts', (w / 1280).toFixed(4)); }
    fit();
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(el);
    function frame(i) { frames.forEach(function (f, k) { f.classList.toggle('is-on', k <= i); }); }
    function curX(i) { cur.style.transform = 'translate(' + (823 + (W[i] - 200) / 400 * 407) + 'px, 384px)'; }

    if (REDUCE) {
      el.classList.add('km-static', 'is-pdf');
      frame(W.length - 1);
      return { play: noop, pause: noop, ratio: 0 };
    }
    var tl = new Timeline();
    tl.at(0, function () {
      stage.classList.add('km-noanim'); el.classList.remove('is-pdf'); frame(0); curX(0); cur.classList.remove('is-on', 'is-down'); reflow(stage); stage.classList.remove('km-noanim');
    });
    tl.at(500, function () { cur.classList.add('is-on'); });
    tl.at(1100, function () { cur.classList.add('is-down'); });
    [1, 2, 3, 4].forEach(function (i) { tl.at(900 + i * 620, function () { frame(i); curX(i); }); });
    tl.at(4100, function () { cur.classList.remove('is-on', 'is-down'); });
    tl.at(4700, function () { el.classList.add('is-pdf'); });
    tl.at(9400, function () { el.classList.remove('is-pdf'); });
    tl.at(10200, noop);
    var clock = new Clock(function (dt) { if (tl.step(dt)) tl.seek(0); });
    return {
      ratio: 0.3,
      tl: tl,
      play: function () { el.classList.remove('km-paused'); clock.start(); },
      pause: function () { el.classList.add('km-paused'); clock.stop(); }
    };
  }

  /* ================= mounten ================= */
  var REG = {
    'hero-sollicitanten': hero,
    'vsl': vsl,
    'flow-intechneau': function (el) { return flow(el, FLOWS['flow-intechneau']); },
    'flow-adg': function (el) { return flow(el, FLOWS['flow-adg']); },
    'flow-bouwfix': function (el) { return flow(el, FLOWS['flow-bouwfix']); },
    'tool-bremer': tool
  };
  var seen = null, near = null;
  if ('IntersectionObserver' in window) {
    seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var inst = e.target.__km; if (!inst) return;
        inst.visible = e.isIntersecting && e.intersectionRatio >= inst.ratio;
        sync(inst);
      });
    }, { threshold: [0, 0.15, 0.3, 0.45, 0.6, 0.8] });
    near = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { hydrate(e.target); near.unobserve(e.target); } });
    }, { rootMargin: '500px 0px' });
  }
  function sync(inst) {
    if (inst.visible && !document.hidden && !inst.userPaused) inst.play(); else inst.pause();
  }
  document.addEventListener('visibilitychange', function () { instances.forEach(sync); });

  function mount(el) {
    if (!el || el.__km) return;
    var fn = REG[el.getAttribute('data-motion')];
    if (!fn) return;
    var inst = fn(el);
    inst.visible = false;
    el.__km = inst;
    instances.push(inst);
    if (seen) { seen.observe(el); near.observe(el); }
    else { hydrate(el); inst.visible = true; sync(inst); }
  }
  function mountAll(root) { $$(root || document, '[data-motion]').forEach(mount); }

  window.KoekoekMotion = { mount: mount, mountAll: mountAll };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { mountAll(); });
  else mountAll();
})();
