# Reisinhoud: Excel, kosten, tips, weer, foto's, velden en migraties

Lees dit bij het invoeren of bijwerken van een reis, het inlezen van de
Excel, het zoeken van verblijven, en bij nieuwe velden of migraties. De
kernregels staan in `CLAUDE.md`; hoe een scherm iets toont staat in
`docs/schermen.md`. Echte reisvoorbeelden: `.claude/overdracht.md`.

## Excel

- **Bron van waarheid voor cijfers:** de Excel van de gebruiker, niet de
  oude claude.ai-versie. Die las bij één reis de Excel-kolom Prijs
  (euro) ten onrechte als reistijd in minuten.
- **Excel per reis** (besluit gebruiker 2026-09-29): de gebruiker maakt
  voor elke reis een Excel volgens het sjabloon; wat daarin staat wordt
  de werkelijkheid en vervangt schattingen en budgetplafonds. **De Excels
  staan in de OneDrive-map Reizen van de gebruiker** (besluit 2026-10-01:
  overal bereikbaar en niet kwijt als de laptop stukgaat; het pad staat
  alleen in `.claude/overdracht.md`). Claude leest en schrijft daar
  rechtstreeks: geen kopieën in `bron/`, en vóór het wijzigen nagaan of
  het bestand openstaat (dan eerst laten sluiten, anders maakt OneDrive
  een conflictkopie). Nooit in git. De mappen `bron/`,
  `.claude/` en `Screenshots/` kopieert een lokale git-hook na elke commit
  naar de submap "reis-app reserve" daar (alleen toevoegen, nooit wissen;
  log in `.git/reserve.log`). **Nooit mappen aanmaken in OneDrive**
  (incident 2026-10-18: de OneDrive-map stond niet meer gesynchroniseerd,
  de kopie maakte lokaal een nieuwe lege map met dezelfde naam aan en dat
  gaf een conflict): het script kopieert alleen als de map Reizen én de
  reservemap al op de laptop staan, anders alleen "OVERGESLAGEN" in het
  log. Staat de map Reizen niet op de laptop, dan ook de Excels niet: eerst
  de gebruiker laten controleren of die map in OneDrive gesynchroniseerd
  wordt.
- **Excel is de bron voor feiten, Claude voor tekst** (besluit gebruiker
  2026-10-01, geldt bij het samenstellen van een reis; wat onderweg in
  de app moet kunnen komt later). Sjabloon van de gebruiker:
  `Reistemplate.xltx` in de OneDrive-map Reizen (opbouw: één regel per dag,
  blokken Transport/Verblijf/Activiteit, totalen onderaan; Verblijf heeft
  "Via" = waar geboekt). Feiten (dagen, verblijven, kosten, tijden,
  reistijden, afstanden, status) komen uit de Excel; beschrijving, tips en
  beleving schrijft Claude en het inlezen raakt die nooit. **Tabblad
  Contact** (besluit gebruiker 2026-10-02): één regel per boeking, Datum |
  Blok (Transport/Verblijf/Activiteit) | Via | Adres | Telefoon | E-mail |
  Boekingsnr; koppelt op datum + blok. De gebruiker kiest zelf wat erin
  komt (geen bevestigingsmails plakken: daarin staan ook gegevens die niet
  in de app horen). Adres → `verblijven.adres`, `route_punten.leg_adres`
  (vertrekpunt) of `activiteiten.ophaalpunt`; Via → `geboekt_via`
  (`leg_geboekt_via` bij een rit) en gaat vóór de kolom Via in het
  hoofdblad. In de app opent een adres of ophaalpunt bij een tik Google
  Maps (alleen het adres). **Cel "Reis" (N3): Idee / Gekozen** — reizen
  kunnen alternatieven in dezelfde periode zijn; Gekozen →
  `reizen.status` geboekt (betaald blijft betaald), Idee → voorstel, leeg
  verandert niets. **Cel "Gereden km" (O3)** → `reizen.km_gereden`: achteraf van de
  teller, van vertrek tot thuis inclusief ritjes ter plekke (restaurant,
  tour, boodschappen; besluit gebruiker 2026-10-02). Iets anders dan de
  route-km (som van `leg_km` van de autoritten), die rekent de app zelf
  uit. Brandstof en literprijs vult de gebruiker zelf in de Excel in. **Inlezen doet Claude**,
  niet de app: Excel lezen, de wijzigingen per rij laten zien, pas na
  akkoord wegschrijven. **Activiteiten:** Claude stelt ideeën voor
  (status `voorstel`, alleen in de app) bij een verblijf/plek, eventueel
  met een beoogde dag; de datum is pas echt als de gebruiker hem in de
  Excel zet (status optie/geboekt/betaald) — vanaf dan is de Excel de baas
  over datum, tijd, prijs en status, de omschrijving blijft van Claude.
  Zo leest Claude de Excel (bevestigd door de gebruiker): een verblijf
  checkt in op de dag waar het staat en uit op de eerstvolgende dag met
  een ander verblijf; aankomsttijd vóór vertrektijd = aankomst de dag
  erna; **lege status = onbekend** (`null`, de app toont "Status ?", niet
  "Nog te bepalen") — zo'n verblijf staat in het plek-paneel wél in het
  blok Slapen (met contact), want het kan geboekt zijn (`O.inSlapen`;
  voorlopig, gebruiker kijkt in de praktijk of dat bevalt); één
  activiteit per dag is voor nu genoeg.
  **Een lege Excel-cel overschrijft nooit iets in de app** (ook geen
  status of opties die alleen in de app staan, bijv. hotelopties of
  voorstellen); alleen ingevulde cellen tellen. Een regel met alleen een
  bedrag (en status) onder een verblijf is een extra betaling van dat
  verblijf (bijv. aanbetaling): `verblijven.prijs` is de som. "Via"
  schrijven als het bedrijf (bijv. Booking) of **Direct** (niet
  "Rechtstreeks"). Koppelen
  aan de app op dag + blok (één rit, verblijf en activiteit per dag), dus
  geen ID-kolom in de Excel. Kolom "Via" → `verblijven.geboekt_via`
  (migratie `…0014`; app: "Geboekt via …" bij het verblijf en "via …" op
  de verblijfkaart). "Via" als route ("Via <stad>") is iets anders
  en staat nog in `logistiek`.

## Kosten

- **Kosten: vaste opzet per reis** (besluit gebruiker 2026-10-04). Zolang
  er niets geboekt is, schat Claude per reis zo realistisch mogelijk met de
  info van dat moment, in deze `budget_posten` (volgorde 1–4):
  1. heen en terug: de vlucht (gevonden prijs), of bij een roadtrip
     "Brandstof, tol en parkeren (schatting)" op basis van de route-km;
  2. "Verblijf (schatting)": nachten van de route × gemiddelde per nacht
     (twee kamers of familiekamer, zwembad heeft voorkeur);
  3. "Eten, drinken en activiteiten (schatting)": een bedrag per persoon
     voor de hele reis (ijkpunt: ~€ 1.000 p.p. voor 3 weken),
     aangepast aan het prijsniveau van het land;
  4. "Vervoer ter plaatse (schatting)": treinen, bussen, huurauto,
     binnenlandse vluchten (vervalt bij een roadtrip, zit in post 1).
  `budget_notitie`: "Totaal een orde van grootte van € …, inclusief eten
  en activiteiten." `secties.kosten.title` "Eerste inschatting". In
  `detail` staat hoe het bedrag is opgebouwd, zodat het na een
  routewijziging (aantal nachten) mee kan. **Na elke wijziging van de
  nachten de posten 2 en 3 en de notitie bijwerken.** Echte bedragen uit
  de Excel vervangen de schatting. **Afgeronde reis:** dezelfde posten met
  de echte bedragen uit de Excel (bij brandstof het blok "werkelijk"); wat
  niet is bijgehouden (eten, drinken, tol) komt er als schatting bij, in
  het label en `detail` zo benoemd, met `betaald` = `totaal` (het geld is
  uitgegeven). Notitie: "Totaal ongeveer € …: € … echte kosten uit de
  Excel, plus … geschat." Maximaal 4 posten (de kostenbalk heeft 4 kleuren).

## Feiten en onbekende waarden

- **Feiten bovenaan een reis worden afgeleid** (besluit gebruiker
  2026-10-02, `O.reisFeiten`): de periode komt uit `reizen.start_datum`/
  `eind_datum`; bij het feit "car" zet de app de route-km (onbekend als
  één autorit geen km heeft: "? km route") en de gereden km erachter.
  In `reizen.feiten` dus geen datums of km als tekst; vlucht en weer
  blijven (nog) tekst.
- **Onbekend is "?", niet "nee":** een kenmerk dat niet is ingevuld
  (`null`, bijv. ontbijt of zwembad) toont de app als "?". Ook een
  onbekend bedrag (bijv. `budget_posten.totaal`) is `null` → "?", nooit 0.
  Uitzondering: `budget_posten.betaald` leeg betekent "bedrag bekend,
  nog niets betaald" en telt dus als € 0 betaald (besluit gebruiker
  2026-09-30).

## Tips

- **Tips staan alleen in `stops.tips`** (besluit gebruiker 2026-10-01):
  één opgeschoonde lijst per plek, in de app altijd zichtbaar in het
  tipskader (daarnaast "Mijn tips" per dag in `dagverhalen.tips`, zie
  Dagverhalen; niet herhalen wat al in `stops.tips` staat). `stops.highlights`
  (niet te verwarren met het nieuwe `reizen.highlights`) is leeggemaakt en wordt niet meer
  gevuld; de app voegt hem voor de zekerheid nog wel samen (zonder
  dubbelen). **Iets om te doen is een activiteit, geen tip** (besluit
  gebruiker 2026-10-04): staat het als idee in `activiteiten` (met hartjes),
  dan niet ook in `stops.tips`; extra info uit de tip gaat naar de notitie
  van het idee. Tips zijn voor wat geen activiteit is (wanneer, waar
  opletten, sfeer). **Uitzondering, tips per bezoek** (besluit gebruiker
  2026-10-01): staat een plek meer dan eens in de route en hoort een tip
  bij één bezoek (bijv. een stad bij aankomst en vlak voor vertrek), dan
  staat die in `dagen.tips` van de dag van dat bezoek; de
  app toont hem in het blok van dat bezoek. `stops.tips` houdt dan alleen
  wat bij elk bezoek geldt. Bij een plek met één bezoek blijft
  `dagen.tips` leeg. Hoofdstuk en chip tonen de nachten per bezoek
  ("3 + 1 nachten").

## Dagverhalen

- **Dagverhalen** (migratie `…0031`, besluit gebruiker 2026-11-24).
  `reis.dagverhalen`: één rij per "dag N van een plek" (`dag_in_plek`, 1 =
  aankomstdag; uniek per plek), met `titel`, `logistiek` (alleen een dag
  zonder rit: een rijdag krijgt zijn regel uit `route_punten`), `verhaal`,
  `tips` (max. 2), `foto_id`, `uitgelicht` en `status`
  (`concept`/`akkoord`).
- **Niet opgeslagen, want afleidbaar:** datum (aankomst bij de plek + N − 1,
  dus het verhaal schuift mee met de route), dagnummer in de reis, km en
  rijtijd.
- `activiteiten.dagverhaal_id` = activiteit bij een dag; een vaste datum uit
  de Excel gaat voor.
- `reizen.highlights` (max. 3; niet het vervallen `stops.highlights`; de
  lengte per regel bewaakt de database niet, Claude houdt ze kort; blijft in
  de database maar wordt niet getoond) en `stops.kort` (één korte zin per
  hoofdstuk in het Overzicht, ≤ 120 tekens; zonder `kort` de eerste zin van
  `stops.lede`, die zelf ongewijzigd blijft voor Route). De plekintro boven
  de dagen is `dagen.beleving`.
- **De database dwingt af dat een koppeling binnen één reis blijft**
  (samengestelde sleutel met `reis_id`, bij verwijderen alleen de koppeling
  leeg): plek weg = verhaal zonder plek (de app toont het niet), dagverhaal
  weg = activiteit en hartjes blijven. RLS zoals `dagen`.
- **Dagverhalen staan niet in de Excel: de app is de bron**; Claude schrijft
  ze via een SQL-bestand in `bron/seed/` (insert of update, tellingen vóór en
  na), status `concept` tot de gebruiker ze heeft goedgekeurd. Feiten in een
  verhaal alleen uit de app, de Excel of wat de gebruiker bevestigt.

## Kaarten en dagplannen (kaartpakket)

Per reis maakt Claude een **kaartpakket** (JSON, `soort:
"reis-kaartpakket"`, `versie: 1`, `reis_id`) met de rijen voor `kaarten`,
`kaartpunten`, `kaartroutes` en `dagplannen` plus de plaatjes
(`beelden`: `kaart-<naam>-<hash>.webp` → base64). Een ouder laadt het in onder
Overzicht → Kaart instellen (`laadKaartpakket`). Het pakket is reisinhoud: **nooit
in git**.

- Rijen worden bijgewerkt op ID (vaste ID's gebruiken); er wordt niets
  verwijderd en `dagplannen.eigen` blijft altijd staan.
- Een nieuw plaatje krijgt een nieuwe naam (de cache kijkt naar het pad).
- `kaarten`: randen in graden bij een plaatje in Web Mercator; `stop_id` leeg
  = de hele route; `bron` = bronvermelding op de kaart (verplicht).
- `kaartpunten`: `soort` thuis, verblijf, doen, tip, foto of drone; een foto-
  of droneplek hoort bij een dag (`dagverhaal_id`), `vanaf` = begint niet
  eerder dan. `opstap_lat/lon` als je ergens anders heen rijdt (steiger).
- `kaartroutes`: één rij per paar punten (geldt twee kanten op) of per rit
  (`route_punt_id`). Tijden zijn schattingen.
- `dagplannen`: `drone` = nee, regelen of kans. `drone_link` = officiële kaart
  van het land, pas na controle. Controleer de regels
  opnieuw kort voor de reis bij de officiële bron.

## Weer per plek

- **Weer per plek** (migratie `…0028`, live sinds v41).
  Per plek `stops.lat`/`lon` (de plaats of uitvalsbasis, niet het hotel)
  en `stops.klimaat` (`{tmax, tmin, regen, van, tot, jaren, punt, bron}`:
  gemiddelde over 2016–2025 voor precies de dagen van het bezoek, regen =
  % dagen met ≥ 1 mm; Claude berekent het uit het Open-Meteo-archief,
  `bron/seed/weer-klimaat-*.sql`). De app haalt zelf de verwachting bij
  Open-Meteo (`haalVerwachting`, alleen coördinaten; per plek hooguit eens
  per 3 uur, laatste verwachting in localStorage `reis-weer` voor zonder
  bereik, gewist bij uitloggen) zodra een dag op die plek binnen 15 dagen
  ligt (`O.verwachtingMogelijk`); anders het klimaat (`O.weerVoorDag`).
  Vandaag: weer onder de kop, en bij Morgen het weer op de plek van morgen.
  Plek-paneel: per dag de verwachting, of "Weer half mei: meestal ± …"
  met bron. Niet bij een herinnering. Iconen eigen SVG (`WeerIcoon`);
  credit "Weerdata Open-Meteo" (CC BY 4.0). Bij een nieuwe of gewijzigde
  plek of periode: coördinaten en klimaat opnieuw bepalen.
- **Afspraak weer** (besluit gebruiker 2026-10-01): graag actueel
  (verwachting) voor de data waarop we op een plek zijn. Gebouwd met
  Open-Meteo (2026-10-18): de app stuurt alleen lat/lon, zonder cookies en
  zonder referrer.

## Waar leent de reis zich voor (scores)

- **Waar leent de reis zich voor** (migratie `…0029`, besluit gebruiker
  2026-10-28). Per plek `stops.profiel` = vijf scores 1–5 `{cultuur, stad,
  natuur, actief, relax}` (de database weigert iets anders) en
  `stops.leent_zich_voor` (korte zin, ≤ 120 tekens). **Maatstaf:** de plek
  inclusief de uitstapjes vanaf daar. Cultuur 1 niets bijzonders – 5 dagen te
  vullen; Stad 1 dorp, 's avonds stil – 3 gezellig stadje met winkels en
  restaurants – 5 grote stad; Natuur = landschap (bergen, bos, kloof, vulkaan,
  dieren), **strand telt niet** (dat is relax), kust alleen als die zelf het
  landschap is; Actief = in beweging, **streng**: een dag door de stad lopen
  = 3, 4–5 alleen bij zware dagen (wandeltocht, duiken, canyoning); Relax 1
  elke dag programma – 3 een middag rust (zwembad, strand, massage) – 5
  gemaakt om niks te doen. **Geen profiel = doorreisplek** (overnachting
  onderweg), telt niet mee. **Reisscore** (`O.reisProfiel`, `O.reisScore`):
  gemiddelde van de plekken gewogen naar nachten, opgerekt `1 + (gem − 1) ×
  1,35`, maximaal 5 (een reis scoort nooit overal 5; × 1,35 zodat niet alles
  op 5 vastloopt). **Tempo** (`O.tempo`, alleen per reis): transfers =
  routepunten met nachten, per week → 1 Standplaats, 2 Rustig, 3 Gemiddeld,
  4 Frequent, 5 Steeds onderweg. Te zien op de reiskaart (compact over de
  foto, voor iedereen; `haalProfielen` in app.js, zonder gegevens geen
  scores), in het kader van de opening en in het plek-paneel ("Leent zich
  voor"). Claude scoort een nieuwe plek meteen; de gebruiker stelt bij.
  Referentiereis voor het gevoel: zie `.claude/overdracht.md`.

## Vervoersopties

- **Vervoersopties** (migratie `…0017`, besluit gebruiker 2026-10-04): zolang
  het vervoer van een rit niet gekozen is (`leg_vervoer` leeg), toont de app
  de opties uit `route_punten.leg_opties` (lijst van `{vervoer, label,
  minuten, prijs, toelichting}`; `O.vervoerOpties`): in de plekkenlijst van Route de
  iconen + "keuze nodig", in Onderweg per optie
  naam · ~reistijd · ~prijs en één regel uitleg. Is het vervoer gekozen (bijv.
  via de Excel), dan verdwijnen de opties vanzelf. Suggesties van Claude, net
  als voorstel-activiteiten: de Excel raakt dit veld nooit. Regels bij het
  invullen: **alleen opties die qua reistijd én kosten bij elkaar in de buurt
  komen** (een veel langere of duurdere route, of een die op alles slechter
  scoort, valt af; noem wat afviel aan de gebruiker). `minuten` = deur tot
  deur, benadering. **`prijs` = indicatie in euro voor het hele
  reisgezelschap, alleen waar die voor de reisperiode betrouwbaar te schatten
  is** (vaste tarieven van trein en bus); bij huurauto, vlucht of boot met
  sterke seizoensprijzen geen prijs (leeg, de app toont dan niets — geen
  "€ ?"). Omrekenen met de koers van dat moment, afronden op € 5.

## Verblijven zoeken en beoordelen

- **Zoekprofiel is geen reisinhoud** (besluit gebruiker 2026-09-30): de
  zoekcriteria voor verblijven (kolom `reizen.randvoorwaarden`: max per
  nacht, minimale beoordeling, kamers, zwembad) zijn het uitgangspunt bij
  het zóeken naar verblijven. De kolom blijft bestaan, maar de reispagina
  toont geen sectie Randvoorwaarden. Max per nacht en
  beoordeling zijn zoekfilters; kamers en zwembad zijn sterke wensen,
  geen eisen. **Zwembad heeft bij elk verblijf voorkeur, bij elke reis**
  (besluit gebruiker 2026-10-04), en eigen kamers voor de tieners (zie de
  skill `tiener`). Matcht niets, dan zoeken waar te verruimen. Een plafond
  (bijv. nachten × max per nacht) is nooit een bedrag in de kosten: alleen
  echt ingegeven bedragen tellen.
- **Per verblijf in het overzicht** (besluit gebruiker 2026-09-30):
  `beoordeling` (0–10) met `beoordeling_bron` en `beoordeeld_op`; bron is
  eerst de Excel van de reis, anders Booking.com via de connector in
  Claude (de app zelf kan geen connectoren aanroepen). Plus
  `kamerindeling` (vaste lijst: 2 kamers apart, gezinskamer, appartement
  met 2 slaapkamers, anders + `kamerindeling_toelichting`) naast ontbijt
  en zwembad. Een beoordeling zonder bron en datum weigert de database
  (migratie `…0008`). Een beoordeling is een momentopname: eenmaal
  vastgelegd niet bijwerken naar een nieuwer cijfer. Bij een nieuw veld
  meteen invullen waar een bron beschikbaar is.

## Velden, plekken, dagen en koppelingen

- **Vaste velden in plaats van tekst** (migratie `…0013`, besluit
  gebruiker 2026-10-01). Rit: `route_punten.leg_datum` (vertrekdag),
  `leg_vertrek`/`leg_aankomst` (lokale tijd), `leg_aankomst_dagen` (1 =
  aankomst de dag erna) en contact `leg_telefoon`/`leg_email`/
  `leg_boekingscode`. Verblijf: `route_punt_id` (het bezoek; een bezoek
  kan meer verblijven hebben), `inchecken`/`uitchecken` (datums),
  `inchecktijd`/`uitchecktijd`, `adres`, `telefoon`, `email`,
  `boekingscode`. Activiteit: `route_punt_id`, `datum`,
  `begin_tijd`/`eind_tijd`, `ophaalpunt`, `link`, `telefoon`, `email`,
  `boekingscode`; `wanneer` (tekst) alleen nog als terugval zonder datum.
  Tijden niet meer in `dagen.logistiek` zetten; die blijft voor wat geen
  veld heeft (bijv. een verblijfwissel). Leeg contact toont de app niet
  (optioneel, geen "?"). Alle reizen zijn omgezet: één met
  tijden, de andere met vertrekdagen en verblijven met in/uit (tijden nog
  onbekend; welke: zie `.claude/overdracht.md`).
  **`verblijven.prijs` is altijd het totaal van dat verblijf** (alle
  nachten samen, ook bij opties; besluit gebruiker 2026-10-01). Een prijs
  per nacht bij invoer eerst omrekenen met `nachten`.
- **Koppel op ID, nooit op naam:** dagen, routepunten, verblijven en
  activiteiten hangen via `stop_id` aan hun plek (migratie `…0009`).
  Leeg is bewust: Vertrek/Thuis en vlucht- of reisdagen ("A → B") —
  behalve als plek B geen eigen dag heeft, dan hoort die reisdag bij B.
  De database dwingt nog niet af dat de plek bij dezelfde reis hoort; de
  app moet dat zelf bewaken. Uitzondering: bij `dagverhalen.stop_id` en
  `activiteiten.dagverhaal_id` dwingt de database het wél af (`…0031`).
- **Dag hoort bij een bezoek** (besluit gebruiker 2026-10-01, migratie
  `…0012`): `dagen.route_punt_id` wijst naar het routepunt van dat
  bezoek, zodat een plek die twee keer in de route staat per bezoek een
  eigen dag heeft. Een reisdag zonder plek (heen- of terugvlucht) wijst
  naar het routepunt waar die rit aankomt. In het Onderweg-kader staan
  de tijden (`logistiek`) van elke dag onder de rit die op zijn
  routepunt aankomt, bij een reisdag zonder plek ook de `beleving`; wat
  aan geen getoonde rit hangt (bijv. het eerste routepunt) blijft een
  losse notitie. Heeft geen enkele dag van een plek een
  `route_punt_id`, dan bepaalt het hoeveelste bezoek (in `volgorde`)
  welke dag erbij hoort. Een nieuwe dag krijgt meteen zijn
  `route_punt_id` (de eenmalige vulling in `…0012` ging uit van alleen
  een heen- en terugreisdag). `on delete set null`: routepunten nooit
  verwijderen en opnieuw aanmaken, maar bijwerken, anders raken de
  dagen stil hun koppeling kwijt.
- **Dagen:** echte datums (`datum_van`/`datum_tot`) waar bekend; de app
  maakt daar het label van. Zonder datums toont de app "Datum ?" (of
  `stops.nachten_label`); `wanneer_label` wordt niet getoond, want dat
  bevat nu alleen het aantal nachten en dat staat al als chip (besluit
  gebruiker 2026-09-30).
- **Elke locatie is een plek** (besluit gebruiker 2026-09-29): elke
  bestemming van een reis krijgt een eigen stop (StopFeature) met foto,
  niet alleen een dag of routepunt.

## Migraties

- **Migraties na het datamodel** (`…0002`): zie migraties `…0005` t/m `…0016`
  (`…0010`: vervoer bus en trein; `…0011`: eigen vervoersnaam per
  etappe, `route_punten.leg_vervoer_label`, bijv. "Privébusje";
  `…0012`: `dagen.route_punt_id`; `…0013`: vaste velden, zie hierboven;
  `…0014`: `verblijven.geboekt_via`; `…0015`: `leg_geboekt_via` en
  `leg_adres` bij een rit, `geboekt_via` bij een activiteit; `…0016`: `reizen.km_gereden`;
  `…0017`: `route_punten.leg_opties`, zie Vervoersopties; `…0018`:
  `leden.groep` en `reis.hartjes`, zie Hartjes; `…0019`: `reis.verslagen`,
  `…0020`: nieuwste versie wint, zie Onderweg; `…0021`: `leg_notitie`,
  `verblijven.notitie` en logboek `reis.wijzigingen`, zie Bewerken onderweg;
  `…0022`: volgorde van een nieuwe activiteit door de database; `…0023`:
  logboek ook `leg_aankomst_dagen`; `…0024`: info bij een activiteit, zie
  Hartjes; `…0025`: `hartjes.moment` (vooraf/achteraf), zie Hartjes;
  `…0026`: e-mail in het logboek, zie Bewerken onderweg (de lengtegrens
  ≤ 300 daarin is dubbel: `…0013` eist al 3–200 tekens met @, en de app
  houdt 200 aan);
  `…0027`: `reis.landen`, `reis.verzekeringen`, `stops.land`, zie
  Noodnummers; `…0028`: `stops.lat`/`lon`/`klimaat`, zie Weer per plek; `…0029`:
  `stops.profiel` en `stops.leent_zich_voor`, zie Waar leent de reis zich voor; `…0030`: stemming `later`, zie `docs/schermen.md`; `…0031`:
  `reis.dagverhalen`, `activiteiten.dagverhaal_id`, `reizen.highlights`, `stops.kort`, zie Dagverhalen; `…0032`: kaarten,
  dagplannen en `reis.instellingen`, zie Kaarten en dagplannen; `…0033`: `activiteiten.foto2_id`, tweede foto, zie `docs/schermen.md`).
  Hartjes, Onderweg, Bewerken onderweg en Noodnummers staan in
  `docs/schermen.md`.

## Foto's

- De foto's uit de claude.ai-versie waren verzonnen (ook de credits) —
  niets daarvan overnemen.
- **Alleen bronnen die hergebruik toestaan** (besluit gebruiker 2026-12-08):
  Wikimedia Commons, Unsplash, Pexels, Pixabay, of eigen foto's. Per foto
  bron-URL (`fotos.bron_url`), maker en licentie vastleggen. Geen foto's
  van blogs, hotelsites of zoekmachines zonder expliciete toestemming.
  Maker en licentie komen uit de bronpagina (bij Commons de metadata),
  nooit zelf invullen. Credit-vorm: "Foto: naam / Wikimedia Commons,
  CC BY-SA 4.0"; bij Unsplash/Pexels/Pixabay "Foto: naam / Unsplash"
  (eigen licentie, geen CC: dus geen licentielink).
- Per plek het hoofddoel of herkenbaarste beeld; verblijven krijgen een
  sfeerfoto van de plaats met `is_sfeerbeeld = true`.
- **Credit met links (CC-eis):** de credit bij een foto linkt naar de
  Commons-pagina (`fotos.bron_url`) én naar de licentietekst (afgeleid
  uit de licentie aan het eind van `fotos.bron`, bijv. "CC BY 2.0" of
  "CC0"), beide in een nieuw tabblad. Geen herkenbare CC-licentie (bijv.
  eigen foto): dan geen licentielink. Zo min mogelijk credits in beeld
  (besluit gebruiker 2026-09-30): een foto op een kaart of tegel zonder
  credit is genoeg als hij op dezelfde reispagina ergens mét credit te
  zien is, bijv. de plekfoto in het plek-paneel (per tabblad).
- Commons-titels kunnen fout zijn: elke gekozen foto zelf bekijken vóór
  gebruik. De gebruiker kiest via `bron/fotokeuze/index.html`.
