-- Kaarten, foto- en dronespots en een plan per dag (besluit gebruiker 2026-12-22). De inhoud komt niet uit de Excel:
-- Claude maakt per reis een kaartpakket (JSON met plaatjes) dat een ouder in de app inlaadt (laadKaartpakket in app.js).
--
-- - reis.kaarten: eigen kaartbeeld dat zonder internet werkt; stop_id leeg = de hele route. Het plaatje staat in de
--   bucket reis-fotos; de vier randen horen bij Web Mercator (O.kaartXY).
-- - reis.kaartpunten: verblijf, thuis, iets om te doen, tip, fotoplek of droneplek, met coördinaten. Een fotoplek of
--   droneplek hoort bij een dag (dagverhaal_id). Een punt bij een idee verwijst naar de activiteit (hartjes, info).
-- - reis.kaartroutes: de weg tussen twee punten van een plek, of (route_punt_id) de lijn van een rit tussen twee
--   plekken. Tijden en afstanden zijn schattingen; met Google Maps toont de app de gemeten tijd.
-- - reis.dagplannen: per dagverhaal het advies (vertrek, stops, meenemen, lenzen, drone, zon). Wat een ouder in de app
--   aanpast staat apart in eigen; het advies blijft bestaan en opnieuw inladen raakt eigen niet.
-- - reis.instellingen: instellingen voor het hele gezin, nu alleen de sleutel voor Google Maps (naam google_maps).
--   Die staat zo niet in git; hij hoort beperkt te zijn tot het domein van de app.
--
-- Koppelingen binnen één reis dwingt de database af (samengestelde sleutel met reis_id), zoals in …0031.
-- RLS zoals reis.dagen: leden lezen, bewerkers schrijven; anon niets.

alter table reis.route_punten add constraint route_punten_id_reis_uniek unique (id, reis_id);
alter table reis.activiteiten add constraint activiteiten_id_reis_uniek unique (id, reis_id);

create table reis.kaarten (
  id uuid primary key default gen_random_uuid(),
  reis_id uuid not null references reis.reizen (id) on delete cascade,
  stop_id uuid,
  beeld_pad text not null check (char_length(beeld_pad) between 1 and 200),
  noord double precision not null check (noord between -85 and 85),
  zuid double precision not null check (zuid between -85 and 85),
  west double precision not null check (west between -180 and 180),
  oost double precision not null check (oost between -180 and 180),
  -- Plaatsnamen op de kaart: [[naam, lat, lon], …]
  plaatsen jsonb not null default '[]' check (jsonb_typeof(plaatsen) = 'array'),
  bron text not null check (char_length(bron) between 1 and 120),
  constraint kaarten_randen check (noord > zuid and oost > west),
  constraint kaarten_uniek unique nulls not distinct (reis_id, stop_id),
  constraint kaarten_stop_fk foreign key (stop_id, reis_id) references reis.stops (id, reis_id) on delete cascade
);
create index kaarten_stop_idx on reis.kaarten (stop_id, reis_id);

create table reis.kaartpunten (
  id uuid primary key default gen_random_uuid(),
  reis_id uuid not null references reis.reizen (id) on delete cascade,
  stop_id uuid,
  soort text not null check (soort in ('thuis', 'verblijf', 'doen', 'tip', 'foto', 'drone')),
  naam text not null check (char_length(naam) between 1 and 80),
  lat double precision not null check (lat between -85 and 85),
  lon double precision not null check (lon between -180 and 180),
  -- Waar je naartoe rijdt als dat ergens anders is (bijv. de steiger van een veerboot).
  opstap_lat double precision check (opstap_lat between -85 and 85),
  opstap_lon double precision check (opstap_lon between -180 and 180),
  minuten smallint check (minuten between 5 and 1440),
  vanaf time,
  beste_tijd text check (char_length(beste_tijd) <= 60),
  icoon text check (char_length(icoon) <= 20),
  uitleg text check (char_length(uitleg) <= 300),
  activiteit_id uuid,
  dagverhaal_id uuid,
  volgorde smallint not null default 0,
  constraint kaartpunten_id_reis_uniek unique (id, reis_id),
  constraint kaartpunten_plek check (soort = 'thuis' or stop_id is not null),
  constraint kaartpunten_opstap check ((opstap_lat is null) = (opstap_lon is null)),
  constraint kaartpunten_stop_fk foreign key (stop_id, reis_id) references reis.stops (id, reis_id) on delete cascade,
  constraint kaartpunten_activiteit_fk foreign key (activiteit_id, reis_id) references reis.activiteiten (id, reis_id) on delete set null (activiteit_id),
  constraint kaartpunten_dagverhaal_fk foreign key (dagverhaal_id, reis_id) references reis.dagverhalen (id, reis_id) on delete set null (dagverhaal_id)
);
create index kaartpunten_reis_idx on reis.kaartpunten (reis_id);
create index kaartpunten_stop_idx on reis.kaartpunten (stop_id, reis_id);
create index kaartpunten_activiteit_idx on reis.kaartpunten (activiteit_id, reis_id);
create index kaartpunten_dagverhaal_idx on reis.kaartpunten (dagverhaal_id, reis_id);

create table reis.kaartroutes (
  id uuid primary key default gen_random_uuid(),
  reis_id uuid not null references reis.reizen (id) on delete cascade,
  route_punt_id uuid,
  van_id uuid,
  naar_id uuid,
  vervoer text not null check (vervoer in ('auto', 'lopen', 'boot')),
  km numeric(7, 1) check (km >= 0),
  minuten smallint check (minuten between 0 and 1440),
  lijn text not null, -- encoded polyline, 5 decimalen
  constraint kaartroutes_soort check ((route_punt_id is not null and van_id is null and naar_id is null) or (route_punt_id is null and van_id is not null and naar_id is not null and van_id <> naar_id)),
  constraint kaartroutes_uniek unique (van_id, naar_id),
  constraint kaartroutes_rit_uniek unique (route_punt_id),
  constraint kaartroutes_rit_fk foreign key (route_punt_id, reis_id) references reis.route_punten (id, reis_id) on delete cascade,
  constraint kaartroutes_van_fk foreign key (van_id, reis_id) references reis.kaartpunten (id, reis_id) on delete cascade,
  constraint kaartroutes_naar_fk foreign key (naar_id, reis_id) references reis.kaartpunten (id, reis_id) on delete cascade
);
create index kaartroutes_reis_idx on reis.kaartroutes (reis_id);
create index kaartroutes_rit_idx on reis.kaartroutes (route_punt_id, reis_id);
create index kaartroutes_van_idx on reis.kaartroutes (van_id, reis_id);
create index kaartroutes_naar_idx on reis.kaartroutes (naar_id, reis_id);

create table reis.dagplannen (
  id uuid primary key default gen_random_uuid(),
  reis_id uuid not null references reis.reizen (id) on delete cascade,
  dagverhaal_id uuid not null,
  vertrek time,
  -- [{ "punt": kaartpunt-id, "minuten": 120 }, { "naam": "Iets anders", "minuten": 60 }]
  stops jsonb not null default '[]' check (jsonb_typeof(stops) = 'array'),
  eerst_inchecken boolean not null default true,
  onderweg text check (char_length(onderweg) <= 80),
  onderweg_minuten smallint check (onderweg_minuten between 0 and 1440),
  meenemen text[] not null default '{}' check (cardinality(meenemen) <= 12 and array_position(meenemen, null) is null),
  -- [{ "naam": "Groothoek", "waarvoor": "het dorp met de kerk" }]
  lenzen jsonb not null default '[]' check (jsonb_typeof(lenzen) = 'array'),
  drone text check (drone in ('nee', 'regelen', 'kans')),
  drone_uitleg text check (char_length(drone_uitleg) <= 300),
  -- Officiële kaart van het land waarop staat waar een drone mag vliegen.
  drone_link text check (drone_link ~ '^https://' and char_length(drone_link) <= 300),
  zon_op time,
  zon_onder time,
  -- Aangepast in de app: { "vertrek": "09:30", "stops": [...] }; leeg = het advies.
  eigen jsonb check (eigen is null or jsonb_typeof(eigen) = 'object'),
  constraint dagplannen_dag_uniek unique (dagverhaal_id),
  constraint dagplannen_dagverhaal_fk foreign key (dagverhaal_id, reis_id) references reis.dagverhalen (id, reis_id) on delete cascade
);
create index dagplannen_reis_idx on reis.dagplannen (reis_id);
create index dagplannen_dagverhaal_idx on reis.dagplannen (dagverhaal_id, reis_id);

create table reis.instellingen (
  naam text primary key check (naam in ('google_maps')),
  waarde text not null check (char_length(waarde) between 1 and 200)
);

do $$
declare t text;
begin
  foreach t in array array['kaarten', 'kaartpunten', 'kaartroutes', 'dagplannen', 'instellingen'] loop
    execute format('alter table reis.%I enable row level security', t);
    execute format('create policy %I on reis.%I for select to authenticated using ((select reis_intern.is_lid()))', t || '_lezen', t);
    execute format('create policy %I on reis.%I for insert to authenticated with check ((select reis_intern.is_bewerker()))', t || '_toevoegen', t);
    execute format('create policy %I on reis.%I for update to authenticated using ((select reis_intern.is_bewerker())) with check ((select reis_intern.is_bewerker()))', t || '_wijzigen', t);
    execute format('create policy %I on reis.%I for delete to authenticated using ((select reis_intern.is_bewerker()))', t || '_verwijderen', t);
    execute format('revoke all on reis.%I from anon', t);
    execute format('grant select, insert, update, delete on reis.%I to authenticated', t);
  end loop;
end $$;
