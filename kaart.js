// Kaarten en dagplannen (besluit gebruiker 2026-12-22): de routekaart van de reis, de kaart per plek met tips, foto- en
// dronespots, en het plan van een dag. Elke kaart is er in twee smaken: Google Maps (kaart, satelliet, 3D; met internet en
// een sleutel) en een eigen kaart die zonder internet werkt (O.kaartXY). Data via haalKaart in app.js, rekenwerk in opmaak.js.
(function () {
  var G = window.Reisgids, h = React.createElement, O = window.Opmaak;
  var useState = React.useState, useEffect = React.useEffect, useRef = React.useRef;
  function A(o, p) { return Object.assign({}, o, p); }
  function rijen(x) { return Array.isArray(x) ? x : []; }

  // ═════════════ iconen ═════════════
  // Aanvulling op het designsysteem (dat blijft ongemoeid); de rest komt uit G.Icon.
  var EIGEN = {
    camera: 'M4 7h3l2-3h6l2 3h3v13H4zM12 9.500a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
    drone: 'M9 10h6v4H9zM9 10L6 7M15 10l3-3M9 14l-3 3M15 14l3 3M6 4a3 3 0 1 0 0 6M18 4a3 3 0 1 1 0 6M6 14a3 3 0 1 0 0 6M18 14a3 3 0 1 1 0 6',
    lopen: 'M13 4a1.500 1.500 0 1 0 0 .01M9 21l2.500-6M15 21l-1.500-5.500-2.500-3 1-5-3.500 2.500-.5 3M12 7.500l2.500 3.500 3 1',
    plus: 'M12 5v14M5 12h14', min: 'M5 12h14', kruis: 'M6 6l12 12M18 6L6 18', op: 'M12 19V5M6 11l6-6 6 6', neer: 'M12 5v14M6 13l6 6 6-6'
  };
  // Alleen het pad: een speld op de Google-kaart is geen React-onderdeel.
  function pad(naam) { return EIGEN[naam] || G.Icon({ name: naam || 'pin' }).props.children.props.d; }
  function Icoon(p) {
    return h('svg', { width: p.maat || 20, height: p.maat || 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: p.dik || 1.9,
      strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' }, h('path', { d: pad(p.naam) }));
  }

  // ═════════════ Google Maps ═════════════
  // Eén Google-kaart (en één 3D-kaart) voor de hele app, die verhuist naar het kaartvlak dat in beeld is. Laadt pas als
  // er een kaart in beeld komt. Google krijgt alleen coördinaten, nooit namen, adressen of gegevens van het gezin.
  var SOORTEN = [['kaart', 'Kaart'], ['satelliet', 'Satelliet'], ['3d', '3D'], ['offline', 'Offline']];
  var stand = { soort: 'kaart', sleutel: null, google: 'uit', melding: '' }, luister = [];
  try { if (SOORTEN.some(function (s) { return s[0] === leesOpslag('reis-kaartsoort'); })) stand.soort = leesOpslag('reis-kaartsoort'); } catch (e) { /* geen opslag */ }
  function zetStand(n) { Object.assign(stand, n || {}); luister.slice().forEach(function (f) { f(); }); }
  function useStand() {
    var s = useState(0)[1];
    useEffect(function () {
      function tik() { s(function (n) { return n + 1; }); }
      luister.push(tik);
      window.addEventListener('online', tik); window.addEventListener('offline', tik);
      return function () { luister = luister.filter(function (f) { return f !== tik; }); window.removeEventListener('online', tik); window.removeEventListener('offline', tik); };
    }, []);
    return { soort: stand.soort, google: stand.google === 'klaar' && navigator.onLine !== false && stand.soort !== 'offline' };
  }
  function rustig() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function kleur(naam) { return getComputedStyle(document.documentElement).getPropertyValue(naam).trim(); }

  var Google = (function () {
    var LIJN = { auto: '--terracotta', lopen: '--lagoon', boot: '--ink' }, SPELD = { doen: '--terracotta', tip: '--lagoon', foto: '--kaart-foto', drone: '--kaart-drone', verblijf: '--ink' };
    var kaart, Speld, Pin3, houder, vlak2, vlak3, kaart3, lib3, laadTekst, nu = {}, teken = {}, spelden = [], lijnen = [], routes = {}, tijden = {};
    function L(a) { return { lat: a[0], lng: a[1] }; }
    function sleutelVan(v, a, b) { return v + a.join() + '>' + b.join(); }
    function klaar() { return stand.google === 'klaar'; }
    function begin() {
      if (stand.google !== 'uit' || !stand.sleutel || navigator.onLine === false) return;
      zetStand({ google: 'laadt', melding: '' });
      window.gm_authFailure = function () { zetStand({ google: 'fout', melding: 'Google weigert de sleutel. Je ziet nu onze eigen kaart.' }); };
      window.reisKaartKlaar = function () { start().catch(function () { zetStand({ google: 'fout', melding: 'De Google-kaart kon niet starten. Je ziet nu onze eigen kaart.' }); }); };
      var s = document.createElement('script');
      // auth_referrer_policy: Google krijgt alleen het domein, niet het adres van de reispagina.
      s.src = 'https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(stand.sleutel) + '&v=weekly&loading=async&language=nl&auth_referrer_policy=origin&callback=reisKaartKlaar';
      // Geen bereik: bij de volgende kaart in beeld opnieuw proberen.
      s.onerror = function () { s.remove(); zetStand({ google: 'uit', soort: stand.soort, melding: 'Google Maps is nu niet bereikbaar. Je ziet onze eigen kaart.' }); };
      document.head.append(s);
    }
    function start() {
      return Promise.all([google.maps.importLibrary('maps'), google.maps.importLibrary('marker')]).then(function (d) {
        Speld = d[1].AdvancedMarkerElement; Pin3 = d[1].PinElement;
        houder = document.createElement('div'); houder.className = 'nv-gkaart';
        vlak2 = document.createElement('div'); vlak3 = document.createElement('div');
        laadTekst = document.createElement('p'); laadTekst.className = 'nv-gkaart__laadt'; laadTekst.setAttribute('role', 'status'); laadTekst.hidden = true;
        laadTekst.textContent = '3D-kaart laden, dat kan even duren.';
        houder.append(vlak2, vlak3, laadTekst);
        kaart = new d[0].Map(vlak2, { center: { lat: 46, lng: 2 }, zoom: 5, mapId: 'DEMO_MAP_ID', gestureHandling: 'cooperative', mapTypeControl: false, streetViewControl: false,
          fullscreenControl: true, fullscreenControlOptions: { position: google.maps.ControlPosition.RIGHT_BOTTOM }, cameraControl: false, zoomControl: true });
        zetStand({ google: 'klaar', melding: '' });
      });
    }
    function kader(ps) {
      var a = ps.map(function (q) { return q[0]; }), o = ps.map(function (q) { return q[1]; }), e = .006;
      return [[Math.min.apply(null, a) - e, Math.min.apply(null, o) - e], [Math.max.apply(null, a) + e, Math.max.apply(null, o) + e]];
    }
    function camera(ps) {
      var k = kader(ps), a = k[0], b = k[1], km = Math.hypot((a[0] - b[0]) * 111.3, (a[1] - b[1]) * 111.3 * Math.cos(a[0] * Math.PI / 180));
      return { center: { lat: (a[0] + b[0]) / 2, lng: (a[1] + b[1]) / 2, altitude: 0 }, range: Math.max(9000, km * 1500), tilt: km > 300 ? 18 : 52, heading: 0 };
    }
    // Speld als gewoon element: tekst altijd via textContent, het icoon is een pad uit onze eigen lijst.
    function speldEl(p) {
      var e = document.createElement('span'), i = document.createElement('i'), n = document.createElement('em');
      e.className = speldKlas(p); if (p.schuif) e.style.marginLeft = p.schuif + 'px';
      if (p.nr != null) { var b = document.createElement('b'); b.textContent = p.nr; i.append(b); }
      else {
        var ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), d = document.createElementNS(ns, 'path');
        svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('width', 19); svg.setAttribute('height', 19); d.setAttribute('d', pad(p.icoon)); svg.append(d); i.append(svg);
      }
      n.textContent = p.naam; e.append(i, n);
      return e;
    }
    function tik(i) { return function () { var p = nu.spelden && nu.spelden[i]; if (p && p.kies) p.kies(); }; }
    function merkLijnen(s) { return s.id + s.lijnen.map(function (l) { return l.vervoer + l.punten.length + l.punten[0] + l.punten[l.punten.length - 1] + !!l.zacht; }).join('|'); }
    function twee(s, nieuw) {
      var ps = JSON.stringify(s.spelden.map(function (p) { return [p.ll, p.soort, p.nr, p.aan, p.schuif]; })), ls = merkLijnen(s);
      kaart.setMapTypeId(s.soort === 'satelliet' ? 'hybrid' : 'roadmap');
      if (teken.p !== ps) {
        teken.p = ps;
        spelden.forEach(function (m) { m.map = null; });
        spelden = s.spelden.map(function (p, i) {
          var m = new Speld({ map: kaart, position: L(p.ll), title: p.naam, gmpClickable: true, zIndex: p.aan ? 50 : p.soort === 'verblijf' ? 20 : 1, content: speldEl(p) });
          m.addEventListener('gmp-click', tik(i));
          return m;
        });
      }
      if (teken.l !== ls) {
        teken.l = ls;
        lijnen.forEach(function (l) { l.setMap(null); });
        lijnen = [];
        s.lijnen.forEach(function (l) {
          var weg = l.punten.map(L), k = kleur(LIJN[l.vervoer] || LIJN.auto), dik = l.zacht ? 3 : 5;
          if (l.vervoer === 'boot') return lijnen.push(new google.maps.Polyline({ map: kaart, path: weg, strokeOpacity: 0, icons: [{ icon: { path: 'M 0,-1 0,1', strokeOpacity: 1, strokeColor: k, scale: 3 }, offset: '0', repeat: '14px' }] }));
          lijnen.push(new google.maps.Polyline({ map: kaart, path: weg, strokeColor: kleur('--on-lagoon'), strokeWeight: dik + 3.5, zIndex: l.zacht ? 1 : 3 }),
            new google.maps.Polyline({ map: kaart, path: weg, strokeColor: k, strokeWeight: dik, strokeOpacity: l.zacht ? .7 : 1, zIndex: l.zacht ? 2 : 4 }));
        });
      }
      if (nieuw) {
        var k2 = kader(s.passend), hoog = houder.clientHeight;
        kaart.fitBounds(new google.maps.LatLngBounds(L(k2[0]), L(k2[1])), { top: Math.min(96, hoog / 4), left: 34, right: 34, bottom: 40 });
      }
    }
    function drie(s, nieuw) {
      laadTekst.hidden = !!kaart3;
      return (lib3 ? Promise.resolve(lib3) : google.maps.importLibrary('maps3d')).then(function (lib) {
        lib3 = lib;
        if (nu.soort !== '3d') return;
        s = nu;
        var eerst = !kaart3;
        if (eerst) {
          kaart3 = new lib.Map3DElement(A(camera(s.passend), { mode: 'HYBRID' }));
          var uit = function () { laadTekst.hidden = true; };
          kaart3.addEventListener('gmp-steadychange', function (e) { if (e.isSteady) uit(); });
          setTimeout(uit, 20000);
          vlak3.replaceChildren(kaart3);
        }
        var ps = JSON.stringify(s.spelden.map(function (p) { return [p.ll, p.soort, p.nr, p.aan]; })), ls = merkLijnen(s);
        if (teken.p3 !== ps) {
          teken.p3 = ps;
          kaart3.querySelectorAll('[data-speld]').forEach(function (m) { m.remove(); });
          s.spelden.forEach(function (p, i) {
            var m = new lib.Marker3DInteractiveElement({ position: A(L(p.ll), { altitude: 0 }), altitudeMode: 'CLAMP_TO_GROUND', drawsWhenOccluded: true, sizePreserved: true, label: p.naam, title: p.naam });
            m.dataset.speld = 1;
            try {
              var o = { background: kleur(SPELD[p.soort]), borderColor: kleur('--on-lagoon'), glyphColor: kleur('--on-lagoon'), scale: p.aan || p.soort === 'verblijf' ? 1.35 : 1 };
              if (p.nr != null) o.glyphText = String(p.nr);
              var q = new Pin3(o); m.append(q instanceof Node ? q : q.element);
            } catch (e) { /* dan de gewone speld van Google */ }
            m.addEventListener('gmp-click', tik(i));
            kaart3.append(m);
          });
        }
        if (teken.l3 !== ls) {
          teken.l3 = ls;
          kaart3.querySelectorAll('[data-lijn]').forEach(function (m) { m.remove(); });
          s.lijnen.forEach(function (l) {
            var q = new lib.Polyline3DElement({ path: l.punten.map(L), strokeColor: kleur(LIJN[l.vervoer] || LIJN.auto), strokeWidth: l.zacht ? 5 : 8, outerColor: kleur('--on-lagoon'), outerWidth: .35, altitudeMode: 'CLAMP_TO_GROUND', drawsOccludedSegments: true });
            q.dataset.lijn = 1; kaart3.append(q);
          });
        }
        if (!eerst && nieuw) kaart3.flyCameraTo({ endCamera: camera(s.passend), durationMillis: rustig() ? 0 : 1600 });
      });
    }
    // De kaart in dit vlak zetten en bijwerken; beeld verandert als het venster opnieuw gekozen moet worden.
    function zet(el, s) {
      if (!klaar() || !s.passend.length) return;
      if (houder.parentNode !== el) el.append(houder);
      var is3 = s.soort === '3d', b = s.id + s.beeld, k = is3 ? 'b3' : 'b2', nieuw = teken[k] !== b;
      nu = s; teken[k] = b;
      vlak2.style.visibility = is3 ? 'hidden' : ''; vlak3.style.display = is3 ? '' : 'none';
      if (!is3) { laadTekst.hidden = true; return twee(s, nieuw); }
      drie(s, nieuw).catch(function () { laadTekst.hidden = true; kaart3 = null; teken.p3 = teken.l3 = null; zetStand({ soort: 'satelliet', melding: 'De 3D-kaart kon niet laden. Je ziet nu de satellietkaart.' }); });
    }
    // Echte reistijd en lijn van een stuk (auto of lopen); de uitslag blijft deze sessie bewaard. Lukt het niet, dan blijven
    // onze eigen schattingen staan.
    function vraag(vervoer, ps) {
      var k = vervoer + ps.join(';');
      if (k in routes || !klaar()) return;
      routes[k] = null;
      var w = function (a) { return { location: { latLng: { latitude: a[0], longitude: a[1] } } }; };
      fetch('https://routes.googleapis.com/directions/v2:computeRoutes', { method: 'POST', credentials: 'omit',
        headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': stand.sleutel, 'X-Goog-FieldMask': 'routes.legs.duration,routes.legs.distanceMeters,routes.legs.polyline.encodedPolyline' },
        body: JSON.stringify({ origin: w(ps[0]), destination: w(ps[ps.length - 1]), intermediates: ps.slice(1, -1).map(w), travelMode: vervoer === 'lopen' ? 'WALK' : 'DRIVE', languageCode: 'nl' })
      }).then(function (r) { if (!r.ok) throw new Error('route'); return r.json(); }).then(function (j) {
        var r = j.routes && j.routes[0];
        if (!r || !r.legs) throw new Error('route');
        routes[k] = r.legs.map(function (l, i) {
          var x = { km: Math.round((l.distanceMeters || 0) / 100) / 10, minuten: Math.max(1, Math.round(parseInt(l.duration || '0', 10) / 60)), punten: O.leesLijn(l.polyline && l.polyline.encodedPolyline) };
          tijden[sleutelVan(vervoer, ps[i], ps[i + 1])] = x;
          return x;
        });
        zetStand();
      }).catch(function () { routes[k] = null; });
    }
    return { begin: begin, zet: zet, vraag: vraag, meet: function (vervoer, a, b) { return (a && b && klaar() && tijden[sleutelVan(vervoer, a, b)]) || null; } };
  })();

  // Reistijden opvragen voor een rij stukken { vervoer, van: [lat, lon], naar } (aaneengesloten stukken in één aanvraag).
  function useRoutes(stukken, aan) {
    var k = JSON.stringify(stukken);
    useEffect(function () {
      if (!aan) return;
      var groep = null;
      function klaar() { if (groep) Google.vraag(groep.vervoer, groep.punten); groep = null; }
      stukken.forEach(function (s) {
        if (s.vervoer === 'boot' || !s.van || !s.naar) return klaar();
        if (groep && groep.vervoer === s.vervoer && groep.punten[groep.punten.length - 1].join() === s.van.join()) return groep.punten.push(s.naar);
        klaar();
        groep = { vervoer: s.vervoer, punten: [s.van, s.naar] };
      });
      klaar();
    }, [k, aan]);
  }
  function lijnVan(vervoer, van, naar, eigen, zacht) {
    var g = vervoer === 'boot' ? null : Google.meet(vervoer, van, naar);
    // Geen lijn bekend: recht, zodat je toch ziet welke kant het op gaat.
    return { vervoer: vervoer, punten: g && g.punten.length ? g.punten : eigen.length > 1 ? eigen : [van, naar], zacht: zacht };
  }

  // ═════════════ kaartvlak ═════════════
  function speldKlas(p) { return 'nv-speld nv-speld--' + p.soort + (p.aan ? ' is-aan' : ''); }
  // Spelden op (bijna) dezelfde plek naast elkaar, zodat je ze allebei ziet en kunt aantikken.
  function spreid(spelden) {
    return spelden.map(function (p, i) {
      var n = spelden.slice(0, i).filter(function (q) { return Math.abs(q.ll[0] - p.ll[0]) < .0006 && Math.abs(q.ll[1] - p.ll[1]) < .0009; }).length;
      return n ? A(p, { schuif: n * 30 }) : p;
    });
  }
  // p: id, label, kaart (rij uit reis.kaarten of null), spelden, lijnen [{ vervoer, punten, zacht }], passend [[lat, lon]],
  // beeld (verandert: opnieuw passend maken), hoog.
  function Kaartvlak(p) {
    var st = useStand(), el = useRef(null), gel = useRef(null), sleep = useRef(null);
    var m = useState(null), maat = m[0], setMaat = m[1], b = useState(false), inBeeld = b[0], setInBeeld = b[1], z = useState(null), zicht = z[0], setZicht = z[1];
    var g = st.google, eigen = p.kaart && p.kaart.url ? p.kaart : null;
    var spelden = spreid(p.spelden);
    useEffect(function () {
      function meet() { var e = el.current; if (e && e.clientWidth) setMaat(function (o) { return o && o[0] === e.clientWidth && o[1] === e.clientHeight ? o : [e.clientWidth, e.clientHeight]; }); }
      meet();
      var ro = window.ResizeObserver && new ResizeObserver(meet); if (ro) ro.observe(el.current);
      var io = window.IntersectionObserver && new IntersectionObserver(function (x) { setInBeeld(x[x.length - 1].isIntersecting); }, { rootMargin: '120px' }); if (io) io.observe(el.current);
      return function () { if (ro) ro.disconnect(); if (io) io.disconnect(); };
    }, []);
    useEffect(function () { if (inBeeld && st.soort !== 'offline') Google.begin(); }, [inBeeld, st.soort, navigator.onLine, stand.sleutel]);
    useEffect(function () { if (inBeeld && g && gel.current) Google.zet(gel.current, { id: p.id, beeld: p.beeld, soort: st.soort, spelden: spelden, lijnen: p.lijnen, passend: p.passend }); });
    var verh = eigen ? O.kaartVerhouding(eigen) : 1, doos = maat ? maat[1] / maat[0] : 1;
    var v = eigen ? (zicht && zicht.beeld === p.beeld ? O.kaartKlem(zicht, verh, doos) : O.kaartVenster(p.passend.map(function (ll) { return O.kaartXY(eigen, ll); }), verh, doos, maat && { boven: Math.min(.32, 112 / maat[1]), onder: Math.min(.2, 34 / maat[1]), zij: Math.min(.2, 64 / maat[0]) })) : null;
    function kijk(n) { setZicht(A(O.kaartKlem(A(v, n), verh, doos), { beeld: p.beeld })); }
    function schuif(x, y) { return 'translate(' + -x * 100 + '%,' + -y * 100 + '%)'; }
    function neer(e) {
      if (g || !eigen || e.target.closest('.nv-kaart__soort, .nv-kaart__zoom')) return;
      sleep.current = { x: e.clientX, y: e.clientY, dx: 0, dy: 0, vel: el.current.querySelector('.nv-kaart__vel') };
    }
    function naarPlek(s) { var w = maat[0] * v.z; return O.kaartKlem({ z: v.z, x: v.x - s.dx / w, y: v.y - s.dy / w / verh }, verh, doos); }
    function beweeg(e) {
      var s = sleep.current; if (!s) return;
      s.dx = e.clientX - s.x; s.dy = e.clientY - s.y;
      if (!s.vast) {
        if (Math.abs(s.dx) + Math.abs(s.dy) < 6) return; // nog een tik, bijvoorbeeld op een speld
        s.vast = true;
        // Pas nu vastpakken: daarna telt loslaten niet meer als tik op de speld waar je begon.
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch (f) { /* zonder kan ook */ }
      }
      var n = naarPlek(s); s.vel.classList.add('is-sleep'); s.vel.style.transform = schuif(n.x, n.y);
    }
    function los() {
      var s = sleep.current; sleep.current = null; if (!s) return;
      s.vel.classList.remove('is-sleep');
      if (s.vast) kijk(naarPlek(s));
    }
    function kiesSoort(k) {
      if (k !== 'offline' && !stand.sleutel) return zetStand({ melding: 'Google Maps staat nog niet aan. Een ouder zet dat aan bij Overzicht, onder Kaart instellen.' });
      if (k !== 'offline' && navigator.onLine === false) return zetStand({ melding: 'Geen internet. Je ziet onze eigen kaart.' });
      zetOpslag('reis-kaartsoort', k);
      zetStand({ soort: k, melding: k !== 'offline' && stand.google === 'fout' ? 'Google Maps doet het nu niet. Je ziet onze eigen kaart.' : '' });
    }
    var actief = g ? st.soort : 'offline';
    return h('div', { className: 'nv-kaartdoos' },
      h('div', { className: 'nv-kaart' + (p.hoog ? ' nv-kaart--hoog' : '') + (g ? ' nv-kaart--google' : ''), role: 'group', 'aria-label': p.label, ref: el,
        onPointerDown: neer, onPointerMove: beweeg, onPointerUp: los, onPointerCancel: los,
        // Een speld buiten het venster kan met het toetsenbord focus krijgen: de browser mag het vlak dan niet zelf verschuiven.
        onScroll: function (e) { e.currentTarget.scrollTop = 0; e.currentTarget.scrollLeft = 0; } },
        eigen && v ? h('div', { className: 'nv-kaart__vel', hidden: g, style: { width: v.z * 100 + '%', aspectRatio: '1 / ' + verh, transform: schuif(v.x, v.y) } },
          h('img', { src: eigen.url, alt: '', draggable: false }),
          h('svg', { viewBox: '0 0 1000 ' + 1000 * verh, preserveAspectRatio: 'none', 'aria-hidden': 'true' }, ['rand', ''].map(function (laag) {
            return p.lijnen.map(function (l, i) {
              return h('polyline', { key: laag + i, className: 'nv-kaart__lijn nv-kaart__lijn--' + (laag || l.vervoer) + (l.zacht ? ' is-zacht' : ''),
                points: l.punten.map(function (ll) { var q = O.kaartXY(eigen, ll); return (q[0] * 1000).toFixed(1) + ',' + (q[1] * 1000 * verh).toFixed(1); }).join(' ') });
            });
          })),
          rijen(eigen.plaatsen).map(function (d, i) { var q = O.kaartXY(eigen, [d[1], d[2]]); return h('span', { key: i, className: 'nv-kaart__plaats', style: { left: q[0] * 100 + '%', top: q[1] * 100 + '%' } }, d[0]); }),
          spelden.map(function (s) {
            var q = O.kaartXY(eigen, s.ll);
            return h('button', { key: s.id, type: 'button', className: speldKlas(s) + (q[1] < .06 ? ' nv-speld--onder' : ''), 'aria-label': s.naam, 'aria-pressed': !!s.aan, onClick: s.kies, style: { left: q[0] * 100 + '%', top: q[1] * 100 + '%', marginLeft: (s.schuif || 0) - 22 + 'px' } },
              h('i', null, s.nr != null ? h('b', null, s.nr) : h(Icoon, { naam: s.icoon, maat: 19, dik: 2.1 })), h('em', null, s.naam));
          })) : g ? null : h('p', { className: 'nv-kaart__leeg' }, 'Deze kaart werkt alleen met internet.'),
        eigen && !g ? h(React.Fragment, null,
          h('div', { className: 'nv-kaart__zoom' },
            h('button', { type: 'button', 'aria-label': 'Inzoomen', onClick: function () { kijk({ z: v.z * 1.6 }); } }, h(Icoon, { naam: 'plus' })),
            h('button', { type: 'button', 'aria-label': 'Uitzoomen', onClick: function () { kijk({ z: v.z / 1.6 }); } }, h(Icoon, { naam: 'min' }))),
          h('small', { className: 'nv-kaart__bron' }, 'Kaart: ' + eigen.bron)) : null,
        h('div', { className: 'nv-kaart__google', ref: gel, hidden: !g }),
        h('div', { className: 'nv-kaart__soort', role: 'group', 'aria-label': 'Soort kaart' }, SOORTEN.filter(function (s) { return s[0] !== 'offline' || eigen; }).map(function (s) {
          return h('button', { key: s[0], type: 'button', 'aria-pressed': actief === s[0], onClick: function () { kiesSoort(s[0]); } }, s[1]);
        }))),
      stand.melding || (stand.google === 'laadt' && st.soort !== 'offline') ? h('p', { className: 'nv-kaart__melding', role: 'status' }, stand.melding || 'Google-kaart laden…') : null);
  }
  // Valt er voor deze kaart iets te tonen? Een eigen kaartbeeld, of Google (sleutel aanwezig).
  function kanKaart(kaart, sleutel) { return !!((kaart && kaart.url) || sleutel); }
  function kaartVan(k, stopId) { return rijen(k.kaarten).filter(function (x) { return (x.stop_id || null) === (stopId || null); })[0] || null; }
  function Navigeer(p) {
    return p.href ? h('a', { className: 'nv-knop nv-knop--mini', href: p.href, target: '_blank', rel: 'noopener noreferrer' }, h(Icoon, { naam: 'pin', maat: 17 }), p.tekst || 'Route') : null;
  }

  // ═════════════ routekaart van de reis (Overzicht) ═════════════
  function Reiskaart(p) {
    var st = useStand(), k = p.kaart, stops = p.stops;
    var r = p.route.slice().sort(function (a, b) { return (a.volgorde || 0) - (b.volgorde || 0); });
    var g = useState(null), gekozen = Math.min(g[0] == null ? O.eersteEtappe(r) : g[0], r.length - 1), setGekozen = g[1], d = useState(false), dichtbij = d[0], setDichtbij = d[1];
    useEffect(function () { if (k.sleutel !== stand.sleutel) zetStand({ sleutel: k.sleutel }); }, [k.sleutel]);
    var thuis = O.kaartPunt(k.punten.filter(function (x) { return x.soort === 'thuis'; })[0]);
    // Plek van een routepunt: het verblijf, anders de plek zelf. Zonder plek: thuis (eerste en laatste) of een
    // tussenpunt zoals een luchthaven, waarvan we de coördinaten niet kennen.
    function tussenpunt(x, i) { return !x.stop_id && i > 0 && i < r.length - 1; }
    var plek = r.map(function (x, i) {
      if (tussenpunt(x, i)) return null;
      if (!x.stop_id) return thuis;
      return O.kaartPunt(k.punten.filter(function (q) { return q.soort === 'verblijf' && q.stop_id === x.stop_id; })[0]) || O.kaartPunt(stops.filter(function (s) { return s.id === x.stop_id; })[0]);
    });
    var auto = r.slice(1).every(function (x) { return x.leg_vervoer === 'car'; }) && plek.every(Boolean);
    var stukken = auto ? r.slice(1).map(function (x, i) { return { vervoer: 'auto', van: plek[i], naar: plek[i + 1] }; }) : [];
    useRoutes(stukken, st.google && p.open);
    var bekend = plek.filter(Boolean), beeld = kaartVan(k, null);
    if (r.length < 2 || bekend.length < 2 || !kanKaart(beeld, k.sleutel)) return null;
    var leg = r[gekozen], stop = stops.filter(function (s) { return s.id === leg.stop_id; })[0], foto = stop ? p.foto(stop.foto_id) : {};
    var meting = st.google && auto ? Google.meet('auto', plek[gekozen - 1], plek[gekozen]) : null;
    var slaap = stop && p.verblijven.filter(function (v) { return v.stop_id === stop.id && O.inSlapen(v); })[0];
    var lijnen = r.slice(1).map(function (x, i) {
      var eigen = k.routes.filter(function (q) { return q.route_punt_id === x.id; })[0], van = plek[i], naar = plek[i + 1];
      if (!eigen && !auto) return null;
      return lijnVan('auto', van, naar, eigen ? O.leesLijn(eigen.lijn) : [], i + 1 !== gekozen);
    }).filter(function (l) { return l && l.punten.length > 1 && l.punten.every(Boolean); });
    var nr = 0, spelden = [];
    r.forEach(function (x, i) {
      if (tussenpunt(x, i)) return;
      var eerder = spelden.filter(function (s) { return s.sleutel === (x.stop_id || 'thuis'); })[0];
      if (x.stop_id && !eerder) nr++;
      if (eerder) { if (i === gekozen) eerder.aan = true; if (!x.stop_id) eerder.kies = function () { setGekozen(i); }; return; }
      if (!plek[i]) return;
      spelden.push({ id: x.id, sleutel: x.stop_id || 'thuis', ll: plek[i], soort: x.stop_id ? 'doen' : 'verblijf', nr: x.stop_id ? nr : null, icoon: 'village', naam: O.kortNaam(x.naam), aan: i === gekozen, kies: function () { setGekozen(Math.max(1, i)); } });
    });
    lijnen.sort(function (a, b) { return (b.zacht ? 1 : 0) - (a.zacht ? 1 : 0); }); // de gekozen rit bovenop
    var vlucht = O.vliegt(leg), metVlucht = r.some(O.vliegt);
    var km = r.reduce(function (n, x) { return n + (O.vliegt(x) ? 0 : Number(x.leg_km) || 0); }, 0);
    var passend = dichtbij ? [plek[gekozen - 1], plek[gekozen]].filter(Boolean) : bekend;
    if (!passend.length) passend = bekend; // een vlucht naar een luchthaven: beide kanten zonder coördinaten
    function stap(n) { setGekozen((gekozen - 1 + n + r.length - 1) % (r.length - 1) + 1); }
    return h('section', { className: 'nv-blok nv-reiskaart', id: 'routekaart' }, h('div', { className: 'nv-wrap nv-reiskaart__in' },
      h('div', { className: 'nv-reiskaart__kop' }, h('h2', { className: 'nv-kop' }, metVlucht ? 'Van plek ' : 'Van bed ', h('em', null, metVlucht ? 'naar plek' : 'naar bed')),
        h('p', { className: 'nv-tekst nv-muted' }, (km ? '± ' + Math.round(km).toLocaleString('nl-NL') + (metVlucht ? ' km (zonder de vluchten) langs ' : ' km langs ') : 'Langs ') + stops.length + (stops.length === 1 ? ' plek' : ' plekken') + '. Tik op een nummer voor de rit ernaartoe.')),
      h('div', { className: 'nv-reiskaart__kaart' }, h(Kaartvlak, { id: 'reis', label: 'Kaart met de route van de reis', kaart: beeld, spelden: spelden, lijnen: lijnen, passend: passend, beeld: dichtbij ? 'rit' + gekozen : 'alles', hoog: true })),
      h('div', { className: 'nv-reiskaart__kaartje' },
        h('div', { className: 'nv-kaartkaartje' }, foto.image ? h('img', { src: foto.image, alt: '', loading: 'lazy' }) : null,
          h('div', { 'aria-live': 'polite' },
            h('p', { className: 'nv-muted' }, O.etappeKop(r, gekozen)),
            h('h3', null, O.kortNaam(leg.naam)),
            h('p', null, [meting ? meting.km.toLocaleString('nl-NL', { maximumFractionDigits: 0 }) + ' km' : leg.leg_km != null ? Math.round(leg.leg_km) + ' km' : null, meting ? O.reistijd(meting.minuten) + ' volgens Google, zonder files' : O.reistijd(leg.leg_minuten, !vlucht || leg.leg_benadering) + (vlucht && leg.leg_minuten != null ? ' vliegen' : '')].filter(Boolean).join(', ')),
            slaap ? h('p', { className: 'nv-muted' }, 'Slapen: ' + slaap.naam) : null)),
        h('div', { className: 'nv-kaartknoppen' },
          h('button', { type: 'button', className: 'nv-pijl', 'aria-label': 'Vorige etappe', onClick: function () { stap(-1); } }, '‹'),
          h('button', { type: 'button', className: 'nv-pijl', 'aria-label': 'Volgende etappe', onClick: function () { stap(1); } }, '›'),
          vlucht && !dichtbij ? null : h('button', { type: 'button', className: 'nv-knop nv-knop--mini', 'aria-pressed': dichtbij, onClick: function () { setDichtbij(!dichtbij); } }, dichtbij ? 'Hele route' : 'Zoom op deze rit'),
          leg.leg_vervoer === 'car' ? h(Navigeer, { href: O.routeLink(plek[gekozen - 1], plek[gekozen]), tekst: 'Rit in Google Maps' }) : null,
          stop ? h('button', { type: 'button', className: 'nv-knop nv-knop--mini', onClick: function () { p.kiesPlek(stop.id); } }, 'Bekijk de plek') : null))));
  }

  // ═════════════ kaart van een plek ═════════════
  var LAGEN = [['doen', 'Te doen'], ['tip', 'Tips'], ['foto', 'Fotoplekken'], ['drone', 'Drone']];
  var SOORTNAAM = { doen: 'Te doen', tip: 'Onze tip', foto: 'Fotoplek', drone: 'Droneplek' };
  var WEGNAAM = { auto: 'rijden', lopen: 'lopen', boot: 'boot' };
  var OMGEVING_EERST = 6;
  function Plekkaart(p) {
    var st = useStand(), k = p.kaart, s = p.stop;
    var a = useState(null), gekozen = a[0], setGekozen = a[1], u = useState({}), uit = u[0], setUit = u[1], n = useState(null), dicht0 = n[0], setDicht = n[1], m = useState(false), meer = m[0], setMeer = m[1];
    useEffect(function () { if (k.sleutel !== stand.sleutel) zetStand({ sleutel: k.sleutel }); }, [k.sleutel]);
    var hier = k.punten.filter(function (x) { return x.stop_id === s.id; }), V = hier.filter(function (x) { return x.soort === 'verblijf'; })[0], gezien = {};
    var punten = hier.filter(function (x) { var sl = x.soort + x.naam; if (x.soort === 'verblijf' || !O.kaartPunt(x) || gezien[sl]) return false; gezien[sl] = true; return true; });
    var sel = punten.filter(function (x) { return x.id === gekozen && !uit[x.soort]; })[0], hotel = O.kaartPunt(V);
    function rit(x) {
      var r = V && O.kaartRit(k.routes, V.id, x.id), g = r && st.google && r.vervoer !== 'boot' ? Google.meet(r.vervoer, hotel, O.rijpunt(x)) : null;
      return r && (g ? A(r, { km: g.km, minuten: g.minuten, gemeten: true }) : r);
    }
    var selRit = sel && rit(sel);
    useRoutes(selRit ? [{ vervoer: selRit.vervoer, van: hotel, naar: O.rijpunt(sel) }] : [], st.google && p.open);
    var beeld = kaartVan(k, s.id);
    if (!punten.length || !hotel || !kanKaart(beeld, k.sleutel)) return null;
    var metRit = punten.map(function (x) { return { x: x, rit: rit(x) }; });
    var bij = metRit.filter(function (q) { return q.rit && q.rit.minuten <= 15 && !uit[q.x.soort]; }).map(function (q) { return q.x; });
    var zien = punten.filter(function (x) { return !uit[x.soort]; }), kanDicht = bij.length > 0 && bij.length < zien.length, dicht = kanDicht && (dicht0 == null ? bij.length >= 4 : dicht0);
    var passend = [hotel].concat((dicht ? bij : zien).map(O.kaartPunt));
    if (sel) passend = [hotel, O.kaartPunt(sel)];
    var spelden = zien.map(function (x) { return { id: x.id, ll: O.kaartPunt(x), soort: x.soort, icoon: x.icoon, naam: x.naam, aan: sel === x, kies: function () { setGekozen(x.id); } }; })
      .concat({ id: V.id, ll: hotel, soort: 'verblijf', icoon: 'bed', naam: V.naam, kies: function () { setGekozen(null); } });
    var act = sel && sel.activiteit_id && p.activiteiten.filter(function (y) { return y.id === sel.activiteit_id; })[0];
    var plan = sel && sel.dagverhaal_id && k.dagplannen.filter(function (y) { return y.dagverhaal_id === sel.dagverhaal_id; })[0];
    var lijst = metRit.filter(function (q) { return q.rit; }).sort(function (x, y) { return x.rit.minuten - y.rit.minuten; });
    return h('div', { className: 'nv-plekkaart', id: 'plek-kaart' },
      h('span', { className: 'nv-label' }, 'Op de kaart'),
      h('div', { className: 'nv-lagen', role: 'group', 'aria-label': 'Toon op de kaart' }, LAGEN.filter(function (l) { return punten.some(function (x) { return x.soort === l[0]; }); }).map(function (l) {
        return h('button', { key: l[0], type: 'button', className: 'nv-laag nv-speld--' + l[0], 'aria-pressed': !uit[l[0]], onClick: function () { var q = A(uit, {}); q[l[0]] = !uit[l[0]]; setUit(q); } }, h('i', null), l[1]);
      })),
      h(Kaartvlak, { id: 'plek' + s.id, label: 'Kaart rond ' + V.naam, kaart: beeld, spelden: spelden, passend: passend, beeld: (sel ? sel.id : dicht ? 'd' : 'a'), hoog: true,
        lijnen: selRit ? [lijnVan(selRit.vervoer, hotel, O.rijpunt(sel), O.leesLijn(selRit.lijn))].filter(function (l) { return l.punten.length > 1; }) : [] }),
      sel || kanDicht ? h('div', { className: 'nv-kaartknoppen' },
        sel ? h('button', { type: 'button', className: 'nv-knop nv-knop--mini', onClick: function () { setGekozen(null); } }, 'Toon alles weer')
          : [[true, 'Dichtbij'], [false, 'Hele omgeving']].map(function (b) { return h('button', { key: b[1], type: 'button', className: 'nv-knop nv-knop--mini', 'aria-pressed': dicht === b[0], onClick: function () { setDicht(b[0]); } }, b[1]); })) : null,
      sel ? h('div', { className: 'nv-kaartkaartje' }, h('div', { 'aria-live': 'polite' },
        h('p', { className: 'nv-muted' }, SOORTNAAM[sel.soort] + (sel.beste_tijd ? ', beste tijd: ' + sel.beste_tijd : '')),
        act ? null : h('h3', null, sel.naam),
        act ? h(p.ActiviteitRij, { key: act.id, x: act, hart: p.hart }) : null,
        sel.uitleg ? h('p', null, sel.uitleg) : null,
        sel.soort === 'drone' && plan ? h('p', null, plan.drone === 'kans' ? 'Vliegen kan hier waarschijnlijk. Kijk eerst op de officiële kaart.' : 'Alleen vliegen na melding en akkoord.') : null,
        selRit ? h('p', { className: 'nv-muted' }, O.kaartRitTekst(selRit, selRit.gemeten) + ' vanaf ' + V.naam) : null,
        h(Navigeer, { href: O.routeLink(null, O.rijpunt(sel), null, selRit && selRit.vervoer) }))) : null,
      lijst.length ? h('div', { className: 'nv-omgeving' }, h('h4', null, 'Rond ' + V.naam),
        (meer ? lijst : lijst.slice(0, OMGEVING_EERST)).map(function (q) {
          return h('button', { key: q.x.id, type: 'button', className: 'nv-omgeving__rij nv-speld--' + q.x.soort, 'aria-pressed': sel === q.x, onClick: function () { var o = A(uit, {}); o[q.x.soort] = false; setUit(o); setGekozen(q.x.id); var e = document.getElementById('plek-kaart'); if (e) e.scrollIntoView({ block: 'start', behavior: rustig() ? 'auto' : 'smooth' }); } },
            h('i', null), h('span', null, q.x.naam), h('em', null, (q.rit.gemeten ? '' : '± ') + q.rit.minuten + ' min ' + WEGNAAM[q.rit.vervoer]));
        }),
        lijst.length > OMGEVING_EERST ? h('button', { type: 'button', className: 'nv-meer', 'aria-expanded': meer, onClick: function () { setMeer(!meer); } }, meer ? 'Toon minder' : 'Toon nog ' + (lijst.length - OMGEVING_EERST)) : null) : null);
  }

  // ═════════════ plan van een dag ═════════════
  var DRONEKOP = { nee: 'Drone thuislaten', regelen: 'Drone: eerst regelen', kans: 'Drone kan waarschijnlijk' };
  var MEE = 'reis-meenemen';
  function leesMee() { try { var j = JSON.parse(leesOpslag(MEE) || '{}'); return j && typeof j === 'object' ? j : {}; } catch (e) { return {}; } }
  function planVan(kaart, dagverhaalId) { return rijen(kaart && kaart.dagplannen).filter(function (x) { return x.dagverhaal_id === dagverhaalId; })[0] || null; }

  // p: kaart (haalKaart), plan (rij), stop, aankomst ({ minuten, van, vertrek } op een reisdag), wijzig (functie of null), open.
  function Dagplan(p) {
    var st = useStand(), k = p.kaart, plan = p.plan, s = p.stop;
    var t = useState('plan'), tab = t[0], setTab = t[1], b = useState(false), bewerk = b[0], setBewerk = b[1], a = useState(null), gekozen = a[0], setGekozen = a[1];
    var i = useState(''), iets = i[0], setIets = i[1], me = useState(function () { return leesMee()[plan.id] || []; }), mee = me[0], setMee = me[1], fo = useState(''), fout = fo[0], setFout = fo[1];
    useEffect(function () { if (k.sleutel !== stand.sleutel) zetStand({ sleutel: k.sleutel }); }, [k.sleutel]);
    var hier = k.punten.filter(function (x) { return x.stop_id === s.id && O.kaartPunt(x); }), V = hier.filter(function (x) { return x.soort === 'verblijf'; })[0];
    var doel = hier.filter(function (x) { return x.soort === 'doen' || x.soort === 'tip'; }), spots = hier.filter(function (x) { return x.dagverhaal_id === plan.dagverhaal_id && (x.soort === 'foto' || x.soort === 'drone'); });
    var d = V ? O.dagSchema({ plan: plan, punten: doel, routes: k.routes, verblijf: V, aankomst: p.aankomst, meet: st.google ? function (x, y, r) { return Google.meet(r.vervoer, O.rijpunt(x), O.rijpunt(y)); } : null }) : null;
    var stukken = d ? d.stukken.map(function (x) { return { vervoer: x.vervoer, van: O.rijpunt(x.van), naar: O.rijpunt(x.naar) }; }) : [];
    useRoutes(stukken, st.google && p.open);
    if (!d) return h('p', { className: 'nv-melding' }, 'Het dagplan is nu niet te tonen. Probeer het later nog eens.');
    var beeld = kaartVan(k, s.id), hotel = O.kaartPunt(V), opFoto = tab === 'foto';
    var tabs = [['plan', 'Dagplan', true], ['foto', 'Foto en drone', spots.length || rijen(plan.lenzen).length || plan.drone], ['mee', 'Meenemen', rijen(plan.meenemen).length]].filter(function (x) { return x[2]; });
    var bron = opFoto ? spots.map(function (x, n) { return { x: x, nr: n + 1 }; }) : d.stops.map(function (x, n) { return { x: doel.filter(function (q) { return q.id === x.punt; })[0], nr: n + 1 }; }).filter(function (q) { return q.x; });
    var spelden = bron.map(function (q) { return { id: q.x.id + q.nr, ll: O.kaartPunt(q.x), soort: q.x.soort, nr: q.nr, naam: q.x.naam, aan: gekozen === q.x.id, kies: function () { setGekozen(gekozen === q.x.id ? null : q.x.id); } }; })
      .concat({ id: V.id, ll: hotel, soort: 'verblijf', icoon: 'bed', naam: V.naam, kies: function () { setGekozen(null); } });
    var lijnen = opFoto ? [] : d.stukken.map(function (x) { return lijnVan(x.vervoer, O.rijpunt(x.van), O.rijpunt(x.naar), O.leesLijn(x.lijn)); }).filter(function (l) { return l.punten.length > 1; });
    function bewaar(vertrek, stops) {
      var u = p.wijzig(plan.id, vertrek == null ? null : { vertrek: O.klokTekst(vertrek, true), stops: stops });
      setFout(u === 'ok' ? '' : u === 'uitgelogd' ? 'Je bent niet ingelogd: niet bewaard.' : 'De opslag van deze telefoon is vol: niet bewaard.');
    }
    function met(n, x) { return bewaar(d.vertrek, d.stops.map(function (q, m) { return m === n ? A(q, x) : q; })); }
    function wissel(n, m) { if (m < 0 || m >= d.stops.length) return; var l = d.stops.slice(), x = l[n]; l[n] = l[m]; l[m] = x; bewaar(d.vertrek, l); }
    function erbij(x) { bewaar(d.vertrek, d.stops.concat(x)); }
    function vink(x) {
      var l = mee.indexOf(x) < 0 ? mee.concat(x) : mee.filter(function (y) { return y !== x; }), alles = leesMee();
      alles[plan.id] = l; zetOpslag(MEE, JSON.stringify(alles)); setMee(l);
    }
    function knopje(label, inhoud, doe, uitstaand) { return h('button', { type: 'button', className: 'nv-plan__knop', 'aria-label': label, disabled: uitstaand, onClick: doe }, inhoud); }
    var over = doel.filter(function (x) { return !d.stops.some(function (q) { return q.punt === x.id; }); });
    var tussen = d.rijen.filter(function (x) { return x.soort === 'stop' && x.punt; }).map(function (x) { return O.rijpunt(x.punt); }), rijdt = d.stukken.some(function (x) { return x.vervoer === 'auto'; });
    var dk = O.veiligeLink(plan.drone_link);
    var planEl = tab !== 'plan' ? null : h('div', null,
      h('ol', { className: 'nv-plan' }, d.rijen.map(function (x, n) {
        if (x.soort === 'been') return h('li', { key: n, className: 'nv-plan__been' }, x.vervoer ? h(Icoon, { naam: x.vervoer === 'auto' ? 'car' : x.vervoer === 'boot' ? 'boat' : 'lopen', maat: 18 }) : null, x.tekst);
        var stop = x.soort === 'stop', naam = x.naam;
        return h('li', { key: n, className: 'nv-plan__rij' + (x.soort === 'rust' ? ' nv-plan__rij--rust' : '') + (x.punt && x.punt.id === gekozen ? ' is-aan' : '') },
          h('time', null, x.tijd),
          h('div', null, h('h5', null, naam), x.tekst || (x.punt && x.punt.uitleg) ? h('p', { className: 'nv-muted' }, [x.tekst, x.punt && x.punt.uitleg].filter(Boolean).join('. ')) : null,
            stop && !bewerk && x.punt ? h(Navigeer, { href: O.routeLink(null, O.rijpunt(x.punt)) }) : null,
            stop && bewerk ? h('div', { className: 'nv-plan__knoppen' },
              knopje(naam + ' eerder', h(Icoon, { naam: 'op' }), function () { wissel(x.nr, x.nr - 1); }, x.nr === 0), knopje(naam + ' later', h(Icoon, { naam: 'neer' }), function () { wissel(x.nr, x.nr + 1); }, x.nr === d.stops.length - 1),
              knopje(naam + ' half uur korter', '−½', function () { met(x.nr, { minuten: x.minuten - 30 }); }, x.minuten <= 30), knopje(naam + ' half uur langer', '+½', function () { met(x.nr, { minuten: x.minuten + 30 }); }, x.minuten >= 1410),
              knopje(naam + ' uit het plan halen', h(Icoon, { naam: 'kruis' }), function () { bewaar(d.vertrek, d.stops.filter(function (q, m) { return m !== x.nr; })); })) : null));
      })),
      bewerk ? h('div', { className: 'nv-plan__erbij' },
        h('div', { className: 'nv-plan__vertrek' }, h('strong', null, 'Vertrek ' + O.klokTekst(d.vertrek, true)),
          knopje('Half uur eerder weg', '−½', function () { bewaar(Math.max(0, d.vertrek - 30), d.stops); }, d.vertrek < 30), knopje('Half uur later weg', '+½', function () { bewaar(d.vertrek + 30, d.stops); }, d.vertrek > 1380)),
        over.length ? h('p', { className: 'nv-label' }, 'Erbij zetten') : null,
        h('div', { className: 'nv-plan__ideeen' }, over.map(function (x) { return h('button', { key: x.id, type: 'button', className: 'nv-knop nv-knop--mini', onClick: function () { erbij({ punt: x.id, minuten: x.minuten || 60 }); } }, h(Icoon, { naam: 'plus', maat: 17 }), x.naam); })),
        h('form', { className: 'nv-plan__zelf', onSubmit: function (e) { e.preventDefault(); if (iets.trim()) { erbij({ naam: iets.trim(), minuten: 60 }); setIets(''); } } },
          h('label', { className: 'nv-veld' }, 'Iets anders', h('input', { type: 'text', maxLength: 80, value: iets, autoComplete: 'off', onChange: function (e) { setIets(e.target.value); } })),
          h('button', { type: 'submit', className: 'nv-knop', disabled: !iets.trim() }, 'Zet erbij'))) : null,
      fout ? h('p', { className: 'nv-melding', role: 'alert' }, fout) : null,
      h('div', { className: 'nv-kaartknoppen' },
        p.wijzig ? h('button', { type: 'button', className: bewerk ? 'nv-hoofdknop' : 'nv-knop nv-knop--mini', onClick: function () { setBewerk(!bewerk); } }, bewerk ? 'Klaar' : 'Plan wijzigen') : null,
        d.eigen && p.wijzig ? h('button', { type: 'button', className: 'nv-knop nv-knop--mini', onClick: function () { bewaar(null); } }, 'Terug naar het advies') : null,
        tussen.length ? h(Navigeer, { href: O.routeLink(hotel, hotel, tussen, rijdt ? 'auto' : 'lopen'), tekst: 'Dagroute in Google Maps' }) : null),
      h('p', { className: 'nv-plan__bron' }, d.gemeten ? 'Reistijden van Google, zonder files. Lunch en pauzes plan je zelf.' : 'Tijden en afstanden zijn schattingen. Lunch en pauzes plan je zelf.'));
    var fotoEl = tab !== 'foto' ? null : h('div', null,
      plan.drone ? h('div', { className: 'nv-drone nv-drone--' + plan.drone }, h('span', null, h(Icoon, { naam: 'drone', maat: 30 })),
        h('div', null, h('h5', null, DRONEKOP[plan.drone]), plan.drone_uitleg ? h('p', null, plan.drone_uitleg) : null,
          h('p', { className: 'nv-plan__bron' }, 'Ons advies, geen toestemming: regels kunnen veranderen. '), dk ? h('a', { href: dk, target: '_blank', rel: 'noopener noreferrer' }, 'Officiële dronekaart') : null)) : null,
      rijen(plan.lenzen).length ? h('div', { className: 'nv-lenzen' }, h('h5', null, 'Deze objectieven gaan mee'), rijen(plan.lenzen).map(function (l, n) { return h('p', { key: n }, h(Icoon, { naam: 'camera' }), h('span', null, h('strong', null, O.tekstOf(l.naam)), l.waarvoor ? h('br') : null, O.tekstOf(l.waarvoor))); })) : null,
      spots.length ? h('div', null, h('h5', null, 'Waar en wanneer'), plan.zon_op && plan.zon_onder ? h('p', { className: 'nv-muted' }, 'Zon op ± ' + O.tijd(plan.zon_op) + ', zon onder ± ' + O.tijd(plan.zon_onder)) : null,
        spots.map(function (x, n) {
          return h('div', { key: x.id, className: 'nv-fotoplek nv-speld--' + x.soort + (gekozen === x.id ? ' is-aan' : '') }, h('i', { 'aria-hidden': 'true' }, n + 1),
            h('div', null, x.beste_tijd ? h('p', { className: 'nv-fotoplek__tijd' }, (x.soort === 'drone' ? 'Drone, ' : '') + x.beste_tijd) : null, h('h5', null, x.naam), x.uitleg ? h('p', null, x.uitleg) : null, h(Navigeer, { href: O.routeLink(null, O.rijpunt(x)) })));
        })) : null);
    var meeEl = tab !== 'mee' ? null : h('div', { className: 'nv-mee' }, h('p', { className: 'nv-muted' }, 'Afvinken doe je per telefoon.'), plan.meenemen.map(function (x) {
      var aan = mee.indexOf(x) > -1;
      return h('button', { key: x, type: 'button', 'aria-pressed': aan, onClick: function () { vink(x); } }, h('i', null, h(Icoon, { naam: 'check', maat: 18, dik: 2.4 })), x);
    }));
    return h('div', { className: 'nv-dagplan' },
      kanKaart(beeld, k.sleutel) && tab !== 'mee' ? h(Kaartvlak, { id: 'dag' + plan.id, label: opFoto ? 'Kaart met foto- en droneplekken van deze dag' : 'Kaart met de route van deze dag', kaart: beeld, spelden: spelden, lijnen: lijnen,
        passend: [hotel].concat(bron.map(function (q) { return O.kaartPunt(q.x); })), beeld: tab + bron.map(function (q) { return q.x.id; }).join() }) : null,
      tabs.length > 1 ? h('div', { className: 'nv-dagplan__tabs', role: 'group', 'aria-label': 'Onderdeel van de dag' }, tabs.map(function (x) {
        return h('button', { key: x[0], type: 'button', 'aria-pressed': tab === x[0], onClick: function () { setTab(x[0]); setGekozen(null); setBewerk(false); } }, x[1]);
      })) : null,
      planEl, fotoEl, meeEl);
  }

  // ═════════════ instellen (alleen ouders, onder de routekaart) ═════════════
  function KaartInstellen(p) {
    var s = useState(''), sleutel = s[0], setSleutel = s[1], m = useState(''), melding = m[0], setMelding = m[1], b = useState(false), bezig = b[0], setBezig = b[1], heeft = !!p.kaart.sleutel;
    function klaar(r, goed) {
      setBezig(false);
      if (isFout(r)) return setMelding(r.message || 'Dat lukte niet. Probeer het later nog eens.');
      setMelding(goed + ' De pagina laadt opnieuw.');
      setTimeout(function () { location.reload(); }, 1200);
    }
    function doe(belofte, goed) { setBezig(true); setMelding('Bezig…'); belofte.then(function (r) { klaar(r, goed); }, function () { klaar({ _error: true, message: 'Dat lukte niet. Kies het bestand opnieuw.' }); }); }
    function bestand(e) {
      var f = e.target.files && e.target.files[0]; e.target.value = '';
      if (f) doe(f.text().then(function (t) { return laadKaartpakket(t, p.reisId); }), 'De kaarten staan erin.');
    }
    return h('details', { className: 'nv-kaartinstellen', id: 'kaart-instellen' }, h('summary', null, 'Kaart instellen'),
      h('form', { onSubmit: function (e) { e.preventDefault(); if (sleutel.trim()) doe(zetKaartSleutel(sleutel.trim()), 'Google Maps staat aan voor het hele gezin.'); } },
        h('label', { className: 'nv-veld' }, 'Sleutel voor Google Maps' + (heeft ? ' (staat aan)' : ''), h('input', { type: 'password', autoComplete: 'off', value: sleutel, placeholder: heeft ? 'Nieuwe sleutel' : 'Plak hier je sleutel', onChange: function (e) { setSleutel(e.target.value); } })),
        h('p', { className: 'nv-muted' }, 'Geldt voor het hele gezin. Beperk de sleutel bij Google tot ' + location.origin + '/*'),
        h('div', { className: 'nv-kaartknoppen' }, h('button', { type: 'submit', className: 'nv-knop', disabled: bezig || !sleutel.trim() }, 'Bewaar'),
          heeft ? h('button', { type: 'button', className: 'nv-knop', disabled: bezig, onClick: function () { doe(zetKaartSleutel(null), 'Google Maps staat uit.'); } }, 'Zet Google uit') : null)),
      h('label', { className: 'nv-veld' }, 'Kaartpakket van deze reis inladen', h('input', { type: 'file', accept: '.json,application/json', disabled: bezig, onChange: bestand })),
      h('p', { className: 'nv-muted' }, 'Met plekken, eigen kaarten en dagplannen. Wat jullie zelf aan een dagplan wijzigden blijft staan.'),
      melding ? h('p', { className: 'nv-melding', role: 'status' }, melding) : null);
  }

  window.Reiskaarten = { Reiskaart: Reiskaart, Plekkaart: Plekkaart, Dagplan: Dagplan, KaartInstellen: KaartInstellen, planVan: planVan };
})();
