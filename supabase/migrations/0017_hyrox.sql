-- Hyrox : un exercice (hors liste de muscu) qui porte les 16 etapes de la course.
insert into public.exercices (source_id, nom, nom_en, description, type, muscles, materiel, image_url) values
('fr-hyrox', convert_from(decode('SHlyb3g=', 'base64'), 'UTF8'), convert_from(decode('SHlyb3g=', 'base64'), 'UTF8'), convert_from(decode('OCDDlyAxIGttIGRlIGNvdXJzZSwgY2hhY3VuIHN1aXZpIGTigJl1bmUgc3RhdGlvbiA6IFNraUVyZywgc2xlZCBwdXNoLCBzbGVkIHB1bGwsIGJ1cnBlZXMsIHJhbWV1ciwgZmFybWVycyBjYXJyeSwgZmVudGVzLCB3YWxsIGJhbGxzLg==', 'base64'), 'UTF8'), 'duree', array['Quadriceps', 'Fessiers', 'Épaules', 'Grand dorsal', 'Abdos']::text[], null, null)
on conflict (source_id) do nothing;
update public.exercices set archive = true where source_id = 'fr-hyrox';
