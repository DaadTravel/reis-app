# Backlog (besluit gebruiker, bijgewerkt 2026-10-18)

Dit is de enige backlog: alles wat openstaat (app, data, besluiten) staat
hier, niet verspreid in `.claude/overdracht.md`. Uitzondering sinds
2026-12-15, omdat de repo openbaar is: reiskeuzes, reisplanning en boekingen
staan in `.claude/overdracht.md` → Reisplanning. Wat af is, staat in
`docs/geschiedenis.md`.

## Geparkeerd

Niet aan beginnen zonder dat de gebruiker erom vraagt; wel meenemen in
ontwerpkeuzes zodat het later niet onnodig moeilijk wordt.

- **App ook voor bevriende gezinnen, zonder Claude** (2026-10-05; sinds
  2026-10-06 dichterbij: de gebruiker wil de app laten testen en feedback
  ophalen). Nodig, van groot naar klein:
  1. invoeren in de app: bewerkschermen (reis, plekken, route, verblijven,
     activiteiten, kosten, contact), foto-upload met credit en een
     Excel-import van het sjabloon met een overzicht van de wijzigingen vóór
     opslaan. Eerste stap, want ook zelf nuttig;
  2. meerdere huishoudens: leden en reizen per huishouden (eventueel delen
     per reis), RLS daarop, uitnodigen en rollen in de app;
  3. wat Claude nu doet (teksten, ideeën, vervoersopties, kostenschatting,
     foto's) handmatig, of optioneel via een AI-functie aan de serverkant
     (kosten, eigen sleutel);
  4. gezinsgewoontes als instelling per huishouden (vertrek ~09:00,
     aantal personen in de kosten, startplaats, taal en valuta, groepen);
  5. eigen Supabase-project (betaald plan), privacy (verklaring, export en
     wissen, verwerkersovereenkomst; opslag in de EU) en onderhoud.
     Leaked password protection (Supabase Auth) kan pas op het Pro-plan.
  Routes: A "kopie per gezin" (eigen database en hosting, plus een
  installatiehandleiding; klein, maar zonder punt 1 nog afhankelijk van
  iemand die invoert) of B "één app voor meerdere gezinnen" (punt 1 t/m 5;
  weken tot maanden).
- **Omboeken onderweg: nachten en plekken aanpassen** (2026-10-05): waar
  nodig de reis aanpassen qua hoeveel nachten op welke plek, bij bestaande
  of nieuwe plekken (bijvoorbeeld ter plekke toch naar een ander eiland). Bewust
  niet in "bewerken onderweg" (dat zijn alleen tijden, contact, codes,
  betaalstatus, notities en nieuwe activiteiten); intensief: raakt route,
  verblijven, dagen en kosten tegelijk.
- **Ongedaan maken bij bewerken onderweg** (2026-10-05): met één tik de
  vorige waarde terugzetten uit het logboek (`reis.wijzigingen`). Nu zet
  Claude een vergissing op verzoek terug.
- **Tweede thema, goed leesbaar in vol zonlicht** (2026-10-06; eerder
  "donker thema"), en **foto's te hoog op een liggende telefoon**.
- **Doen onderaan als statusoverzicht** (2026-10-06, idee gebruiker): wat
  het overzicht relevant zou maken is per activiteit de datum, status
  (optie/geboekt/betaald), adres van het startpunt en de reistijd vanaf de
  gekozen accommodatie. Daarnaast na een tijdje gebruik beoordelen welke
  kolommen van de vergelijkingstabel echt gebruikt worden.
- **Generale repetitie** (2026-10-05): de gebruiker zet zelf een kort uitje
  of weekend als echte reis in de app als het zover is.
- **Rooktest onderweg op de telefoon** (2026-10-05): volgens de gebruiker
  werkt het op basis van een paar eigen tests (2026-10-06); niet verder
  uitgewerkt.
- **Reisplanning en routekeuzes:** zie `.claude/overdracht.md` →
  Reisplanning.

## Losse eindjes (data en besluiten, gecontroleerd 2026-10-18)

Klein, geen appwerk; wacht op een besluit of signaal van de gebruiker.

Geen open punten.

Foto's opruimen: de gebruiker doet het zelf, wanneer het uitkomt (script
`bron/seed/fotos-opruimen-2026-10-18.sql`), niet op de backlog.
