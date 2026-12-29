// Schermen van de app (ontwerp "Nevel"): inloggen, wachtwoord instellen,
// startscherm met alle reizen, en de reispagina. Data komt uitsluitend via
// de functies in app.js; tekstopmaak via opmaak.js.
(function () {
  var G = window.Reisgids, h = React.createElement, O = window.Opmaak, K = window.Reiskaarten;
  var nachtenTekst = O.nachtenTekst, prijsTekst = O.prijsTekst, kortNaam = O.kortNaam;

  function A(o, p) { return Object.assign({}, o, p); }
  // Foto-ID → props voor een component ({ image, credit }); onbekend → {}.
  function maakFoto(fotos) {
    return function (id) {
      var f = id && fotos[id];
      if (!f || !f.url) return {};
      return { image: f.url, credit: O.fotoCredit(f) };
    };
  }
  // De foto-opzoeker van de reispagina, voor onderdelen diep in de boom (info bij een idee).
  var FotoCtx = React.createContext(function () { return {}; });
  function stopOpId(stops, id) { return stops.filter(function (s) { return s.id === id; })[0]; }
  // Dagen van een plek, in volgorde (koppeling via stop_id, migratie 0009).
  function dagenVan(dagen, stopId) { return dagen.filter(function (d) { return d.stop_id === stopId; }); }
  // De dag van één bezoek (routepunt) aan een plek, via route_punt_id (migratie 0012).
  // Nog niets gekoppeld bij die plek: het hoeveelste bezoek (keer) telt.
  function dagVanBezoek(dagen, punt, keer) {
    var eigen = dagenVan(dagen, punt.stop_id);
    if (!eigen.some(function (d) { return d.route_punt_id; })) return eigen[keer];
    return eigen.filter(function (d) { return d.route_punt_id === punt.id; })[0];
  }
  // Wat bij de rit hoort die aankomt op dit routepunt: datum en tijden uit de rit zelf
  // (migratie 0013), de logistiek-tekst van elke dag die daaraan hangt (nog niet omgezette
  // reizen) en de tekst van een reisdag zonder plek (heen- of terugvlucht).
  function ritTekst(dagen, punt) {
    var bij = dagen.filter(function (d) { return d.route_punt_id === punt.id; });
    return [O.ritTijden(punt)].concat(bij.map(function (d) { return d.logistiek; })).filter(meerDanAfstand)
      .concat(bij.filter(function (d) { return !d.stop_id && d.beleving; }).map(function (d) { return d.beleving; })).join(' · ');
  }
  // Etappes van en naar een plek, uit de route; bij twee bezoeken alle vier.
  function etappesVan(route, stopId) {
    var uit = [];
    route.forEach(function (x, k) {
      if (x.stop_id !== stopId) return;
      if (k > 0) uit.push({ van: route[k - 1], naar: x, aankomst: true });
      if (k < route.length - 1) uit.push({ van: x, naar: route[k + 1], aankomst: false });
    });
    return uit;
  }
  // Nachten van een plek; twee keer in de route = per bezoek ("3 + 1 nachten"), onbekend = "?".
  function nachtenPlek(route, s) {
    var bezoeken = route.filter(function (x) { return x.stop_id === s.id; });
    if (bezoeken.length < 2) return nachtenTekst(s.nachten);
    return bezoeken.map(function (v) { return v.nachten == null ? '?' : v.nachten; }).join(' + ') + ' nachten';
  }
  var VERVOER = O.VERVOERNAAM;
  // Reistijd plus prijs van een etappe. Een autorit krijgt geen prijs (brandstof/tol
  // tonen we niet); alleen echte vervoerskosten (besluit gebruiker 2026-10-01).
  function etappeTijdPrijs(l) {
    var uit = [O.reistijd(l.leg_minuten, l.leg_benadering)];
    if (l.leg_vervoer !== 'car') uit.push(prijsTekst(l.leg_prijs));
    return uit;
  }
  // Alle tips van een plek in één lijst: highlights, tips van de plek en van de dag(en)
  // (bij een plek met meer bezoeken alleen de plek; de dagtips staan dan per bezoek).
  // Dubbel = gelijk na wegstrepen van leestekens, of het begin van een langere tip
  // (dan blijft de langere staan). Besluit gebruiker 2026-10-01: alles in het tipskader.
  function tipsVan(s, dagen) {
    var alle = [].concat(s.highlights || [], s.tips || [], [].concat.apply([], dagen.map(function (x) { return x.tips || []; })));
    var kaal = function (t) { return t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(); };
    var uit = [];
    alle.forEach(function (t) {
      var k = kaal(t || '');
      if (!k) return;
      for (var j = 0; j < uit.length; j++) {
        var u = kaal(uit[j]);
        if (u === k || u.indexOf(k + ' ') === 0) return;
        if (k.indexOf(u + ' ') === 0) { uit[j] = t; return; }
      }
      uit.push(t);
    });
    return uit;
  }
  // Logistiek-tekst die alleen km en reistijd herhaalt ("765 km (7u59)", "60 km · ~2 uur")
  // staat al in de etappes; alleen tonen als er meer in staat (tijden, overstap).
  function meerDanAfstand(t) {
    return !!t && !!t.replace(/~?\s*\d+([.,]\d+)?\s*(km|uur|min|u\d*)(?![\w:])|vanaf\s+\S+|daarna|[()·,~]/gi, '').trim();
  }
  function wanneerTekst(d, s) {
    // Bij een plek zoals bij een hotel: aankomst t/m vertrekdag en nachten (O.plekPeriode, besluit gebruiker 2026-10-07).
    if (d && d.datum_van) return d.stop_id ? O.plekPeriode(d.datum_van, d.datum_tot) : O.dagLabel(d.datum_van, d.datum_tot);
    // wanneer_label niet: dat is nu overal het aantal nachten, en dat staat al als chip.
    return (s && s.nachten_label) || 'Datum ?';
  }
  // Praktische gegevens (verblijf, rit, excursie): alleen wat bekend is, als link waar dat
  // onderweg helpt (bellen, mailen, route). Leeg → niets (geen "?": optioneel, geen kenmerk).
  // Het adres gaat pas bij een tik naar Google Maps (alleen het adres, geen gezinsgegevens).
  function kaartLink(adres) {
    return h('a', { href: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(adres),
      target: '_blank', rel: 'noopener noreferrer' }, adres);
  }
  // Praktische gegevens in vaste velden met een label (besluit gebruiker 2026-12-08: geen brij aan tekst).
  function Contact(p) {
    var d = [], rij = function (k, label, waarde) { d.push(h('div', { key: k }, h('dt', null, label), h('dd', null, waarde))); };
    var tel = O.telLink(p.telefoon), web = O.veiligeLink(p.link);
    if (p.via) rij('v', 'Geboekt via', p.via);
    if (p.boekingscode) rij('b', 'Boekingscode', h('strong', null, p.boekingscode));
    if (p.ophaalpunt) rij('o', 'Ophalen', kaartLink(p.ophaalpunt));
    if (p.vertrekpunt) rij('w', 'Vertrek', kaartLink(p.vertrekpunt));
    if (p.adres) rij('a', 'Adres', kaartLink(p.adres));
    if (p.telefoon) rij('t', 'Telefoon', tel ? h('a', { href: tel }, p.telefoon) : p.telefoon);
    if (p.email) rij('e', 'E-mail', h('a', { href: 'mailto:' + encodeURI(p.email) }, p.email));
    if (web) rij('l', 'Website', h('a', { href: web, target: '_blank', rel: 'noopener noreferrer' }, websiteNaam(web)));
    return d.length ? h('dl', { className: 'nv-contact' }, d) : null;
  }
  // "www.expedia.nl/…" → "expedia.nl": zie je meteen naar welke site de link gaat.
  function websiteNaam(url) { var m = /^https?:\/\/(?:www\.)?([^/]+)/i.exec(url || ''); return m ? m[1] : 'Website'; }
  // Naar een onderdeel of een plek daarin. Staat het op een scherm van de reis dat nu dicht is, dan eerst dat scherm
  // openen (Reispagina luistert naar 'reis-naar') en er zonder glijden heen springen.
  function naar(id) {
    var el = document.getElementById(id), scherm = el && el.closest('[data-scherm]');
    if (!el) return;
    if (scherm && scherm.hidden) window.dispatchEvent(new CustomEvent('reis-naar', { detail: { scherm: scherm.getAttribute('data-scherm'), id: id } }));
    else el.scrollIntoView({ behavior: rustig() ? 'auto' : 'smooth', block: 'start' });
  }
  function rustig() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  // Golfrand (decoratie): twee golven in de kleur van wat eronder komt (CSS: color).
  var GOLF1 = 'M0 34Q100 14 200 34T400 34T600 34T800 34T1000 34T1200 34T1400 34T1600 34V80H0Z', GOLF2 = 'M0 30Q100 56 200 30T400 30T600 30T800 30T1000 30T1200 30T1400 30T1600 30V80H0Z';
  function Golf(p) {
    return h('div', { className: 'nv-golf' + (p.className ? ' ' + p.className : ''), 'aria-hidden': 'true' }, [GOLF2, GOLF1].map(function (d, i) {
      return h('svg', { key: i, viewBox: '0 0 1600 80', preserveAspectRatio: 'none' }, h('path', { d: d }));
    }));
  }
  function reisUrl(slug) { return '?reis=' + encodeURIComponent(slug); }

  // Lege-staat voor een onderwerp zonder gegevens.
  function Leeg(p) {
    return h('p', { className: 'nv-leeg' },
      p.herinnering ? null : h(G.StatusBadge, { status: 'open', label: 'Nog te bepalen' }),
      h('span', { className: 'nv-muted' }, p.tekst));
  }
  function Status(p) {
    return h('div', { className: 'nv-status', role: p.fout ? 'alert' : 'status' },
      p.fout ? h('p', { className: 'nv-melding' }, p.tekst) : h('p', null, p.tekst),
      p.kinderen);
  }
  // Foto's niet op te halen (bijv. geen verbinding met de fotoopslag): melden, niet stil weglaten.
  function FotoMelding(p) {
    return p.fout ? h('p', { className: 'nv-melding nv-melding--los', role: 'status' }, 'Niet alle foto\'s konden geladen worden. Herlaad de pagina om het opnieuw te proberen.') : null;
  }
  function Voet(p) {
    return h('footer', { className: 'nv-voet' },
      h('span', null, p.tekst || 'Onze reisgids'),
      h('button', { type: 'button', className: 'nv-knop', onClick: p.onUitloggen }, 'Uitloggen'));
  }

  // ═════════════ inloggen ═════════════
  function Poort(p) {
    return h('main', { className: 'nv-poort' },
      h('div', null,
        h('div', { className: 'nv-poort__kop' }, h('span', { className: 'nv-label' }, 'Reisgids'), h('h1', null, 'Onze reizen')),
        p.children));
  }

  function Inloggen(p) {
    var b = React.useState(false), bezig = b[0], setBezig = b[1];
    var m = React.useState(p.melding || ''), melding = m[0], setMelding = m[1];
    function verstuur(e) {
      e.preventDefault();
      var f = e.target, email = f.email.value.trim(), ww = f.wachtwoord.value;
      if (!email || !ww) { setMelding('Vul je e-mail en wachtwoord in.'); return; }
      setBezig(true); setMelding('');
      signIn(email, ww).then(function (r) {
        setBezig(false);
        if (isFout(r)) setMelding(r.message); else p.onIngelogd();
      });
    }
    return h(Poort, null,
      h('form', { className: 'nv-formulier', onSubmit: verstuur, noValidate: true },
        h('p', null, 'Log in met het account waarvoor je een uitnodiging hebt gekregen.'),
        h('label', { className: 'nv-veld' }, h('span', null, 'E-mail'),
          h('input', { name: 'email', type: 'email', autoComplete: 'username', inputMode: 'email', required: true })),
        h('label', { className: 'nv-veld' }, h('span', null, 'Wachtwoord'),
          h('input', { name: 'wachtwoord', type: 'password', autoComplete: 'current-password', required: true })),
        h('button', { className: 'nv-hoofdknop', type: 'submit', disabled: bezig }, bezig ? 'Bezig…' : 'Inloggen'),
        melding && h('p', { className: 'nv-melding', role: 'alert' }, melding)));
  }

  // Na een uitnodigings- of resetlink: zelf een wachtwoord kiezen.
  function WachtwoordInstellen(p) {
    var b = React.useState(false), bezig = b[0], setBezig = b[1];
    var m = React.useState(''), melding = m[0], setMelding = m[1];
    function verstuur(e) {
      e.preventDefault();
      var a = e.target.wachtwoord.value, c = e.target.herhaal.value;
      if (a.length < 8) { setMelding('Kies een wachtwoord van minstens 8 tekens.'); return; }
      if (a !== c) { setMelding('De twee wachtwoorden zijn niet gelijk.'); return; }
      setBezig(true); setMelding('');
      zetWachtwoord(a).then(function (r) {
        setBezig(false);
        if (isFout(r)) setMelding(r.message); else p.onKlaar();
      });
    }
    return h(Poort, null,
      h('form', { className: 'nv-formulier', onSubmit: verstuur, noValidate: true },
        h('p', null, p.type === 'recovery' ? 'Kies een nieuw wachtwoord.' : 'Welkom! Kies een wachtwoord voor je account.'),
        h('label', { className: 'nv-veld' }, h('span', null, 'Nieuw wachtwoord'),
          h('input', { name: 'wachtwoord', type: 'password', autoComplete: 'new-password', minLength: 8, required: true })),
        h('label', { className: 'nv-veld' }, h('span', null, 'Nog een keer'),
          h('input', { name: 'herhaal', type: 'password', autoComplete: 'new-password', minLength: 8, required: true })),
        h('button', { className: 'nv-hoofdknop', type: 'submit', disabled: bezig }, bezig ? 'Bezig…' : 'Wachtwoord opslaan'),
        melding && h('p', { className: 'nv-melding', role: 'alert' }, melding)));
  }

  // Waar leent een reis of plek zich voor (besluit gebruiker 2026-10-28): vijf balkjes (1–5) en voor een reis het tempo.
  // soort 'kaart' = compact op de foto van de reiskaart, 'vol' = reisoverzicht, 'plek' = plek-paneel (zonder tempo).
  // Op de kaart staat alles in de link: daar één korte zin voor schermlezers, de balkjes zelf verborgen.
  function reisScores(profiel) {
    if (!profiel) return null;
    var uit = {};
    O.SCORE_ONDERDELEN.forEach(function (o) { uit[o[0]] = O.reisScore(profiel[o[0]]); });
    return uit;
  }
  function ScoreBlok(p) {
    if (!p.scores) return null;
    var t = p.tempo, kaart = p.soort === 'kaart';
    var zin = O.SCORE_ONDERDELEN.map(function (o) { return o[1] + ' ' + O.scoreGetal(p.scores[o[0]]); }).join(', ') + (t ? ', tempo ' + t.woord : '');
    var lijst = h('ul', { className: 'nv-score nv-score--' + p.soort, 'aria-hidden': kaart || undefined },
      O.SCORE_ONDERDELEN.map(function (o) {
        var v = p.scores[o[0]], tekst = O.scoreGetal(v);
        return h('li', { key: o[0], className: 'nv-score__rij' },
          h('span', { className: 'nv-score__naam', 'aria-hidden': true }, o[1]),
          h('span', { className: 'nv-score__balk', role: 'img', 'aria-label': o[1] + ' ' + tekst + ' van 5' },
            h('span', { className: 'nv-score__vul', style: { width: (v / 5 * 100) + '%' } })),
          h('span', { className: 'nv-score__getal', 'aria-hidden': true }, tekst));
      }),
      t ? h('li', { className: 'nv-score__rij nv-score__rij--tempo' },
        h('span', { className: 'nv-score__naam', 'aria-hidden': true }, 'Tempo'),
        h('span', { className: 'nv-score__stippen', role: 'img', 'aria-label': 'Tempo ' + t.waarde + ' van 5: ' + t.woord },
          [1, 2, 3, 4, 5].map(function (i) { return h('span', { key: i, className: 'nv-score__stip' + (i <= t.waarde ? ' is-aan' : '') }); })),
        h('span', { className: 'nv-score__woord', 'aria-hidden': true }, t.woord),
        p.soort === 'vol' ? h('span', { className: 'nv-score__uitleg' }, t.transfers + (t.transfers === 1 ? ' transfer' : ' transfers') + ', gemiddeld ' + O.scoreGetal(t.nachtenPerPlek) + ' nachten per plek') : null) : null);
    return kaart ? h(React.Fragment, null, h('span', { className: 'nv-onzichtbaar' }, ' ' + zin), lijst) : lijst;
  }

  // ═════════════ startscherm ═════════════
  // Groepen op het startscherm en in de vergelijkingstabel, op reizen.stemming. Een gekozen reis (geboekt/betaald) staat
  // vanaf de dag na thuiskomst bij "Al gemaakt" (O.groepOp, besluit gebruiker 2026-11-27). 'later' = idee voor een
  // volgende keer (besluit gebruiker 2026-11-23).
  var REIS_GROEPEN = [['voorpret', 'Nog te gaan'], ['later', 'Ideeën voor later'], ['herinnering', 'Al gemaakt']];
  function Startscherm(p) {
    var foto = maakFoto(p.data.fotos);
    var reizen = p.data.reizen;
    var groepen = REIS_GROEPEN;
    React.useEffect(function () { document.title = 'Onze reizen'; }, []);
    var u = p.data.uitgelicht;
    return h(React.Fragment, null,
      u ? h(Uitgelicht, { u: u, foto: foto }) : null,
      h('main', { className: 'nv-wrap nv-start' },
        u ? null : h('header', { className: 'nv-start__kop' },
          h('span', { className: 'nv-label' }, 'Reisgids'),
          h('h1', null, 'Onze reizen'),
          h('p', null, 'De reizen die we nog gaan maken, en de reizen die we al gemaakt hebben.')),
        h(FotoMelding, { fout: p.data.fotoFout }),
        reizen.length ? null : h(Leeg, { herinnering: true, tekst: 'Er zijn nog geen reizen zichtbaar voor dit account. Is je account al toegevoegd aan de reisgids?' }),
        groepen.map(function (g) {
          // Groep: de stemming, maar een gekozen reis na thuiskomst bij "Al gemaakt" (O.groepOp, app.js).
          var lijst = reizen.filter(function (r) { return ((p.data.groep && p.data.groep[r.id]) || r.stemming) === g[0]; });
          if (!lijst.length) return null;
          return h('section', { key: g[0], 'aria-label': g[1] },
            h('h2', { className: 'nv-label nv-start__groep' }, g[1]),
            h('div', { className: 'nv-reizen' }, lijst.map(function (r) {
              return h(G.TripCard, A(foto(r.kaart_foto_id || r.hero_foto_id), {
                key: r.id, title: r.titel, year: r.jaar_label || undefined, mood: g[0] === 'herinnering' ? 'herinnering' : 'voorpret', subtitle: r.ondertitel || undefined,
                nights: r.nachten == null ? '?' : r.nachten, status: r.status || undefined, statusLabel: r.kaart_status_label || r.status_label || undefined,
                href: reisUrl(r.slug), extra: r.profiel ? h(ScoreBlok, { soort: 'kaart', scores: reisScores(r.profiel), tempo: r.tempo }) : undefined }));
            })));
        }),
        p.data.smaak ? h(Smaak, { smaak: p.data.smaak }) : null,
        p.data.vergelijk && p.data.vergelijk.length ? h(Vergelijk, { rijen: p.data.vergelijk }) : null),
      h(Voet, { onUitloggen: p.onUitloggen }));
  }

  // Opening van het startscherm (2026-12-22): de reis die nu loopt of als eerste komt, met grote foto, aftellen en de
  // scores. Loopt de reis, dan gaat de knop naar Vandaag (dit was de kaart "Nu onderweg").
  function Uitgelicht(p) {
    var u = p.u, r = u.reis, nu = u.actief, f = p.foto(r.hero_foto_id);
    if (!f.image) f = p.foto(r.kaart_foto_id);
    return h('header', { className: 'nv-hero nv-hero--start' + (f.image ? '' : ' nv-hero--zonder') },
      f.image ? h('img', { className: 'nv-hero__foto', src: f.image, alt: '' }) : null,
      h('div', { className: 'nv-hero__in' },
        h('h1', { className: 'nv-label' }, 'Onze reizen'),
        h('h2', { className: 'nv-hero__titel' }, r.titel),
        h('p', { className: 'nv-hero__tel' }, O.aftelTekst(u)),
        h('p', { className: 'nv-hero__regel' }, [O.reisPeriode(r), nachtenTekst(r.nachten)].filter(Boolean).join(' · ')),
        r.profiel ? h('div', { className: 'nv-hero__scores' }, h(ScoreBlok, { soort: 'kaart', scores: reisScores(r.profiel), tempo: r.tempo })) : null,
        h('a', { className: 'nv-hero__knop', href: nu ? O.vandaagAdres(r.slug, location.search) : reisUrl(r.slug) }, nu ? 'Naar vandaag' : 'Bekijk de reis', PIJL)),
      f.credit ? h(G.PhotoCredit, { by: f.credit }) : null,
      h(Golf));
  }

  // Smaakprofiel (2026-10-06, alleen ouders = beheerder): per groep de soorten met de meeste hartjes; achteraf telt dubbel.
  // Ingeklapt onderaan, zoals de vergelijkingstabel. Top 4 per groep; zonder hartjes van een groep een korte zin.
  function Smaak(p) {
    var s = p.smaak, groepen = [['tiener', 'Tieners'], ['volwassene', 'Ouders']];
    if (!s.vooraf && !s.achteraf) return null;
    return h('details', { className: 'nv-vergelijk nv-smaak' },
      h('summary', null,
        h('span', { className: 'nv-label' }, 'Alleen voor ouders'),
        h('span', { className: 'nv-vergelijk__titel' }, 'Onze smaak')),
      h('p', { className: 'nv-tekst nv-muted' }, 'Per soort uitje: hoe vaak iets vooraf leuk leek, en hoe vaak het achteraf leuk was (telt dubbel). Op basis van ' +
        s.vooraf + ' keer "leek leuk" en ' + s.achteraf + ' keer "was leuk".'),
      groepen.map(function (gr) {
        var lijst = s.profiel[gr[0]].slice(0, 4), vorm = O.hartVorm(gr[0]);
        return h('section', { key: gr[0], className: 'nv-smaak__groep', 'aria-label': gr[1] },
          h('h3', { className: 'nv-smaak__kop' }, h('span', { 'aria-hidden': true, className: gr[0] === 'tiener' ? 'nv-smaak__vorm--tiener' : undefined }, vorm), ' ' + gr[1]),
          lijst.length ? h('ol', { className: 'nv-smaak__lijst' }, lijst.map(function (x) {
            return h('li', { key: x.soort },
              h('span', { className: 'rg-act__icon' }, h(G.Icon, { name: x.soort, size: 18 })),
              h('span', { className: 'nv-smaak__naam' }, x.naam),
              h('span', { className: 'nv-smaak__tel' }, [x.achteraf ? x.achteraf + '× was leuk' : null, x.vooraf ? x.vooraf + '× leek leuk' : null].filter(Boolean).join(' · ')));
          })) : h('p', { className: 'nv-muted' }, 'Nog geen ' + vorm + ' gegeven.'));
      }));
  }

  // Vergelijkingstabel (alleen beheerder, app.js haalVergelijk): de reizen naast elkaar op de kerngegevens.
  // Ingeklapt onderaan (besluit gebruiker 2026-10-04). "~" = (deels) geschat, "+ ?" = er is nog een post
  // zonder bedrag; onbekend is "?". Erheen: zie O.vergelijk.
  function Vergelijk(p) {
    var euro = function (x) {
      if (x.totaal == null) return '?';
      return (x.schatting ? '~' : '') + O.euro(x.totaal) + (x.onbekend ? ' + ?' : '');
    };
    var groepen = REIS_GROEPEN;
    var kop = ['Reis', 'Status', 'Periode', 'Nachten', 'Plekken', 'Erheen', 'Weer', 'Totaal', 'Per nacht', 'Hartjes'];
    var getal = [3, 4, 7, 8, 9];
    return h('details', { className: 'nv-vergelijk' },
      h('summary', null,
        h('span', { className: 'nv-label' }, 'Alleen voor ouders'),
        h('span', { className: 'nv-vergelijk__titel' }, 'Reizen vergelijken')),
      h('p', { className: 'nv-tekst nv-muted' }, 'Totaal met ~ is (deels) een schatting. Per nacht = totaal ÷ nachten in het land, voor het hele gezin; klein onder de nachten staan de dagen inclusief reisdagen. Hartjes: ★ en ♥ vooraf; ‘past’ = welk deel van de activiteiten en ideeën hoort bij de 3 soorten die tieners en ouders het leukst vinden (zie Onze smaak).'),
      h('div', { className: 'nv-vergelijk__schuif', tabIndex: 0, role: 'region', 'aria-label': 'Tabel, schuif zijwaarts voor alle kolommen' },
        h('table', { className: 'nv-vergelijk__tabel' },
          h('thead', null, h('tr', null, kop.map(function (k, i) {
            return h('th', { key: i, scope: 'col', className: getal.indexOf(i) > -1 ? 'nv-getal' : undefined, 'aria-label': i === kop.length - 1 ? 'Hartjes: sterren van tieners en hartjes van ouders, en hoe goed de reis bij onze smaak past' : undefined }, k);
          }))),
          groepen.map(function (g) {
            var rijen = p.rijen.filter(function (x) { return x.stemming === g[0]; });
            if (!rijen.length) return null;
            return h('tbody', { key: g[0] },
              h('tr', { className: 'nv-vergelijk__groep' }, h('th', { colSpan: kop.length, scope: 'rowgroup' }, g[1])),
              rijen.map(function (x) {
                var tijd = x.erheenMin != null ? O.reistijd(x.erheenMin, x.erheenBenadering) + (x.erheenDagen > 1 ? ' in ' + x.erheenDagen + ' rijdagen' : '') : 'reistijd ?';
                return h('tr', { key: x.id },
                  h('th', { scope: 'row' }, h('a', { href: reisUrl(x.slug) }, x.titel)),
                  h('td', null, x.status),
                  h('td', null, x.periode || '?'),
                  h('td', { className: 'nv-getal' }, x.nachten == null ? '?' : x.nachten, x.dagen != null ? h('small', null, x.dagen + ' dagen') : null),
                  h('td', { className: 'nv-getal' }, x.plekken),
                  h('td', null, x.erheen ? h(React.Fragment, null, h('span', { className: 'nv-vergelijk__erheen' }, h(G.Icon, { name: x.erheen, size: 16 }), VERVOER[x.erheen] || x.erheen), h('small', null, tijd)) : '?'),
                  h('td', null, x.weer || '?'),
                  h('td', { className: 'nv-getal' }, euro(x)),
                  h('td', { className: 'nv-getal' }, x.perNacht == null ? '?' : (x.schatting ? '~' : '') + O.euro(x.perNacht) + (x.onbekend ? ' + ?' : '')),
                  // Hartjes: aantal ★ (tieners) en ♥ (ouders) vooraf, met klein eronder hoe goed de reis bij onze smaak past
                  // (O.pastBijOns: deel van de activiteiten in de top 3 soorten per groep). Eén kolom, zodat de tabel past.
                  h('td', { className: 'nv-getal' }, x.tiener || x.volwassene ? O.hartVorm('tiener') + ' ' + x.tiener + '  ' + O.hartVorm('volwassene') + ' ' + x.volwassene : '–',
                    x.past && (x.past.tiener != null || x.past.volwassene != null)
                      ? h('small', null, 'past ' + O.hartVorm('tiener') + ' ' + (x.past.tiener == null ? '?' : x.past.tiener + '%') + ' ' + O.hartVorm('volwassene') + ' ' + (x.past.volwassene == null ? '?' : x.past.volwassene + '%')) : null));
              }));
          }))));
  }

  // ═════════════ onderweg (besluit gebruiker 2026-10-04) ═════════════
  // ── Weer per plek (besluit gebruiker 2026-10-06): verwachting van Open-Meteo, anders het klimaat van de plek. ──
  // Eigen iconen (het designsysteem heeft geen wolk of regen), lijn in de tekstkleur, zoals G.Icon.
  var WEER_PADEN = {
    zon: ['M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', 'M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4'],
    halfbewolkt: ['M9 4v1.5M4.2 6.2l1 1M3 11h1.5M13.8 6.2l-1 1', 'M6.5 12.5a3.5 3.5 0 1 1 6.2-2.6', 'M8 20h9a4 4 0 0 0 .4-8 5 5 0 0 0-9.6 1.2A3.4 3.4 0 0 0 8 20z'],
    bewolkt: ['M7 19h10a4.5 4.5 0 0 0 .5-9A6 6 0 0 0 6 11.5 3.8 3.8 0 0 0 7 19z'],
    regen: ['M7 15h10a4.5 4.5 0 0 0 .5-9A6 6 0 0 0 6 7.5 3.8 3.8 0 0 0 7 15z', 'M8 18l-1 3M12 18l-1 3M16 18l-1 3'],
    onweer: ['M7 14h10a4.5 4.5 0 0 0 .5-9A6 6 0 0 0 6 6.5 3.8 3.8 0 0 0 7 14z', 'M12.5 14l-2 4h3l-2 4']
  };
  function WeerIcoon(p) {
    var paden = WEER_PADEN[p.soort] || WEER_PADEN.bewolkt;
    return h('svg', { className: 'nv-weer__icoon', width: p.size || 20, height: p.size || 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
      strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
      paden.map(function (d, i) { return h('path', { key: i, d: d }); }));
  }
  // Verwachting voor een plek ophalen (alleen als nodig: een dag op die plek ligt binnen ± 2 weken). Opnieuw als
  // de plek of zijn coördinaten veranderen.
  function useVerwachting(stop, nodig) {
    var s = React.useState(null), w = s[0], setW = s[1];
    var sleutel = nodig && stop && stop.lat != null ? stop.id + '|' + stop.lat + '|' + stop.lon : null;
    React.useEffect(function () {
      setW(null);
      if (!sleutel) return;
      var weg = false;
      haalVerwachting(stop).then(function (x) { if (!weg) setW(x); });
      return function () { weg = true; };
    }, [sleutel]);
    return sleutel ? w : null;
  }
  // "bijgewerkt 14:05" (vandaag) of "van di 13 mei 22:10" als de verwachting oud is (geen bereik).
  function weerOp(op) {
    var t = Date.parse(op);
    if (isNaN(t)) return '';
    var d = new Date(t), uur = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
    return Date.now() - t < 6 * 3600 * 1000 ? 'bijgewerkt ' + uur : 'verwachting van ' + O.dagLabel(O.datumIn(d)) + ' ' + uur;
  }
  function WeerRegel(p) {
    var w = p.weer, t = O.weerTekst(w);
    if (!t) return null;
    var soort = w.bron === 'verwachting' && O.weerSoort(w.code);
    return h('p', { className: 'nv-weer' + (p.klein ? ' nv-weer--klein' : '') }, h(WeerIcoon, { soort: O.weerIcoonSoort(w) }),
      h('span', null, p.voor ? h('span', { className: 'nv-weer__voor' }, p.voor) : null,
        soort ? soort.tekst + ' · ' : '', t,
        w.bron === 'klimaat' && !p.zonderBron ? h('span', { className: 'nv-weer__bron' }, ' (gemiddelde, geen verwachting)') : null,
        w.bron === 'verwachting' && p.op ? h('span', { className: 'nv-weer__bron' }, ' · ' + weerOp(p.op)) : null));
  }
  // Weer in het plek-paneel: per dag de verwachting als die er al is (alle dagen binnen bereik), en het klimaat
  // zolang nog niet elke dag van het bezoek een verwachting heeft. Eén klimaat per plek (ook bij twee bezoeken).
  function PlekWeer(p) {
    var s = p.stop, datums = O.datumsVan(p.dagen);
    var binnen = p.vandaag ? datums.filter(function (d) { return O.verwachtingMogelijk(d, p.vandaag); }) : [];
    var v = useVerwachting(s, binnen.length > 0);
    var perDag = v ? binnen.filter(function (d) { return v.dagen[d]; }) : [];
    var k = O.weerVoorDag(s, null, null);
    var klimaatOok = k && perDag.length < datums.length;
    if (!perDag.length && !k) return null;
    var maand = s.klimaat ? O.klimaatPeriode(s.klimaat) : '';
    var bron = h('a', { href: 'https://open-meteo.com/', target: '_blank', rel: 'noopener noreferrer' }, 'Weerdata Open-Meteo');
    return h('div', { className: 'nv-plekweer' },
      perDag.length ? h(React.Fragment, null,
        h('span', { className: 'nv-label' }, 'Weersverwachting'),
        h('ul', { className: 'nv-plekweer__dagen' }, perDag.map(function (d) {
          return h('li', { key: d }, h(WeerRegel, { weer: O.weerVoorDag(s, d, v.dagen), voor: O.dagLabel(d) + ' · ', klein: true }));
        })),
        h('p', { className: 'nv-weer__bron' }, weerOp(v.op), klimaatOok ? null : ' · ', klimaatOok ? null : bron)) : null,
      klimaatOok ? h(React.Fragment, null,
        h('span', { className: 'nv-label' }, perDag.length ? 'Overige dagen' : 'Weer' + (maand ? ' ' + maand : '')),
        h(WeerRegel, { weer: k, zonderBron: true }),
        h('p', { className: 'nv-weer__bron' }, 'Gemiddelde over ' + ((s.klimaat && s.klimaat.jaren) || 'eerdere jaren') + ' · ', bron)) : null);
  }

  // Eén blok op het scherm Vandaag.
  function VandaagBlok(p) {
    return h('section', { className: 'nv-vandaag__blok', 'aria-label': p.titel },
      h('h3', { className: 'nv-vandaag__kop' }, p.icoon ? h(G.Icon, { name: p.icoon, size: 18 }) : null, p.titel),
      p.children);
  }
  function RouteRegel(p) {
    var x = p.x, l = x.punt;
    var tijden = x.aankomst ? [x.aankomstTijd ? 'aankomst ' + x.aankomstTijd : 'aankomst vandaag']
      : [x.vertrek ? 'vertrek ' + x.vertrek : null, x.aankomstTijd ? 'aankomst ' + x.aankomstTijd + (l.leg_aankomst_dagen ? ' (+' + l.leg_aankomst_dagen + ')' : '') : null];
    var naam = (x.van ? kortNaam(x.van) + ' → ' : '') + kortNaam(x.naar || '?');
    return h('div', { className: 'nv-vandaag__regel' },
      h(Wijzigbaar, { tabel: 'route_punten', rij: l, naam: 'route ' + naam, wz: p.wz, bewerk: p.bewerk && !x.aankomst },
        h('p', { className: 'nv-vandaag__hoofd' }, h(G.Icon, { name: l.leg_vervoer || 'arrow', size: 18 }), naam),
        tijden.filter(Boolean).length ? h('p', { className: 'nv-vandaag__tijd' }, tijden.filter(Boolean).join(' · ')) : null,
        // Betaalstatus bij een kaartje (vlucht, ferry, bus, trein); niet bij een eigen autorit.
        x.aankomst || l.leg_vervoer === 'car' ? null : h(BetaalStatus, { status: l.leg_status }),
        h(Notitie, { tekst: l.leg_notitie }),
        x.aankomst ? null : h(Contact, { vertrekpunt: l.leg_adres, telefoon: l.leg_telefoon, email: l.leg_email, via: l.leg_geboekt_via, boekingscode: l.leg_boekingscode })));
  }
  // ── Bewerken onderweg (besluit gebruiker 2026-10-05): alleen ouders; velden per soort uit O.WIJZIGBAAR. ──
  var VELDEN = {
    route_punten: [['leg_vertrek', 'Vertrek'], ['leg_aankomst', 'Aankomst'], ['leg_adres', 'Vertrekadres of ophaalpunt'], ['leg_boekingscode', 'Boekingscode'],
      ['leg_telefoon', 'Telefoon'], ['leg_email', 'E-mail'], ['leg_status', 'Betaalstatus'], ['leg_notitie', 'Notitie (bijv. gate of perron)']],
    verblijven: [['inchecktijd', 'Inchecken vanaf'], ['uitchecktijd', 'Uitchecken uiterlijk'], ['adres', 'Adres'], ['telefoon', 'Telefoon'], ['email', 'E-mail'], ['boekingscode', 'Boekingscode'],
      ['status', 'Betaalstatus'], ['notitie', 'Notitie (bijv. wifi, deurcode)']],
    activiteiten: [['naam', 'Wat'], ['datum', 'Datum'], ['begin_tijd', 'Begin'], ['eind_tijd', 'Eind'], ['ophaalpunt', 'Ophaalpunt'], ['telefoon', 'Telefoon'], ['email', 'E-mail'],
      ['boekingscode', 'Boekingscode'], ['status', 'Betaalstatus'], ['notitie', 'Notitie']]
  };
  // Welke tijd volgt welke: [begin, eind, dagen-veld of null].
  var VOLGT = { route_punten: ['leg_vertrek', 'leg_aankomst', 'leg_aankomst_dagen'], activiteiten: ['begin_tijd', 'eind_tijd', null] };
  function veldWaarde(soort, v) { return v == null ? '' : soort === 'tijd' ? String(v).slice(0, 5) : String(v); }
  // Formulier in het blok zelf; alleen gewijzigde velden gaan mee (bij een nieuwe activiteit alles).
  // Vóór de reis (p.fase 'vooraf', besluit gebruiker 2026-10-18) alleen de contactvelden (O.wijzigVelden).
  function WijzigForm(p) {
    var fase = p.fase || 'onderweg', mag = O.wijzigVelden(p.tabel, fase);
    var soorten = O.WIJZIGBAAR[p.tabel], velden = VELDEN[p.tabel].filter(function (f) { return mag.indexOf(f[0]) > -1; });
    // Beginstand bij het openen vastleggen: alleen wat je zelf wijzigt gaat mee, ook als de rij intussen opnieuw is
    // opgehaald (anders zou een open formulier de wijziging van de andere ouder met oude waarden overschrijven).
    // Aankomst- of eindtijd volgt de vertrek- of begintijd (O.volgTijd), tot je hem zelf aanpast. Bij een rit ook
    // het aantal dagen (verborgen veld leg_aankomst_dagen: "(+1)" bij een aankomst na middernacht).
    var volgt = VOLGT[p.tabel];
    var begin = React.useRef(null);
    if (!begin.current) {
      begin.current = {};
      velden.forEach(function (f) { begin.current[f[0]] = veldWaarde(soorten[f[0]], p.rij[f[0]]); });
      if (volgt && volgt[2]) begin.current[volgt[2]] = String(p.rij[volgt[2]] || 0);
    }
    var s = React.useState(function () { return A(begin.current, {}); }), w = s[0], setW = s[1];
    var f = React.useState({}), fouten = f[0], setFouten = f[1];
    var m = React.useState(''), melding = m[0], setMelding = m[1];
    var bk = React.useState(''), berekend = bk[0], setBerekend = bk[1];
    var bezig = React.useRef(false), zelf = React.useRef({});
    function zet(k, v) { setW(function (o) { var n = A(o, {}); n[k] = v; return n; }); }
    function typ(k, v) {
      zet(k, v);
      zelf.current[k] = true;
      if (!volgt || k !== volgt[0] || zelf.current[volgt[1]]) return;
      var r = O.volgTijd({ oudBegin: begin.current[volgt[0]] || null, oudEind: begin.current[volgt[1]] || null,
        eindDagen: volgt[2] ? Number(begin.current[volgt[2]]) : 0, minuten: p.rij.leg_minuten, vervoer: p.rij.leg_vervoer, geenDagen: !volgt[2] }, v);
      if (!r) return setBerekend('');
      zet(volgt[1], r.eind);
      if (volgt[2]) zet(volgt[2], String(r.dagen));
      setBerekend('Meegeschoven: ' + (volgt[2] ? 'aankomst ' : 'eind ') + r.eind + (r.dagen ? ' (+' + r.dagen + (r.dagen === 1 ? ' dag)' : ' dagen)') : '') + '. Klopt het niet, pas het dan zelf aan.');
    }
    function opslaan(e) {
      e.preventDefault();
      if (bezig.current) return;
      var gewijzigd = {};
      velden.forEach(function (x) { if (p.nieuw || w[x[0]] !== begin.current[x[0]]) gewijzigd[x[0]] = w[x[0]]; });
      if (volgt && volgt[2] && w[volgt[2]] !== begin.current[volgt[2]]) gewijzigd[volgt[2]] = w[volgt[2]];
      var c = O.valideerWijziging(p.tabel, gewijzigd, fase);
      if (!c.ok) return setFouten(c.fouten);
      bezig.current = true;
      // Lukt bewaren niet (uitgelogd, opslag vol), dan blijft het formulier open met je invoer.
      var uitslag = p.onOpslaan(c.schoon);
      if (uitslag && uitslag !== 'ok') {
        bezig.current = false;
        setMelding(uitslag === 'uitgelogd' ? 'Je bent niet ingelogd: niet bewaard. Log opnieuw in.' : 'De opslag van deze telefoon is vol: niet bewaard.');
      }
    }
    return h('form', { className: 'nv-wijzig', onSubmit: opslaan, noValidate: true },
      melding ? h('p', { className: 'nv-melding', role: 'alert' }, melding) : null,
      p.titel ? h('p', { className: 'nv-label' }, p.titel) : null,
      fase === 'vooraf' ? h('p', { className: 'nv-muted' }, 'Vóór de reis wijzig je hier alleen contact en boekingscode; tijden en betaalstatus gaan via de Excel.') : null,
      velden.map(function (x) {
        var k = x[0], soort = soorten[k], id = 'w-' + p.tabel + '-' + p.rij.id + '-' + k, fout = fouten[k];
        var veld = soort === 'status'
          ? h('fieldset', { className: 'nv-wijzig__status' }, h('legend', { className: 'nv-veld' }, x[1]),
            [['betaald', 'Betaald'], ['geboekt', 'Nog betalen'], ['', 'Onbekend']].map(function (o) {
              return h('button', { key: o[0], type: 'button', className: 'nv-tab', 'aria-pressed': w[k] === o[0], onClick: function () { zet(k, o[0]); } }, o[1]);
            }))
          : h('label', { className: 'nv-veld', htmlFor: id }, x[1],
            soort === 'notitie'
              ? h('textarea', { id: id, rows: 3, maxLength: 2000, value: w[k], onChange: function (e) { zet(k, e.target.value); }, 'aria-invalid': !!fout })
              : h('input', { id: id, value: w[k], 'aria-invalid': !!fout, onChange: function (e) { typ(k, e.target.value); },
                type: soort === 'tijd' ? 'time' : soort === 'datum' ? 'date' : soort === 'tel' ? 'tel' : soort === 'email' ? 'email' : 'text',
                inputMode: soort === 'tel' ? 'tel' : soort === 'email' ? 'email' : undefined, autoComplete: 'off', maxLength: soort === 'kort' ? 80 : soort === 'email' ? 200 : 300 }));
        var dagen = volgt && volgt[2] && k === volgt[1] && Number(w[volgt[2]]) > 0 ? ' (+' + w[volgt[2]] + ')' : '';
        return h('div', { key: k, className: 'nv-wijzig__veld' }, veld,
          dagen ? h('p', { className: 'nv-muted' }, 'Aankomst ' + w[volgt[2]] + (Number(w[volgt[2]]) === 1 ? ' dag' : ' dagen') + ' na vertrek') : null,
          volgt && k === volgt[1] && berekend ? h('p', { className: 'nv-muted', role: 'status' }, berekend) : null,
          fout ? h('p', { className: 'nv-melding', role: 'alert' }, fout) : null);
      }),
      h('div', { className: 'nv-wijzig__knoppen' },
        h('button', { type: 'button', className: 'nv-knop', onClick: p.onAnnuleer }, 'Annuleren'),
        h('button', { type: 'submit', className: 'nv-hoofdknop' }, 'Opslaan')));
  }
  // Een blok dat een ouder kan wijzigen: inhoud plus knop "Wijzig", of het formulier.
  function Wijzigbaar(p) {
    var o = React.useState(false), open = o[0], setOpen = o[1];
    if (open) return h(WijzigForm, { tabel: p.tabel, rij: p.rij, fase: p.wz.fase, onAnnuleer: function () { setOpen(false); },
      onOpslaan: function (velden) {
        var uitslag = Object.keys(velden).length ? p.wz.wijzig(p.tabel, p.rij.id, velden) : 'ok';
        if (uitslag === 'ok') setOpen(false);
        return uitslag;
      } });
    return h(React.Fragment, null, p.children,
      p.bewerk ? h('button', { type: 'button', className: 'nv-meer nv-wijzig__knop', onClick: function () { setOpen(true); }, 'aria-label': 'Wijzig ' + p.naam }, 'Wijzig') : null);
  }
  // Nieuwe activiteit (bijv. ter plekke geboekt); standaard op deze dag en deze plek.
  function NieuweActiviteit(p) {
    var o = React.useState(null), rij = o[0], setRij = o[1];
    if (!rij) return h('button', { type: 'button', className: 'nv-meer nv-vandaag__toevoegen', onClick: function () {
      setRij({ id: nieuwId(), datum: p.datum });
    } }, '+ Activiteit toevoegen');
    return h(VandaagBlok, { titel: 'Activiteit toevoegen', icoon: 'calendar' },
      h(WijzigForm, { tabel: 'activiteiten', rij: rij, nieuw: true, onAnnuleer: function () { setRij(null); },
        onOpslaan: function (velden) {
          // Geen volgorde meesturen: die kent de database toe (migratie …0022).
          var uitslag = p.wz.voegToe(A({ id: rij.id, reis_id: p.reisId, stop_id: p.plekId || null, icoon: 'calendar' }, velden));
          if (uitslag === 'ok') setRij(null);
          return uitslag;
        } }));
  }
  // UUID v4 (ook op toestellen zonder crypto.randomUUID).
  function nieuwId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var x = Array.prototype.map.call(b, function (n) { return (n + 256).toString(16).slice(1); }).join('');
    return x.slice(0, 8) + '-' + x.slice(8, 12) + '-' + x.slice(12, 16) + '-' + x.slice(16, 20) + '-' + x.slice(20);
  }
  // Nog open van gisteren (besluit gebruiker 2026-10-05): onbetaalde of onbekende ritten, verblijf en activiteiten
  // van gisteren, elk met Wijzig, en het eigen reisverslag van gisteren als dat nog leeg is. Alleen ouders; weg
  // als alles is afgehandeld.
  function VanGisteren(p) {
    var o = p.open, ik = mijnId(), leden = (p.gezin && p.gezin.leden) || [];
    var s = React.useState(false), schrijf = s[0], setSchrijf = s[1];
    var eigen = O.verslagVan(p.vs.rijen, o.gisteren, ik, leden).eigen;
    var verslagLeeg = !(eigen && eigen.tekst && eigen.tekst.trim());
    function regel(tabel, rij, icoon, naam, status) {
      return h('div', { key: tabel + rij.id, className: 'nv-vandaag__regel' },
        h(Wijzigbaar, { tabel: tabel, rij: rij, naam: naam, wz: p.wz, bewerk: true },
          h('p', { className: 'nv-vandaag__hoofd' }, h(G.Icon, { name: icoon, size: 18 }), naam),
          h(BetaalStatus, { status: status })));
    }
    var regels = o.routes.map(function (l) { return regel('route_punten', l, l.leg_vervoer || 'arrow', 'Rit naar ' + kortNaam(l.naam || '?'), l.leg_status); })
      .concat(o.verblijven.map(function (v) { return regel('verblijven', v, 'bed', v.naam, v.status); }))
      .concat(o.activiteiten.map(function (a) { return regel('activiteiten', a, a.icoon || 'calendar', a.naam, a.status); }));
    if (!regels.length && !verslagLeeg && !schrijf) return null;
    return h(VandaagBlok, { titel: 'Nog open van gisteren', icoon: 'clock' },
      h('p', { className: 'nv-muted nv-vandaag__uitleg' }, O.dagLabel(o.gisteren) + (regels.length ? ': nog niet betaald of onbekend' : '')),
      regels,
      schrijf ? h(VerslagDag, { vs: p.vs, gezin: p.gezin, reisId: p.reisId, datum: o.gisteren, plek: p.plekGisteren, schrijven: true })
        : verslagLeeg ? h('button', { type: 'button', className: 'nv-meer', onClick: function () { setSchrijf(true); } }, 'Schrijf je verslag van gisteren') : null);
  }
  // Notitie onderweg (wifi, deurcode, gate): regels behouden.
  // Notitie: losse punten (gescheiden door " · ") als lijstje, anders één alinea (besluit gebruiker 2026-12-08).
  function Notitie(p) {
    var t = String(p.tekst || '').trim();
    if (!t) return null;
    var delen = t.split(/\s+·\s+/).map(function (x) { return x.trim(); }).filter(Boolean);
    return delen.length > 1 ? h('ul', { className: 'nv-vandaag__notitie nv-notitie' }, delen.map(function (x, i) { return h('li', { key: i }, x); }))
      : h('p', { className: 'nv-vandaag__notitie' }, t);
  }
  // Betaalstatus op Vandaag (besluit gebruiker 2026-10-04): betaald, nog betalen, of onbekend ("Status ?").
  function BetaalStatus(p) {
    var label = p.status === 'betaald' ? 'Betaald' : p.status === 'geboekt' ? 'Nog betalen' : !p.status ? 'Status ?' : null;
    return label ? h('p', { className: 'nv-vandaag__status' }, h(G.StatusBadge, { status: p.status || undefined, label: label })) : null;
  }
  // Gepland op Vandaag (besluit gebruiker 2026-10-04): naam, tijd, ophaalpunt en contact; geen hartje (het is
  // al gepland) en geen prijs, wel of er nog betaald moet worden.
  function GeplandRegel(p) {
    var a = p.x;
    var tijd = [a.begin_tijd ? O.tijd(a.begin_tijd) : '', a.eind_tijd ? O.tijd(a.eind_tijd) : ''].filter(Boolean).join(' – ');
    var betaal = a.status === 'betaald' || a.status === 'geboekt';
    var io = React.useState(false), fotos = useActiviteitFotos(a), info = O.infoVan(a, p.bewerk ? 'volwassene' : 'tiener');
    return h('div', { className: 'nv-vandaag__regel' + (fotos.length ? ' nv-act--duim' : '') },
      h(ActiviteitFoto, { x: a, fotos: fotos, onOpen: function () { io[1](true); } }),
      info && io[0] ? h(InfoVenster, { x: a, info: info, onSluit: function () { io[1](false); } }) : null,
      h('div', { className: 'nv-vandaag__inhoud' }, h(Wijzigbaar, { tabel: 'activiteiten', rij: a, naam: a.naam, wz: p.wz, bewerk: p.bewerk },
        h('p', { className: 'nv-vandaag__hoofd' }, fotos.length ? null : h(G.Icon, { name: a.icoon || 'calendar', size: 18 }),
          O.veiligeLink(a.link) ? h('a', { href: a.link, target: '_blank', rel: 'noopener noreferrer' }, a.naam) : a.naam),
        tijd ? h('p', { className: 'nv-vandaag__tijd' }, tijd) : null,
        betaal ? h(BetaalStatus, { status: a.status }) : null,
        h(Notitie, { tekst: a.notitie }),
        h(Contact, { ophaalpunt: a.ophaalpunt, telefoon: a.telefoon, email: a.email, via: a.geboekt_via, boekingscode: a.boekingscode }))));
  }

  function tijdVan(x) { var t = x && Date.parse(x.gewijzigd); return isNaN(t) ? 0 : t; }
  // Reisverslag (besluit gebruiker 2026-10-04): per dag schrijft elke ouder (bewerker) een eigen tekst; het hele
  // gezin leest mee. Stand per reispagina, gedeeld door Vandaag en het onderdeel Verslag. Je eigen tekst = de
  // nieuwste van wat de server gaf en wat op deze telefoon staat (de cache kan verouderd zijn).
  function useVerslagen(data) {
    var reisId = data.reis.id, ik = mijnId();
    var server = data.verslagen || [];
    var t = React.useState(0), setTik = t[1];
    var s = React.useState({}), bezig = s[0], setBezig = s[1];
    var u = React.useState('ok'), opslag = u[0], setOpslag = u[1]; // 'ok', 'uitgelogd' of 'vol' (zie zetVerslagConcept)
    function tik() { setTik(function (n) { return n + 1; }); }
    var w = leesWachtrij(), lokaal = {};
    Object.keys(w).forEach(function (k) { var x = w[k]; if (x.reis_id === reisId && x.user_id === ik) lokaal[x.datum] = x; });
    var rijen = server.filter(function (v) { return !(v.user_id === ik && lokaal[v.datum] && tijdVan(lokaal[v.datum]) >= tijdVan(v)); })
      .concat(Object.keys(lokaal).filter(function (d) {
        var sv = server.filter(function (v) { return v.user_id === ik && v.datum === d; })[0];
        return !sv || tijdVan(lokaal[d]) >= tijdVan(sv);
      }).map(function (d) { return lokaal[d]; }));
    // Typen: meteen op de telefoon (ook als de app daarna dicht gaat).
    function wijzig(datum, tekst) {
      var uitslag = zetVerslagConcept(reisId, datum, tekst);
      setOpslag(uitslag);
      tik();
      return uitslag === 'ok';
    }
    function verstuur(datum) {
      setBezig(function (o) { var n = A(o, {}); n[datum] = true; return n; });
      verstuurVerslagen().then(function () { setBezig(function (o) { var n = A(o, {}); delete n[datum]; return n; }); });
    }
    // Na een verzendronde (ook op de achtergrond): opnieuw tekenen met de stand uit de wachtrij.
    React.useEffect(function () {
      window.addEventListener('reis-verslag-verstuurd', tik);
      return function () { window.removeEventListener('reis-verslag-verstuurd', tik); };
    }, []);
    return { rijen: rijen, lokaal: lokaal, bezig: bezig, opslag: opslag, wijzig: wijzig, verstuur: verstuur, fout: data.verslagFout };
  }
  // Tekst van één dag om te kopiëren (Polarsteps, appje, fotoboek): datum · plek, dan de teksten met naam.
  function dagTekst(datum, plek, teksten) {
    var lijst = teksten.filter(function (x) { return x.tekst && x.tekst.trim(); });
    return O.dagLabel(datum) + (plek ? ' · ' + kortNaam(plek) : '') + '\n\n' +
      lijst.map(function (x) { return x.naam + ':\n' + x.tekst.trim(); }).join('\n\n');
  }
  function VerslagDag(p) {
    var vs = p.vs, ik = mijnId(), leden = (p.gezin && p.gezin.leden) || [];
    var van = O.verslagVan(vs.rijen, p.datum, ik, leden);
    var s = React.useState(function () { return van.eigen ? van.eigen.tekst : ''; }), tekst = s[0], setTekst = s[1];
    var k = React.useState(''), melding = k[0], setMelding = k[1];
    var wacht = React.useRef(null);
    // Kon het verslag niet geladen worden en staat er niets op deze telefoon, dan niet typen: je zou de
    // bestaande tekst op de server met een lege basis overschrijven.
    var geblokkeerd = vs.fout && !vs.lokaal[p.datum];
    React.useEffect(function () { return function () { if (wacht.current) { clearTimeout(wacht.current); verstuurVerslagen(); } }; }, []);
    function typ(e) {
      var t = e.target.value; setTekst(t); setMelding('');
      vs.wijzig(p.datum, t);
      if (wacht.current) clearTimeout(wacht.current);
      wacht.current = setTimeout(function () { wacht.current = null; vs.verstuur(p.datum); }, 1000);
    }
    function nu() { if (wacht.current) { clearTimeout(wacht.current); wacht.current = null; vs.verstuur(p.datum); } }
    function kopieer() {
      var zelf = leden.filter(function (l) { return l.user_id === ik; })[0];
      var t = dagTekst(p.datum, p.plek, [{ naam: (zelf && zelf.weergavenaam) || 'Ik', tekst: tekst }].concat(van.anderen).sort(function (a, b) { return a.naam.localeCompare(b.naam); }));
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { setMelding('Gekopieerd.'); }, function () { setMelding('Kopiëren lukt hier niet; selecteer de tekst zelf.'); });
    }
    var x = vs.lokaal[p.datum];
    var standTekst = vs.opslag === 'uitgelogd' ? 'Je bent niet ingelogd: deze tekst is níet bewaard. Kopieer hem en log opnieuw in.'
      : vs.opslag === 'vol' ? 'De opslag van deze telefoon is vol: deze tekst is níet bewaard. Kopieer hem naar een andere app.'
      : wacht.current ? '' : vs.bezig[p.datum] ? 'Opslaan…' : !x ? '' : x.verzonden ? 'Opgeslagen'
      : x.fout ? 'Niet opgeslagen (' + x.fout + '); het staat nog op deze telefoon. Pas de tekst aan om het opnieuw te proberen.' : 'Bewaard op deze telefoon; gaat mee zodra er verbinding is.';
    var id = 'verslag-' + p.datum;
    return h('div', { className: 'nv-verslagdag' },
      p.schrijven ? h(React.Fragment, null,
        h('label', { className: 'nv-onzichtbaar', htmlFor: id }, 'Jouw verslag van ' + O.dagLabel(p.datum)),
        geblokkeerd ? h('p', { className: 'nv-melding' }, 'Het verslag kon niet geladen worden. Schrijven kan weer zodra het opnieuw geladen is (herlaad de pagina met verbinding).') : null,
        h('textarea', { id: id, className: 'nv-verslag', rows: 5, value: tekst, maxLength: 20000, readOnly: geblokkeerd,
          placeholder: 'Wat deden we vandaag? Wat was het mooiste moment?', onChange: typ, onBlur: nu }),
        h('div', { className: 'nv-verslag__knoppen' },
          h('span', { className: 'nv-muted', role: 'status' }, standTekst),
          h('button', { type: 'button', className: 'nv-knop', disabled: !tekst.trim() && !van.anderen.length, onClick: kopieer }, 'Kopieer'))) : null,
      van.anderen.map(function (a, i) {
        return h('div', { key: i, className: 'nv-verslag__ander' }, h('p', { className: 'nv-label' }, a.naam), h('p', { className: 'nv-verslag__tekst' }, a.tekst));
      }),
      melding ? h('p', { className: 'nv-muted', role: 'status' }, melding) : null);
  }

  // Vandaag (besluit gebruiker 2026-10-04): waar zijn we, route, slapen, gepland of vrij (top 3 ideeën), morgen
  // en het reisverslag. Bewust niet: kosten, beschrijving, de hele route.
  function Vandaag(p) {
    var x = p.dag, m = x.morgen;
    var titel = x.dagNr === 0 ? 'Morgen vertrekken we' : x.laatsteDag ? 'Vandaag naar huis'
      : x.plek ? (x.slapen ? 'In ' : 'Onderweg naar ') + kortNaam(x.plek) : 'Onderweg';
    var sub = [O.dagLabel(x.datum), x.slapen && x.nachtenHier > 1 ? 'nacht ' + x.nachtNr + ' van ' + x.nachtenHier : null].filter(Boolean).join(' · ');
    // Autorit zonder tijd: het vertrek uit het dagplan (kaart.js) in plaats van de gewoonte "~09:00".
    function vertrekVan(r, dag) {
      var plan = dag && !r.aankomst && r.vertrek && !r.punt.leg_vertrek && r.punt.stop_id === dag.s.id && K.planVan(p.p.kaart, dag.v.id);
      return plan ? '~' + O.klokTekst(O.dagplanVan(plan).vertrek, true) : r.vertrek;
    }
    var v = x.slapen, planNu = p.plan && K.planVan(p.p.kaart, p.plan.v.id) ? p.plan : null;
    // Weer van vandaag (en morgen) op de plek waar we zijn; zonder verwachting het klimaat (O.weerVoorDag).
    var hier = stopOpId(p.stops || [], x.plekId), daar = stopOpId(p.stops || [], p.plekMorgen) || hier;
    var wv = useVerwachting(hier, true), wm = useVerwachting(daar, true);
    var weerVandaag = hier && O.weerVoorDag(hier, x.datum, wv && wv.dagen);
    var weerMorgen = daar && O.weerVoorDag(daar, O.plusDagen(x.datum, 1), wm && wm.dagen);
    var morgen = [];
    if (m.uitchecken) morgen.push('Uitchecken bij ' + m.uitchecken.naam + (m.uitchecken.uitchecktijd ? ', uiterlijk ' + O.tijd(m.uitchecken.uitchecktijd) : ''));
    m.routes.forEach(function (r, i) { morgen.push((r.naar ? 'Route naar ' + kortNaam(r.naar) : 'Route') + (r.vertrek ? ', vertrek ' + vertrekVan(r, p.planMorgen) : '')); });
    m.activiteiten.forEach(function (a) { morgen.push((a.begin_tijd ? O.tijd(a.begin_tijd) + ' ' : '') + a.naam); });
    return h('section', { className: 'nv-blok nv-vandaag', id: 'vandaag' },
      h('div', { className: 'nv-wrap', style: { maxWidth: '760px' } },
        h('div', { className: 'nv-kopblok' },
          h('span', { className: 'nv-label' }, x.dagNr === 0 ? 'Vandaag · de dag vóór vertrek' : 'Vandaag · dag ' + x.dagNr + ' van ' + x.dagen),
          h('h2', { className: 'nv-kop' }, titel),
          h('p', { className: 'nv-tekst nv-muted' }, sub),
          weerVandaag ? h(WeerRegel, { weer: weerVandaag, op: wv && wv.op }) : null),
        p.beheerder ? h(WijzigStand, { wz: p.wz }) : null,
        p.beheerder && x.dagNr > 1 && p.open ? h(VanGisteren, { open: p.open, vs: p.vs, gezin: p.gezin, wz: p.wz, reisId: p.reisId, plekGisteren: p.plekGisteren }) : null,
        planNu ? h(VandaagBlok, { titel: 'Plan van vandaag', icoon: 'pin' }, h('h4', { className: 'nv-vandaag__plannaam' }, planNu.v.titel),
          h(DagplanVan, { key: planNu.v.id, p: p.p, v: planNu.v, s: planNu.s, plan: K.planVan(p.p.kaart, planNu.v.id), open: p.scherm })) : null,
        x.routes.length ? h(VandaagBlok, { titel: 'Route vandaag', icoon: 'arrow' }, x.routes.map(function (r) { return h(RouteRegel, { key: r.punt.id + (r.aankomst ? '-a' : ''), x: A(r, { vertrek: vertrekVan(r, planNu) }), wz: p.wz, bewerk: p.beheerder }); })) : null,
        v ? h(VandaagBlok, { titel: 'Slapen vannacht', icoon: 'bed' },
          h('div', { className: 'nv-vandaag__regel' },
            h(Wijzigbaar, { tabel: 'verblijven', rij: v, naam: v.naam, wz: p.wz, bewerk: p.beheerder },
              h('p', { className: 'nv-vandaag__hoofd' }, O.veiligeLink(v.link) ? h('a', { href: O.veiligeLink(v.link), target: '_blank', rel: 'noopener noreferrer' }, v.naam) : v.naam),
              O.verblijfKenmerken(v) ? h('p', { className: 'nv-vandaag__tijd' }, O.verblijfKenmerken(v)) : null,
              x.nachtNr === 1 && v.inchecktijd ? h('p', { className: 'nv-vandaag__tijd' }, 'inchecken vanaf ' + O.tijd(v.inchecktijd)) : null,
              h(BetaalStatus, { status: v.status }),
              h(Contact, { adres: v.adres, telefoon: v.telefoon, email: v.email, via: v.geboekt_via, boekingscode: v.boekingscode }),
              h(Notitie, { tekst: v.notitie })))) : null,
        x.activiteiten.length ? h(VandaagBlok, { titel: 'Gepland', icoon: 'calendar' }, x.activiteiten.map(function (a) { return h(GeplandRegel, { key: a.id, x: a, wz: p.wz, bewerk: p.beheerder }); })) : null,
        x.vrij ? h(VandaagBlok, { titel: 'Vrije dag', icoon: 'sun' },
          x.ideeen.length ? h(React.Fragment, null, h('p', { className: 'nv-muted nv-vandaag__uitleg' }, 'Niets gepland. Dit vinden jullie het leukst hier:'),
            x.ideeen.map(function (a) { return h(ActiviteitRij, { key: a.id, x: a, hart: p.hart }); }))
            : h('p', { className: 'nv-muted' }, 'Niets gepland: tijd om bij te komen.')) : null,
        h(HartMelding, { hart: p.hart, stil: true }),
        x.laatsteDag ? null : h(VandaagBlok, { titel: 'Morgen', icoon: 'clock' },
          weerMorgen ? h(WeerRegel, { weer: weerMorgen, voor: daar !== hier ? kortNaam(daar.naam) + ': ' : null, op: wm && wm.op, klein: true }) : null,
          morgen.length ? h('ul', { className: 'nv-vandaag__morgen' }, morgen.map(function (t, i) { return h('li', { key: i }, t); }))
            : p.planMorgen ? null : h('p', { className: 'nv-muted' }, 'Nog niets gepland.'),
          p.planMorgen ? h('button', { type: 'button', className: 'nv-meer', onClick: function () { p.p.setPlanOpen(p.planMorgen.v.id); p.p.naarVerhaal(p.planMorgen.s.id, 'dag-' + p.planMorgen.v.id); } }, 'Bekijk het plan van morgen: ' + p.planMorgen.v.titel) : null),
        p.beheerder ? h(NieuweActiviteit, { wz: p.wz, reisId: p.reisId, datum: x.datum, plekId: x.plekId }) : null,
        x.dagNr > 0 && (p.beheerder || O.verslagVan(p.vs.rijen, x.datum, mijnId(), (p.gezin && p.gezin.leden) || []).anderen.length)
          ? h(VandaagBlok, { titel: 'Reisverslag', icoon: 'check' },
            h(VerslagDag, { key: x.datum, vs: p.vs, gezin: p.gezin, reisId: p.reisId, datum: x.datum, plek: x.plek, schrijven: p.beheerder })) : null));
  }

  // Onderdeel Verslag: alle dagen van vertrek t/m vandaag (of t/m thuiskomst), per dag de teksten; een ouder
  // vult een dag aan met "Schrijf"/"Bewerk". Download = het hele verslag als tekstbestand (naslag, fotoboek).
  function Reisverslag(p) {
    var vs = p.vs, ik = mijnId(), leden = (p.gezin && p.gezin.leden) || [];
    var o = React.useState(null), open = o[0], setOpen = o[1];
    var heeftTekst = vs.rijen.some(function (v) { return v.tekst && v.tekst.trim(); });
    function download() {
      var tekst = '﻿' + O.verslagExport(p.reis, vs.rijen, leden, p.plekken);
      var url = URL.createObjectURL(new Blob([tekst], { type: 'text/plain;charset=utf-8' }));
      var a = document.createElement('a');
      a.href = url; a.download = 'Reisverslag ' + p.reis.titel + '.txt';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }
    return h('section', { className: 'nv-blok', id: 'verslag' },
      h('div', { className: 'nv-wrap', style: { maxWidth: '760px' } },
        h('div', { className: 'nv-kopblok' },
          h('span', { className: 'nv-label' }, 'Reisverslag'),
          h('h2', { className: 'nv-kop' }, 'Ons verslag'),
          vs.fout ? h('p', { className: 'nv-melding' }, 'Het verslag kon niet geladen worden. Dagen zonder eigen kopie op deze telefoon kun je pas bewerken na herladen met verbinding.') : null,
          heeftTekst ? h('p', null, h('button', { type: 'button', className: 'nv-knop', onClick: download }, 'Download verslag')) : null),
        p.dagen.slice().reverse().map(function (d) {
          var van = O.verslagVan(vs.rijen, d, ik, leden);
          var eigen = van.eigen && van.eigen.tekst && van.eigen.tekst.trim() ? van.eigen.tekst : '';
          var onverzonden = !!van.eigen && van.eigen === vs.lokaal[d] && !vs.lokaal[d].verzonden;
          // Vandaag schrijf je bij Vandaag (één invoerveld per dag); hier alleen eerdere dagen bewerken.
          var isVandaag = p.vandaag === d;
          var bewerk = p.beheerder && open === d && !isVandaag;
          if (!p.beheerder && !van.anderen.length && !eigen) return null;
          return h('article', { key: d, className: 'nv-verslag__dag' },
            h('h3', { className: 'nv-doengroep__plek' }, O.dagLabel(d) + (p.plekken[d] ? ' · ' + kortNaam(p.plekken[d]) : '')),
            bewerk ? h(VerslagDag, { vs: vs, gezin: p.gezin, reisId: p.reis.id, datum: d, plek: p.plekken[d], schrijven: true }) : h(React.Fragment, null,
              eigen ? h('div', { className: 'nv-verslag__ander' }, h('p', { className: 'nv-label' }, onverzonden ? 'Jij · nog niet verstuurd' : 'Jij'), h('p', { className: 'nv-verslag__tekst' }, eigen)) : null,
              van.anderen.map(function (a, i) { return h('div', { key: i, className: 'nv-verslag__ander' }, h('p', { className: 'nv-label' }, a.naam), h('p', { className: 'nv-verslag__tekst' }, a.tekst)); }),
              p.beheerder ? h('button', { type: 'button', className: 'nv-meer', onClick: function () { if (isVandaag) naar('vandaag'); else setOpen(d); } },
                isVandaag ? 'Schrijf bij Vandaag' : eigen ? 'Bewerk' : 'Schrijf') : null));
        })));
  }

  // ═════════════ reispagina ═════════════
  // Opening van een reis: de foto met titel, periode en één regel (O.startRegel) en een golfrand; daaronder op papier
  // de kop met "Stel je voor", de feiten en "Waar de reis zich voor leent" (nieuwe look 2026-12-22, in plaats van het
  // halfdoorzichtige kader op de foto).
  // Niet meer getoond (blijft in de database): reizen.highlights, quote_tekst/quote_sub/quote_foto_id.
  function Opening(p) {
    var r = p.reis, f = p.foto(r.hero_foto_id), kop = (r.secties && r.secties.plekken) || {};
    // De periode staat al in de regel onder de titel; een losse tekst (bijv. "~3 weken") alleen zonder datums.
    // Alleen weglaten als de regel echt de hele periode toont (begin én eind een geldige datum, bijv. niet 2031-02-30).
    var echt = function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(d || '') && O.plusDagen(d, 0) === d; };
    var metData = echt(r.start_datum) && echt(r.eind_datum);
    var feiten = O.reisFeiten(r, p.route || []).filter(function (x) { return !(metData && x[0] === 'calendar'); })
      .map(function (x) { return [FEITLABEL[x[0]] || 'Ook', x[1]]; });
    var ideeen = (p.activiteiten || []).length;
    if (ideeen) feiten.push(['Ideeën', ideeen + (ideeen === 1 ? ' idee' : ' ideeën') + ' om uit te kiezen']);
    if (O.tekstOf(r.status_label)) feiten.push(['Stand', O.tekstOf(r.status_label)]);
    var profiel = O.reisProfiel(p.stops, p.route);
    var feitEl = feiten.length ? h('dl', { className: 'nv-feitenblok' }, feiten.map(function (x, i) {
      return h('div', { key: i }, h('dt', null, x[0]), h('dd', null, x[1]));
    })) : null;
    var scoreEl = profiel ? h('div', { className: 'nv-reisscore' },
      h('span', { className: 'nv-label' }, 'Waar de reis zich voor leent'),
      h(ScoreBlok, { soort: 'vol', scores: reisScores(profiel), tempo: O.tempo(p.route, r.nachten) }),
      h('p', { className: 'nv-reisscore__noot' }, 'Op basis van de plekken, naar het aantal nachten. Doorreisplekken tellen niet mee.')) : null;
    var titel = O.tekstOf(kop.title).trim(), lede = O.tekstOf(r.lede).trim();
    return h(React.Fragment, null,
      h('header', { className: 'nv-hero' + (f.image ? '' : ' nv-hero--zonder'), id: 'reis' },
        f.image ? h('img', { className: 'nv-hero__foto', src: f.image, alt: '' }) : null,
        h('div', { className: 'nv-hero__in' },
          h('p', { className: 'nv-label' }, r.kicker || 'Reisgids'),
          // De periode tussen kicker en titel (besluit gebruiker 2026-12-08); de rest van de regel eronder.
          O.reisPeriode(r) ? h('p', { className: 'nv-hero__tel nv-hero__periode' }, O.reisPeriode(r)) : null,
          h('h1', { className: 'nv-hero__titel' }, r.titel),
          h('p', { className: 'nv-hero__regel' }, O.startRegel(r, p.stops, !!O.reisPeriode(r)))),
        f.credit ? h(G.PhotoCredit, { by: f.credit }) : null,
        h(Golf)),
      titel || lede || feitEl || scoreEl ? h('section', { className: 'nv-wrap nv-intro', 'aria-label': titel || 'Over deze reis' },
        h(Ornament),
        titel ? h('h2', { className: 'nv-intro__titel' }, titel) : null,
        lede ? h('p', { className: 'nv-intro__lede' }, lede) : null,
        feitEl || scoreEl ? h('div', { className: 'nv-intro__twee' + (feitEl && scoreEl ? '' : ' nv-intro__twee--een') }, feitEl, scoreEl) : null) : null);
  }

  // Menu onderin (nieuwe look 2026-12-22, in plaats van de plakbalk met hamburger): hoofdknoppen Nu, Reis, Plekken en
  // Boekingen, daarboven de onderdelen van de gekozen groep. Elk onderdeel is een eigen scherm, dus nooit verder dan
  // twee tikken en nooit zijwaarts schuiven. Groepen zonder zichtbaar onderdeel vallen weg.
  var MENU = [['nu', 'Nu', 'sun', ['vandaag', 'verslag']], ['reis', 'Reis', 'reis', ['overzicht', 'dagvoordag']],
    ['plekken', 'Plekken', 'pin', ['programma', 'doen']], ['boekingen', 'Boekingen', 'bed', ['slapen', 'kosten', 'nood']]];
  function menuVan(secties) {
    return MENU.map(function (g) {
      var delen = g[3].map(function (id) { return secties.filter(function (s) { return s[0] === id; })[0]; }).filter(Boolean);
      // Alleen het verslag (na de reis): dan heet de knop ook zo.
      var los = g[0] === 'nu' && delen.length && delen[0][0] === 'verslag';
      return { id: g[0], naam: los ? 'Verslag' : g[1], icoon: los ? 'village' : g[2], delen: delen };
    }).filter(function (g) { return g.delen.length; });
  }
  function Menu(p) {
    var groepen = menuVan(p.secties), laatst = React.useRef({});
    var groep = groepen.filter(function (g) { return g.delen.some(function (s) { return s[0] === p.actief; }); })[0] || groepen[0];
    laatst.current[groep.id] = p.actief;
    // Hoofdknop: terug naar het onderdeel dat je daar het laatst open had.
    function groepNaar(g) {
      var id = laatst.current[g.id];
      p.kies(g.delen.some(function (s) { return s[0] === id; }) ? id : g.delen[0][0]);
    }
    return h('nav', { className: 'nv-menu', 'aria-label': 'Onderdelen van deze reis' },
      h(Golf, { className: 'nv-golf--menu' }),
      h('div', { className: 'nv-menu__in' },
        h('div', { className: 'nv-menu__sub' },
          h('a', { href: './', className: 'nv-menu__terug', 'aria-label': 'Terug naar alle reizen' }, '←'),
          groep.delen.map(function (s) {
            return h('button', { key: s[0], type: 'button', className: 'nv-menu__deel', 'aria-current': s[0] === p.actief ? 'page' : undefined,
              onClick: function () { p.kies(s[0]); } }, s[1]);
          })),
        h('div', { className: 'nv-menu__hoofd' }, groepen.map(function (g) {
          return h('button', { key: g.id, type: 'button', className: 'nv-menu__groep', 'aria-current': g === groep ? 'true' : undefined, onClick: function () { groepNaar(g); } },
            h(G.Icon, { name: g.icoon, size: 21 }), g.naam);
        }))));
  }

  var FEITLABEL = { calendar: 'Wanneer', car: 'Route', plane: 'Reis', train: 'Reis', boat: 'Reis', bus: 'Reis', sun: 'Weer' };


  // Overzicht = de reis in hoofdstukken (de reisscore staat sinds 2026-11-26 in de opening, de
  // tijdlijn in Route).
  function Overzicht(p) {
    return h('section', { className: 'nv-blok', id: 'overzicht' },
      h('div', { className: 'nv-wrap' }, p.stops.length ? h(Hoofdstukken, p) : h(Leeg, { herinnering: p.herinnering, tekst: 'Nog geen plekken.' })));
  }

  // Route: de plekken als één lijst die ook de keuze is (besluit gebruiker 2026-11-26, variant "dienstregeling";
  // vervangt de zijwaartse tijdlijn en de tabrij). Per plek nummer, aankomstdatum, naam, nachten en de rit ernaartoe;
  // vertrek en thuiskomst als rustige regel erboven en eronder. Een rit zonder gekozen vervoer: "keuze nodig".
  function PlekKeuze(p) {
    var r = (p.route || []).slice().sort(function (a, b) { return (a.volgorde || 0) - (b.volgorde || 0); });
    var eerste = r[0], laatste = r[r.length - 1];
    var vertrek = eerste && !eerste.stop_id ? eerste : null, thuis = r.length > 1 && laatste && !laatste.stop_id ? laatste : null;
    var dag = function (iso) { return /^\d{4}-\d{2}-\d{2}$/.test(iso || '') ? O.dagLabel(iso) : '?'; };
    var tijd = function (l) { return l && l.leg_minuten != null ? O.reistijd(l.leg_minuten, l.leg_benadering) : null; };
    function rit(l) {
      if (!l) return null;
      var opties = O.vervoerOpties(l);
      if (opties.length) return h('span', { className: 'nv-plekkeus__rit nv-plekkeus__rit--keuze' },
        opties.map(function (o, k) { return h(G.Icon, { key: k, name: o.vervoer, size: 13 }); }), 'keuze nodig');
      var t = tijd(l);
      return t ? h('span', { className: 'nv-plekkeus__rit' }, h(G.Icon, { name: l.leg_vervoer || 'reis', size: 13 }), t) : null;
    }
    return h('div', { className: 'nv-plekkeuze', id: 'plekkeuze' },
      vertrek ? h('p', { className: 'nv-routerand' }, h(G.Icon, { name: 'pin', size: 16 }),
        h('span', null, h('strong', null, 'Vertrek'), ' ' + dag(p.reis.start_datum) + ' vanaf ' + kortNaam(vertrek.naam))) : null,
      h('ol', { role: 'tablist', 'aria-label': 'Plekken', 'aria-orientation': 'vertical', onKeyDown: p.toets, style: { '--rijen': Math.ceil(p.stops.length / 2) } }, p.stops.map(function (x, i) {
        var aan = x.id === p.gekozen;
        var k = r.findIndex(function (y) { return y.stop_id === x.id; }), leg = k > 0 ? r[k] : null;
        var aankomst = aankomstVan(p.route, p.dagen, x.id);
        return h('li', { key: x.id, role: 'presentation' },
          h('button', { id: 'tab-' + x.id, type: 'button', role: 'tab', className: 'nv-plekkeus' + (leg && O.vervoerOpties(leg).length ? ' nv-plekkeus--keuze' : ''), 'aria-selected': aan, 'aria-controls': 'plek-paneel',
            tabIndex: aan ? 0 : -1, onClick: function () { p.kies(x.id); } },
            h('span', { className: 'nv-plekkeus__nr', 'aria-hidden': 'true' }, i + 1),
            h('span', { className: 'nv-plekkeus__datum' }, aankomst ? O.kortDatum(aankomst) : '?'),
            h('span', { className: 'nv-plekkeus__naam' }, kortNaam(x.naam), h('small', null, nachtenPlek(p.route, x))),
            rit(leg),
            h('span', { className: 'nv-plekkeus__pijl', 'aria-hidden': 'true' }, '›')));
      })),
      thuis ? h('p', { className: 'nv-routerand' }, h(G.Icon, { name: 'village', size: 16 }),
        h('span', null, h('strong', null, 'Thuis'), ' ' + dag(p.reis.eind_datum) + (tijd(thuis) ? ' · ' + tijd(thuis) : '') +
          (r.length > 1 ? ' vanaf ' + kortNaam(r[r.length - 2].naam) : ''))) : null);
  }

  // De reis in hoofdstukken (besluit gebruiker 2026-11-24, in plaats van de sfeertegels): per plek de rit ernaartoe
  // als label op de weg, een polaroid, nummer, naam, periode, de korte zin als citaat, de sterren/hartjes van
  // de ideeën (zoals op de oude tegel) en de sprong naar Route (en later naar het dagverhaal).
  function Hoofdstukken(p) {
    var g = p.hart.g, na = p.herinnering || O.naReis(p.reis, p.vandaag);
    var route = (p.route || []).slice().sort(function (a, b) { return (a.volgorde || 0) - (b.volgorde || 0); });
    // De rit naar huis (laatste routepunt zonder plek) sluit de weg af.
    var eind = route.length > 1 && !route[route.length - 1].stop_id ? route[route.length - 1] : null;
    var thuis = eind && O.ritTekst(kortNaam(route[route.length - 2].naam), kortNaam(eind.naam), eind, na);
    var wegRef = useWeg();
    // Teken + aantal; voor schermlezers een gewone zin (een naam op een kale span wordt niet altijd voorgelezen).
    function teller(n, groep, een, meer, wie) {
      return n ? h('span', null, h('span', { 'aria-hidden': true }, O.hartVorm(groep) + ' ' + n),
        h('span', { className: 'nv-onzichtbaar' }, ', ' + n + ' ' + (n === 1 ? een : meer) + ' van ' + wie)) : null;
    }
    return h('div', { className: 'nv-hoofdstukken' },
      h('div', { className: 'nv-hoofdstukken__kop' }, h(Ornament),
        h('h2', null, 'De reis in ' + p.stops.length + (p.stops.length === 1 ? ' hoofdstuk' : ' hoofdstukken'))),
      h('ol', { className: 'nv-reisboek', ref: wegRef }, p.stops.map(function (s, i) {
        var f = p.foto(s.foto_id);
        // De rit naar het eerste bezoek aan deze plek (O.ritTekst, ook zonder datum). Na de reis is er niets meer te meten.
        var k = route.findIndex(function (x) { return x.stop_id === s.id; }), leg = k > 0 ? route[k] : null;
        var ritTekst = leg && O.ritTekst(kortNaam(route[k - 1].naam), kortNaam(s.naam), leg, na);
        var bezoeken = route.filter(function (x) { return x.stop_id === s.id; }).length;
        var wanneer = bezoeken > 1 ? bezoeken + ' bezoeken · ' + nachtenPlek(p.route, s) : wanneerTekst(dagenVan(p.dagen, s.id)[0], s);
        var tel = g.werkt ? O.telVormen(p.hart.hartjes, p.activiteiten.filter(function (a) { return a.stop_id === s.id; }).map(function (a) { return a.id; }), g.leden) : null;
        var zin = O.hoofdstukZin(s);
        var heeft = !!(p.perPlek && p.perPlek[s.id] && p.perPlek[s.id].tonen.length);
        return h('li', { key: s.id, className: 'nv-hst' + (i % 2 ? ' nv-hst--om' : '') },
          h(Weg, { icoon: (leg && leg.leg_vervoer) || 'reis' }),
          ritTekst ? h('p', { className: 'nv-hst__rit' }, h('span', { className: 'nv-hst__ritlabel' }, h(G.Icon, { name: leg.leg_vervoer || 'reis', size: 18 }), h('span', null, ritTekst))) : h('div', { className: 'nv-hst__tussen' }),
          h('div', { className: 'nv-hst__rij' },
            h('figure', { className: 'nv-hst__foto' },
              h('div', { className: 'nv-hst__beeld' }, // De foto is ook aan te klikken; met het toetsenbord kan het met de knop ernaast.
                f.image && h('img', { src: f.image, alt: '', loading: 'lazy', onClick: function () { p.kiesPlek(s.id); } }), f.credit && h(G.PhotoCredit, { by: f.credit })),
              h('figcaption', { 'aria-hidden': 'true' }, kortNaam(s.naam))),
            h('div', { className: 'nv-hst__tekst' },
              h('p', { className: 'nv-hst__nr', 'aria-hidden': 'true' }, (i + 1 < 10 ? '0' : '') + (i + 1)),
              h('h3', { className: 'nv-hst__naam' }, h('span', { className: 'nv-onzichtbaar' }, 'Hoofdstuk ' + (i + 1) + ': '), kortNaam(s.naam)),
              h('p', { className: 'nv-hst__data' }, wanneer),
              zin ? h('p', { className: 'nv-hst__citaat' }, zin) : null,
              tel && (tel.tiener || tel.volwassene) ? h('p', { className: 'nv-hst__hart' },
                teller(tel.tiener, 'tiener', 'ster', 'sterren', 'tieners'),
                teller(tel.volwassene, 'volwassene', 'hartje', 'hartjes', 'ouders')) : null,
              h('p', { className: 'nv-hst__links' },
                heeft && p.naarVerhaal ? h('button', { type: 'button', className: 'nv-hst__knop nv-hst__knop--hoofd', onClick: function () { p.naarVerhaal(s.id); } }, 'Lees het dagverhaal', h('span', { className: 'nv-onzichtbaar' }, ' van ' + kortNaam(s.naam)), PIJL) : null,
                h('button', { type: 'button', className: 'nv-hst__knop nv-hst__knop--rand', onClick: function () { p.kiesPlek(s.id); } },
                  'Bekijk de plek', h('span', { className: 'nv-onzichtbaar' }, ': ' + kortNaam(s.naam)), PIJL)))));
      }), thuis ? h('li', { key: 'thuis', className: 'nv-hst nv-hst--thuis' },
        h('p', { className: 'nv-hst__rit' }, h('span', { className: 'nv-hst__ritlabel' }, h(G.Icon, { name: eind.leg_vervoer || 'reis', size: 18 }), h('span', null, thuis)))) : null));
  }
  // De weg langs de hoofdstukken (nieuwe look 2026-12-22, decoratie): per hoofdstuk een bocht die boven en onder in het
  // midden begint, zodat de stukken vanzelf aansluiten, ook als een tekst langer is. Een wagentje (of vliegtuig, trein …,
  // het vervoer van die rit) rijdt mee met het scrollen; useWeg zet alleen de plek ervan, zonder opnieuw te tekenen.
  var WEG = 'M50 0C50 5 96 4 96 14C96 32 92 44 96 58C100 74 94 80 94 88C94 97 50 94 50 100';
  function Weg(p) {
    var pad = { d: WEG, fill: 'none', vectorEffect: 'non-scaling-stroke' };
    return h('div', { className: 'nv-weg', 'aria-hidden': 'true' },
      h('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none' }, h('path', A(pad, { className: 'nv-weg__streep' }))),
      h('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', className: 'nv-weg__gereden' }, h('path', pad)),
      h('span', { className: 'nv-weg__auto' }, h(G.Icon, { name: p.icoon, size: 22 })));
  }
  function useWeg() {
    var ref = React.useRef(null);
    React.useEffect(function () {
      var klok = 0;
      function teken() {
        klok = 0;
        var lijst = ref.current;
        if (!lijst || !lijst.offsetParent) return; // onderdeel is nu dicht
        var lijn = window.innerHeight * .55;
        [].forEach.call(lijst.querySelectorAll('.nv-weg'), function (weg) {
          var b = weg.getBoundingClientRect(), deel = b.height ? (lijn - b.top) / b.height : 0, hier = deel > 0 && deel < 1;
          weg.classList.toggle('is-hier', hier);
          weg.style.setProperty('--gereden', Math.max(0, Math.min(1, deel)) * 100 + '%');
          if (!hier) return;
          // De weg loopt alleen omlaag: halveren tot het punt op deze hoogte.
          var pad = weg.querySelector('path'), van = 0, tot = pad.getTotalLength(), punt = null;
          for (var i = 0; i < 12; i++) { var m = (van + tot) / 2; punt = pad.getPointAtLength(m); if (punt.y < deel * 100) van = m; else tot = m; }
          weg.style.setProperty('--auto-x', punt.x + '%');
        });
      }
      function vraag() { if (!klok) klok = requestAnimationFrame(teken); }
      window.addEventListener('scroll', vraag, { passive: true });
      window.addEventListener('resize', vraag);
      teken();
      return function () { window.removeEventListener('scroll', vraag); window.removeEventListener('resize', vraag); if (klok) cancelAnimationFrame(klok); };
    }, []);
    return ref;
  }
  // ═════════════ Dag voor dag (dagverhaal fase 5) ═════════════
  // Per plek (zelfde plek-tabs als Route) de dagverhalen uit reis.dagverhalen; een plek zonder verhalen toont de
  // dagregel(s) uit reis.dagen (niets verdwijnt). Datum en dagnummer worden afgeleid (O.verhaalDatum/O.verhaalKop),
  // een rijdag krijgt zijn regel uit de route (O.ritRegel). Verhalen met status concept ziet alleen een ouder.
  // Bewuste grens: een plek met twee bezoeken telt de dagen vanaf het eerste bezoek (nog geen reis met verhalen
  // heeft zo'n plek; pas aanpakken als dat nodig is).
  // Per plek welke verhalen getoond worden (O.verhalenVanPlek). De laatste plek (in de route, niet in de lijst
  // plekken) mag ook de dag naar huis.
  function verhalenPerPlek(stops, route, verhalen) {
    var r = route.slice().sort(function (a, b) { return (a.volgorde || 0) - (b.volgorde || 0); }).filter(function (x) { return x.stop_id; });
    var laatste = r.length ? r[r.length - 1].stop_id : stops.length ? stops[stops.length - 1].id : null, uit = {};
    stops.forEach(function (s) { uit[s.id] = O.verhalenVanPlek(verhalen, s.id, s.nachten, s.id === laatste); });
    return uit;
  }
  // Wisselknop tussen Dag voor dag en Route voor dezelfde plek (besluit gebruiker 2026-12-08), in beide plakbalken.
  function Wissel(p) {
    var knop = function (soort, tekst, doe) {
      var aan = p.actief === soort;
      return h('button', { type: 'button', className: 'nv-wissel__knop', 'aria-pressed': aan,
        'aria-label': aan ? tekst + ' (hier ben je)' : tekst + ' van ' + p.plek, onClick: aan ? undefined : doe }, tekst);
    };
    return h('div', { className: 'nv-wissel', role: 'group', 'aria-label': 'Wissel tussen dagen en route' },
      knop('dagen', 'Dagen', p.naarDagen), knop('route', 'Route', p.naarRoute));
  }
  function aankomstVan(route, dagen, stopId) {
    var leg = route.filter(function (x) { return x.stop_id === stopId; }).sort(function (a, b) { return (a.volgorde || 0) - (b.volgorde || 0); })[0];
    return (leg && O.plusDagen(leg.leg_datum, leg.leg_aankomst_dagen || 0)) || ((dagenVan(dagen, stopId)[0] || {}).datum_van) || null;
  }
  function DagVoorDag(p) {
    var i = Math.max(0, p.stops.findIndex(function (s) { return s.id === p.plekId; })), s = p.stops[i];
    var tabsRef = React.useRef(null), sid = s && s.id;
    // Actieve tab in beeld (de tabrij kan zijwaarts schuiven).
    React.useEffect(function () {
      var rij = tabsRef.current, knop = rij && rij.querySelector('[aria-selected="true"]');
      if (!knop) return;
      var l = knop.getBoundingClientRect().left - rij.getBoundingClientRect().left + rij.scrollLeft, r = l + knop.offsetWidth;
      var b = rij.getBoundingClientRect(), zichtbaar = b.bottom > 0 && b.top < window.innerHeight;
      if (l < rij.scrollLeft || r > rij.scrollLeft + rij.clientWidth) rij.scrollTo({ left: l - 16, behavior: zichtbaar ? 'smooth' : 'auto' });
    }, [sid, p.open]); // ook bij het openen van dit scherm: dicht heeft de rij geen breedte
    var kop = h('div', { className: 'nv-kopblok' }, h('span', { className: 'nv-label' }, 'Dag voor dag'), h('h2', { className: 'nv-kop' }, 'Hoe de ', h('em', null, 'dagen'), ' eruitzien'));
    if (!s) return null;
    function kies(id, focus) {
      p.kiesVerhaal(id, false);
      if (focus) setTimeout(function () { var k = document.getElementById('vtab-' + id); if (k) k.focus(); }, 0);
    }
    function toets(e) {
      var n = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!n) return;
      e.preventDefault();
      kies(p.stops[(i + n + p.stops.length) % p.stops.length].id, true);
    }
    var f = p.foto(s.foto_id), d0 = dagenVan(p.dagen, s.id);
    var bezoeken = p.route.filter(function (x) { return x.stop_id === s.id; }).length;
    var aankomst = aankomstVan(p.route, p.dagen, s.id);
    var vp = p.perPlek[s.id] || { tonen: [], buiten: 0 };
    var uit = 0, volgende = p.stops[i + 1];
    // Plekintro boven de dagen = de dagregel(s) uit reis.dagen (docs/schermen.md → Dagverhaal; stops.lede staat al in Route).
    var terugval = d0.map(function (d) { return O.tekstOf(d.beleving).trim(); }).filter(Boolean);
    return h('section', { className: 'nv-blok', id: 'dagvoordag' },
      h('div', { className: 'nv-wrap' }, kop),
      // Eerst de banner van de gekozen plek, dan pas de plek-tabs (besluit gebruiker 2026-11-26: vindbaarder).
      h('header', { className: 'nv-plekhero' + (f.image ? '' : ' nv-plekhero--leeg'), id: 'verhaal-start' },
        f.image && h('img', { src: f.image, alt: '' }),
        h('div', { className: 'nv-plekhero__tekst' },
          h('p', { className: 'nv-plekhero__eyebrow' }, 'Hoofdstuk ' + (i + 1)),
          h('h3', null, kortNaam(s.naam)),
          h('p', { className: 'nv-plekhero__sub' }, bezoeken > 1 ? bezoeken + ' bezoeken · ' + nachtenPlek(p.route, s) : wanneerTekst(d0[0], s))),
        f.credit && h(G.PhotoCredit, { by: f.credit })),
      // Eigen plakstrook over de volle breedte (een plakkend element blijft alleen binnen zijn eigen ouder plakken).
      h('div', { className: 'nv-plekplak' }, h('div', { className: 'nv-wrap nv-plekplak__rij' },
        h('div', { className: 'nv-tabs', role: 'tablist', 'aria-label': 'Plekken', ref: tabsRef, onKeyDown: toets },
          p.stops.map(function (x) {
            var aan = x.id === s.id;
            return h('button', { key: x.id, id: 'vtab-' + x.id, type: 'button', role: 'tab', className: 'nv-tab',
              'aria-selected': aan, 'aria-controls': 'verhaal-paneel', tabIndex: aan ? 0 : -1, onClick: function () { kies(x.id); } }, kortNaam(x.naam));
          })),
        h(Wissel, { actief: 'dagen', plek: kortNaam(s.naam), naarRoute: function () { p.kiesPlek(s.id); } }))),
      h('div', { id: 'verhaal-paneel', role: 'tabpanel', 'aria-labelledby': 'vtab-' + s.id },
        h('div', { className: 'nv-wrap' },
          p.beheerder && vp.buiten ? h('p', { className: 'nv-melding' }, vp.buiten + (vp.buiten === 1 ? ' dagverhaal valt' : ' dagverhalen vallen') + ' buiten de nachten van ' + kortNaam(s.naam) + ' en ' + (vp.buiten === 1 ? 'wordt' : 'worden') + ' niet getoond.') : null,
          vp.tonen.length ? [
            terugval.length ? h('div', { key: 'i' }, terugval.map(function (t, k) { return h('p', { key: k, className: 'nv-plekintro' }, t); })) : null,
            h('div', { key: 'd', className: 'nv-dagen' }, vp.tonen.map(function (v) {
              var om = v.uitgelicht === true && (uit++ % 2 === 1);
              return h(Dag, { key: v.id, v: v, s: s, om: om, datum: O.verhaalDatum(aankomst, v.dag_in_plek), p: p });
            }))
          ] : terugval.length ? terugval.map(function (t, k) { return h('p', { key: k, className: 'nv-plekintro' }, t); })
            : h('p', { className: 'nv-plekintro nv-muted' }, 'Voor ' + kortNaam(s.naam) + ' is nog geen dagverhaal.'),
          volgende ? h('button', { type: 'button', className: 'nv-volgend', onClick: function () { p.kiesVerhaal(volgende.id, true); } },
            p.foto(volgende.foto_id).image ? h('img', { src: p.foto(volgende.foto_id).image, alt: '' }) : h('span', { className: 'nv-volgend__leeg', 'aria-hidden': 'true' }),
            h('span', { className: 'nv-volgend__tekst' },
              h('span', { className: 'nv-volgend__eyebrow' }, 'Volgend hoofdstuk'),
              h('span', { className: 'nv-volgend__naam' }, kortNaam(volgende.naam)),
              h('span', { className: 'nv-volgend__data' }, wanneerTekst(dagenVan(p.dagen, volgende.id)[0], volgende))),
            h(G.Icon, { name: 'arrow', size: 22, className: 'nv-volgend__pijl' })) : null)));
  }
  // Dagplan (kaart.js) van een dagverhaal; op de aankomstdag begint het met de rit ernaartoe.
  function DagplanVan(q) {
    var p = q.p, r = p.route.slice().sort(function (a, b) { return (a.volgorde || 0) - (b.volgorde || 0); });
    var i = r.findIndex(function (x) { return x.stop_id === q.s.id; }), leg = r[i];
    return h(K.Dagplan, { kaart: p.kaart, plan: q.plan, stop: q.s, open: q.open, wijzig: p.wijzigPlan,
      aankomst: Number(q.v.dag_in_plek) === 1 && i > 0 ? { minuten: Number(leg.leg_minuten) || 0, van: kortNaam(r[i - 1].naam), vertrek: leg.leg_vertrek } : null });
  }
  function Dag(q) {
    var v = q.v, p = q.p, s = q.s, datum = q.datum;
    var id = 'dag-' + v.id, uitgelicht = v.uitgelicht === true;
    var titel = O.tekstOf(v.titel).trim() || 'Dag ' + (Number(v.dag_in_plek) || '?');
    var verhaal = O.tekstOf(v.verhaal).trim();
    var tips = (Array.isArray(v.tips) ? v.tips : []).map(function (t) { return O.tekstOf(t).trim(); }).filter(Boolean).slice(0, 2);
    // Rijdag: de regel uit de route (na de reis zonder "rit nog meten"); anders de eigen logistiek van de dag.
    var rit = datum && O.ritRegel(p.route, s.id, datum, p.na);
    var log = rit ? { icoon: rit.vervoer || 'reis', tekst: rit.tekst, wat: 'Rit: ' }
      : O.tekstOf(v.logistiek).trim() ? { icoon: 'clock', tekst: O.tekstOf(v.logistiek).trim(), wat: 'Praktisch: ' } : null;
    // Ideeën bij deze dag: gekoppeld aan dit verhaal (tenzij een vaste datum elders ligt), of met een vaste datum op deze dag.
    var acts = p.activiteiten.filter(function (a) {
      if (a.stop_id !== s.id) return false;
      var w = O.activiteitBijDag(a, datum);
      return (a.dagverhaal_id === v.id && w.bijVerhaal) || (!!datum && a.datum === datum);
    });
    var elders = p.beheerder ? p.activiteiten.filter(function (a) { return a.dagverhaal_id === v.id && O.activiteitBijDag(a, datum).afwijking; }) : [];
    var f = p.foto(v.foto_id), kant = O.kantelKant(v.dag_in_plek);
    var kopEl = [
      h('p', { key: 'e', className: 'nv-dag__eyebrow' }, O.verhaalKop(p.reis.start_datum, datum) || 'Dag ' + (Number(v.dag_in_plek) || '?') + ' in ' + kortNaam(s.naam),
        p.beheerder && v.status !== 'akkoord' ? h('span', { className: 'nv-dag__concept' }, 'Concept') : null),
      h('h4', { key: 'k', className: 'nv-dag__kop', id: id }, titel)];
    var logEl = log ? h('p', { className: 'nv-dag__log' }, h(G.Icon, { name: log.icoon, size: 16 }),
      h('span', null, h('span', { className: 'nv-onzichtbaar' }, log.wat), log.tekst)) : null;
    var tipsEl = tips.length ? h(G.TipNote, { items: tips }) : null;
    var doen = acts.length || elders.length ? h('div', { className: 'nv-dag__doen' },
      acts.map(function (a) { return h(ActiviteitRij, { key: a.id, x: a, hart: p.hart }); }),
      elders.map(function (a) { return h('p', { key: 'm' + a.id, className: 'nv-melding' }, '‘' + O.tekstOf(a.naam) + '’ hoort bij dit verhaal, maar heeft een vaste datum (' + O.dagLabel(a.datum) + ') die gaat voor.'); })) : null;
    var plan = K.planVan(p.kaart, v.id), open = p.planOpen === v.id;
    var planEl = plan ? h('div', { className: 'nv-dag__plan' },
      h('button', { type: 'button', className: 'nv-knop nv-dag__planknop', 'aria-expanded': open, onClick: function () { p.setPlanOpen(open ? null : v.id); } },
        h(G.Icon, { name: 'pin', size: 18 }), open ? 'Sluit het dagplan' : 'Dagplan, kaart en fototips', h('span', { className: 'nv-onzichtbaar' }, ' van ' + titel)),
      open && p.wijzigPlan ? h(WijzigStand, { wz: p.wz }) : null,
      open ? h(DagplanVan, { p: p, v: v, s: s, datum: datum, plan: plan, open: p.open }) : null) : null;
    if (!uitgelicht) return h('article', { className: 'nv-dag nv-dag--compact', 'aria-labelledby': id },
      kopEl, logEl, verhaal ? h('p', { className: 'nv-dag__zin' }, verhaal) : null, tipsEl, planEl, doen);
    return h('article', { className: 'nv-dag nv-dag--uit' + (q.om ? ' nv-dag--om' : ''), 'aria-labelledby': id },
      h(Ornament), kopEl, logEl,
      f.image ? h('figure', { className: 'nv-polaroid' + (kant ? ' nv-polaroid--' + kant : '') },
        h('div', { className: 'nv-polaroid__foto' }, h('img', { src: f.image, alt: '' }), f.credit && h(G.PhotoCredit, { by: f.credit })),
        h('figcaption', { 'aria-hidden': 'true' }, titel))
        // Geen foto: een ouder ziet het gestreepte vlak als werkpunt; de rest van het gezin ziet gewoon geen foto.
        : p.beheerder ? h('figure', { className: 'nv-polaroid nv-polaroid--leeg' + (kant ? ' nv-polaroid--' + kant : ''), 'aria-hidden': 'true' },
          h('div', { className: 'nv-polaroid__foto' }, 'Foto van deze dag: nog toevoegen'), h('figcaption', null, '')) : null,
      verhaal ? h('p', { className: 'nv-dag__verhaal' }, verhaal) : null, tipsEl, planEl, doen);
  }

  // Pijl achter een knoptekst: niet voorlezen.
  var PIJL = h('span', { 'aria-hidden': true }, ' →');
  // Zes ruitjes als scheiding (decoratie).
  function Ornament() {
    return h('p', { className: 'nv-ornament', 'aria-hidden': 'true' }, [0, 1, 2, 3, 4, 5].map(function (i) { return h('span', { key: i }); }));
  }

  var TE_DOEN_EERST = 4;
  function Programma(p) {
    var i = Math.max(0, p.stops.findIndex(function (s) { return s.id === p.plekId; }));
    var s = p.stops[i];
    var sid = s && s.id;
    // Te doen: eerst de 4 bovenste, "toon nog …" voor de rest; bij een andere plek weer ingeklapt.
    var ta = React.useState(false), toonAlles = ta[0], setToonAlles = ta[1];
    React.useEffect(function () { setToonAlles(false); }, [sid]);
    var kopblok = h('div', { className: 'nv-kopblok' },
      h('span', { className: 'nv-label' }, 'Route'),
      h('h2', { className: 'nv-kop' }, 'Plek voor ', h('em', null, 'plek')));
    if (!s) return h('section', { className: 'nv-blok', id: 'programma' },
      h('div', { className: 'nv-wrap' }, kopblok, h(Leeg, { herinnering: p.herinnering, tekst: 'Nog geen plekken.' })));

    var f = p.foto(s.foto_id);
    var dagen = dagenVan(p.dagen, s.id), d = dagen[0];
    var opties = p.verblijven.filter(function (x) { return x.stop_id === s.id && x.status !== 'open'; });
    // Kiezen in de plekkenlijst of met ‹ › in de plakbalk: naar het begin van die plek. Met de pijltoetsen in de
    // lijst (toetsenbord) alleen wisselen en de focus meenemen, niet wegscrollen.
    function kies(id, focus) {
      p.kiesPlek(id, true);
      if (focus) setTimeout(function () { var k = document.getElementById('tab-' + id); if (k) k.focus(); }, 0);
      else setTimeout(function () { naar('plek-paneel'); }, 0);
    }
    function toets(e) {
      var n = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!n) return;
      e.preventDefault();
      kies(p.stops[(i + n + p.stops.length) % p.stops.length].id, true);
    }
    var vorige = p.stops[i - 1], volgende = p.stops[i + 1];
    var etappes = etappesVan(p.route, s.id);
    // Twee keer in de route (bijv. heen en terug via dezelfde stad): per bezoek datum, nachten en beleving.
    var bezoeken = p.route.filter(function (x) { return x.stop_id === s.id; }), meer = bezoeken.length > 1;
    // Tips: dagen.tips hoort bij één bezoek (besluit gebruiker 2026-10-01), dus bij meer
    // bezoeken in het blok van dat bezoek; het tipskader houdt dan stops.tips plus de tips
    // van een dag die aan geen bezoek hangt (niets stil weglaten).
    var bezoekDagen = bezoeken.map(function (v, k) { return dagVanBezoek(p.dagen, v, k); });
    var tips = tipsVan(s, meer ? dagen.filter(function (x) { return bezoekDagen.indexOf(x) < 0; }) : dagen);
    // Geboekte dingen eerst, dan de ideeën met de meeste sterren en hartjes (wat het gezin wil staat bovenaan).
    // Op de stand bij het laden, niet de live stand: anders springt een idee weg onder je vinger als je tikt.
    var hier = O.sorteerTeDoen(p.activiteiten.filter(function (a) { return a.stop_id === s.id; }), p.hart.g.hartjes || [], p.hart.smaak);
    // Tijden staan onder hun rit; alleen wat aan geen getoonde rit hangt blijft een losse notitie.
    var notities = dagen.filter(function (x) {
      return !etappes.some(function (e) { return e.naar.id === x.route_punt_id; });
    }).map(function (x) { return x.logistiek; }).filter(etappes.length ? meerDanAfstand : Boolean);
    // Chips alleen voor wat nergens anders in het paneel staat.
    var elders = ['Nachten', 'Accommodatie'].concat(etappes.length || (d && d.logistiek) ? ['Rit ervoor'] : []);
    var feiten = (s.feiten || []).filter(function (x) { return elders.indexOf(x[0]) < 0; });
    var geboekt = opties.filter(O.inSlapen)
      // Op incheckdatum; zonder datum achteraan.
      .sort(function (a, b) { return String(a.inchecken || '9999').localeCompare(String(b.inchecken || '9999')) || a.volgorde - b.volgorde; });
    var prijzen = opties.map(function (x) { return x.prijs; }).filter(function (x) { return x != null; }).map(Number);
    var plekScore = O.plekProfiel(s);

    return h('section', { className: 'nv-blok', id: 'programma' },
      h('div', { className: 'nv-wrap' },
        kopblok,
        h(PlekKeuze, { reis: p.reis, stops: p.stops, route: p.route, dagen: p.dagen, gekozen: s.id, kies: kies, toets: toets }),
        // Plakbalk tijdens het lezen: de gekozen plek met ‹ › er direct achter; een tik op de naam = terug naar de lijst.
        h('div', { className: 'nv-plekbalk' },
          h('button', { type: 'button', className: 'nv-plekbalk__nu', 'aria-label': (i + 1) + '. ' + kortNaam(s.naam) + ', terug naar de lijst met plekken',
            onClick: function () { naar('plekkeuze'); } },
            h('span', { className: 'nv-plekbalk__naam' }, (i + 1) + '. ' + kortNaam(s.naam)),
            h('span', { className: 'nv-plekbalk__wanneer' }, meer ? bezoeken.length + ' bezoeken · ' + nachtenPlek(p.route, s) : wanneerTekst(d, s))),
          h('span', { className: 'nv-plekbalk__pijlen' },
            h('button', { type: 'button', className: 'nv-pijl', 'aria-label': 'Vorige plek' + (vorige ? ': ' + kortNaam(vorige.naam) : ''), disabled: !vorige,
              onClick: function () { if (vorige) kies(vorige.id); } }, '‹'),
            h('button', { type: 'button', className: 'nv-pijl', 'aria-label': 'Volgende plek' + (volgende ? ': ' + kortNaam(volgende.naam) : ''), disabled: !volgende,
              onClick: function () { if (volgende) kies(volgende.id); } }, '›')),
          p.naarVerhaal ? h(Wissel, { actief: 'route', plek: kortNaam(s.naam), naarDagen: function () { p.naarVerhaal(s.id, 'verhaal-paneel'); } }) : null),
        h('article', { className: 'nv-plek', id: 'plek-paneel', role: 'tabpanel', 'aria-labelledby': 'tab-' + s.id },
          h('div', { className: 'nv-plek__foto' }, f.image && h('img', { src: f.image, alt: '' }), f.credit && h(G.PhotoCredit, { by: f.credit })),
          h('div', null,
            h('h3', { className: 'nv-plek__naam' }, kortNaam(s.naam)),
            h('span', { className: 'nv-plek__wanneer' }, meer ? bezoeken.length + ' bezoeken' : wanneerTekst(d, s)),
            meer || !(d && d.datum_van) || feiten.length ? h('ul', { className: 'nv-chips' },
              // Meer bezoeken: de nachten van alle bezoeken samen (onbekend bij één ervan = "?").
              // Eén bezoek met datum: de nachten staan al in de periode (O.plekPeriode). Meer bezoeken: alle samen.
              meer || !(d && d.datum_van) ? h('li', null, nachtenPlek(p.route, s)) : null,
              feiten.map(function (x, k) { return h('li', { key: k }, x[0] + ': ' + x[1]); })) : null,
            // Waar de plek zich voor leent (2026-10-28); een doorreisplek heeft geen scores, alleen de tekst.
            plekScore || s.leent_zich_voor ? h('div', { className: 'nv-plekscore' },
              h('span', { className: 'nv-label' }, plekScore ? 'Leent zich voor' : 'Doorreisplek'),
              s.leent_zich_voor ? h('p', { className: 'nv-plekscore__tekst' }, s.leent_zich_voor) : null,
              h(ScoreBlok, { soort: 'plek', scores: plekScore })) : null,
            s.lede && h('p', { className: 'nv-tekst' }, s.lede),
            meer ? h('ol', { className: 'nv-bezoeken' }, bezoeken.map(function (v, k) {
              // Wat al in het algemene tipskader staat niet nog eens per bezoek.
              var dv = bezoekDagen[k], eigen = dv ? tipsVan({}, [dv]).filter(function (t) { return tips.indexOf(t) < 0; }) : [];
              return h('li', { key: v.id },
                h('span', { className: 'nv-bezoeken__kop' }, (k + 1) + 'e bezoek · ' + (dv && dv.datum_van ? wanneerTekst(dv) : 'Datum ? · ' + nachtenTekst(v.nachten))),
                dv && dv.beleving && dv.beleving !== s.lede ? h('p', { className: 'nv-tekst nv-muted' }, dv.beleving) : null,
                eigen.length ? h(G.TipNote, { title: 'Tips ' + (k + 1) + 'e bezoek', items: eigen }) : null);
            })) :
            d && d.beleving && d.beleving !== s.lede && h('p', { className: 'nv-tekst nv-muted' }, d.beleving),
            p.herinnering ? null : h(PlekWeer, { key: 'weer-' + s.id, stop: s, dagen: dagen, vandaag: p.vandaag }),
            !etappes.length && notities.length ? h('div', { className: 'nv-logistiek' }, h(G.Icon, { name: 'clock', size: 18 }), h('span', null, notities.join(' · '))) : null,
            tips.length ? h(G.TipNote, { title: 'Tips voor ' + kortNaam(s.naam), items: tips }) : null,
            // Bewerken onderweg: dezelfde melding als op Vandaag (nog niet verstuurd, geweigerd).
            p.bewerk ? h(WijzigStand, { wz: p.wz }) : null,
            // Kaart rond het verblijf met tips, foto- en droneplekken (besluit gebruiker 2026-12-22).
            h(K.Plekkaart, { key: 'kaart-' + s.id, stop: s, kaart: p.kaart, activiteiten: p.activiteiten, hart: p.hart, ActiviteitRij: ActiviteitRij, open: p.open }),
            // Alles rond een plek bij elkaar (besluit gebruiker 2026-10-04): de activiteiten van deze plek met hartjes.
            hier.length ? h('div', { className: 'nv-plekdoen' },
              h('span', { className: 'nv-label' }, p.herinnering ? 'Wat we deden' : 'Te doen in ' + kortNaam(s.naam)),
              h(HartMelding, { hart: p.hart, stil: true }),
              (toonAlles ? hier : hier.slice(0, TE_DOEN_EERST)).map(function (a) {
                // Geplande activiteiten kan een ouder onderweg wijzigen; ideeën niet (die hebben hartjes, geen tijden).
                return O.isIdee(a) || !p.bewerk ? h(ActiviteitRij, { key: a.id, x: a, hart: p.hart, groot: true })
                  : h(Wijzigbaar, { key: a.id, tabel: 'activiteiten', rij: a, naam: a.naam, wz: p.wz, bewerk: true }, h(ActiviteitRij, { x: a, hart: p.hart, groot: true }));
              }),
              hier.length > TE_DOEN_EERST ? h('button', { type: 'button', className: 'nv-meer', 'aria-expanded': toonAlles, onClick: function () { setToonAlles(!toonAlles); } },
                toonAlles ? 'Toon minder' : 'Toon nog ' + (hier.length - TE_DOEN_EERST)) : null) : null,
            // Geboekt of status onbekend (O.inSlapen): per verblijf naam, data en contact (onderweg in twee tikken). Anders de stand
            // van het zoeken; prijs is altijd het totaal van een verblijf (CLAUDE.md).
            geboekt.length ? h('div', { className: 'nv-verblijven' },
              h('span', { className: 'nv-label' }, 'Slapen'),
              geboekt.map(function (v) {
                return h('div', { key: v.id, className: 'nv-verblijf' },
                  h(Wijzigbaar, { tabel: 'verblijven', rij: v, naam: v.naam, wz: p.wz, bewerk: p.bewerk },
                    h('div', { className: 'nv-verblijf__kop' },
                      h('span', { className: 'nv-verblijf__naam' }, O.veiligeLink(v.link) ? h('a', { href: O.veiligeLink(v.link), target: '_blank', rel: 'noopener noreferrer' }, v.naam) : v.naam),
                      h(G.StatusBadge, { status: v.status || undefined, label: O.statusLabel(v) })),
                    h('span', { className: 'nv-verblijf__wanneer' }, [O.verblijfPeriode(v), nachtenTekst(v.nachten),
                      O.tijd(v.inchecktijd) && 'inchecken ' + O.tijd(v.inchecktijd), O.tijd(v.uitchecktijd) && 'uitchecken ' + O.tijd(v.uitchecktijd)].filter(Boolean).join(' · ')),
                    // De basis (ontbijt, zwembad, kamers) zoals op de kaart in Slapen; hier zonder beoordeling.
                    h(Kenmerken, { v: v, className: 'nv-verblijf__kenmerken' }),
                    // Eerst de vaste velden (geboekt via, code, adres, contact; de website staat al op de naam), dan de notitie als lijstje.
                    h(Contact, { adres: v.adres, telefoon: v.telefoon, email: v.email, via: v.geboekt_via, boekingscode: v.boekingscode }),
                    h(Notitie, { tekst: v.notitie })));
              })) :
            h('p', { className: 'nv-slapen' },
              h(G.StatusBadge, { status: opties.length ? 'optie' : 'open', label: opties.length ? 'Opties' : 'Nog te bepalen' }),
              opties.length ? h('span', null, opties.length + (opties.length === 1 ? ' verblijf' : ' verblijven') + ' bekeken, ' +
                (prijzen.length ? 'vanaf ' + O.euro(Math.min.apply(null, prijzen)) : 'prijs ?') + ' · ',
                h('a', { href: '#slapen', onClick: function (e) { e.preventDefault(); naar('slapen'); } }, 'bekijk')) :
                h('span', { className: 'nv-muted' }, 'Nog geen verblijf gekozen')),
            // Met route: het kader Onderweg is ook de navigatie naar de vorige/volgende plek.
            etappes.length ? h(Onderweg, { etappes: etappes, notities: notities, dagen: p.dagen, stops: p.stops, hier: s.id, herinnering: p.herinnering, kies: kies, wz: p.wz, bewerk: p.bewerk }) :
            h('div', { className: 'nv-bladeren' },
              vorige && h('button', { type: 'button', className: 'nv-knop', onClick: function () { kies(vorige.id); } }, '← ' + kortNaam(vorige.naam)),
              volgende && h('button', { type: 'button', className: 'nv-knop', onClick: function () { kies(volgende.id); } }, kortNaam(volgende.naam) + ' →'))))));
  }

  // Kader met de etappes van en naar een plek (van → naar, vervoer, km, reistijd, prijs behalve bij de auto).
  // Vervoer: eigen naam (leg_vervoer_label, bijv. "Privébusje") gaat voor de standaardnaam.
  // Een etappe naar/van een andere plek is een knop daarheen (besluit gebruiker 2026-10-01).
  // De tijden van elke dag staan onder de rit die op zijn routepunt aankomt; bij een heen- of
  // terugreisdag (dag zonder plek) ook de tekst (idem).
  function Onderweg(p) {
    return h('div', { className: 'nv-onderweg' },
      h('span', { className: 'nv-label' }, 'Onderweg'),
      p.etappes.map(function (e, k) {
        var l = e.naar, ander = e.aankomst ? e.van : e.naar;
        // Tijden van deze rit (en bij een heen- of terugreisdag ook de tekst) eronder.
        var dag = ritTekst(p.dagen, l);
        var doel = ander.stop_id && ander.stop_id !== p.hier && stopOpId(p.stops, ander.stop_id);
        // Vervoer nog niet gekozen maar wel opties (O.vervoerOpties): per optie icoon, naam, reistijd en toelichting.
        var opties = O.vervoerOpties(l);
        // Eén optie is een advies (geen keuze); de reistijd staat dan al bij die optie.
        var delen = opties.length === 1 ? ['Advies'] : opties.length ? ['Vervoer nog te kiezen', O.reistijdBereik(opties)] : [l.leg_vervoer_label || VERVOER[l.leg_vervoer] || 'Vervoer ?'];
        if (!opties.length) {
          if (l.leg_km != null) delen.push(Number(l.leg_km).toLocaleString('nl-NL') + ' km');
          else if (l.leg_vervoer === 'car') delen.push('? km');
          delen = delen.concat(etappeTijdPrijs(l));
        }
        var inhoud = [
          h(G.Icon, { key: 'i', name: l.leg_vervoer || 'arrow', size: 18 }),
          h('span', { key: 't', className: 'nv-onderweg__tekst' },
            doel ? h('span', { className: 'nv-onzichtbaar' }, e.aankomst ? 'Vorige plek: ' : 'Volgende plek: ') : null,
            h('span', { className: 'nv-onderweg__route' }, kortNaam(e.van.naam) + ' → ' + kortNaam(e.naar.naam)),
            h('span', { className: 'nv-onderweg__info' }, delen.join(' · ')),
            opties.length ? h('span', { className: 'nv-opties' }, opties.map(function (o, k) {
              return h('span', { key: k, className: 'nv-optie' },
                h(G.Icon, { name: o.vervoer, size: 16 }),
                h('span', null, h('span', { className: 'nv-optie__naam' }, O.optieTekst(o)),
                  O.tekstOf(o.toelichting) ? h('span', { className: 'nv-optie__uitleg' }, o.toelichting) : null));
            })) : null,
            dag ? h('span', { className: 'nv-onderweg__dag' }, dag) : null,
            !opties.length && !p.herinnering && !l.leg_geverifieerd ? h('span', { className: 'nv-tijdlijn__check' }, 'te verifiëren') : null),
          doel ? h('span', { key: 'p', className: 'nv-onderweg__pijl', 'aria-hidden': true }, e.aankomst ? '←' : '→') : null];
        // Contact van de rit (bijv. busje) los onder de rij: een link mag niet in een knop.
        var contact = h(Contact, { vertrekpunt: l.leg_adres, telefoon: l.leg_telefoon, email: l.leg_email, via: l.leg_geboekt_via, boekingscode: l.leg_boekingscode });
        // Onderweg kan een ouder de rit wijzigen (tijden, adres, code, betaalstatus, notitie).
        return h(Wijzigbaar, { key: l.id + (e.aankomst ? '-a' : '-v'), tabel: 'route_punten', rij: l, naam: 'route ' + kortNaam(e.van.naam) + ' → ' + kortNaam(e.naar.naam), wz: p.wz, bewerk: p.bewerk }, doel ?
          h('button', { type: 'button', className: 'nv-onderweg__rij', onClick: function () { p.kies(doel.id); } }, inhoud) :
          h('div', { className: 'nv-onderweg__rij' }, inhoud), h(Notitie, { tekst: l.leg_notitie }), contact);
      }),
      p.notities.length ? h('p', { className: 'nv-onderweg__notitie' }, h(G.Icon, { name: 'clock', size: 16 }), h('span', null, p.notities.join(' · '))) : null);
  }

  var KAMERINDELING = { twee_kamers_apart: '2 kamers apart', gezinskamer: 'Gezinskamer',
    appartement_2_slaapkamers: 'Appartement, 2 slaapkamers', anders: 'Andere indeling' };

  // Verblijfkaart (besluit gebruiker 2026-12-08), zelfde vormgeving als G.StayCard: een kenmerk dat er is staat er
  // gewoon ("Ontbijt"), wat er niet is doorgestreept ("Zwembad" in is-off), onbekend met "?". Kamertype vóór de
  // beoordeling. De naam linkt naar de site waar geboekt is (verblijven.link).
  // De basis van een verblijf: ontbijt, zwembad, kamers (en op de kaart in Slapen ook de beoordeling). Gedeeld door
  // de kaart in Slapen en het blok Slapen per plek in Route (besluit gebruiker 2026-12-08), zodat beide hetzelfde tonen.
  function Kenmerken(p) {
    var v = p.v;
    var kenmerk = function (k, icoon, woord, waarde) {
      var t = O.kenmerkTekst(woord, waarde);
      return h('li', { key: k, className: t.uit ? 'is-off' : t.onbekend ? 'is-onbekend' : '' },
        h(G.Icon, { name: icoon, size: 16 }), t.tekst, t.uit ? h('span', { className: 'nv-onzichtbaar' }, ' (niet)') : null);
    };
    var kamers = O.kamersTekst(v, KAMERINDELING);
    var rating = O.beoordelingTekst(v);
    return h('ul', { className: 'rg-stay__amen' + (p.className ? ' ' + p.className : '') },
      kenmerk('o', 'cup', 'Ontbijt', v.ontbijt), kenmerk('z', 'pool', 'Zwembad', v.zwembad),
      h('li', { key: 'k', className: kamers ? '' : 'is-onbekend' }, h(G.Icon, { name: 'bed', size: 16 }), kamers || 'Kamers ?'),
      p.beoordeling ? h('li', { key: 'r', className: rating == null ? 'is-onbekend' : '' }, h(G.Icon, { name: 'ster', size: 16 }), rating != null ? rating : 'Beoordeling ?') : null);
  }
  function VerblijfKaart(p) {
    var v = p.v, web = O.veiligeLink(v.link);
    return h('article', { className: 'rg-stay' + (p.image ? '' : ' rg-stay--noimg') },
      h('div', { className: 'rg-stay__photo' }, p.image ? h('img', { src: p.image, alt: '' }) : h(G.Icon, { name: 'bed', size: 28 }),
        h(G.StatusBadge, { status: v.status || undefined, label: O.statusLabel(v), onPhoto: !!p.image })),
      h('div', { className: 'rg-stay__body' },
        h('p', { className: 'rg-stay__place' }, p.place, ' · ', [nachtenTekst(v.nachten), v.geboekt_via && 'via ' + v.geboekt_via].filter(Boolean).join(' · ')),
        h('h4', null, web ? h('a', { href: web, target: '_blank', rel: 'noopener noreferrer' }, v.naam) : v.naam),
        h(Kenmerken, { v: v, beoordeling: true }),
        h('p', { className: 'rg-stay__price' }, v.prijs != null ? O.euro(v.prijs) : '€ ?')));
  }
  function Slapen(p) {
    var rij = React.useRef(null), r = p.reis, kop = (r.secties && r.secties.slapen) || {};
    function schuif(n) { var el = rij.current; if (el) el.scrollBy({ left: n * el.clientWidth * 0.8, behavior: 'smooth' }); }
    var heeft = p.verblijven.length > 0, stand = O.slaapStandTekst(O.slaapStand(p.stops, p.verblijven));
    return h('section', { className: 'nv-blok', id: 'slapen' },
      h('div', { className: 'nv-wrap' },
        h('div', { className: 'nv-kopblok' },
          h('span', { className: 'nv-label' }, 'Slapen'),
          // Vaste kop met de stand per plek (besluit gebruiker 2026-10-07); de oude titel in secties.slapen veranderde niet mee.
          h('h2', { className: 'nv-kop' }, 'Accommodatie'),
          stand ? h('p', { className: 'nv-tekst nv-slaapstand' }, stand) : null,
          kop.intro && h('p', { className: 'nv-tekst nv-muted' }, kop.intro)),
        heeft ? null : h(Leeg, { herinnering: p.herinnering, tekst: 'Nog geen verblijven gekozen of bekeken.' }),
        heeft ? h('div', { className: 'nv-pijlen' },
          h('button', { type: 'button', className: 'nv-pijl', 'aria-label': 'Vorige', onClick: function () { schuif(-1); } }, '‹'),
          h('button', { type: 'button', className: 'nv-pijl', 'aria-label': 'Volgende', onClick: function () { schuif(1); } }, '›')) : null,
        heeft ? h('div', { className: 'nv-rij', ref: rij, tabIndex: 0, 'aria-label': 'Verblijven, veeg voor meer' }, p.verblijven.map(function (v) {
          var s = stopOpId(p.stops, v.stop_id);
          // Geen foto van het verblijf: de foto van de plek (besluit gebruiker 2026-10-07), geen leeg gestreept vlak.
          return h(VerblijfKaart, A(p.foto(v.foto_id || (s && s.foto_id)), { key: v.id, v: v, place: kortNaam(v.plaats || (s && s.naam) || '?') }));
        })) : null));
  }

  // Hartjes van het gezin (reis.hartjes), gedeeld door plek-paneel, hoofdstukken en Doen: één stand per reispagina.
  // wissel: meteen tonen, bij een fout alleen déze activiteit terugzetten (functioneel) en melden.
  // Twee momenten (2026-10-06): vooraf (lijkt me leuk; ideeën, hoofdstukken, Vandaag) en achteraf (was leuk; bij wat je
  // deed, na de reis of onderweg vanaf de dag zelf: O.magAchteraf). hartjes = vooraf, zoals altijd.
  function useHartjes(gezin, opties) {
    var g = gezin || { werkt: false, hartjes: [], achteraf: [], leden: [] }, o = opties || {};
    var hs = React.useState(g.hartjes || []), hartjes = hs[0], setHartjes = hs[1];
    var as = React.useState(g.achteraf || []), achteraf = as[0], setAchteraf = as[1];
    var ms = React.useState(''), melding = ms[0], setMelding = ms[1];
    var bezig = React.useRef({});
    function wissel(a, moment) {
      var na = moment === 'achteraf', sleutel = a.id + (na ? ':na' : '');
      if (bezig.current[sleutel]) return;
      var ik = O.hartjesVan(na ? achteraf : hartjes, a.id, g.leden, g.mijnId).ikOok;
      function zet(aan) {
        (na ? setAchteraf : setHartjes)(function (cur) {
          var zonder = cur.filter(function (x) { return !(x.activiteit_id === a.id && x.user_id === g.mijnId); });
          return aan ? zonder.concat([{ user_id: g.mijnId, activiteit_id: a.id, moment: na ? 'achteraf' : 'vooraf' }]) : zonder;
        });
      }
      zet(!ik);
      setMelding('');
      bezig.current[sleutel] = true;
      zetHartje(a.id, !ik, na ? 'achteraf' : 'vooraf').then(function (r) {
        bezig.current[sleutel] = false;
        if (isFout(r)) { zet(ik); setMelding(r.status === 0 ? 'Geen verbinding: je hartje is niet opgeslagen.' : 'Je hartje kon niet worden opgeslagen.'); }
      });
    }
    function magAchteraf(a) { return g.werkt && O.magAchteraf(a, !!o.herinnering, o.vandaag || null, o.aankomst); }
    return { g: g, hartjes: hartjes, achteraf: achteraf, wissel: wissel, magAchteraf: magAchteraf, smaak: o.smaak || {}, melding: melding };
  }

  // Foto's bij een activiteit (besluit gebruiker 2026-12-29): groot = 1 of 2 foto's over de volle breedte (Te doen in
  // Route, waar je kiest), anders een kleine vierkante naast de naam. Tik = de pop-up met beide foto's en de uitleg.
  // Geen foto's of niet geladen → null: dan blijft het icoon staan.
  function useActiviteitFotos(x) {
    var zoek = React.useContext(FotoCtx);
    return O.activiteitFotos(x).map(zoek).filter(function (f) { return f.image; });
  }
  function ActiviteitFoto(p) {
    if (!p.fotos.length) return null;
    return h('button', { type: 'button', className: p.groot ? 'nv-actfoto nv-actfoto--' + p.fotos.length : 'nv-actduim', 'aria-haspopup': 'dialog',
      'aria-label': 'Foto’s en meer over ' + p.x.naam, onClick: p.onOpen },
      (p.groot ? p.fotos : p.fotos.slice(0, 1)).map(function (f, k) { return h('span', { key: k }, h('img', { src: f.image, alt: '', loading: 'lazy' })); }));
  }

  // Eén activiteit met (als er gezinsdata is) je eigen knop in de vorm van jouw groep en wie er een gaf,
  // elk met het teken van zijn groep (O.hartVorm). De plek staat al erboven (plek-paneel of groep in Doen).
  function ActiviteitRij(p) {
    var x = p.x, hart = p.hart, g = hart.g;
    var ht = O.hartjesVan(hart.hartjes, x.id, g.leden, g.mijnId);
    var mijnVorm = O.hartVorm(g.groep);
    var knop = g.werkt ? h('button', { type: 'button', className: 'nv-hart' + (mijnVorm === '★' ? ' nv-hart--tiener' : ''), 'aria-pressed': ht.ikOok, disabled: !g.mijnId,
      'aria-label': (ht.ikOok ? 'Hartje weghalen bij ' : 'Hartje geven aan ') + x.naam, onClick: function () { hart.wissel(x); } },
      h(VormIcoon, { vorm: mijnVorm, vol: ht.ikOok })) : null;
    var gevers = g.werkt && ht.gevers.length ? h('ul', { className: 'nv-gevers', 'aria-label': 'Hartjes van ' + O.hartjesTekst(ht.namen) }, ht.gevers.map(function (v, k) {
      return h('li', { key: k, className: v.groep === 'tiener' ? 'nv-gever nv-gever--tiener' : 'nv-gever' },
        h('span', { 'aria-hidden': true }, O.hartVorm(v.groep)), ' ' + v.naam);
    })) : null;
    var io = React.useState(false), infoOpen = io[0], setInfoOpen = io[1];
    var fotos = useActiviteitFotos(x), info = O.infoVan(x, g.groep), soort = !fotos.length ? '' : p.groot ? ' nv-act--groot' : ' nv-act--duim';
    var fotoEl = h(ActiviteitFoto, { x: x, fotos: fotos, groot: p.groot, onOpen: function () { setInfoOpen(true); } });
    var venster = info && infoOpen ? h(InfoVenster, { x: x, info: info, knop: O.isIdee(x) ? knop : null, gevers: gevers, onSluit: function () { setInfoOpen(false); } }) : null;
    // Idee (voorstel): compact, zonder prijs en label (besluit gebruiker 2026-10-04); knoppen rechts, gevers onder de uitleg.
    // Een beoogde dag (datum/wanneer) blijft zichtbaar als die er is; anders niets (geen "?"). Meer info (tekst, feiten,
    // website) zit achter de (i)-knop en de foto, alleen als er iets te tonen is (besluit gebruiker 2026-10-05).
    if (O.isIdee(x)) {
      var wanneer = O.activiteitWanneer(x);
      return h('div', { className: 'nv-idee' + soort }, fotoEl,
        h('span', { className: 'rg-act__icon' }, h(G.Icon, { name: x.icoon || 'sun', size: 18 })),
        h('div', { className: 'nv-idee__main' },
          h('p', { className: 'rg-act__name' }, x.naam),
          wanneer || x.notitie ? h('p', { className: 'rg-act__when' }, [wanneer, x.notitie].filter(Boolean).join(' · ')) : null,
          gevers),
        h('div', { className: 'nv-idee__knoppen' },
          info ? h('button', { type: 'button', className: 'nv-info', 'aria-haspopup': 'dialog', 'aria-label': 'Meer over ' + x.naam,
            onClick: function () { setInfoOpen(true); } }, h(InfoIcoon)) : null,
          knop),
        venster);
    }
    return h('div', { className: 'nv-activiteit' + soort }, fotoEl, h('div', { className: 'nv-activiteit__inhoud' },
      h(G.ActivityRow, { name: x.naam, when: O.activiteitWanneer(x),
        price: x.prijs != null ? Number(x.prijs) : '€ ?',
        note: x.notitie || undefined, status: x.status || undefined, statusLabel: O.statusLabel(x), icon: x.icoon || undefined }),
      h(Contact, { ophaalpunt: x.ophaalpunt, telefoon: x.telefoon, email: x.email, via: x.geboekt_via, boekingscode: x.boekingscode, link: x.link, naam: x.naam }),
      hart.magAchteraf && hart.magAchteraf(x) ? h(Achteraf, { x: x, hart: hart, vooraf: ht.gevers, ikVooraf: ht.ikOok }) :
      g.werkt ? h('div', { className: 'nv-gezin' }, knop, gevers) : null), venster);
  }
  // Achteraf (besluit gebruiker 2026-10-06): hetzelfde hartje of dezelfde ster, maar vanaf de dag zelf (O.magAchteraf)
  // betekent het "was leuk" in plaats van "lijkt me leuk". De kleur van je eigen knop toont hoe jij stemde (tiener en
  // ouder gelijk): alleen vooraf = rood, alleen achteraf = groen, allebei = goud. Daaronder twee regels met wie
  // het leuk vond en wie het vooraf leuk leek. De stem van vooraf blijft bewaard: deze knop raakt alleen achteraf.
  function Achteraf(p) {
    var x = p.x, hart = p.hart, g = hart.g;
    var ht = O.hartjesVan(hart.achteraf, x.id, g.leden, g.mijnId);
    var vorm = O.hartVorm(g.groep);
    var kleur = ht.ikOok ? (p.ikVooraf ? ' nv-hart--beide' : ' nv-hart--was') : p.ikVooraf ? ' nv-hart--leek' : '';
    var label = ht.ikOok ? (p.ikVooraf ? 'Leek leuk en was leuk: ' : 'Was leuk: ') + x.naam + '. Tik om "was leuk" weg te halen'
      : (p.ikVooraf ? 'Leek leuk: ' + x.naam + '. Tik als het ook leuk was' : 'Was leuk geven aan ' + x.naam);
    function regel(tekst, gevers) {
      return h('p', { className: 'nv-achteraf__regel' }, h('span', { className: 'nv-achteraf__label' }, tekst + ': '),
        gevers.map(function (v, k) {
          return h('span', { key: k, className: v.groep === 'tiener' ? 'nv-gever nv-gever--tiener' : 'nv-gever' }, h('span', { 'aria-hidden': true }, O.hartVorm(v.groep)), ' ' + v.naam + (k < gevers.length - 1 ? ', ' : ''));
        }));
    }
    return h('div', { className: 'nv-gezin nv-achteraf' },
      h('button', { type: 'button', className: 'nv-hart' + (vorm === '★' ? ' nv-hart--tiener' : '') + kleur, 'aria-pressed': ht.ikOok, disabled: !g.mijnId,
        'aria-label': label, onClick: function () { hart.wissel(x, 'achteraf'); } },
        h(VormIcoon, { vorm: vorm, vol: ht.ikOok || p.ikVooraf })),
      ht.gevers.length || p.vooraf.length ? h('div', { className: 'nv-achteraf__regels' },
        ht.gevers.length ? regel('Was leuk', ht.gevers) : null,
        p.vooraf.length ? regel('Leek leuk', p.vooraf) : null) : null);
  }
  // Hartje (ouder) of ster (tiener) in de knop als getekend icoon, niet als letterteken: een teken uit een lettertype
  // staat per apparaat net anders (± 2 px uit het midden, gemeten 2026-10-06); een SVG staat overal precies midden.
  // vol = aan (gevuld), anders alleen de omtrek.
  function VormIcoon(p) {
    var ster = p.vorm === '★';
    return h('svg', { className: 'nv-hart__icoon', width: 18, height: 18, viewBox: '0 0 24 24', 'aria-hidden': 'true',
      fill: p.vol ? 'currentColor' : 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinejoin: 'round' },
      h('path', { d: ster ? 'M12 2.8l2.8 5.9 6.4.8-4.7 4.5 1.2 6.4L12 17.3l-5.7 3.1 1.2-6.4-4.7-4.5 6.4-.8z'
        : 'M12 20.3C7.4 17.2 2.8 13.4 2.8 8.9 2.8 6 5 3.8 7.7 3.8c1.8 0 3.3.9 4.3 2.4 1-1.5 2.5-2.4 4.3-2.4 2.7 0 4.9 2.2 4.9 5.1 0 4.5-4.6 8.3-9.2 11.4z' }));
  }
  // (i): cirkel met een i, in de lijnstijl van G.Icon (die heeft geen info-icoon).
  function InfoIcoon() {
    return h('svg', { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: '1.75', strokeLinecap: 'round', 'aria-hidden': 'true' },
      h('circle', { cx: 12, cy: 12, r: 9 }), h('path', { d: 'M12 11v6M12 7.5h.01' }));
  }
  // Pop-up met meer info bij een idee: onderblad op de telefoon, venster op een groot scherm. Sluiten met ×, Esc of
  // een tik naast het blad; de focus gaat terug naar de knop waar je op tikte. Onderaan het hartje, want na het lezen weet je het.
  function InfoVenster(p) {
    var ref = React.useRef(null), x = p.x, info = p.info, fotos = useActiviteitFotos(x), titelId = 'info-' + x.id;
    // Sluiten = het venster uit de boom halen (dat haalt het ook uit de bovenste laag). Niet wachten op het
    // close-event: dat komt niet altijd (bijv. in een tabblad op de achtergrond). Esc gaat via cancel.
    React.useEffect(function () {
      var d = ref.current, terug = document.activeElement;
      function esc(e) { e.preventDefault(); p.onSluit(); }
      d.addEventListener('cancel', esc);
      if (d.showModal && !d.open) d.showModal(); else d.setAttribute('open', '');
      return function () { d.removeEventListener('cancel', esc); if (terug && terug.focus) terug.focus(); };
    }, []);
    function sluit() { p.onSluit(); }
    return h('dialog', { ref: ref, className: 'nv-infovenster', 'aria-labelledby': titelId,
      onClick: function (e) { if (e.target === ref.current) sluit(); } },
      h('div', { className: 'nv-infovenster__kop' },
        h('span', { className: 'rg-act__icon' }, h(G.Icon, { name: x.icoon || 'sun', size: 18 })),
        h('h2', { id: titelId }, x.naam),
        h('button', { type: 'button', className: 'nv-infovenster__sluit', 'aria-label': 'Sluiten', onClick: sluit }, '×')),
      h('div', { className: 'nv-infovenster__inhoud' },
        // Twee foto's: zijwaarts vegen; de tweede steekt een stukje uit, zodat je ziet dat er meer is.
        fotos.length ? h('div', fotos.length > 1 ? { className: 'nv-infofotos', tabIndex: 0, role: 'group', 'aria-label': 'Foto’s van ' + x.naam } : null, fotos.map(function (f, k) {
          return h('div', { key: k, className: 'nv-infoblok__foto' }, h('img', { src: f.image, alt: '' }), f.credit && h(G.PhotoCredit, { by: f.credit }));
        })) : null,
        info.alineas.map(function (t, i) { return h('p', { key: i }, t); }),
        info.feiten.length ? h('dl', { className: 'nv-infoblok__feiten' }, info.feiten.map(function (r) {
          return h(React.Fragment, { key: r[0] }, h('dt', null, r[0]), h('dd', null, r[1]));
        })) : null,
        // Startpunt (activiteiten.ophaalpunt) onder Duur/Kosten/Let op, met Google Maps (besluit gebruiker 2026-12-08).
        info.startpunt ? h('p', { className: 'nv-infoblok__start' }, h('span', null, 'Startpunt: '), kaartLink(info.startpunt)) : null,
        info.link ? h('p', null, h('a', { href: info.link, target: '_blank', rel: 'noopener noreferrer' }, 'Meer informatie ↗')) : null,
        p.knop ? h('div', { className: 'nv-infovenster__hart' }, p.knop, p.gevers) : null));
  }

  // De melding staat zowel in het plek-paneel als in Doen (zichtbaar waar je klikte); alleen die in Doen
  // heeft role=status, zodat een schermlezer hem één keer voorleest.
  function HartMelding(p) {
    return p.hart.melding ? h('p', { className: 'nv-doenmelding', role: p.stil ? undefined : 'status' }, p.hart.melding) : null;
  }

  // Doen: overzicht van alle activiteiten, per plek gegroepeerd (volgorde van de route), met een filter op wie
  // er een hartje gaf. Dezelfde activiteiten staan ook in het plek-paneel (besluit gebruiker 2026-10-04:
  // alles rond een plek bij elkaar). Zonder gezinsdata (gezin.werkt false) de lijst zonder filter en hartjes.
  function Doen(p) {
    var kop = (p.reis.secties && p.reis.secties.doen) || {};
    var hart = p.hart, g = hart.g;
    var fs = React.useState('alles'), filter = fs[0], setFilter = fs[1];
    // Het verlanglijstje is sinds 2026-12-22 een eigen scherm en staat daar open (was ingeklapt op de lange pagina).
    var uk = React.useState(true), uitgeklapt = uk[0] || p.herinnering, setUitgeklapt = uk[1];
    // Verlanglijstje: ideeën alleen met minstens één hartje of ster, geboekt e.d. altijd (besluit gebruiker 2026-10-04).
    // De stand bij het laden telt mee, zodat iets dat je hier ontzet niet meteen verdwijnt en je het kunt terugzetten.
    // Bij een afgeronde reis (Wat we deden) of zonder gezinsdata blijft alles staan.
    var lijst = p.herinnering || !g.werkt ? p.activiteiten : O.opVerlanglijst(p.activiteiten, (g.hartjes || []).concat(hart.hartjes));
    // Filter op wie er een hartje gaf: tieners (★) of ouders (♥); groep onbekend telt als ouder (zelfde vorm).
    var zichtbaar = lijst.filter(function (a) {
      if (filter === 'alles') return true;
      return O.hartjesVan(p.herinnering && !O.isIdee(a) ? hart.achteraf : hart.hartjes, a.id, g.leden, g.mijnId).gevers.some(function (x) { return (x.groep === 'tiener') === (filter === 'tiener'); });
    });
    // Groepen per plek in routevolgorde; zonder plek achteraan.
    var groepen = p.stops.map(function (s) { return { s: s, items: zichtbaar.filter(function (a) { return a.stop_id === s.id; }) }; })
      .concat([{ s: null, items: zichtbaar.filter(function (a) { return !a.stop_id; }) }])
      .filter(function (x) { return x.items.length; });
    var filters = [['alles', 'Alles'], ['tiener', O.hartVorm('tiener') + ' Tieners'], ['volwassene', O.hartVorm('volwassene') + ' Ouders']];
    return h('section', { className: 'nv-blok', id: 'doen' },
      h('div', { className: 'nv-wrap', style: { maxWidth: '760px' } },
        h('div', { className: 'nv-kopblok' },
          h('span', { className: 'nv-label' }, p.herinnering ? 'Wat we deden' : 'Wat we willen doen'),
          h('h2', { className: 'nv-kop' }, kop.title || (p.herinnering ? 'Wat we deden' : 'Op het verlanglijstje')),
          kop.intro && h('p', { className: 'nv-tekst nv-muted' }, kop.intro),
          p.herinnering && g.werkt && lijst.length ? h('p', { className: 'nv-tekst nv-muted' }, 'Wat was leuk? Geef je hartje of ster: vanaf de dag zelf betekent dat ‘was leuk’.') : null),
        // Eén knop die blijft staan (focus blijft erop); de lijst met filter zit in #doen-lijst, alleen uitgeklapt.
        !p.herinnering && lijst.length ? h('div', { className: 'nv-doendicht' },
          h('button', { type: 'button', className: 'nv-knop', 'aria-expanded': uitgeklapt, 'aria-controls': 'doen-lijst', onClick: function () { setUitgeklapt(!uitgeklapt); } },
            (uitgeklapt ? 'Verberg' : 'Toon') + ' het verlanglijstje (' + lijst.length + ')')) : null,
        h(HartMelding, { hart: hart }),
        !p.activiteiten.length ? h(Leeg, { herinnering: p.herinnering, tekst: 'Nog geen activiteiten gekozen.' }) :
        !lijst.length ? h('p', { className: 'nv-muted' }, 'Nog niets met een hartje of ster. Geef ze bij ‘Te doen’ in Route.') :
        h('div', { id: 'doen-lijst', hidden: !uitgeklapt },
          g.werkt ? h('div', { className: 'nv-doenfilter', role: 'group', 'aria-label': 'Toon' }, filters.map(function (f) {
            return h('button', { key: f[0], type: 'button', className: 'nv-tab', 'aria-pressed': filter === f[0], onClick: function () { setFilter(f[0]); } }, f[1]);
          })) : null,
          !uitgeklapt ? null :
          !groepen.length ? h('p', { className: 'nv-muted' }, filter === 'tiener' ? 'Nog geen ster van een tiener.' : 'Nog geen hartje van een ouder.') :
          groepen.map(function (x) {
            return h('div', { key: x.s ? x.s.id : 'los', className: 'nv-doengroep' },
              h('h3', { className: 'nv-doengroep__plek' }, x.s ? kortNaam(x.s.naam) : 'Overig'),
              x.items.map(function (a) { return h(ActiviteitRij, { key: a.id, x: a, hart: hart }); }));
          }))));
  }

  function Kosten(p) {
    var r = p.reis, kop = (r.secties && r.secties.kosten) || {};
    return h('section', { className: 'nv-blok', id: 'kosten' },
      h('div', { className: 'nv-wrap', style: { maxWidth: '760px' } },
        h('div', { className: 'nv-kopblok' },
          h('span', { className: 'nv-label' }, 'Kosten'),
          h('h2', { className: 'nv-kop' }, kop.title || 'Wat het kost'),
          kop.intro && h('p', { className: 'nv-tekst nv-muted' }, kop.intro)),
        p.budget.length ? h(G.BudgetSummary, { categories: p.budget.map(O.budgetRegel), note: r.budget_notitie || undefined }) : h(Leeg, { herinnering: p.herinnering, tekst: 'Nog geen kosten bekend.' })));
  }

  // Noodnummers (besluit gebruiker 2026-10-06): eigen scherm bij een reis die nog komt of loopt, per land (meer
  // landen: met de plekken erbij), de ambassade en de reisverzekering. Voor het hele gezin; geen gezondheidsinformatie.
  // 24/7-contactcenter van Buitenlandse Zaken (netherlandsworldwide.nl/contact, gecontroleerd 2026-10-18).
  var BUZA = { nummer: '+31 247 247 247', label: 'Ministerie van Buitenlandse Zaken, 24/7', uitleg: 'Voor Nederlanders in nood in het buitenland', tel: 'tel:+31247247247' };
  function Noodnummers(p) {
    var n = p.nood || {}, o = O.noodnummers(p.stops, n.landen), meer = o.landen.length > 1;
    function nummer(x, k) {
      var inhoud = [h('strong', { key: 'n' }, x.nummer), h('span', { key: 'l' }, x.label)];
      return h('li', { key: k },
        // Zonder cijfers geen belknop (een link zonder adres lijkt aan te tikken maar doet niets).
        x.tel ? h('a', { className: 'nv-nood__nummer', href: x.tel }, inhoud) : h('span', { className: 'nv-nood__nummer' }, inhoud),
        x.uitleg ? h('span', { className: 'nv-nood__uitleg' }, x.uitleg) : null);
    }
    return h('section', { className: 'nv-blok', id: 'nood' }, h('div', { className: 'nv-wrap', style: { maxWidth: '760px' } },
      h('details', { className: 'nv-vergelijk nv-nood', open: true },
        h('summary', null,
          h('span', { className: 'nv-label' }, 'Voor als het misgaat'),
          h('span', { className: 'nv-vergelijk__titel' }, 'Noodnummers')),
        n.fout ? h('p', { className: 'nv-melding' }, 'De noodnummers konden niet allemaal geladen worden. Bel bij nood het alarmnummer van het land, of Buitenlandse Zaken hieronder.') : null,
        o.landen.map(function (l) {
          var a = l.ambassade;
          return h('section', { key: l.code, className: 'nv-nood__land', 'aria-label': 'Noodnummers ' + l.naam },
            h('h3', { className: 'nv-nood__kop' }, l.naam, meer ? h('span', { className: 'nv-nood__plekken' }, ' · ' + l.plekken.join(', ')) : null),
            l.nummers.length ? h('ul', { className: 'nv-nood__lijst' }, l.nummers.map(nummer)) : null,
            a ? h('div', { className: 'nv-nood__ambassade' },
              h('p', { className: 'nv-nood__naam' }, a.naam || 'Nederlandse ambassade'),
              h(Contact, { adres: a.adres, telefoon: a.telefoon, link: a.link, naam: a.naam })) : null);
        }),
        o.zonder.length && o.landen.length ? h('p', { className: 'nv-muted' }, 'Nog geen noodnummers voor ' + o.zonder.join(', ') + '.') : null,
        !o.landen.length && !n.fout ? h('p', { className: 'nv-muted' }, 'Nog geen noodnummers voor deze reis. Bel bij nood het alarmnummer van het land, of Buitenlandse Zaken hieronder.') : null,
        // Altijd, ook als de landen niet geladen konden worden: Buitenlandse Zaken, 24/7 voor Nederlanders in nood.
        h('section', { className: 'nv-nood__land', 'aria-label': 'Buitenlandse Zaken' },
          h('h3', { className: 'nv-nood__kop' }, 'Overal'),
          h('ul', { className: 'nv-nood__lijst' }, nummer(BUZA, 'buza'))),
        (n.verzekeringen || []).length ? h('section', { className: 'nv-nood__land', 'aria-label': 'Reisverzekering' },
          h('h3', { className: 'nv-nood__kop' }, 'Reisverzekering'),
          h('ul', { className: 'nv-nood__lijst' }, n.verzekeringen.map(function (v, k) {
            var tel = O.telLink(v.alarmnummer);
            return h('li', { key: k },
              tel ? h('a', { className: 'nv-nood__nummer', href: tel }, h('strong', null, v.alarmnummer), h('span', null, 'Alarmcentrale ' + v.naam))
                : h('span', { className: 'nv-nood__nummer' }, h('span', null, v.naam)),
              v.polisnummer ? h('span', { className: 'nv-nood__uitleg' }, 'Polisnummer ', h('strong', null, v.polisnummer)) : null,
              O.veiligeLink(v.link) ? h('a', { className: 'nv-nood__uitleg', href: O.veiligeLink(v.link), target: '_blank', rel: 'noopener noreferrer' }, 'Website') : null);
          })))
          : p.beheerder && !n.fout ? h('p', { className: 'nv-muted' }, 'Reisverzekering nog niet ingevuld: geef Claude de naam, het nummer van de alarmcentrale en het polisnummer.') : null)));
  }

  // Elke reis dezelfde onderdelen, ook als er (nog) niets in staat.
  // Het oude Programma heet in het menu Route (id blijft 'programma', besluit gebruiker 2026-11-24).
  var SECTIES = [['overzicht', 'Overzicht'], ['programma', 'Route'], ['slapen', 'Slapen'], ['doen', 'Doen'], ['kosten', 'Kosten']];

  // Bewerken onderweg: de reisdata met de wijzigingen uit de wachtrij erop (meteen zichtbaar, ook zonder bereik).
  // Stand van de pagina = de data bij het openen, plus wat er in deze sessie is opgeslagen (blijft staan na het
  // versturen), plus je eigen wijzigingen uit de wachtrij (nog niet verstuurd, of verstuurd maar nog niet opnieuw
  // opgehaald). Is er iets verstuurd, of staan er verstuurde kopieën: de reis opnieuw ophalen (dan staan ook de
  // wijzigingen van de andere ouder erin en heeft de offline kopie de nieuwste stand). Alleen het laatst gestarte
  // ophalen telt, en alleen als er sindsdien niets is opgeslagen.
  function useWijzigingen(data) {
    var b = React.useState(function () { return { route: data.route, verblijven: data.verblijven, activiteiten: data.activiteiten, dagplannen: data.kaart.dagplannen }; }), basis = b[0], setBasis = b[1];
    var t = React.useState(0), setTik = t[1];
    var u = React.useState('ok'), opslag = u[0], setOpslag = u[1];
    var volg = React.useRef(0), laatsteOpslag = React.useRef(0);
    function tik() { setTik(function (n) { return n + 1; }); }
    React.useEffect(function () {
      function bij(e) {
        tik();
        var verstuurd = (e && e.detail && e.detail.verstuurd) || 0;
        if (!navigator.onLine || (!verstuurd && !eigenWijzigingen(function (x) { return x.verzonden; }).length)) return;
        var mijn = ++volg.current, start = Date.now(), startIso = new Date(start).toISOString();
        haalReisVers(data.reis.id).then(function (vers) {
          if (mijn !== volg.current || laatsteOpslag.current > start || !vers || isFout(vers)) return;
          vergeetVerzondenWijzigingen(startIso);
          setBasis(function (o) { return { route: vers.route, verblijven: vers.verblijven, activiteiten: vers.activiteiten, dagplannen: vers.dagplannen || o.dagplannen }; });
        });
      }
      window.addEventListener('reis-wijziging-verstuurd', bij);
      // Eén keer bij het openen: verstuurde kopieën uit een vorige sessie na een verse ophaalronde opruimen
      // (de gebeurtenis van de verzendronde bij het laden kan al voorbij zijn).
      bij({ detail: { verstuurd: 0 } });
      return function () { window.removeEventListener('reis-wijziging-verstuurd', bij); };
    }, []);
    var w = leesWijzigingen(), ik = mijnId();
    function klaar(uitslag) {
      setOpslag(uitslag);
      // De wijziging staat in de wachtrij (ook na versturen, tot de verse ophaalronde) en is zo meteen zichtbaar;
      // wordt ze geweigerd, dan verdwijnt ze weer uit beeld (de basis blijft de stand van de server).
      if (uitslag === 'ok') { laatsteOpslag.current = Date.now(); verstuurWijzigingen(); }
      tik();
      return uitslag;
    }
    var eigen = Object.keys(w).filter(function (k) { return ik && w[k].user_id === ik; });
    var fouten = eigen.filter(function (k) { return w[k].fout; }).length;
    var wachtend = eigen.filter(function (k) { return !w[k].fout && !w[k].verzonden; }).length;
    return {
      route: O.pasWijzigingenToe(basis.route, 'route_punten', w, ik),
      verblijven: O.pasWijzigingenToe(basis.verblijven, 'verblijven', w, ik),
      activiteiten: O.pasWijzigingenToe(basis.activiteiten, 'activiteiten', w, ik),
      dagplannen: O.pasWijzigingenToe(basis.dagplannen, 'dagplannen', w, ik),
      wijzig: function (tabel, id, velden) { return klaar(zetWijziging(tabel, id, velden)); },
      voegToe: function (rij) { return klaar(nieuweActiviteit(rij)); },
      verwerp: function () { wisGeweigerdeWijzigingen(); setOpslag('ok'); tik(); },
      opslag: opslag, wachtend: wachtend, fouten: fouten
    };
  }
  // Melding over wijzigingen die nog niet (of niet) zijn aangekomen; geweigerde kun je verwerpen.
  function WijzigStand(p) {
    var wz = p.wz;
    var t = wz.opslag === 'uitgelogd' ? 'Je bent niet ingelogd: je laatste wijziging is níet bewaard.'
      : wz.opslag === 'vol' ? 'De opslag van deze telefoon is vol: je laatste wijziging is níet bewaard.'
      : wz.fouten ? wz.fouten + (wz.fouten === 1 ? ' wijziging is' : ' wijzigingen zijn') + ' geweigerd en niet opgeslagen.'
      : wz.wachtend ? wz.wachtend + (wz.wachtend === 1 ? ' wijziging staat' : ' wijzigingen staan') + ' op deze telefoon en gaan mee zodra er verbinding is.' : '';
    if (!t) return null;
    return h('div', { className: wz.opslag !== 'ok' || wz.fouten ? 'nv-melding nv-wijzig__stand' : 'nv-muted nv-wijzig__stand', role: 'status' }, t,
      wz.fouten ? h('button', { type: 'button', className: 'nv-knop', onClick: wz.verwerp }, 'Verwerpen') : null);
  }

  function Reispagina(props) {
    var data0 = props.data, r = data0.reis, stops = data0.stops;
    // Onderweg: is deze reis actief (vanaf de dag vóór vertrek), dan staat Vandaag vooraan en opent Plek voor plek
    // op de plek van vandaag (besluit gebruiker 2026-10-04).
    var gezin = data0.gezin || {};
    var vandaag = vandaagIso(!!gezin.beheerder);
    var onderweg = O.actieveReis([r], vandaag);
    // Wijzigen in de app: alleen ouders; onderweg alles uit O.WIJZIGBAAR, vóór de reis alleen contact (O.bewerkFase).
    var wz = A(useWijzigingen(data0), { fase: gezin.beheerder ? O.bewerkFase(r, vandaag) : null });
    var data = A(data0, { route: wz.route, verblijven: wz.verblijven, activiteiten: wz.activiteiten, kaart: A(data0.kaart, { dagplannen: wz.dagplannen }) });
    var pk = React.useState(function () {
      var hier = onderweg && O.dagOverzicht({ reis: r, stops: stops, route: data.route, verblijven: data.verblijven }, vandaag).plekId;
      return hier || (stops[0] && stops[0].id);
    }), plekId = pk[0], setPlekId = pk[1];
    // Dag voor dag heeft een eigen gekozen plek: deelt het die met Route, dan verandert bij een tik in Route het onderdeel
    // erboven van hoogte en springt de pagina weg (gevonden in de rooktest, 2026-11-25).
    var vpk = React.useState(plekId), verhaalPlekId = vpk[0], setVerhaalPlekId = vpk[1];
    React.useEffect(function () { document.title = r.titel + ' · Onze reizen'; }, [r.titel]);
    // Vanuit een hoofdstuk ("Bekijk de plek"): naar Route, pas nadat de nieuwe plek getekend is (en de tabrij al goed staat).
    // Binnen het programma: alleen terug naar het paneel als je al voorbij het begin bent.
    var np = React.useState(0), naarProgramma = np[0], setNaarProgramma = np[1];
    React.useEffect(function () { if (naarProgramma) naar('plek-paneel'); }, [naarProgramma]);
    function kiesPlek(id, blijf) {
      setPlekId(id);
      if (!blijf) return setNaarProgramma(function (n) { return n + 1; });
      var el = document.getElementById('plek-paneel');
      if (el && el.getBoundingClientRect().top < 0) naar('plek-paneel');
    }
    // Reisverslag: vanaf vertrek, voor de ouders (schrijven) of zodra er iets geschreven is (lezen).
    var vs = useVerslagen(data);
    var verslagDagen = O.verslagDagen(r, vandaag);
    var toonVerslag = verslagDagen.length > 0 && (!!gezin.beheerder || vs.rijen.some(function (v) { return v.tekst && v.tekst.trim(); }));
    var plekken = React.useMemo(function () {
      var uit = {}, d = { reis: r, stops: stops, route: data.route, verblijven: data.verblijven };
      verslagDagen.forEach(function (dag) { uit[dag] = O.dagOverzicht(d, dag).plek; });
      return uit;
    }, [verslagDagen.join()]);
    // Dag voor dag alleen bij een reis met dagverhalen (besluit gebruiker 2026-11-24). Een verhaal met status
    // concept (nog niet nagekeken) ziet alleen een ouder.
    var verhalen = (data.dagverhalen || []).filter(function (v) { return v && typeof v === 'object' && (!!gezin.beheerder || v.status === 'akkoord'); });
    var perPlek = verhalenPerPlek(stops, data.route, verhalen);
    var metVerhalen = stops.some(function (s) { return perPlek[s.id].tonen.length > 0; });
    // Naar Dag voor dag (vanuit een hoofdstuk of "Volgend hoofdstuk"): pas scrollen als de nieuwe plek getekend is.
    var po = React.useState(null), planOpen = po[0], setPlanOpen = po[1]; // hooguit één dagplan open in Dag voor dag
    var nv = React.useState(0), naarVerhaal = nv[0], setNaarVerhaal = nv[1];
    // Doel: de banner van de plek (begin van het hoofdstuk), of bij de wissel Dagen | Route meteen de dagen zelf, zoals
    // Route op het plek-paneel landt (besluit gebruiker 2026-12-08).
    var verhaalDoel = React.useRef('verhaal-start');
    React.useEffect(function () { if (naarVerhaal) naar(verhaalDoel.current); }, [naarVerhaal]);
    function kiesVerhaal(id, spring, doel) {
      setVerhaalPlekId(id);
      verhaalDoel.current = doel || 'verhaal-start';
      if (spring) return setNaarVerhaal(function (n) { return n + 1; });
      var el = document.getElementById('verhaal-start');
      if (el && el.getBoundingClientRect().top < 0) naar('verhaal-start');
    }
    var secties = (onderweg ? [['vandaag', 'Vandaag']] : []).concat(SECTIES.slice(0, 1), metVerhalen ? [['dagvoordag', 'Dag voor dag']] : [],
      SECTIES.slice(1, 4), toonVerslag ? [['verslag', 'Verslag']] : [], SECTIES.slice(4));
    if (O.bewerkFase(r, vandaag)) secties = secties.concat([['nood', 'Nood']]);
    // Eén onderdeel tegelijk (nieuwe look 2026-12-22). Dichte onderdelen blijven bestaan (hidden), zodat een halve
    // wijziging, een gekozen plek of een filter niet verdwijnt. Het onderdeel staat in het adres (#slapen): herladen
    // en de kaart op het startscherm (#vandaag) openen meteen het goede scherm.
    var heeftSectie = function (id) { return secties.some(function (s) { return s[0] === id; }); };
    var a = React.useState(function () { var id = location.hash.slice(1); return heeftSectie(id) ? id : 'overzicht'; }), gekozen = a[0], setGekozen = a[1];
    var actief = heeftSectie(gekozen) ? gekozen : 'overzicht';
    var nu = React.useRef(actief); nu.current = actief;
    var hoogte = React.useRef({}), doel = React.useRef(null), begin = React.useRef(actief), sectiesRef = React.useRef(secties); sectiesRef.current = secties;
    // bovenaan: niet terug naar waar je was, maar naar het begin (een link naar het onderdeel).
    function open(id, naarId, bovenaan, terug) {
      var zelfde = id === nu.current;
      hoogte.current[nu.current] = window.scrollY;
      doel.current = { id: naarId || null, y: bovenaan || zelfde || id === 'vandaag' ? 0 : hoogte.current[id] || 0, zacht: zelfde };
      if (zelfde) return spring();
      // Een nieuw scherm komt in de geschiedenis: de terugknop van de telefoon gaat naar het vorige scherm.
      if (!terug) history.pushState(null, '', '#' + id);
      setGekozen(id);
    }
    // Pas scrollen als het nieuwe scherm getekend is: naar het gevraagde stuk, of waar je daar gebleven was.
    function spring() {
      var d = doel.current; doel.current = null;
      if (!d) return;
      var el = d.id && document.getElementById(d.id);
      if (el) el.scrollIntoView({ block: 'start' });
      else window.scrollTo({ top: d.y, behavior: d.zacht && !rustig() ? 'smooth' : 'auto' });
      // De focus gaat mee naar het gevraagde stuk of het scherm (toetsenbord, schermlezer), zonder extra sprong.
      var focus = el || document.querySelector('[data-scherm="' + nu.current + '"]');
      if (focus) { if (!focus.hasAttribute('tabindex')) focus.setAttribute('tabindex', '-1'); focus.focus({ preventScroll: true }); }
      window.dispatchEvent(new Event('scroll'));
    }
    React.useLayoutEffect(spring, [actief]);
    React.useEffect(function () {
      function bij(e) { open(e.detail.scherm, e.detail.id === e.detail.scherm ? null : e.detail.id, true); }
      function terug() { var id = location.hash.slice(1); open(sectiesRef.current.some(function (s) { return s[0] === id; }) ? id : begin.current, null, false, true); }
      // Zelf de scrollstand bewaren: de browser kent de losse schermen niet.
      var stand = history.scrollRestoration;
      history.scrollRestoration = 'manual';
      window.addEventListener('reis-naar', bij);
      window.addEventListener('popstate', terug);
      // Offline: de hele reis met foto's alvast op de telefoon (ook hier, want onderweg sla je het startscherm over,
      // en het doorsturen breekt het voorladen daar af). Hooguit één keer per dag (voorlaadReis).
      if (onderweg) voorlaadReis(r.slug);
      return function () { window.removeEventListener('reis-naar', bij); window.removeEventListener('popstate', terug); history.scrollRestoration = stand; };
    }, []);
    // Eén scherm: kop met de naam van de reis (Reis zelf heeft de grote foto) en het onderdeel.
    function scherm(id, inhoud) {
      return h('div', { key: id, 'data-scherm': id, hidden: actief !== id, tabIndex: -1, className: 'nv-scherm' }, inhoud);
    }

    // Hartje = "was leuk" na de reis: afgerond (herinnering) of na thuiskomst (O.naReis); onderweg vanaf de dag of de plek.
    var hart = useHartjes(data.gezin, { herinnering: r.stemming === 'herinnering' || O.naReis(r, vandaag), vandaag: onderweg ? vandaag : null,
      aankomst: O.aankomstPlekken(data.verblijven), smaak: data.smaak });
    var p = { reis: r, herinnering: r.stemming === 'herinnering', stops: stops, dagen: data.dagen, route: data.route,
      verblijven: data.verblijven, budget: data.budget, activiteiten: data.activiteiten, dagverhalen: verhalen, hart: hart, foto: maakFoto(data.fotos), kiesPlek: kiesPlek,
      naarVerhaal: metVerhalen ? function (id, doel) { kiesVerhaal(id, true, doel); } : null, perPlek: perPlek,
      // Bewerken: alleen ouders; onderweg alles, vóór de reis alleen contact (besluit gebruiker 2026-10-18).
      wz: wz, bewerk: !!wz.fase, vandaag: vandaag,
      kaart: data.kaart, planOpen: planOpen, setPlanOpen: setPlanOpen,
      // Dagplan aanpassen: ouders, tot en met de reis zelf; null = terug naar het advies.
      wijzigPlan: wz.fase ? function (id, eigen) { return wz.wijzig('dagplannen', id, { eigen: eigen }); } : null };
    // Het dagverhaal van een datum (voor het plan op Vandaag en de sprong naar morgen).
    function verhaalOp(datum) {
      for (var i = 0; i < stops.length; i++) {
        var aankomst = aankomstVan(data.route, data.dagen, stops[i].id);
        var v = perPlek[stops[i].id].tonen.filter(function (x) { return O.verhaalDatum(aankomst, x.dag_in_plek) === datum; })[0];
        if (v) return { v: v, s: stops[i], datum: datum };
      }
      return null;
    }
    return h(FotoCtx.Provider, { value: p.foto },
      actief === 'overzicht' ? null : h('h1', { className: 'nv-paginakop' }, r.titel),
      h('main', null,
        data.fotoFout && h('div', { className: 'nv-wrap' }, h(FotoMelding, { fout: data.fotoFout })),
        onderweg ? scherm('vandaag', h(Vandaag, { dag: O.dagOverzicht({ reis: r, stops: stops, route: data.route, verblijven: data.verblijven, activiteiten: data.activiteiten,
          hartjes: hart.g.hartjes || [], smaak: data.smaak }, vandaag), hart: hart, beheerder: !!gezin.beheerder, reisId: r.id, vs: vs, gezin: gezin, wz: wz,
          // Weer: de plek van vandaag en die van morgen (na een reisdag een andere plek).
          stops: stops, plekMorgen: O.dagOverzicht({ reis: r, stops: stops, route: data.route, verblijven: data.verblijven }, O.plusDagen(vandaag, 1)).plekId,
          open: O.openVanGisteren({ reis: r, route: data.route, verblijven: data.verblijven, activiteiten: data.activiteiten }, vandaag),
          plekGisteren: O.dagOverzicht({ reis: r, stops: stops, route: data.route, verblijven: data.verblijven }, O.plusDagen(vandaag, -1)).plek,
          p: p, scherm: actief === 'vandaag', plan: verhaalOp(vandaag), planMorgen: verhaalOp(O.plusDagen(vandaag, 1)) })) : null,
        scherm('overzicht', h(React.Fragment, null, h(Opening, p), h(K.Reiskaart, A(p, { open: actief === 'overzicht' })),
          h(Overzicht, p), wz.fase ? h('div', { className: 'nv-wrap' }, h(K.KaartInstellen, { kaart: data.kaart, reisId: r.id })) : null)),
        metVerhalen ? scherm('dagvoordag', h(DagVoorDag, A(p, { plekId: verhaalPlekId, verhalen: verhalen, kiesVerhaal: kiesVerhaal, beheerder: !!gezin.beheerder,
          na: p.herinnering || O.naReis(r, vandaag), open: actief === 'dagvoordag' }))) : null,
        scherm('programma', h(Programma, A(p, { plekId: plekId, open: actief === 'programma' }))), scherm('slapen', h(Slapen, p)), scherm('doen', h(Doen, p)),
        toonVerslag ? scherm('verslag', h(Reisverslag, { reis: r, vs: vs, gezin: gezin, dagen: verslagDagen, plekken: plekken, beheerder: !!gezin.beheerder, vandaag: onderweg ? vandaag : null })) : null,
        scherm('kosten', h(Kosten, p)),
        // Noodnummers alleen bij een reis die nog komt of loopt (niet bij een herinnering of na thuiskomst).
        O.bewerkFase(r, vandaag) ? scherm('nood', h(Noodnummers, { stops: stops, nood: data.nood, beheerder: !!gezin.beheerder })) : null),
      h(Voet, { tekst: r.titel, onUitloggen: props.onUitloggen }),
      h(Menu, { secties: secties, actief: actief, kies: function (id) { open(id); } }));
  }

  // ═════════════ app: welk scherm ═════════════
  // Adres: ./ = startscherm, ?reis=<slug> = reispagina.
  // Het URL-fragment (uitnodigings- of resetlink) één keer verwerken, vóór het renderen.
  var FRAGMENT = verwerkAuthFragment();
  var LINK_KAPOT = 'De link werkt niet (meer). Vraag een nieuwe uitnodiging aan.';

  // Vlag "deze keer al geopend": gezet bij elk geslaagd laden (ook als je via een link meteen op een reis opent).
  // Lukt bewaren niet (privévenster, geblokkeerd), dan niet doorsturen: anders kom je nooit meer op het startscherm.
  var NAAR_VANDAAG = 'reis-naar-vandaag';
  function leesSessie(k) { try { return sessionStorage.getItem(k) === '1'; } catch (e) { return true; } }
  function zetSessie(k) { try { sessionStorage.setItem(k, '1'); return sessionStorage.getItem(k) === '1'; } catch (e) { return false; } }

  function App() {
    var s = React.useState(function () {
      if (FRAGMENT === 'invite' || FRAGMENT === 'recovery') return { scherm: 'wachtwoord' };
      if (FRAGMENT === 'fout') return isIngelogd() ? { scherm: 'fout', tekst: LINK_KAPOT } : { scherm: 'inloggen', melding: LINK_KAPOT };
      return { scherm: isIngelogd() ? 'laden' : 'inloggen' };
    }), st = s[0], zet = s[1];

    function haal(slug) { return slug ? haalReis(slug) : haalReizen(); }
    function laad() {
      var slug = new URLSearchParams(location.search).get('reis');
      zet({ scherm: 'laden' });
      haal(slug).then(function (res) {
        // 401: eerst één keer de sessie verversen en opnieuw proberen, pas daarna uitloggen.
        if (res && res._error && res.status === 401) return huidigeAuthToken(true).then(function (t) { return t ? haal(slug) : res; });
        return res;
      }).then(function (res) {
        if (!isIngelogd()) return zet({ scherm: 'inloggen' }); // intussen uitgelogd
        if (slug && res === null) return zet({ scherm: 'fout', tekst: 'Deze reis bestaat niet of is niet zichtbaar voor dit account.' });
        if (res._error && res.status === 401) { clearAuthSession(); return zet({ scherm: 'inloggen', melding: 'Je sessie is verlopen. Log opnieuw in.' }); }
        if (isFout(res)) return zet({ scherm: 'fout', tekst: res.status === 0 ? 'Geen verbinding. Controleer je internet en probeer het opnieuw.' : 'Laden mislukt: ' + res.message });
        // Onderweg meteen op Vandaag (besluit gebruiker 2026-10-18): één keer per keer openen (sessionStorage, per
        // tabblad of keer starten van de app), zodat ← naar alle reizen daarna gewoon op het startscherm blijft.
        var alGeopend = leesSessie(NAAR_VANDAAG), bewaard = zetSessie(NAAR_VANDAAG);
        if (!slug && bewaard && O.openOpVandaag(res.actief, alGeopend)) return location.replace(O.vandaagAdres(res.actief.reis.slug, location.search));
        zet({ scherm: slug ? 'reis' : 'start', data: res });
        verstuurAlles(); // wat zonder bereik geschreven of gewijzigd is, alsnog versturen
      });
    }
    React.useEffect(function () { if (st.scherm === 'laden') laad(); }, []);
    function uitloggen() {
      // Niet-verstuurd reisverslag blijft op deze telefoon staan (gaat mee als je weer inlogt); wel eerst waarschuwen.
      if ((heeftOnverzondenVerslag() || heeftOnverzondenWijziging()) && !window.confirm('Er staat nog een reisverslag of wijziging op deze telefoon die niet is verstuurd. Het blijft bewaard en gaat mee zodra je weer inlogt met verbinding. Toch uitloggen?')) return;
      signOut().then(function () { zet({ scherm: 'inloggen' }); });
    }

    if (st.scherm === 'inloggen') return h(Inloggen, { melding: st.melding, onIngelogd: laad });
    if (st.scherm === 'wachtwoord') return h(WachtwoordInstellen, { type: FRAGMENT, onKlaar: laad });
    if (st.scherm === 'laden') return h(Status, { tekst: 'Laden…' });
    if (st.scherm === 'fout') return h(Status, { fout: true, tekst: st.tekst, kinderen: h('p', { className: 'nv-status__knoppen' },
      h('button', { type: 'button', className: 'nv-knop', onClick: laad }, 'Opnieuw proberen'),
      h('a', { className: 'nv-knop', href: './' }, 'Alle reizen'),
      h('button', { type: 'button', className: 'nv-knop', onClick: uitloggen }, 'Uitloggen')) });
    if (st.scherm === 'start') return h(Startscherm, { data: st.data, onUitloggen: uitloggen });
    return h(Reispagina, { data: st.data, onUitloggen: uitloggen });
  }

  ReactDOM.createRoot(document.getElementById('root')).render(h(App));
})();
