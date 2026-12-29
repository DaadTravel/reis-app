# Rooktest — kernflows reis-app

Handmatige checklist om na een grotere wijziging (nieuwe feature,
architectuurwijziging, Supabase-wijziging, deploy) af te vinken in de
echte app. Vervangt geen automatische tests, maar vangt de flows die
het meest pijn doen als ze breken.

Automatisch vooraf: `tests/opmaak.html` openen (via een lokale server of
op GitHub Pages) — alle tests groen.

Datum: ____________  Wijziging getest: ____________
Toestel(len): ____________  Versie (CACHE in `sw.js`): ____________

## Kernflows

- [ ] **Inloggen** — met een leeg veld of een fout wachtwoord: een
      Nederlandse melding, geen Engelse servertekst. Met het juiste
      wachtwoord: het startscherm.
- [ ] **Startscherm** — opent met de grote foto van de eerstvolgende gekozen
      reis: titel, "Nog N dagen", periode, scores en de knop "Bekijk de reis", die zonder
      scrollen in beeld is (ook liggend). Geen gekozen reis: kop "Onze reizen". Daaronder
      alle reizen, gegroepeerd in "Nog te gaan", "Ideeën voor later" en
      "Al gemaakt", met kaartfoto. Onbekend aantal nachten = "?".
      Een geboekte of betaalde reis staat vanaf de dag na thuiskomst bij "Al gemaakt" (lokaal:
      testomgeving in `bron/apptest/`, dag na thuiskomst); een reis die nog optie/voorstel is niet.
- [ ] **Reispagina** — tik op een reis: Overzicht met de foto bovenaan en credit. Overzicht,
      Route, Doen, Slapen en Kosten zijn er alle vijf als eigen scherm (ook als een onderdeel
      nog leeg is). Geen citaatfoto meer.
- [ ] **Opening** — op de foto: kicker, periode, titel en één regel "11 dagen · 10
      nachten · 3 plekken" (wit, leesbaar), met golfrand; daaronder op papier de kop, de lede als
      schuin citaat, het feitenblok (Route/Reis, Weer, Ideeën, Stand; "Wanneer" alleen
      zonder reisdatums) en "Waar de reis zich voor leent" (vanaf 820 px naast elkaar). Een reis
      zonder foto: effen blauwgroen. Geen "Waar we naar uitkijken".
- [ ] **Menu** — onderin met golfrand: Reis (Overzicht, Dag voor dag), Plekken (Route, Doen) en
      Boekingen (Slapen, Kosten, Nood); onderweg ook Nu (Vandaag, Verslag), na de reis
      Verslag. Erboven de onderdelen van die groep en ← naar alle reizen; het open onderdeel met
      een golflijntje. Terug op een scherm = waar je gebleven was; nog eens tikken = naar boven.
      Een half ingevuld wijzigformulier staat er nog. Herladen = hetzelfde scherm; de terugknop van de telefoon = het vorige scherm. De voet verdwijnt
      nooit achter het menu. Nergens horizontaal scrollen, ook niet op 320 px. "Dag voor
      dag" alleen bij een reis met dagverhalen, Nood alleen tot en met thuiskomst.
- [ ] **Feiten van de reis** — in het feitenblok bij een autoreis "roadtrip · … km
      route" en, als ingevuld, "· … km gereden". Past op een telefoon zonder
      horizontale scrollbalk.
- [ ] **Plekkenlijst in Route** — bovenaan Route "Vertrek …", dan één regel per plek
      (nummer, aankomstdatum, naam, nachten, reistijd van de rit ernaartoe, ›) in
      een licht vlak, de gekozen plek gekleurd; "Thuis …" eronder. Alles in één
      overzicht, nergens zijwaarts scrollen; vanaf 820 px in twee kolommen. Een rit
      zonder gekozen vervoer toont de iconen en "keuze nodig". Tik op een regel =
      die plek en naar het plek-paneel.
- [ ] **Hoofdstukken** — onder de opening "De reis in N hoofdstukken": een slingerende weg met
      een wagentje dat meerijdt met het scrollen (het vervoer van die rit), per plek de rit
      ernaartoe als label ("Van → Naar · km · reistijd", niet nagemeten = "rit nog meten", na de
      reis nooit), een polaroid (allemaal even groot, elk een andere hoek, naast de tekst vanaf
      820 px), nummer, naam, periode, de korte zin, sterren/hartjes bij de ideeën van die plek.
      Onderaan de rit naar huis. Tik op de foto of "Bekijk de plek" = Route bij die plek.
- [ ] **Dag voor dag** (alleen bij een reis met dagverhalen; welke reis en plek
      lokaal: zie `.claude/overdracht.md`) — "Lees het dagverhaal" bij een hoofdstuk opent Dag voor dag bij die
      plek. Plek-hero met gescheurde onderrand, daaronder de plek-tabs (plakken bovenaan);
      de dagregel als intro; dagen in volgorde: compact (kop, één zin) en uitgelicht
      (polaroid om en om, vanaf 820 px naast de tekst), met "Dag N · datum", de rit
      (rijdag) of de praktische regel, "Mijn tips" en de ideeën met ★/♥ (zelfde knop en
      info-venster als Doen). Plek zonder verhalen: alleen de dagregel. "Volgend
      hoofdstuk" gaat naar de volgende plek. Als tiener geen verhalen met status
      concept, geen gestreept fotovlak en geen beheermeldingen (lokaal `&concept=1`:
      tiener ziet geen knop Dag voor dag, ouder wel met label "Concept"). Rare data:
      `&verhaalmonkey=1` geeft geen fout. Verslag heet "Ons verslag".
- [ ] **Plek kiezen** — "Bekijk de plek" bij een hoofdstuk opent Route direct bij
      die plek. Tijdens het lezen plakt een balk "3. Plek ‹ ›" bovenaan:
      ‹ › wisselt van plek (het paneel begint net onder de balk), een tik op de naam
      gaat terug naar de plekkenlijst. Toetsenbord: pijltjes in de lijst.
- [ ] **Tips** — bij een plek één tipskader "Tips voor …", altijd open
      (geen losse opsommingspunten en geen uitklapknop); geen tip dubbel.
      Bij twee bezoeken: zie hieronder.
- [ ] **Onderweg** — onderaan elke plek een groen kader met aankomst
      (vorige → deze plek) en vertrek (deze plek → volgende), met vervoer,
      km, reistijd en prijs (onbekend = "?" / "€ ?"); een autorit toont
      géén prijs (ook niet in de plekkenlijst), vlucht/boot/overig vervoer wel;
      tik op een regel = naar die plek. Bus en trein krijgen een eigen
      icoon en naam; een eigen naam (bijv. "Privébusje") gaat voor; "? km"
      alleen bij een autorit. Bij een roadtrip: bij elke plek ingevuld.
      Een plek met twee bezoeken: 4 etappes. Heen- en terugreis staan onder hun
      rit met tijden en tekst (bij de plek van aankomst en vertrek, eerste en
      laatste rit).
- [ ] **Twee bezoeken** — een plek die twee keer in de route staat
      (welke: zie `.claude/overdracht.md`) toont "2 bezoeken", per bezoek datum,
      nachten, eigen tekst en eigen tips ("Tips 1e bezoek"); het hoofdstuk
      ("2 bezoeken · 3 + 1 nachten") en de chip tonen de nachten per bezoek. Tips per bezoek: elk bezoek een eigen tipskader,
      geen tip in beide.
- [ ] **Rit, verblijf, excursie** — onder elke rit datum en tijden
      (vorm: "wo 1 jan, 22:00 → 06:00 (+1 dag)"); in het plek-paneel een
      blok Slapen met elk geboekt verblijf (of status onbekend), zijn data en (als ingevuld)
      adres, telefoon en e-mail als tikbare links en de boekingscode; een
      plek met een verblijfwissel toont beide verblijven. Doen: plek,
      datum en tijden (vorm: "Plek · wo 1 jan, 13:00–18:00"). Geen "per
      nacht" bij opties. Een verblijf met "Via" ingevuld toont "Geboekt
      via …" in het blok Slapen en "· via …" op de verblijfkaart; een rit
      en een excursie tonen "Geboekt via …" en (als ingevuld) "Vertrek: …" of
      "Ophalen: …". Een tik op een adres, vertrekpunt of ophaalpunt opent Google Maps. Een
      verblijf of activiteit zonder status toont "Status ?"; zo'n verblijf
      staat in het plek-paneel in het blok Slapen, net als een geboekt.
- [ ] **Links** — een fotocredit opent de Commons-pagina en de licentie
      in een nieuw tabblad; een verblijf met link opent de website.
- [ ] **Onbekend is "?"** — geen datum = "Datum ?"; onbekend ontbijt,
      zwembad, beoordeling of prijs = "?"; een onbekend kostentotaal geeft
      "+ ?" en "rest ?", nooit € 0.
- [ ] **Uitloggen** — terug naar het inlogscherm; herladen blijft op het
      inlogscherm.
- [ ] **Uitnodiging** — (alleen bij een nieuw account) de link uit de
      mail opent "Wachtwoord instellen"; daarna ingelogd.

- [ ] **Hartjes** — bij een idee je eigen ♥ (ouder) of ★ (tiener) aan en
      uit; de namen van de gevers eronder; Doen filtert Alles / ★ / ♥. Na de
      dag (of bij een afgeronde reis) betekent hetzelfde hartje "was leuk"
      (groen; beide = goud). (i)-knop opent het info-venster; × en Esc sluiten.
- [ ] **Foto's bij activiteiten** — Route: 1 of 2 grote foto's boven een
      activiteit; Doen, Dag voor dag en Vandaag: een kleine foto naast de naam.
      Tik = pop-up met beide foto's (vegen) en credit. Zonder foto: het icoon.
- [ ] **Vergelijken en smaak** (alleen ouder) — onderaan het startscherm
      "Onze smaak" en de vergelijkingstabel, ingeklapt; een tiener ziet ze niet.
- [ ] **Wijzigen vóór de reis** (ouder, reis die nog komt) — "Wijzig" bij
      een rit of geboekt verblijf toont alleen adres, telefoon, e-mail,
      boekingscode en notitie, met de uitleg dat tijden via de Excel gaan.
      Fout e-mailadres geeft een melding; na opslaan staat het er direct.
- [ ] **Noodnummers** — Boekingen → Nood bij een reis die nog komt of loopt: per land de
      nummers (tik = bellen), de ambassade, altijd Buitenlandse Zaken 24/7
      en de reisverzekering. Bij meer landen de plekken erbij. Niet bij een
      afgeronde reis.
- [ ] **Weer** — in het plek-paneel van een komende reis "Weer half mei:
      meestal ± …" met bron; binnen 15 dagen per dag de verwachting (lokaal:
      `&vandaag=…&nepweer=1`).
- [ ] **Verbeterronde 2026-12-08** — opening: periode tussen de kicker
      en de titel, eronder dagen · nachten · plekken. Hoofdstukken: rit als
      label op de stippellijn, "Lees het dagverhaal" gevuld en "Bekijk in
      Route" omlijnd. **Dagen | Route**: in Dag voor dag bij plek A op Route
      tikken → Route staat op plek A; in Route › naar plek B en op Dagen →
      Dag voor dag op plek B. Slapen: "Ontbijt" zonder "ja", geen zwembad =
      doorgestreept, onbekend "?", kamers vóór beoordeling, naam linkt naar
      de boekingssite. Verblijf in Route en Vandaag: velden met label
      (Geboekt via, Boekingscode, Adres, Telefoon, E-mail), notitie als
      lijstje. Doen: het verlanglijstje staat open. Info-venster
      van een idee met ophaalpunt: "Startpunt: …" opent Google Maps.

## Onderweg (actieve reis)

Lokaal met de tijdreis `?reis=<slug>&vandaag=<datum tijdens die reis>` (als ouder en als
tiener; een werkend voorbeeld staat in `.claude/overdracht.md`).

- [ ] **Nu onderweg** — het startscherm opent met deze reis ("Dag x van y"); de knop
      "Naar vandaag" = naar Vandaag. "Nu" staat als eerste in het menu.
- [ ] **Vandaag** — waar we zijn (dag x van y), het weer, route vandaag met
      tijden en betaalstatus, slapen vannacht met adres/contact, gepland of
      vrije dag (top 3 ideeën), Morgen (met weer), reisverslag.
- [ ] **Nog open van gisteren** (ouder, vanaf dag 2) — onbetaalde dingen van
      gisteren met Wijzig; verdwijnt als alles af is.
- [ ] **Wijzigen onderweg** (ouder) — alle velden (tijden, betaalstatus
      erbij); vertrektijd wijzigen schuift de aankomst mee; zonder bereik
      "staat op deze telefoon", met bereik verstuurd. "+ Activiteit toevoegen".
- [ ] **Reisverslag** — typen, pagina herladen: tekst staat er nog;
      Kopieer met naam; onderdeel Verslag → Download verslag (.txt).

## Beveiliging

- [ ] Niet ingelogd: `?reis=<slug>` toont het inlogscherm, geen data.
- [ ] Ingelogd als lid: alle reizen zichtbaar.
- [ ] Ingelogd, maar geen lid (`reis.leden`): geen enkele reis zichtbaar.

## Op de eigen telefoon (PWA, alleen de gebruiker)

- [ ] **Installeren** — "Toevoegen aan beginscherm" geeft het icoon en
      de naam "Reizen"; de app opent zonder adresbalk.
- [ ] **Offline** — een reis één keer online openen, dan vliegtuigmodus
      aan en de app opnieuw openen: dezelfde reis is leesbaar, met foto's (ook
      Dag voor dag met de dagfoto's),
      en je blijft ingelogd. Een reis die nog nooit geopend was geeft een
      duidelijke melding "Geen verbinding".
- [ ] **Verslag offline** — tijdens een actieve reis in vliegtuigmodus het
      verslag typen: "Bewaard op deze telefoon"; met bereik gaat het mee.
- [ ] **Uitloggen wist offline data** — na uitloggen (offline) is geen
      reis meer te openen.
- [ ] **Nieuwe versie** — na een deploy (CACHE opgehoogd) laadt de app
      bij de eerste keer openen de nieuwe versie (de pagina herlaadt zich
      één keer vanzelf).

## Kaarten en dagplannen

- [ ] Overzicht: routekaart met alle plekken; tik op een nummer toont die rit.
- [ ] Route: kaart rond het verblijf; lagen aan en uit; tik op een speld toont reistijd en Route.
- [ ] Dag voor dag: "Dagplan, kaart en fototips" opent; drie onderdelen; vinkjes bij Meenemen blijven staan.
- [ ] Ouder: plan wijzigen, herladen, wijziging staat er nog; "Terug naar het advies" herstelt. Kind: geen knop Plan wijzigen.
- [ ] Vandaag (reis bezig): het plan van vandaag staat bovenaan, de link naar morgen opent het goede plan.
- [ ] Vliegtuigstand: alle kaarten schakelen naar de eigen kaart; daarna weer Google.
- [ ] Google: Kaart, Satelliet en 3D werken; de reistijden vermelden Google.
- [ ] Ouder: Kaart instellen, kaartpakket inladen en sleutel bewaren. Kind ziet dit niet.

## Aandachtspunten

- [ ] Belangrijkste info zichtbaar zonder scrollen (telefoon, portrait én
      landscape); geen horizontale scrollbalk.
- [ ] Tablet en desktop: kaarten in 2–3 kolommen, niets uitgerekt.
- [ ] Geen console-errors tijdens bovenstaande flows.

## Resultaat

Gevonden problemen: ____________
