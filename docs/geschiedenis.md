# Geschiedenis: fases van de app

Alleen lezen als je wilt weten waarom iets zo gegroeid is. Wat nu geldt,
staat in `CLAUDE.md`, `docs/schermen.md` en `docs/reisinhoud.md`.

## Fases van de app

Oorspronkelijk opgebouwd in Claude Projects; hier stap voor stap opnieuw en
netjes opgebouwd.

- **Fase 1 — infra: klaar (2026-09-29).** GitHub-repo, Supabase-schema,
  lokale testconfig.
- **Fase 2 — Claude-setup: klaar (2026-09-29).** CLAUDE.md, skills,
  agent, `tests/rooktest.md`.
- **Fase 3 — datamodel + beveiliging: klaar (2026-09-29).** Schema
  toegepast en beveiliging getest; 36 foto's in bucket `reis-fotos` met
  credits in `reis.fotos` (elke stop heeft een foto); de 4 reizen uit de
  overdracht ingevoerd en tegen de bron gecontroleerd. Een volgende reis is
  later ingevoerd uit de Excel van de gebruiker.
- **Fase 4 — app opbouwen: bezig.** Eerst een volledige functie-inventaris
  van de Claude Projects-versie (er mag bij het overzetten niets verloren
  gaan), dan scherm voor scherm: mockup → bouwen → rooktest. Basis is de
  ontwerpvariant **Nevel** (`bron/mockup/nevel.*`, lokaal met echte data,
  dus niet in git); de eerste mockup (`index.html`/`mockup.js` daar) is
  vervallen. De echte app staat er (2026-09-30): inloggen, startscherm
  en reispagina uit Supabase, direct in Nevel-stijl gebouwd (geen extra
  mockups, besluit gebruiker). Ook klaar: tests voor `opmaak.js`,
  `sw.js`/manifest (offline), lettertypes zelf meegeleverd. Live op
  `daadtravel.github.io/reis-app/`; gebruiker is lid (bewerker) en de
  rooktest als lid is geslaagd (2026-09-30). Geparkeerd: foto's te hoog
  op een telefoon in landscape. Sinds 2026-10-04 ook voor onderweg:
  Vandaag/morgen en het reisverslag (zie `docs/schermen.md`).

## Gebouwd en live (2026-10-18, v41)

Migraties `…0026` t/m `…0028`. Weer-mockup akkoord gebruiker (weer onder de kop van Vandaag,
gekozen uitvalsbases en regenicoon bij ≥ 50% regendagen zijn prima).
Reisverzekering staat in `reis.verzekeringen` (gegevens alleen in de
database, niet hier); polisnummer is niet nodig (besluit gebruiker). Zie
**Weer per plek** (`docs/reisinhoud.md`), **Noodnummers** en **Bewerken
onderweg** (`docs/schermen.md`).

- **Weer per plek:** bij Vandaag (en waar nuttig per plek) voor die datum
  op die locatie de actuele weersverwachting; is die er nog niet (te ver
  vooruit), dan klimaatcijfers voor die periode (gemiddelde temperatuur,
  regen).
- **Noodnummers:** uitklapbaar onderaan per reis (112, ambassade,
  reisverzekering); verschillen ze per plek (bijv. ander land), dan per
  plek aangeven. Geen gezondheidsinformatie.
- **Contact en boekingscodes vóór de reis:** inladen via de Excel (zoals
  nu), daarna in de app bewerken, ook vóór de reis (tijdens een actieve
  reis kan het al via bewerken onderweg).

## Dagverhaal (besluit gebruiker 2026-11-24)

- Fase 0 (proef), fase 1 (datamodel, migratie `…0031`) en fase 2
  (afleidingen in `opmaak.js`, met tests). Besluiten op de proef van
  2026-11-24 (menu, knop, hoofdstukken, compacte dag) staan in
  `docs/schermen.md`.
- **Fase 4 (Overzicht, 2026-11-25):** in "De reis" het label met
  `O.reisSamenvatting`, de lede als citaat ("Stel je voor"), een feitenblok
  en "Waar we naar uitkijken" uit `reizen.highlights`; onder de tijdlijn de
  hoofdstukken met de ★/♥-tellers die eerst op de tegels stonden.
- **Fase 5 (Dag voor dag, 2026-11-25):** onderdeel `DagVoorDag`. Fase 0–5
  klaar, de app toont het; teksten en foto's volgden in fase 6–7.
- **Vervallen bij de nieuwe opening (2026-11-26):** het blok "De reis" met
  eigen foto, de citaatfoto (`quote_tekst`/`quote_sub`/`quote_foto_id`
  blijven in de database), de kop "10 nachten, 3 plekken", het label met
  `O.reisSamenvatting` en "Waar we naar uitkijken" (`reizen.highlights`
  blijft in de database maar wordt niet getoond).
- Verbeterronde 2026-12-08 (v55, v56): zie `docs/schermen.md`.
