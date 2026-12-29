# Werking van de schermen

Lees dit bij werk aan een scherm, knop, offline-gedrag of lay-out. De
kernregels staan in `CLAUDE.md`; velden, teksten en data in
`docs/reisinhoud.md`. Daar staat ook hoe het scherm weer, reisscore,
vervoersopties en fotocredits toont.

## Startscherm en onderdelen in detail

- **Startscherm opent met de grote foto** (`Uitgelicht`, besluit gebruiker
  2026-12-22) van de reis die nu loopt, anders de eerstvolgende gekozen reis
  met een vertrekdatum (`O.uitgelichteReis`): aftellen (`O.aftelTekst`),
  periode, scores en één knop. Geen gekozen reis: gewone kop "Onze reizen".
  Daaronder de reiskaarten per groep (losse ronde vormen).
- Adres `./` = startscherm, `?reis=<slug>` = reispagina.
- `app.js` doet auth (inloggen, sessie verversen, uitloggen, wachtwoord
  instellen na uitnodigingslink) en de datalaag (`sbFetch`/`sbWrite`,
  `haalReizen`, `haalReis`, ondertekende foto-URL's).
- `opmaak.js`: pure tekstfuncties (datums, bedragen, nachten, reistijd,
  fotocredit, rit- en verblijftijden, status) en afleidingen: `budgetRegel`
  (kostenpost → categorie), `reisFeiten` (periode, route-km, gereden km);
  onbekend wordt "?".
- `schermen.js`: de schermen (ontwerp Nevel): inloggen, wachtwoord
  instellen, startscherm, reispagina. Startscherm en vergelijkingstabel
  groeperen op `reizen.stemming` (`REIS_GROEPEN`): voorpret "Nog te gaan",
  **later "Ideeën voor later"** (sinds 2026-11-23, migratie …0030; een
  bewaard idee, gedraagt zich verder als voorpret), herinnering "Al gemaakt".
  De kaart toont bij later gewoon "Voorpret" (design-bundel kent 2 stemmingen). Een geboekte/betaalde reis staat
  vanaf de dag na thuiskomst bij "Al gemaakt", ook als de stemming nog voorpret is (`O.groepOp`, besluit gebruiker
  2026-11-27; de stemming in de database verandert niet).
- Alleen licht thema; donker is geparkeerd (besluit gebruiker 2026-09-30).
- Design-check toetst tot die tijd alleen licht.
- `tests/opmaak.html` dekt `opmaak.js` en de "?"-logica van de kosten- en
  verblijfkaarten.
- Designsysteem "Reisgids" is gemaakt met Claude Design. Patch 9: TripCard prop `extra` (scores op de kaart).
- **Offline (`sw.js`):** app-bestanden uit de cache (CACHE-versie), reisdata
  netwerk-eerst met de laatst opgehaalde versie als terugval, foto's bewaard
  op opslagpad (de ondertekende URL wisselt). Alle caches beginnen met
  `reis-app-` en alleen die worden opgeruimd (eigen domein, maar voor de
  zekerheid). Data- en fotocache worden bij uitloggen gewist (`app.js`,
  `DATA_CACHES`). Registratie en manifest zijn relatief, dus scope
  `/reis-app/` op Pages.
- `fonts/`: Instrument Serif, Figtree en Caveat (OFL, subsets
  latin/latin-ext; besluit gebruiker 2026-09-30: geen Google Fonts, werkt
  offline).

## Dagverhaal (Overzicht, Dag voor dag, opening)

Gebouwd in fase 0–7 (besluit gebruiker 2026-11-24; verloop en vervallen
onderdelen: `docs/geschiedenis.md`). Datamodel en schrijfregels:
`docs/reisinhoud.md` → Dagverhalen.

- **Afleidingen in `opmaak.js`** (met tests): `O.verhaalDatum`,
  `O.verhaalKop` ("Dag 3 · zo 12 mei"), `O.ritRegel` (rijdag uit de route,
  nachtvlucht op de aankomstdag, niet nagemeten = "rit nog meten"),
  `O.ritTekst` (de rit-regel zonder datum, gedeeld door `O.ritRegel` en de
  hoofdstukken; na de reis de bekende getallen en nooit "rit nog meten"),
  `O.kantelKant`, `O.verhalenVanPlek` (buiten de nachten tellen, niet
  tonen), `O.hoofdstukZin`, `O.reisSamenvatting` ("Roadtrip · 11 dagen ·
  3 plekken"; Roadtrip alleen als elke rit met gekozen vervoer de auto is)
  en `O.activiteitBijDag` (vaste datum gaat voor, afwijking melden).
- **Opening** (nieuwe look, besluit gebruiker 2026-12-22, vervangt het
  halfdoorzichtige kader van 2026-11-26): grote foto met kicker, periode
  (`O.reisPeriode`), titel en één regel (`O.startRegel(r, stops, true)`),
  met golfrand (`nv-hero`, `Golf`). Daaronder op papier (`nv-intro`) de kop,
  de lede, het feitenblok (`dl`: Wanneer, Route/Reis, Weer, Ideeën, Stand;
  zonder "Wanneer" als er reisdatums zijn) en de reisscore; vanaf 820 px
  feiten en reisscore naast elkaar. Zonder foto: effen lagune.
- **Overzicht = opening plus de hoofdstukken** (component `Hoofdstukken`):
  een slingerende weg (`Weg`, per hoofdstuk één bocht die boven en onder in
  het midden aansluit) met een wagentje dat meerijdt met het scrollen
  (`useWeg`; toont het vervoer van die rit). Per hoofdstuk de rit als label op
  de weg (`nv-hst__ritlabel`), een polaroid, korte zin als citaat en de
  ★/♥-tellers; onderaan de rit naar huis. **Alle polaroids even groot, elk
  met een eigen speelse hoek** (`--draai`, besluit gebruiker 2026-12-22).
  "Lees het dagverhaal" is een gevulde knop, "Bekijk de plek" (naar Route)
  een omlijnde.
- **Menu onderin** (component `Menu`, besluit gebruiker 2026-12-22, vervangt
  de plakbalk met hamburger): hoofdknoppen Nu (Vandaag, Verslag; alleen als
  die er zijn), Reis (Overzicht, Dag voor dag), Plekken (Route, Doen) en
  Boekingen (Slapen, Kosten, Nood), met daarboven de onderdelen van die groep
  en ← naar alle reizen. Nooit zijwaarts schuiven; liggend en vanaf 820 px op
  één regel.
- **Elk onderdeel is een eigen scherm** (`data-scherm`, dicht = `hidden`,
  nooit uit de boom: een halve wijziging of keuze blijft staan). Het open
  scherm staat in het adres (`#slapen`) en in de geschiedenis: de terugknop
  van de telefoon gaat naar het vorige scherm. Springen doe je altijd met
  `naar(id)`: staat het doel op een dicht scherm, dan opent dat eerst. Terug
  op een scherm kom je waar je gebleven was, behalve bij Vandaag.
- **Knop Dag voor dag alleen bij een reis met dagverhalen** (reizen zonder
  houden alleen Overzicht onder Reis, geen dubbele inhoud met Route). `haalReis` haalt
  `dagverhalen` apart (geen kolom volgorde; fout = gewoon geen Dag voor dag)
  met hun foto's.
- **Dag voor dag** (onderdeel `DagVoorDag`, tussen Overzicht en Route):
  plek-hero met gescheurde rand (`verhaal-start`), daaronder de plek-tabs
  (besluit 2026-11-26; eigen plakstrook `nv-plekplak`, ids
  `vtab-`/`verhaal-paneel`; eigen gekozen plek, los van Route: anders springt
  de pagina bij een tik in Route), de dagregel(s) uit `dagen.beleving` als
  intro, dan de dagen (`Dag`: uitgelicht met polaroid om en om, compact met
  één zin; beide met ritregel of logistiek, tips en ideeën met hartjes) en
  "Volgend hoofdstuk". Een compacte dag toont wél de ritregel (rijdag) en de
  activiteiten met hartjes; uitgelichte dagen mogen ruim (inspiratie gaat
  voor; de echte planning volgt later). Een plek zonder verhalen toont
  alleen de dagregel(s).
- **Ideeën bij een dag:** gekoppeld via `dagverhaal_id`, of met een vaste
  datum op die dag (die gaat voor; de ouder ziet een melding bij het
  verhaal).
- **Zichtbaarheid:** status `concept` ziet alleen een ouder (met label
  "Concept"); een tiener ziet alleen `akkoord`. Een ouder ziet ook een
  melding bij verhalen buiten de nachten en een gestreept vlak bij een
  uitgelichte dag zonder foto.
- **Bewuste grens:** een plek met twee bezoeken telt de dagen vanaf het
  eerste bezoek.
- De kop van Verslag heet "Ons verslag" (was ook "Dag voor dag").
- **Route** begint met een plekkenlijst die ook de keuze is (component
  `PlekKeuze`, "dienstregeling", vervangt tijdlijn en tabrij; besluit
  2026-11-26) en een plakbalk "N. Plek ‹ ›" (`nv-plekbalk`).
- **Dagen | Route:** in beide plakbalken (`nv-plekplak`, `nv-plekbalk`) een
  wisselknop (`Wissel`) naar dezelfde plek in het andere onderdeel; beide
  kanten landen op de inhoud (Route op `plek-paneel`, Dagen op
  `verhaal-paneel`, niet op de banner; v56).
- **Achtergrond:** overal papier (het afwisselen met zand verviel met de
  losse schermen).
- **Lokaal testen:** `bron/apptest/dagverhaal-test.js` (`&geenverhalen=1`,
  `&concept=1`, `&verhaalmonkey=1`). Instructie en proefversie staan in
  `bron/dagverhaal/` (gitignored).

### Verbeterronde (besluit gebruiker 2026-12-08)

- Verblijfkaart in Slapen is eigen (`VerblijfKaart`, vormgeving van
  `G.StayCard`): kenmerk aanwezig = alleen het woord ("Ontbijt"), afwezig =
  doorgestreept, onbekend = "Ontbijt ?"; kamers vóór de beoordeling
  (component `Kenmerken`, ook in het blok Slapen per plek in Route, daar
  zonder beoordeling: ontbijt, zwembad, kamers onder de periode; v56); de
  naam linkt naar de site waar geboekt is (`verblijven.link`).
- Praktische gegevens (`Contact`) staan als vaste velden met label (Geboekt
  via, Boekingscode, Adres, Telefoon, E-mail, Website met domeinnaam), daarna
  de notitie; een notitie met " · " wordt een lijstje.
- Het verlanglijstje staat open sinds Doen een eigen scherm is (2026-12-22;
  daarvoor ingeklapt); "Verberg het verlanglijstje (N)" klapt het dicht.
- Het info-venster toont `activiteiten.ophaalpunt` als "Startpunt: …"
  (Google Maps) onder Duur/Kosten/Let op, voor iedereen (`O.infoVan` →
  `startpunt`).

## Kaarten en dagplannen (besluit gebruiker 2026-12-22)

Alles in `kaart.js`; rekenwerk met tests in `opmaak.js` (`O.dagSchema`,
`O.kaartVenster`, `O.kaartXY`, `O.leesLijn`), data via `haalKaart`.

- **Routekaart** (`Reiskaart`, Overzicht, tussen opening en hoofdstukken):
  genummerde plekken, de rit van verblijf naar verblijf, per rit een
  kaartje. Zonder kaartbeeld én zonder Google-sleutel: niets.
  Start de reis met een vlucht, dan begint het kaartje bij de eerste rit
  daarna; een vlucht heet "Vlucht" en telt niet mee als rit (besluit
  gebruiker 2026-12-24). Een tussenpunt zonder plek (luchthaven) krijgt geen
  speld: we kennen de coördinaten niet.
- **Kaart per plek** (`Plekkaart`, Route): verblijf, te doen, tips,
  foto- en droneplekken als lagen; tik = reistijd vanaf het verblijf, en bij
  een activiteit het hartje en de info (`ActiviteitRij`).
- **Dagplan** (`Dagplan`): in Dag voor dag achter een knop (hooguit één
  open), op Vandaag altijd open. Onderdelen Dagplan, Foto en drone
  (droneadvies, objectieven, plekken met beste tijd) en Meenemen (vinkjes per
  telefoon, weg bij uitloggen).
- **Plan wijzigen**: ouders, tot en met de reis. Bewaart in
  `dagplannen.eigen` via dezelfde wachtrij als de andere wijzigingen (werkt
  dus offline); "Terug naar het advies" maakt `eigen` weer leeg. Een vaste
  vertrektijd in de route gaat voor het advies; zonder vaste tijd toont
  "Route vandaag" het vertrek uit het plan.
- **Google of offline**: de knoppen Kaart, Satelliet, 3D en Offline gelden
  voor alle kaarten en worden per toestel onthouden. Zonder internet, zonder
  sleutel of bij een geweigerde sleutel altijd de eigen kaart. Er is één
  Google-kaart die verhuist naar het vlak dat in beeld is, en hij laadt pas
  dan (minder aanvragen). Alleen dan ook gemeten reistijden (Routes API,
  zonder files, deze sessie bewaard); anders schattingen met ±.
- **Google Maps instellen**: ouders, onder Overzicht → Kaart instellen. De
  sleutel staat in `reis.instellingen` en geldt voor het hele gezin. Beperk hem
  bij Google tot het domein zonder pad (`https://daadtravel.github.io/*`, met
  pad werken de reistijden niet) en tot Maps JavaScript API en Routes API, met
  een daglimiet.
- Het droneadvies is ons eigen oordeel, geen toestemming; de link gaat naar
  de officiële kaart van het land (`dagplannen.drone_link`).

## Vandaag, reisverslag en offline onderweg

- **Onderweg** (besluit gebruiker 2026-10-04). Een gekozen reis (geboekt of
  betaald) is **actief** van de dag vóór vertrek t/m de dag van thuiskomst
  (`O.actieveReis`). Dan opent het startscherm met die reis ("Dag 7 van 24", knop
  "Naar vandaag"; `Uitgelicht`) en staat op de reispagina "Nu" met Vandaag
  vooraan in het menu. **De app opent dan meteen op Vandaag** (besluit
  gebruiker 2026-10-18, `O.openOpVandaag`/`O.vandaagAdres`, andere
  parameters zoals `?vandaag=` gaan mee): alleen de eerste keer laden per
  tabblad of keer starten (vlag `reis-naar-vandaag` in sessionStorage,
  gezet bij elk geslaagd laden, ook via een link naar een reis), zodat ←
  naar alle reizen daarna gewoon op het startscherm blijft. Kan de vlag
  niet bewaard worden: niet doorsturen. Uitloggen zet de vlag niet terug
  (opnieuw inloggen in hetzelfde tabblad = startscherm). Het voorladen
  voor offline (`voorlaadReis`) start daarom ook vanaf de reispagina
  zolang die reis actief is. **Vandaag** =
  de datum op de klok van de telefoon in de tijdzone waar je bent
  (`O.datumIn`; na een verre vlucht springt de dag mee). Testen met
  `?vandaag=JJJJ-MM-DD`: alleen lokaal of voor de beheerder (`vandaagIso`),
  er wordt niets opgeslagen; geen dummyreis in de database. Het scherm
  Vandaag (`O.dagOverzicht`), in deze volgorde: voor ouders vanaf dag 2 eerst
  "Nog open van gisteren" (`O.openVanGisteren`, besluit gebruiker
  2026-10-05: ritten zonder eigen auto, verblijf en activiteiten van gisteren
  die nog niet betaald zijn, elk met Wijzig, plus "Schrijf je verslag van
  gisteren" als je eigen verslag leeg is; verdwijnt als alles af is), dan
  route vandaag (betaalstatus
  bij vlucht, ferry, bus of trein, niet bij een eigen autorit; een
  nachtvlucht ook de dag erna als aankomst; een autorit na de eerste rit
  zonder tijd vertrekt "~09:00", gewoonte van het gezin), slapen vannacht (ontbijt, zwembad, kamers als bekend; betaald / nog betalen / "Status ?"),
  gepland (naam, tijd, ophaalpunt, contact en of er nog betaald moet
  worden; geen hartje, geen prijs) óf vrije dag (top 3 ideeën van de plek
  op ★/♥), morgen (uitchecken, route, activiteiten), voor ouders "+ Activiteit toevoegen" (onder Morgen, besluit
  gebruiker 2026-11-27), reisverslag. Bewust
  niet: kosten, beschrijving, de hele route. **Offline**: zodra een reis
  actief is, haalt de app hem met al zijn foto's op de achtergrond op
  (`voorlaadReis`). **Reisverslag** (`reis.verslagen`): per dag een eigen
  tekst per ouder (alleen bewerkers schrijven, iedereen leest; kinderen
  zijn kijker). Elke toetsaanslag gaat meteen naar de telefoon (localStorage
  `reis-verslag-wachtrij`), versturen daarna (na een pauze in het typen,
  bij openen van de app, weer verbinding en als de app naar de achtergrond
  gaat). Na aankomst blijft je laatste versie als eigen kopie staan
  (`verzonden: true`); je eigen tekst is altijd de nieuwste van server en
  telefoon (`gewijzigd`), en de database laat een oudere versie een nieuwere
  nooit overschrijven (trigger, migratie `…0020`). Kon het verslag niet
  geladen worden en staat er niets op de telefoon, dan kan er niet getypt
  worden. Uitloggen met onverstuurde tekst: eerst een waarschuwing; de
  tekst blijft op de telefoon (gaat mee na opnieuw inloggen). Knop
  "Kopieer" (datum · plek + teksten, voor Polarsteps, een appje of het
  fotoboek; Polarsteps kan niets importeren) en onderdeel Verslag met
  "Download verslag" (tekstbestand); **altijd met de naam van de
  schrijver** (besluit gebruiker 2026-10-04). Geen foto's in het verslag.
  Rollen: beide ouders bewerker, kinderen kijker.

## Bewerken onderweg en vóór de reis

- **Bewerken onderweg** (besluit gebruiker 2026-10-05). Alleen ouders
  (bewerker), tijdens een actieve reis: knop "Wijzig" op Vandaag en in Plek
  voor plek (verblijf, routes in Onderweg, geplande activiteiten; geen
  ideeën). **Vóór de reis alleen contact** (besluit gebruiker 2026-10-18,
  `O.bewerkFase` 'vooraf', ook bij een reis die nog een idee is):
  adres/ophaalpunt, telefoon, e-mail, boekingscode en notitie
  (`O.wijzigVelden`); tijden, datum, naam en betaalstatus blijven dan van
  de Excel. Herinnering of na thuiskomst: niets. Velden per tabel in
  `O.WIJZIGBAAR` (tijden, adres/ophaalpunt, telefoon, e-mail, boekingscode,
  betaalstatus, notitie; bij een activiteit ook naam en datum), gecontroleerd
  met `O.valideerWijziging`; leeg = wissen. **Aankomst volgt vertrek**
  (besluit gebruiker 2026-10-05, `O.volgTijd`): wijzig je de vertrektijd
  van een rit (of de begintijd van een activiteit), dan schuift de aankomst
  (eindtijd) evenveel mee als die al bekend was, ook over een tijdzone; was
  alleen de reistijd bekend, dan vertrek + reistijd (niet bij een vlucht,
  tijdzone onbekend). Over middernacht past `leg_aankomst_dagen` mee aan
  ("(+1)"); een activiteit gaat niet over middernacht. Heb je de aankomst
  zelf al gewijzigd, dan blijft die staan. "+ Activiteit toevoegen" op
  Vandaag (ID maakt de app, opnieuw versturen geeft geen dubbele rij; de
  volgorde kent de database toe, migratie `…0022`).
  Notitie (`leg_notitie`, `verblijven.notitie`, `activiteiten.notitie`, bijv.
  wifi, deurcode, gate) is zichtbaar voor het hele gezin. Opslaan: eerst op
  de telefoon (localStorage `reis-wijziging-wachtrij`, per veld, met
  `user_id`: alleen eigen items worden verstuurd en getoond), dan
  versturen (PATCH per rij); zonder bereik later. **De laatste
  synchronisatie overschrijft**, per veld (twee ouders die elk een ander
  veld wijzigen overschrijven elkaar niet; een open formulier stuurt alleen
  wat je zelf veranderde t.o.v. de stand bij openen). Na versturen blijft
  een kopie (`verzonden`) zichtbaar tot de reis vers is opgehaald (max. 2
  dagen na versturen, `verzondenOp`); die ophaalronde (`haalReisVers`: route,
  verblijven, activiteiten, met `cache: 'no-store'`, zodat de service worker
  alleen het netwerk gebruikt en geen oude kopie teruggeeft) gebeurt alleen
  als er iets verstuurd is of er nog kopieën staan (ook één keer bij openen).
  Geweigerd (4xx, behalve een verlopen sessie): niet meer tonen, niet
  opnieuw proberen, melding met knop "Verwerpen". Lukt bewaren niet
  (uitgelogd, opslag vol), dan blijft het formulier open.
  **Wijzigingen in de app winnen van de Excel**:
  elke wijziging vanuit de app komt via een trigger in het logboek
  `reis.wijzigingen` (tabel, rij, veld, oud, nieuw, door, op; alleen
  bewerkers lezen; aanpassingen via SQL worden niet gelogd). Bij het
  inlezen van de Excel eerst het logboek bekijken en verschillen aan de
  gebruiker voorleggen; na de reis werkt Claude de Excel bij uit het
  logboek (op verzoek, met overzicht vooraf). Niet onderweg: nachten,
  route, prijzen (zie `docs/backlog.md`).

## Hartjes, Doen en info-venster

- **Hartjes** (migratie `…0018`, besluit gebruiker 2026-10-04): tieners
  moeten ook zin hebben in de reis. Elk lid heeft een groep
  (`leden.groep`: `tiener` of `volwassene`; geen leeftijd of geboortedatum)
  en kan bij een activiteit aangeven wat hem aanspreekt (`reis.hartjes`, één
  per lid per activiteit). Activiteiten krijgen **geen** doelgroep-label: de
  hartjes laten zien wie wat wil. De app toont per gever het teken van zijn
  groep (`O.hartVorm`: tiener ★, volwassene ♥), je eigen knop in jouw vorm
  (in de knop een SVG, `VormIcoon`, geen letterteken: dat stond per apparaat
  net uit het midden),
  en in Doen een filter Alles / ★ Tieners / ♥ Ouders. Doen staat per plek
  (routevolgorde) en is het **verlanglijstje: ideeën alleen met minstens één
  hartje of ster, geboekt e.d. altijd** (`O.opVerlanglijst`, besluit gebruiker
  2026-10-04; afgeronde reis of geen gezinsdata: alles). **Alles rond een plek bij elkaar** (besluit gebruiker
  2026-10-04): het plek-paneel toont onder de tips "Te doen in …" met
  dezelfde activiteiten en hartjes, en het hoofdstuk in het reisoverzicht
  het aantal ★ en ♥ (`O.telVormen`). Eén hartjes-stand per
  reispagina (`useHartjes`), gedeeld door paneel, hoofdstukken en Doen. **Een idee
  (status voorstel) is een compacte regel** (`O.isIdee`; besluit gebruiker
  2026-10-04): icoon, naam, één regel uitleg en de hartjes, zonder prijs en
  zonder statuslabel; geboekt/betaald/optie (en status onbekend) houdt de
  volle regel met prijs, tijden en contact. Het plek-paneel toont eerst 4
  (`TE_DOEN_EERST`; geboekt eerst, dan de meeste hartjes, `O.sorteerTeDoen`)
  en "Toon nog …" voor de rest; de volgorde komt uit de stand bij het laden,
  zodat een idee niet wegspringt als je tikt. Dagtrips krijgen "(dagtrip)"
  in de naam. Per plek met mate: liever 4–8 goede ideeën dan alles.
  **Meer info achter de (i)-knop** (besluit gebruiker 2026-10-05): een idee
  krijgt een (i)-knop naast het hartje als er iets te tonen is
  (`O.infoVan`); die opent een **pop-up** (onderblad op de telefoon, venster
  op een groot scherm; `InfoVenster`, `<dialog>`) met foto + credit,
  `info_tekst` (alinea's gescheiden door een lege regel), voor **ouders ook**
  `info_duur`, `info_kosten`, `info_let_op` en de link (`activiteiten.link`,
  "Meer informatie"), en onderaan het hartje met de gevers. **Tieners zien
  foto, tekst en het startpunt** (ophaalpunt, sinds 2026-12-08); is er voor jou niets, dan geen knop. De naam van
  een idee is geen link meer. **Foto's in beeld**
  (besluit gebruiker 2026-12-29): 1 of 2 per activiteit (`foto_id`,
  `foto2_id`; `O.activiteitFotos`), ook als hij geboekt is. Te doen in Route
  = groot (`groot: true`), Doen, Dag voor dag, kaart en Vandaag = kleine foto in
  plaats van het icoon; tik = de pop-up met beide foto's en credit. Geen foto:
  het icoon. Foto-regels in `docs/reisinhoud.md`. Sluiten met ×, Esc
  of naast het blad: het venster gaat uit de boom (niet wachten op het
  close-event, dat komt niet in een achtergrondtab). Infoteksten: kort,
  leesbaar voor tieners; bedragen zijn schattingen met ±, en wat onzeker is
  ("check of hij open is") staat bij Let op. Alle leden zien elkaars naam en groep (`leden_lezen` =
  lid); elk lid, ook een kijker, geeft of haalt alleen zijn eigen hartje weg.
  Lukt het ophalen van leden/hartjes niet, dan werkt de pagina zonder
  hartjes (`haalGezin`). Suggesties uit de skill `tiener` gaan erin als
  voorstel-activiteit (alleen in de app). Een voorstel toont een beoogde
  dag en website alleen als die er zijn (nooit "Wanneer ?"). Namen (`leden.weergavenaam`) vult de gebruiker later in;
  zonder naam toont de app "Iemand".

## Hartjes achteraf en smaakprofiel

- **Hartjes achteraf en smaakprofiel** (migratie `…0025`, besluit gebruiker
  2026-10-06). `reis.hartjes.moment`: `vooraf` (lijkt me leuk; standaard,
  ook alle oude rijen) of `achteraf` (was leuk); sleutel lid + activiteit +
  moment, policies ongewijzigd. **Alleen positief**: geen hartje achteraf =
  was niet zo leuk, er is geen tegenknop. **Eén knop** (besluit gebruiker
  2026-10-06): het gewone hartje of de ster. Bij wat je echt deed (geen idee,
  geen optie) betekent het vanaf de dag zelf "was leuk" in plaats van "lijkt
  me leuk" (`Achteraf`), met eronder twee regels "Was leuk: …" en "Leek
  leuk: …". **Tiener en ouder dezelfde kleuren** (knop, ★ in namenlijsten
  en smaakprofiel): aan = rood. Eigen knop na de dag: alleen vooraf = rood,
  alleen achteraf = groen (`--leuk-was`), allebei = goud (`--leuk-beide`).
  De knop raakt na de dag alleen achteraf: de stem van vooraf blijft
  bewaard. Kleur is afgeleid, niet opgeslagen; de ruwe stemmen (wie, wat,
  moment, `aangemaakt`) blijven per rij staan voor latere analyse.
  **Activiteiten worden nooit verwijderd** (besluit gebruiker 2026-10-06;
  omzetten mag): verwijderen wist via de cascade ook de hartjes, en daarmee
  de geschiedenis. Wanneer (`O.magAchteraf`): na de reis (herinnering, of een gekozen reis na de
  einddatum: `O.naReis`, ook als de stemming nog niet is omgezet)
  altijd; onderweg vanaf de datum van de activiteit, zonder (geldige) datum
  vanaf de aankomst op de plek (`O.aankomstPlekken` = vroegste inchecken).
  `haalGezin` geeft `hartjes` (= vooraf, zoals altijd: ideeën, hoofdstukken,
  Vandaag, ★/♥ in de vergelijkingstabel) en `achteraf` apart
  (`O.splitsMoment`); bij een afgeronde reis filtert Doen op achteraf.
  **Smaakprofiel** (`O.smaakprofiel`): per groep per soort (= `activiteiten.icoon`,
  namen in `SOORTEN`; vervoer/slapen tellen niet) het aantal hartjes vooraf en
  achteraf; achteraf telt dubbel. **Alleen voor ouders** (beheerder): blok
  "Onze smaak" ingeklapt op het startscherm (top 4 per groep), en in de
  vergelijkingstabel de kolom **Past bij ons** (`O.pastBijOns`: % van de
  activiteiten van een reis in de top 3 soorten per groep). Voor iedereen,
  maar onzichtbaar: ideeën met evenveel hartjes staan op smaak
  (`O.smaakScore`, derde argument van `O.sorteerTeDoen`; plek-paneel en
  Vandaag top 3; `haalSmaak` op de reispagina, ook voor tieners: de gegevens
  zijn voor elk lid al leesbaar, alleen de score wordt gebruikt). Tieners zien
  het profiel nergens; het startscherm haalt het (samen met de tabel, één
  ophaalronde in `haalVergelijk`) alleen voor ouders op.

## Slapen en periode bij een plek

- **Slapen: kop en foto** (besluit gebruiker 2026-10-07). Vaste kop
  "Accommodatie" met eronder de stand per plek met nachten
  (`O.slaapStand`/`O.slaapStandTekst`: "x van y plekken geboekt · x van y
  betaald"; betaald telt mee als geboekt, optie en open niet). De titel in
  `secties.slapen.title` wordt niet meer gebruikt (veranderde niet mee met
  boekingen); `secties.slapen.intro` nog wel. Heeft een verblijf geen foto
  (van kleine hotels is er zelden een vrije foto), dan toont de kaart de
  foto van de plek, nooit het lege gestreepte vlak.
- **Periode bij een plek zoals bij een hotel** (besluit gebruiker
  2026-10-07): in het plek-paneel "do 8 – ma 12 mei · 4 nachten" =
  aankomst t/m vertrekdag (de dag na `dagen.datum_tot`) en het aantal
  nachten, per bezoek (`O.plekPeriode`); zo zie je meteen wat je boekt.
  Bij één bezoek met datum geen aparte nachten-chip (staat al in de
  periode); bij meer bezoeken "2 bezoeken" en de chip "3 + 1 nachten".
  `dagen.wanneer_label` is leeggemaakt en wordt niet gebruikt.

## Noodnummers

- **Noodnummers** (migratie `…0027`, gebouwd 2026-10-18). Ingeklapt
  onderaan een reis die nog komt of loopt (niet bij een herinnering of na
  thuiskomst), voor het hele gezin: per land (`stops.land`, ISO-code;
  meer landen = met de plekken erbij, `O.noodnummers`) de alarmnummers en
  de Nederlandse ambassade uit `reis.landen` (`nummers` = lijst van
  `{label, nummer, uitleg}`, `ambassade` = `{naam, adres, telefoon,
  link}`), elk nummer één tik om te bellen. Altijd, ook bij een laadfout,
  het 24/7-nummer van BuZa (+31 247 247 247; vast in de app, `BUZA` in
  schermen.js, dus niet in `reis.landen`). Zichtbaar zolang
  `O.bewerkFase` niet null is. Daaronder de reisverzekering(en) uit
  `reis.verzekeringen` (naam, alarmnummer, polisnummer, link; vult de
  gebruiker via Claude); ontbreekt die, dan ziet alleen een ouder een
  hint. Geen gezondheidsinformatie. Claude vult `reis.landen` bij een
  nieuw land, uit netherlandsworldwide.nl en een officiële toeristische
  bron, met `bron` en `gecontroleerd`; elke nieuwe plek krijgt `land`.
  Lezen: elk lid (ook kinderen), schrijven: bewerkers.

## Vergelijkingstabel

- **Vergelijkingstabel** (besluit gebruiker 2026-10-04): onderaan het
  startscherm, ingeklapt, alleen voor de beheerder (`leden.rol` bewerker;
  `haalVergelijk` in app.js, `O.vergelijk`). Per reis: status, periode,
  nachten (`reizen.nachten`, klein eronder de dagen van vertrek t/m thuis), plekken, erheen (vlucht, of bij een
  roadtrip de rijuren tot de eerste plek met 3+ nachten), weer (het feit
  `sun` in `reizen.feiten`, dus elke reis een temperatuur geven), totaal
  (~ = deels geschat) en per nacht (totaal ÷ nachten in het land, besluit
  gebruiker 2026-10-06: niet per dag incl. reisdagen) voor het hele gezin, en
  Hartjes (★/♥ vooraf, klein eronder "past" = O.pastBijOns; één kolom zodat
  de tabel op een desktop zonder schuiven past, vanaf ± 1070 px). "Rust" (nachten
  per plek) bewust niet.
