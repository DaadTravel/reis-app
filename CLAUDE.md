# reis-app

Reisapp voor de gebruiker en hun gezin — niet publiek. Statische PWA:
vanilla HTML/CSS/JS, geen build-tool, met Supabase voor gedeelde data
tussen de gezinsleden. Zelfde architectuur en werkwijze als fcp16-2.

## Wegwijzer: lees eerst wat bij je werk hoort

| Werk aan | Lees eerst |
|---|---|
| Scherm, knop, lay-out, offline, kaart, dagplan, Vandaag, bewerken, hartjes, verslag, noodnummers | `docs/schermen.md` |
| Reis invoeren of bijwerken, kaartpakket, Excel, kosten, tips, dagverhalen, weer, scores, vervoersopties, foto's, velden, migraties | `docs/reisinhoud.md` |
| Nieuw idee, "wat staat er nog open" | `docs/backlog.md` |
| Waarom iets zo gegroeid is | `docs/geschiedenis.md` |
| Echte reizen, reisplanning, boekingen, lokale testvoorbeelden | `.claude/overdracht.md` (niet in git) |

Zoek in die bestanden op het kopje dat je nodig hebt. Raakt het werk twee
gebieden (bijv. een nieuw veld dat op een scherm komt), lees dan beide.

**Bij de start van een sessie:** lees ook `.claude/overdracht.md`
(gitignored) — daarin staan de actuele stand, de open vragen en de
afspraken uit eerdere sessies. Houd het kort: stand bijwerken, geen
logboek. Ouder werk staat in `.claude/overdracht-archief.md` (ook niet in
git): zoek daarin op trefwoord, lees het niet helemaal.

**Nieuwe afspraak vastleggen:** hier alleen wat bij elke taak geldt of wat
data of beveiliging kan stukmaken; de rest in het passende docs-bestand.
Niet alleen ergens in het gesprek.

## Doel: drie scenario's (besluit gebruiker 2026-10-01)

De meetlat voor elke keuze in de app:

1. **Voorbereiden** — een duidelijk en leuk overzicht van een reis. Nieuwe
   informatie landt eenvoudig in de app en is makkelijk bij te werken;
   bijvangst: de familie kijkt mee met de voortgang.
2. **Onderweg** — actueel zien waar we zijn, de tips en ideeën voor dat
   moment, en praktische info (accommodatie, wat lokaal te regelen). Op de
   telefoon, ook offline.
3. **Achteraf delen** — vrienden en familie de reis laten zien als
   inspiratie om zelf te organiseren. Bestaat nog niet: vraagt een eigen
   deelmodel (nu ziet wie geen lid is niets).

Daaruit volgt: informatie hoort in vaste onderdelen van een reis-template
(rit met tijden, verblijf, excursie, tip, weer, status) die de app
functioneel toont. Vrije tekst alleen voor beschrijving en beleving.

## Structuur

Eén pagina (React 18 via cdnjs, `h = React.createElement`, geen build).
Werk deze lijst bij zodra er bestanden bijkomen.

- `index.html` — laadt alles; `?reis=<slug>` = reispagina
- `app.js` — auth en de Supabase-datalaag. Alle lees- en schrijfacties als
  gedeelde functies hier, niet in de schermen. Rechtstreeks via de REST-API,
  zonder supabase-js (besluit gebruiker 2026-09-30)
- `opmaak.js` — pure tekstfuncties en afleidingen (`O.…`), met tests
- `kaart.js` — kaarten (Google Maps en eigen kaart zonder internet) en
  dagplannen; geladen vóór `schermen.js` (`window.Reiskaarten`)
- `schermen.js` — alle schermen (ontwerp Nevel)
- `thema.css` — alle kleur- en maatvariabelen; alleen het lichte thema is
  actief. `app.css` — stijl (prefix `nv-`), alleen variabelen, geen losse
  kleuren
- `ds/bundle.js`, `ds/bundle.css` — designsysteem "Reisgids"
  (`window.Reisgids`, prefix `rg-`), eigen werk van de gebruiker. Lokaal
  gepatcht (patches 1–9, zie `.claude/overdracht.md`): **nooit overschrijven
  met een ongepatchte versie**
- `sw.js` — offline en CACHE-versie. Caches beginnen met `reis-app-`; alleen
  die opruimen. Data- en fotocache worden bij uitloggen gewist
- `manifest.json`, `iconen/` — installeren. `#eef3f3` in `manifest.json` en
  `index.html` (theme-color) blijft gelijk aan `--paper` in `thema.css`
- `fonts/` — zelf meegeleverd, geen Google Fonts
- `supabase/migrations/` — alle schemawijzigingen als SQL-bestand
- `tests/opmaak.html` — tests in de browser, alleen verzonnen waarden;
  `tests/rooktest.md` — handmatige checklist met kernflows
- `.claude/check.sh` — bewijst dat een wijziging klaar is (CACHE, syntax,
  tests)
- `bron/` (gitignored, alleen lokaal) — mockups, seed-SQL, fotokeuze,
  dagverhaal en `bron/apptest/`: test zonder account op de lokale
  datakopie; met `?sw=1` via de service worker (`sw-test.js`, gitignored).
  Géén Excels. Reservekopie via een lokale git-hook

## Supabase en beveiliging

- Project **Casa-Toscana**, gedeeld met andere apps van de gebruiker (ook
  inloggen, back-ups en pauzeren; bewuste keuze). De reis-app gebruikt
  **uitsluitend schema `reis`**. `public` bevat koffie- en sporttabellen
  van andere apps: nooit lezen, wijzigen of verwijderen. Die staan bewust
  (nog) open; niet vanuit dit project "fixen".
- Project-URL en publishable key staan bewust in `app.js` (besluit gebruiker
  2026-09-30: nodig op GitHub Pages, bedoeld om openbaar te zijn; `reis` is
  afgeschermd door RLS). Geaccepteerd gevolg: de open tabellen in `public`
  worden vindbaar. Verder nergens, ook niet in docs of commit-berichten;
  lokaal ook in `.claude/lokale-testconfig.md`. De
  sleutel voor Google Maps staat in `reis.instellingen`, **nooit in git**. De
  **secret/service_role-key nooit in git, docs of code**.
- `reis` staat in de Exposed schemas van de Data API: stuur altijd
  `Accept-Profile: reis` (lezen) en `Content-Profile: reis` (schrijven) mee.
- **`anon` heeft geen toegang tot `reis`.** Elke tabel krijgt RLS met
  policies op `auth.uid()` en lidmaatschap via `reis.leden`. Een lid ziet
  alle reizen (één gezin), wie geen lid is ziet niets; delen per reis
  bestaat nog niet. Volg de skill `supabase-wijziging`.
- Rollen: `bewerker` (schrijven; beide ouders) en `kijker` (lezen; de
  kinderen). Leden alleen via SQL/dashboard toevoegen, niet via de app.
  Hulpfuncties voor policies staan in `reis_intern`, bewust niet in de Data
  API.
- Tabellen: `reizen`, `dagen`, `stops`, `route_punten`, `verblijven`,
  `activiteiten`, `budget_posten`, `fotos`, `leden` (migratie `…0002`);
  later `hartjes`, `verslagen`, `wijzigingen`, `landen`, `verzekeringen`,
  `dagverhalen`, `kaarten`, `kaartpunten`, `kaartroutes`, `dagplannen`,
  `instellingen`. Velden per migratie: `docs/reisinhoud.md`.

## Regels waarmee data stuk kan gaan

- **Nooit verwijderen en opnieuw aanmaken** om een rij te verversen als een
  andere tabel er met ON DELETE CASCADE naar verwijst; gebruik een update.
  Routepunten altijd bijwerken (anders verliezen dagen stil hun koppeling).
  **Activiteiten nooit verwijderen**, omzetten mag: de hartjes gaan mee weg.
- **Koppel op ID, nooit op naam** (`stop_id`, `route_punt_id`). De database
  dwingt niet af dat een plek bij dezelfde reis hoort, behalve bij
  `dagverhalen.stop_id` en `activiteiten.dagverhaal_id`: bewaak het zelf.
- **Excel is de bron voor feiten, Claude voor tekst.** Claude leest de Excel
  in, laat de wijzigingen per rij zien en schrijft pas na akkoord weg. Een
  lege cel overschrijft nooit iets in de app. Het inlezen raakt
  beschrijving, tips, beleving en `leg_opties` nooit.
- **Wijzigingen in de app winnen van de Excel:** bekijk vóór het inlezen het
  logboek `reis.wijzigingen` en leg verschillen voor. Aanpassingen via SQL
  komen niet in het logboek. Dagverhalen staan niet in de Excel; daar is de
  app de bron.
- **De Excels staan in de OneDrive-map Reizen** (pad alleen in
  `.claude/overdracht.md`). Lees en schrijf daar, maak geen kopie in
  `bron/`, controleer vooraf of het bestand openstaat. **Nooit mappen
  aanmaken in OneDrive**; ontbreekt de map Reizen, laat de gebruiker dan
  eerst de synchronisatie controleren.
- **Onbekend is `null` en toont "?"**, nooit 0 of "nee". Uitzondering:
  `budget_posten.betaald` leeg = € 0 betaald.
- **`verblijven.prijs` is altijd het totaal** van dat verblijf, niet per
  nacht. Een zoekplafond is nooit een bedrag in de kosten.
- **Een nieuwe plek is pas compleet met** een eigen stop met foto, `land`
  (noodnummers), `lat`/`lon` en `klimaat` (weer), scores (`profiel`, leeg =
  doorreisplek) en een dag met `route_punt_id`. Wijzigt het aantal nachten
  of de periode, werk dan klimaat en kostenschatting bij.
- **Iets om te doen is een activiteit, geen tip**; tips staan alleen in
  `stops.tips`, behalve tips per bezoek (`dagen.tips`) en per dag
  (`dagverhalen.tips`).
- Tijden, datums en contact horen in hun vaste velden, niet in vrije tekst.
- Een vervangen foto krijgt een nieuw opslagpad (de cache kijkt alleen naar
  het pad).
- **Foto's alleen van Wikimedia Commons, Unsplash, Pexels, Pixabay of
  eigen.** Maker en licentie uit de bronpagina, nooit zelf invullen.
- **Reisinhoud nooit in git:** seed-data (accommodaties, bedragen, route)
  gaat rechtstreeks de database in, niet als migratie of bestand.
  Bronmateriaal staat in `bron/`.

## Deploy

**GitHub Pages**, "Deploy from a branch" (`main`, map `/`), zonder
workflowbestand: elke push naar `main` publiceert automatisch op
`daadtravel.github.io/reis-app/`. Daarvoor is de repo bewust **publiek**
(keuze 2026-09-29; gratis Pages kan alleen zo). **Alles in git is dus
openbaar:** nooit keys (behalve de publishable key in `app.js`),
gezinsgegevens, reisplanning of testdata met echte gegevens committen. De
data zelf is beschermd door RLS.

De repo staat in de organisatie **DaadTravel**, zodat de app een eigen
domein heeft en geen cache, localStorage, service worker of toestemmingen
deelt met fcp16-2, sport en Cafe-Toscane op `daadwerkelijk.github.io`
(besluit gebruiker 2026-09-30). Nooit terugzetten naar het persoonlijke
account.

## Werkafspraken

### Skills
Kies bij elk verzoek om een actie of wijziging aan de app **zelf** de
passende skill(s) en noem ze kort; vraag het niet (besluit gebruiker
2026-12-15). Beschikbaar: architectuur-check, cc-instructie-schrijver,
data-steward, design-check, mockup-eerst, monkey, rooktest,
supabase-wijziging, super-reiziger, tdd, tiener. Laat na afronding, vóór
commit/push, de agent `code-controleur` meekijken.

### Testen, niet aannemen
- Valideer gewijzigde bestanden op syntaxfouten voordat je iets "klaar"
  noemt; draai `bash .claude/check.sh`.
- Test schrijfacties naar Supabase echt: rij aanmaken of wijzigen, resultaat
  controleren, bestaande data terugzetten naar de oorspronkelijke waarde.
- Test beveiliging echt: niet-ingelogd, bewerker, kijker (ziet wel, kan niet
  schrijven) en ingelogde niet-lid.
- Neem nooit aan dat bestaande code doet wat de naam doet vermoeden; lees
  hem eerst.
- Wijzigingen werken goed op mobiel (portrait én landscape), tablet en
  desktop. Mobiel onderweg is het belangrijkste gebruik.

### Voordat er iets naar GitHub gaat
- Vraag altijd expliciet toestemming voordat je commit en pusht. Leg kort
  uit wat er gewijzigd is en waarom, en wacht op een duidelijk "ja".
- Verhoog bij elke wijziging aan de app het versienummer (CACHE-constante
  bovenaan `sw.js`), anders pikt de PWA de nieuwe versie niet op.

### Na elke wijziging
- Vat beknopt samen: wat is er veranderd, welke bestanden, en zo nodig wat
  de gebruiker zelf in de app moet controleren.
- Stel na een grotere wijziging voor om `tests/rooktest.md` te doorlopen.
- Stel bij twijfel een gerichte vraag in plaats van te gokken. Kies bij
  kleine, voor de hand liggende keuzes een redelijke aanname en meld die.

### Privacy
- Sla nooit namen, geboortedata, paspoort-/ID-nummers, boekingscodes,
  adressen of andere persoonlijke gezinsgegevens op buiten de app zelf, dus
  ook niet in documentatie, logs, testdata of commit-berichten. Test met
  verzonnen dummy-data.
- **Geen echte reisdata in docs, code en tests** (besluit gebruiker
  2026-12-15): geen reisdatums, bestemmingen, hotels of vluchttijden.
  Gebruik verzonnen voorbeelden; echte staan in `.claude/overdracht.md`.
- **Praktische boekingsgegevens horen wél in de app** (besluit gebruiker
  2026-10-01): adres, telefoon, e-mail en boekingscode van verblijven,
  ritten en excursies. Alleen in schema `reis` achter RLS, nooit in git,
  docs of logs, en niet in een latere deelversie. Paspoort-/ID- en
  betaalgegevens blijven buiten de app, net als gezondheidsinformatie.
- **Bedragen zijn deelbaar** (besluit gebruiker 2026-10-01): de kosten van
  een reis mogen in een latere deelversie zichtbaar zijn.
- Google Maps krijgt alleen coördinaten, nooit namen, adressen of codes.
- Een externe weerdienst (Open-Meteo) krijgt alleen coördinaten en datums,
  nooit gegevens van het gezin.

## Sessiebeheer

Stel na een duidelijk afgebakende taak voor om `/compact` te draaien, met een
korte instructie die aansluit bij wat er nog moet gebeuren. Heeft het
volgende onderwerp er niets mee te maken: stel `/clear` voor.
