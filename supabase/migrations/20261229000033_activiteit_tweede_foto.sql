-- Tweede foto bij een activiteit (besluit gebruiker 2026-12-29: 1 of 2 foto's per activiteit in beeld).
-- foto_id blijft de eerste. Bestaande policies op reis.activiteiten gelden ook voor deze kolom.
alter table reis.activiteiten
  add column foto2_id uuid references reis.fotos(id) on delete set null;

create index activiteiten_foto2_id_idx on reis.activiteiten (foto2_id);
