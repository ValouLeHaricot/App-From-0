-- Nouveaux sports : natation, randonnee, equitation, ski. Denivele positif (randonnee, ski).
alter table public.series_faites add column if not exists denivele_m int check (denivele_m >= 0);

insert into public.exercices (source_id, nom, nom_en, description, type, muscles, materiel, image_url) values
('fr-natation', convert_from(decode('TmF0YXRpb24=', 'base64'), 'UTF8'), convert_from(decode('U3dpbW1pbmc=', 'base64'), 'UTF8'), convert_from(decode('U8OpYW5jZSBkZSBuYXRhdGlvbiBlbiBwaXNjaW5lIG91IGVuIGVhdSBsaWJyZS4=', 'base64'), 'UTF8'), 'distance_duree', array['Grand dorsal', 'Épaules', 'Pectoraux']::text[], null, null),
('fr-randonnee', convert_from(decode('UmFuZG9ubsOpZQ==', 'base64'), 'UTF8'), convert_from(decode('SGlraW5n', 'base64'), 'UTF8'), convert_from(decode('UmFuZG9ubsOpZSDDoCBwaWVkLCBhdmVjIGxlIGTDqW5pdmVsw6kgcG9zaXRpZi4=', 'base64'), 'UTF8'), 'distance_duree', array['Quadriceps', 'Fessiers', 'Mollets']::text[], null, null),
('fr-equitation', convert_from(decode('w4lxdWl0YXRpb24=', 'base64'), 'UTF8'), convert_from(decode('SG9yc2UgcmlkaW5n', 'base64'), 'UTF8'), convert_from(decode('U8OpYW5jZSDDoCBjaGV2YWwgOiBtYW7DqGdlLCBjYXJyacOocmUgb3UgYmFsYWRlLg==', 'base64'), 'UTF8'), 'duree', array['Abdos', 'Adducteurs', 'Lombaires']::text[], null, null),
('fr-ski', convert_from(decode('U2tp', 'base64'), 'UTF8'), convert_from(decode('U2tpaW5n', 'base64'), 'UTF8'), convert_from(decode('Sm91cm7DqWUgb3Ugc8OpYW5jZSBkZSBza2ksIGFscGluIG91IGRlIGZvbmQu', 'base64'), 'UTF8'), 'duree', array['Quadriceps', 'Fessiers', 'Abdos']::text[], null, null)
on conflict (source_id) do nothing;
