-- Autre activite : saisie libre (yoga, velo, danse...), le nom est tape par le membre.
insert into public.exercices (source_id, nom, nom_en, description, type, muscles, materiel, image_url) values
('fr-autre', convert_from(decode('QXV0cmUgYWN0aXZpdMOp', 'base64'), 'UTF8'), convert_from(decode('T3RoZXIgYWN0aXZpdHk=', 'base64'), 'UTF8'), convert_from(decode('QWN0aXZpdMOpIGxpYnJlLCBhdmVjIHNvbiBub20sIHNhIGR1csOpZSBldCBzYSBkaXN0YW5jZSBzaSBiZXNvaW4u', 'base64'), 'UTF8'), 'distance_duree', array[]::text[], null, null)
on conflict (source_id) do nothing;
update public.exercices set archive = true where source_id = 'fr-autre';
