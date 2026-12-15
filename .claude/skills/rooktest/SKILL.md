---
name: rooktest
description: Gebruik dit na een grotere wijziging (nieuwe feature,
  architectuurwijziging, Supabase-wijziging, of vlak vóór een deploy/push)
  om de kernflows echt in de browser te doorlopen — het woord "rooktest",
  "smoke test", of een voorstel om tests/rooktest.md te doorlopen.
---

# Rooktest

Doel: bevestigen dat het gewone, verwachte pad nog gewoon werkt — het
derde been naast `monkey` (chaos/crash) en `tdd` (pure logica). Dit
vervangt `tests/rooktest.md` niet, dit ís de uitvoering ervan: lees dat
bestand voor de actuele kernflows en vink 'm ook daadwerkelijk af, i.p.v.
'm alleen voor te stellen en er verder niets mee te doen.

## Vooraf zeggen
Een rooktest loopt de héle app langs, niet alleen de laatste wijziging.
Zeg dat in één zin vóór je begint, en rapporteer daarna gescheiden:
"jouw wijziging" en "algemene kernflows".

## Doelwit
- De echte app-code via de lokale teststub `bron/apptest/shot.html`
  (gitignored): die vangt alle Supabase-aanroepen op en antwoordt uit de
  lokale datakopie, dus er gaat niets naar de echte database en er is geen
  wachtwoord nodig. Nooit schrijf-flows testen tegen de live-app.
- Testserver: HttpListener met `Cache-Control: no-store`, poort **8935**,
  projectroot (script `server8935.ps1`, zie `.claude/overdracht.md`). Sluit
  tabblad(en) en server na afloop.
- Handige parameters (alleen lokaal): `?als=test-ouder` / `test-ouder2`
  (bewerker) of `test-tiener` / `test-tiener2` (kijker), `&reis=<slug>`,
  `&vandaag=JJJJ-MM-DD` (tijdreis voor Vandaag; een werkend voorbeeld met
  slug en datum staat in `.claude/overdracht.md`), `&nepweer=1` (verzonnen weersverwachting), `&noodfout`,
  `&geenverzekering`, `&geenhartjes`, `&fotofout`, `&sw=1` (stub in de
  service worker, test de echte cachelogica). Telefoonformaat:
  `bron/apptest/telefoon-shot.html` (390×844 en 844×390) in headless Chrome.
- Wat alleen op een echte telefoon kan (installeren, vliegtuigmodus,
  nieuwe versie na deploy): niet zelf afvinken, maar als lijstje aan de
  gebruiker geven.

## Uitvoering
Lees eerst `tests/rooktest.md` voor de op dat moment geldende kernflows en
aandachtspunten — dat bestand is de bron van waarheid, niet deze skill.
Loop daarna elke regel af:

1. **Per kernflow**: voer 'm écht uit met de Chrome-tools (geen
   `javascript_exec`-kortere-weg voor de kernhandeling zelf — een rooktest
   bevestigt dat een mens er ook doorheen komt, dus klik/typ zoals een
   gezinslid dat zou doen). Herlaad daarna de pagina en controleer dat het
   resultaat er nog staat.
2. **Rollen binnen het gezin**: er is geen delen per reis — elk lid ziet
   alle reizen. Controleer als ouder (bewerker) én als tiener (kijker): de
   tiener ziet geen Wijzig-knoppen, geen reisverslag-schrijfvak, geen
   vergelijkingstabel of smaakprofiel en in een info-venster alleen foto
   en tekst; hartjes geven kan iedereen. Beveiliging tegen niet-leden
   test je in de database (DO-blok, zie `supabase-wijziging`), niet hier.
3. **Console-errors**: na elke flow `read_console_messages` met
   `onlyErrors:true` — pas nadat de pagina al een keer vers geladen is in
   deze sessie, anders mist de eerste laadfout.
4. **Aandachtspunten uit rooktest.md** (viewport/scroll, offline,
   PWA-versie, etc.): apart afvinken, niet overslaan omdat de kernflows al
   goed gingen.

## Na afloop
- Testdata weer opruimen (localStorage-sleutels en testrijen in Supabase),
  tabbladen sluiten, server afsluiten.
- Vul het "Resultaat"-veld van `tests/rooktest.md` niet automatisch in
  (dat is een handmatig afvinkdocument voor de gebruiker) — rapporteer in
  plaats daarvan zelf kort: welke flows getest zijn, wat werkte, en wat
  niet. Bij een gevonden probleem: niet ongevraagd fixen — meld het, net
  als bij `monkey` en `architectuur-check`, en laat de gebruiker beslissen
  of dat nu of later wordt opgelost.
- Pas ná een schone rooktest (of na expliciete bevestiging dat gevonden
  problemen acceptabel zijn) toestemming vragen voor commit/push, zoals
  CLAUDE.md voorschrijft.
