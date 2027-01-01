-- Tests des règles d'accès (pgTAP). Lancer : npx supabase test db
begin;
select plan(150);

-- Données : code d'invitation, trois utilisateurs A, B, C. A suit B.
insert into public.invitations (code, actif) values ('TEST2027', true), ('VIEUX', false);

select throws_ok(
  $$ insert into auth.users (id, email, raw_user_meta_data) values ('00000000-0000-0000-0000-0000000000f1', 'f@x.fr', '{"invitation":"faux"}') $$,
  'P0001', 'invitation_invalide', 'inscription refusée avec un code faux');
select throws_ok(
  $$ insert into auth.users (id, email, raw_user_meta_data) values ('00000000-0000-0000-0000-0000000000f2', 'g@x.fr', '{"invitation":"VIEUX"}') $$,
  'P0001', 'invitation_invalide', 'inscription refusée avec un code inactif');

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@x.fr', '{"invitation":"TEST2027"}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@x.fr', '{"invitation":"TEST2027"}'),
  ('00000000-0000-0000-0000-00000000000c', 'c@x.fr', '{"invitation":"TEST2027"}');

select is((select count(*)::int from public.profils), 3, 'un profil créé par inscription');
select is((select theme from public.profils where id = '00000000-0000-0000-0000-00000000000c'), 'volcan', 'Volcan est le thème par défaut');
select ok(public.check_invitation('TEST2027'), 'check_invitation vrai pour un code actif');
select ok(not public.check_invitation('VIEUX'), 'check_invitation faux pour un code inactif');

-- Données de B et C (en tant que superuser)
insert into public.pesees (user_id, date, kg) values ('00000000-0000-0000-0000-00000000000b', '2026-12-01', 70);
insert into public.mensurations (user_id, date, valeurs) values ('00000000-0000-0000-0000-00000000000b', '2026-12-01', '{"taille":70}');
insert into public.regles (user_id, debut, fin) values ('00000000-0000-0000-0000-00000000000b', '2026-12-03', '2026-12-07');
insert into public.modeles (id, user_id, nom) values ('10000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b', 'Pecs B');
insert into public.exercices (id, nom, description, type, createur) values
  ('20000000-0000-0000-0000-000000000001', 'Commun', '', 'reps_poids', null),
  ('20000000-0000-0000-0000-00000000000a', 'Perso A', '', 'reps_poids', '00000000-0000-0000-0000-00000000000a'),
  ('20000000-0000-0000-0000-00000000000b', 'Perso B', '', 'reps_poids', '00000000-0000-0000-0000-00000000000b');
insert into public.seances_faites (id, user_id, nom, debut, partagee) values
  ('30000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-00000000000b', 'B partagée', now(), true),
  ('30000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-00000000000b', 'B privée', now(), false),
  ('30000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000000c', 'C partagée', now(), true);
insert into public.series_faites (seance_id, exercice_id, numero, reps, poids) values
  ('30000000-0000-0000-0000-0000000000b1', '20000000-0000-0000-0000-000000000001', 1, 10, 60),
  ('30000000-0000-0000-0000-0000000000b2', '20000000-0000-0000-0000-000000000001', 1, 10, 60);
insert into public.abonnements (suiveur, suivi) values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b');
insert into public.favoris (user_id, exercice_id) values ('00000000-0000-0000-0000-00000000000b', '20000000-0000-0000-0000-000000000001');

-- On devient A
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);

select is((select count(*)::int from public.pesees), 0, 'A ne voit pas les pesées de B');
select is((select count(*)::int from public.mensurations), 0, 'A ne voit pas les mensurations de B');
select is((select count(*)::int from public.regles), 0, 'A ne voit pas les règles de B');
select is((select count(*)::int from public.modeles), 0, 'A ne voit pas les séances modèles de B');
select is((select count(*)::int from public.seances_faites where id = '30000000-0000-0000-0000-0000000000b1'), 1, 'A voit la séance partagée de B (suivi)');
select is((select count(*)::int from public.seances_faites where id = '30000000-0000-0000-0000-0000000000b2'), 0, 'A ne voit pas la séance privée de B');
select is((select count(*)::int from public.seances_faites where id = '30000000-0000-0000-0000-0000000000c1'), 0, 'A ne voit pas la séance partagée de C (non suivi)');
select is((select count(*)::int from public.series_faites where seance_id = '30000000-0000-0000-0000-0000000000b1'), 1, 'A voit les séries de la séance partagée de B');
select is((select count(*)::int from public.series_faites where seance_id = '30000000-0000-0000-0000-0000000000b2'), 0, 'A ne voit pas les séries de la séance privée de B');
select is((select count(*)::int from public.exercices where source_id is null), 2, 'A voit les exercices communs et les siens seulement');
select is((select count(*)::int from public.exercices where source_id = 'fr-kickback-triceps-poulie' and not archive), 1, 'la base simplifiée contient le kickback triceps à la poulie');
select is((select count(*)::int from public.profils), 3, 'A voit les profils de tous les membres');
select lives_ok($$ select id, prenom, photo_url from public.profils $$, 'A lit prénom et photo des membres');
select throws_ok($$ select poids_depart from public.profils where id = '00000000-0000-0000-0000-00000000000b' $$, '42501', null, 'A ne lit pas le poids de B');
select throws_ok($$ select sexe from public.profils where id = '00000000-0000-0000-0000-00000000000b' $$, '42501', null, 'A ne lit pas le sexe de B');
select is((select id from public.mon_profil()), '00000000-0000-0000-0000-00000000000a'::uuid, 'mon_profil rend le profil complet de A');
select throws_ok($$ update public.profils set est_coach = true where id = '00000000-0000-0000-0000-00000000000a' $$, '42501', null, 'A ne peut pas se déclarer coach tout seul');

-- Écritures
update public.seances_faites set nom = 'piraté' where id = '30000000-0000-0000-0000-0000000000b1';
update public.profils set prenom = 'piraté' where id = '00000000-0000-0000-0000-00000000000b';
reset role;
select is((select nom from public.seances_faites where id = '30000000-0000-0000-0000-0000000000b1'), 'B partagée', 'A ne peut pas modifier la séance de B');
select is((select prenom from public.profils where id = '00000000-0000-0000-0000-00000000000b'), '', 'A ne peut pas modifier le profil de B');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);

select lives_ok($$ insert into public.pesees (user_id, date, kg) values ('00000000-0000-0000-0000-00000000000a', '2026-12-02', 80) $$, 'A ajoute sa pesée');
select throws_ok($$ insert into public.pesees (user_id, date, kg) values ('00000000-0000-0000-0000-00000000000b', '2026-12-02', 80) $$,
  '42501', null, 'A ne peut pas ajouter une pesée pour B');
select lives_ok($$ insert into public.seances_faites (id, user_id, nom, debut) values ('30000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000000a', 'A', now()) $$, 'A crée sa séance');
select throws_ok($$ insert into public.series_faites (seance_id, exercice_id, numero, reps) values ('30000000-0000-0000-0000-0000000000b1', '20000000-0000-0000-0000-000000000001', 2, 5) $$,
  '42501', null, 'A ne peut pas ajouter une série à la séance de B');
select throws_ok($$ insert into public.abonnements (suiveur, suivi) values ('00000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-00000000000b') $$,
  '42501', null, 'A ne peut pas abonner C à sa place');
-- Favoris et emoji (0005)
select lives_ok($$ insert into public.favoris (exercice_id) values ('20000000-0000-0000-0000-000000000001') $$, 'A ajoute un favori');
select is((select count(*)::int from public.favoris), 1, 'A ne voit que ses favoris');
select throws_ok($$ insert into public.favoris (user_id, exercice_id) values ('00000000-0000-0000-0000-00000000000b', '20000000-0000-0000-0000-00000000000a') $$,
  '42501', null, 'A ne peut pas ajouter un favori pour B');
select lives_ok($$ insert into public.modeles (user_id, nom, emoji) values ('00000000-0000-0000-0000-00000000000a', 'Jambes A', '🦵') $$, 'A crée une séance avec emoji');
select lives_ok($$ update public.profils set coach_demande = true where id = '00000000-0000-0000-0000-00000000000a' $$, 'A peut demander le statut coach après coup');
select lives_ok($$ update public.profils set theme = 'crepuscule' where id = '00000000-0000-0000-0000-00000000000a' $$, 'A choisit le thème Crépuscule');
select throws_ok($$ update public.profils set theme = 'safran' where id = '00000000-0000-0000-0000-00000000000a' $$, '23514', null, 'Safran n''existe plus');
select lives_ok($$ update public.profils set theme = 'ocean' where id = '00000000-0000-0000-0000-00000000000a' $$, 'A choisit le thème Océan');
select throws_ok($$ update public.profils set theme = 'clair' where id = '00000000-0000-0000-0000-00000000000a' $$, '23514', null, 'les anciens thèmes sont refusés');
select throws_ok($$ select count(*) from public.invitations $$, '42501', null, 'A ne lit pas les codes d''invitation');
reset role;
insert into storage.objects (bucket_id, name) values ('photos', '00000000-0000-0000-0000-00000000000a/profil.jpg'), ('photos', '00000000-0000-0000-0000-00000000000b/profil.jpg');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
select is((select count(*)::int from storage.objects), 1, 'A voit sa propre photo dans le stockage (nécessaire pour la remplacer)');

-- Photos, vidéos, commentaires (0008)
reset role;
insert into public.medias (id, seance_id, exercice_id, user_id, chemin, type) values
  ('40000000-0000-0000-0000-0000000000b1', '30000000-0000-0000-0000-0000000000b1', '20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b/b1/x.jpg', 'image'),
  ('40000000-0000-0000-0000-0000000000b2', '30000000-0000-0000-0000-0000000000b2', '20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b/b2/y.jpg', 'image');
insert into public.exos_notes (seance_id, exercice_id, user_id, commentaire) values
  ('30000000-0000-0000-0000-0000000000b1', '20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b', 'Bonne forme');
insert into storage.objects (bucket_id, name) values ('medias', '00000000-0000-0000-0000-00000000000b/b1/x.jpg'), ('medias', '00000000-0000-0000-0000-00000000000b/b2/y.jpg');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
select is((select count(*)::int from public.medias), 0, 'sans accord de partage des médias, A ne voit pas ceux de B');
reset role;
update public.seances_faites set medias_partages = true where id in ('30000000-0000-0000-0000-0000000000b1', '30000000-0000-0000-0000-0000000000b2');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
select is((select count(*)::int from public.medias), 1, 'A voit le média de la séance partagée de B, pas celui de sa séance privée');
select is((select count(*)::int from public.exos_notes), 1, 'A voit le commentaire de la séance partagée de B');
select is((select count(*)::int from storage.objects where bucket_id = 'medias'), 1, 'A ne voit que le fichier partagé de B');
select throws_ok($$ insert into public.medias (id, seance_id, exercice_id, chemin, type) values ('40000000-0000-0000-0000-0000000000a9', '30000000-0000-0000-0000-0000000000b1', '20000000-0000-0000-0000-000000000001', 'z.jpg', 'image') $$,
  '42501', null, 'A ne peut pas ajouter un média à la séance de B');
select lives_ok($$ insert into public.medias (id, seance_id, exercice_id, chemin, type) values ('40000000-0000-0000-0000-0000000000a1', '30000000-0000-0000-0000-0000000000a1', '20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a/a1/v.mp4', 'video') $$,
  'A ajoute une vidéo à sa séance');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('medias', '00000000-0000-0000-0000-00000000000b/pirate.jpg') $$,
  '42501', null, 'A ne peut pas déposer un fichier dans le dossier de B');

-- Messages sur les activités et points des membres (0009)
select lives_ok($$ insert into public.commentaires (seance_id, texte) values ('30000000-0000-0000-0000-0000000000b1', 'Bravo !') $$, 'A commente la séance partagée de B');
select throws_ok($$ insert into public.commentaires (seance_id, texte) values ('30000000-0000-0000-0000-0000000000b2', 'Coucou') $$, '42501', null, 'A ne peut pas commenter une séance privée');
select throws_ok($$ insert into public.commentaires (seance_id, texte) values ('30000000-0000-0000-0000-0000000000c1', 'Coucou') $$, '42501', null, 'A ne peut pas commenter la séance de quelqu''un qu''il ne suit pas');
select throws_ok($$ insert into public.commentaires (seance_id, user_id, texte) values ('30000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-00000000000b', 'Faux') $$, '42501', null, 'A ne peut pas écrire au nom de B');
reset role;
update public.seances_faites set fin = now(), records_battus = 2 where id = '30000000-0000-0000-0000-0000000000b1';
update public.seances_faites set fin = now() where id = '30000000-0000-0000-0000-0000000000b2';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
select is((select count(*)::int from public.commentaires), 1, 'B voit le message de A sur sa séance');
select lives_ok($$ delete from public.commentaires where seance_id = '30000000-0000-0000-0000-0000000000b1' $$, 'B peut effacer un message sur sa séance');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
select is((select points from public.points_membres(array['00000000-0000-0000-0000-00000000000b'::uuid])), 70, 'points de B : 2 séances × 25 + 2 records × 10');
select is((select nb from public.nb_seances_membres(array['00000000-0000-0000-0000-00000000000b'::uuid])), 2, 'A voit le nombre de séances de B');
select is((select coach_certifie from public.profils where id = '00000000-0000-0000-0000-00000000000b'), false, 'A voit si B est coach certifié');
select throws_ok($$ update public.profils set coach_certifie = true where id = '00000000-0000-0000-0000-00000000000a' $$, '42501', null, 'A ne peut pas se certifier lui-même');

-- Coaching (0028) : C est coach, il demande à suivre B ; B accepte.
reset role;
update public.profils set est_coach = true where id = '00000000-0000-0000-0000-00000000000c';
set local role authenticated;
select throws_ok($$ insert into public.coachings (coach_id, client_id) values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b') $$, '42501', null, 'A, pas coach, ne peut pas envoyer de demande');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}', true);
select lives_ok($$ insert into public.coachings (coach_id, client_id) values ('00000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-00000000000b') $$, 'le coach C envoie une demande à B');
select is((select count(*)::int from public.pesees where user_id = '00000000-0000-0000-0000-00000000000b'), 0, 'avant acceptation, C ne voit pas les pesées de B');
update public.coachings set statut = 'accepte' where client_id = '00000000-0000-0000-0000-00000000000b';
select is((select statut from public.coachings where client_id = '00000000-0000-0000-0000-00000000000b'), 'en_attente', 'C ne peut pas accepter à la place de B');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
select lives_ok($$ update public.coachings set statut = 'accepte', accepte_le = now() where coach_id = '00000000-0000-0000-0000-00000000000c' $$, 'B accepte C comme coach');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}', true);
select is((select count(*)::int from public.pesees where user_id = '00000000-0000-0000-0000-00000000000b'), 1, 'C voit maintenant les pesées de B');
select ok((select count(*) from public.seances_faites where user_id = '00000000-0000-0000-0000-00000000000b') >= 2, 'C voit toutes les séances de B, même privées');
-- Agenda coach (0029) : B marque un jour indisponible, C pose une séance sur un jour libre.
reset role;
insert into public.modeles (id, user_id, nom) values ('10000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-00000000000c', 'Full body C');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
select lives_ok($$ insert into public.programme_dates (date, indispo) values ('2027-01-04', true), ('2027-01-05', false) $$, 'B marque un jour indisponible et prévoit un repos');
select lives_ok($$ insert into public.programme_dates (date, activite) values ('2027-01-08', 'autre') $$, 'B prévoit une autre activité');
select is((select count(*)::int from public.modeles where user_id = '00000000-0000-0000-0000-00000000000c'), 1, 'B voit les séances de son coach');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}', true);
select is((select count(*)::int from public.programme_dates where user_id = '00000000-0000-0000-0000-00000000000b' and date >= '2027-01-01'), 3, 'C voit le planning de B');
select lives_ok($$ insert into public.programme_dates (user_id, date, modele_id, coach_id) values ('00000000-0000-0000-0000-00000000000b', '2027-01-06', '10000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-00000000000c') $$, 'C pose une séance sur un jour libre de B');
select throws_ok($$ insert into public.programme_dates (user_id, date, modele_id, coach_id) values ('00000000-0000-0000-0000-00000000000b', '2027-01-07', '10000000-0000-0000-0000-00000000000c', null) $$, '42501', null, 'C doit signer ce qu''il pose');
update public.programme_dates set modele_id = '10000000-0000-0000-0000-00000000000c', indispo = false where user_id = '00000000-0000-0000-0000-00000000000b' and date = '2027-01-04';
select is((select indispo from public.programme_dates where user_id = '00000000-0000-0000-0000-00000000000b' and date = '2027-01-04'), true, 'C ne touche pas au jour indisponible de B');
delete from public.programme_dates where user_id = '00000000-0000-0000-0000-00000000000b' and date = '2027-01-05';
select is((select count(*)::int from public.programme_dates where user_id = '00000000-0000-0000-0000-00000000000b' and date = '2027-01-05'), 1, 'C ne retire pas ce que B a prévu');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
select is((select count(*)::int from public.programme_dates where user_id = '00000000-0000-0000-0000-00000000000b' and date >= '2027-01-01'), 0, 'A ne voit pas le planning de B');
select is((select count(*)::int from public.modeles where user_id = '00000000-0000-0000-0000-00000000000c'), 0, 'A ne voit pas les séances de C');
-- Macros fixées par le coach (0030)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}', true);
select lives_ok($$ insert into public.objectifs_coach (client_id, coach_id, kcal, proteines, glucides, lipides) values ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000c', 2200, 160, 230, 70) $$, 'C fixe les macros de B');
reset role;
insert into public.repas (user_id, jour, moment, nom, grammes, kcal) values ('00000000-0000-0000-0000-00000000000b', '2026-12-20', 'dejeuner', 'Riz', 200, 260);
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}', true);
select is((select count(*)::int from public.repas where user_id = '00000000-0000-0000-0000-00000000000b'), 1, 'C lit les repas de B');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
select throws_ok($$ insert into public.objectifs_coach (client_id, coach_id, kcal, proteines, glucides, lipides) values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000c', 2000, 100, 200, 60) $$, '42501', null, 'A ne peut pas s''inventer un coach');
select is((select count(*)::int from public.objectifs_coach), 0, 'A ne voit pas les macros de B');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
select is((select kcal from public.objectifs_coach), 2200, 'B voit les macros fixées par son coach');
update public.objectifs_coach set kcal = 4000;
select is((select kcal from public.objectifs_coach), 2200, 'B ne les modifie pas lui-même');
select lives_ok($$ delete from public.objectifs_coach where client_id = '00000000-0000-0000-0000-00000000000b' $$, 'B reprend la main');
-- Recettes données par le coach (0031)
reset role;
insert into public.recettes (id, user_id, nom, partagee) values ('70000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-00000000000c', 'Bowl du coach', false);
insert into public.recette_ingredients (recette_id, nom, grammes, kcal) values ('70000000-0000-0000-0000-00000000000c', 'Quinoa', 100, 120);
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
select is((select count(*)::int from public.recettes where id = '70000000-0000-0000-0000-00000000000c'), 0, 'B ne voit pas la recette privée de C');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}', true);
select lives_ok($$ insert into public.recettes_donnees (recette_id, client_id, coach_id) values ('70000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000c') $$, 'C donne sa recette à B');
select throws_ok($$ insert into public.recettes_donnees (recette_id, client_id, coach_id) values ('70000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000c') $$, '42501', null, 'C ne donne pas de recette à qui n''est pas son client');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
select is((select count(*)::int from public.recettes where id = '70000000-0000-0000-0000-00000000000c'), 1, 'B lit la recette donnée');
select is((select count(*)::int from public.recette_ingredients where recette_id = '70000000-0000-0000-0000-00000000000c'), 1, 'et ses ingrédients');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
select is((select count(*)::int from public.recettes where id = '70000000-0000-0000-0000-00000000000c'), 0, 'A ne la voit toujours pas');
-- Rendez-vous du coach (0032)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}', true);
select lives_ok($$ insert into public.rendez_vous (client_id, debut, duree_min, genre, note) values ('00000000-0000-0000-0000-00000000000b', '2026-12-28 18:00+01', 45, 'accompagnement', 'Bilan du mois') $$, 'C pose un rendez-vous avec B');
select throws_ok($$ insert into public.rendez_vous (client_id, debut, genre) values ('00000000-0000-0000-0000-00000000000a', '2026-12-28 18:00+01', 'seance') $$, '42501', null, 'C ne pose pas de rendez-vous avec qui n''est pas son client');
select throws_ok($$ insert into public.rendez_vous (client_id, debut, genre) values ('00000000-0000-0000-0000-00000000000b', '2026-12-28 18:00+01', 'apero') $$, '23514', null, 'seulement séance ou accompagnement');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
select is((select note from public.rendez_vous), 'Bilan du mois', 'B voit son rendez-vous');
update public.rendez_vous set duree_min = 300;
select is((select duree_min from public.rendez_vous), 45, 'B ne le modifie pas');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
select is((select count(*)::int from public.rendez_vous), 0, 'A ne voit pas les rendez-vous des autres');
-- Séances personnalisées (0033)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}', true);
select lives_ok($$ insert into public.modeles (id, user_id, nom, pour_client) values ('80000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-00000000000c', 'Jambes pour B', '00000000-0000-0000-0000-00000000000b') $$, 'C crée une séance pour son client B');
select throws_ok($$ insert into public.modeles (user_id, nom, pour_client) values ('00000000-0000-0000-0000-00000000000c', 'Pour A', '00000000-0000-0000-0000-00000000000a') $$, '42501', null, 'C ne crée pas de séance pour qui n''est pas son client');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
select is((select count(*)::int from public.modeles where id = '80000000-0000-0000-0000-0000000000b1'), 1, 'B voit la séance faite pour lui');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
select is((select count(*)::int from public.modeles where id = '80000000-0000-0000-0000-0000000000b1'), 0, 'A ne la voit pas');
-- Exercices du coach dans une séance du client (0036)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}', true);
insert into public.exercices (id, nom, type, createur) values ('90000000-0000-0000-0000-0000000000c1', 'Exo de C', 'reps_poids', '00000000-0000-0000-0000-00000000000c'), ('90000000-0000-0000-0000-0000000000c2', 'Exo de C jamais donné', 'reps_poids', '00000000-0000-0000-0000-00000000000c');
insert into public.modeles_exercices (modele_id, exercice_id, ordre, series) values ('80000000-0000-0000-0000-0000000000b1', '90000000-0000-0000-0000-0000000000c1', 0, '[]');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
select is((select string_agg(nom, ',') from public.exercices where createur = '00000000-0000-0000-0000-00000000000c'), 'Exo de C', 'B lit l''exercice de C mis dans sa séance, pas les autres');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
select is((select count(*)::int from public.exercices where createur = '00000000-0000-0000-0000-00000000000c'), 0, 'A ne lit pas les exercices de C');
-- Plats proposés (0034)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}', true);
select lives_ok($$ insert into public.plats_proposes (client_id, jour, moment, nom, grammes, kcal, proteines) values ('00000000-0000-0000-0000-00000000000b', '2026-12-23', 'dejeuner', 'Bowl du coach', 350, 520, 38) $$, 'C propose un plat à B');
select throws_ok($$ insert into public.plats_proposes (client_id, jour, moment, nom, grammes, kcal) values ('00000000-0000-0000-0000-00000000000a', '2026-12-23', 'dejeuner', 'X', 100, 100) $$, '42501', null, 'C ne propose rien à qui n''est pas son client');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
select is((select nom from public.plats_proposes), 'Bowl du coach', 'B voit le plat proposé');
delete from public.plats_proposes;
select is((select count(*)::int from public.plats_proposes), 1, 'B ne supprime pas la proposition');
-- Calcul réglé par le coach (0035)
reset role;
update public.profils set date_naissance = '1995-05-05', taille_cm = 170 where id = '00000000-0000-0000-0000-00000000000b';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}', true);
select is((select taille_cm from public.profil_nutrition('00000000-0000-0000-0000-00000000000b')), 170, 'C lit le profil nutrition de son client B');
select is((select count(*)::int from public.profil_nutrition('00000000-0000-0000-0000-00000000000a')), 0, 'mais pas celui de A');
select lives_ok($$ insert into public.objectifs_coach (client_id, coach_id, objectif_nutrition, ajust_kcal, repas_plan) values ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000c', 'perdre', -200, '[{"moment":"diner","pct":40}]') on conflict (client_id) do update set ajust_kcal = -200, kcal = null $$, 'C règle le calcul de B (sans macros brutes)');
select lives_ok($$ insert into public.plats_proposes (client_id, moment, nom, grammes, kcal) values ('00000000-0000-0000-0000-00000000000b', 'diner', 'Soupe', 300, 150) $$, 'un plat proposé sans jour');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
select lives_ok($$ update public.profils set ajust_kcal = -200, repas_plan = '[{"moment":"dejeuner","pct":50}]' where id = '00000000-0000-0000-0000-00000000000a' $$, 'A règle ses ajustements et ses repas');
select lives_ok($$ insert into public.repas (jour, moment, nom, grammes, kcal) values ('2026-12-22', 'collation_matin', 'Pomme', 150, 78); delete from public.repas where nom = 'Pomme' $$, 'la collation du matin existe');

-- Programme jour par jour (0010)
reset role;
insert into public.programme_dates (user_id, date, modele_id) values ('00000000-0000-0000-0000-00000000000b', '2026-12-24', '10000000-0000-0000-0000-00000000000b');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
select lives_ok($$ insert into public.programme_dates (date, modele_id) values ('2026-12-25', null) $$, 'A met un jour de repos exceptionnel');
select is((select count(*)::int from public.programme_dates), 1, 'A ne voit que son propre programme');
select throws_ok($$ insert into public.programme_dates (user_id, date) values ('00000000-0000-0000-0000-00000000000b', '2026-12-26') $$, '42501', null, 'A ne peut pas modifier le programme de B');

-- Journal des règles (0013)
reset role;
insert into public.regles_jours (user_id, jour, flux) values ('00000000-0000-0000-0000-00000000000b', '2026-12-20', 'moyen');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
select lives_ok($$ insert into public.regles_jours (jour, flux, douleur, symptomes) values ('2026-12-21', 'abondant', 'forte', '{crampes,fatigue}') $$, 'A note sa journée');
select is((select count(*)::int from public.regles_jours), 1, 'A ne voit que son propre journal');
select throws_ok($$ insert into public.regles_jours (jour, flux) values ('2026-12-22', 'torrent') $$, '23514', null, 'flux inconnu refusé');
select throws_ok($$ insert into public.regles_jours (user_id, jour) values ('00000000-0000-0000-0000-00000000000b', '2026-12-23') $$, '42501', null, 'A ne peut pas écrire dans le journal de B');

-- Nouveaux sports (0014)
select is((select count(*)::int from public.exercices where source_id in ('fr-natation', 'fr-randonnee', 'fr-equitation', 'fr-ski')), 4, 'natation, randonnée, équitation et ski dans la base');
select has_column('public', 'series_faites', 'denivele_m', 'dénivelé positif sur les séries');
reset role;
select throws_ok($$ update public.series_faites set denivele_m = -5 $$, '23514', null, 'dénivelé négatif refusé');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);

-- Les activités ne sont plus proposées comme exercices (0015)
select is((select count(*)::int from public.exercices where archive = false and source_id in ('fr-course', 'fr-natation', 'fr-randonnee', 'fr-equitation', 'fr-ski')), 0, 'les activités sont hors de la liste d''exercices');

-- Planning : activités et récurrences (0016)
select lives_ok($$ insert into public.programme_dates (date, activite, serie) values ('2027-01-05', 'natation', '50000000-0000-0000-0000-000000000001'), ('2027-01-12', 'natation', '50000000-0000-0000-0000-000000000001') $$, 'A planifie une récurrence de natation');
select throws_ok($$ insert into public.programme_dates (date, activite) values ('2027-01-19', 'parapente') $$, '23514', null, 'activité inconnue refusée');
select lives_ok($$ delete from public.programme_dates where serie = '50000000-0000-0000-0000-000000000001' $$, 'A supprime toute la récurrence');

-- Hyrox (0017)
select is((select archive from public.exercices where source_id = 'fr-hyrox'), true, 'Hyrox existe, hors liste d''exercices');

-- Alimentation (0018, 0019)
select ok((select count(*) from public.aliments where source = 'ciqual') between 300 and 400, 'bibliothèque Ciqual resserrée (0022)');
select is((select count(*)::int from public.aliments where categorie = 'Fruits'), 28, 'les aliments sont rangés par catégorie (0023)');
select lives_ok($$ update public.profils set objectif_nutrition = 'perdre', taille_cm = 180, date_naissance = '1995-06-01', kcal_obj = 2400 where id = auth.uid() $$, 'A règle son objectif');
select throws_ok($$ update public.profils set objectif_nutrition = 'grossir' where id = auth.uid() $$, '23514', null, 'objectif inconnu refusé');
select lives_ok($$ insert into public.aliments (id, nom, kcal, proteines, glucides, lipides) values ('60000000-0000-0000-0000-000000000001', 'Barre maison', 400, 20, 50, 12) $$, 'A crée un aliment perso');
select throws_ok($$ insert into public.aliments (nom, source, kcal) values ('Faux Ciqual', 'ciqual', 100) $$, '42501', null, 'A ne peut pas ajouter à la base Ciqual');
update public.aliments set kcal = 1 where source = 'ciqual';
select is((select count(*)::int from public.aliments where kcal = 1), 0, 'A ne modifie pas la base Ciqual');
select lives_ok($$ insert into public.repas (jour, moment, aliment_id, nom, grammes, kcal, proteines, glucides, lipides) values ('2026-12-21', 'dejeuner', '60000000-0000-0000-0000-000000000001', 'Barre maison', 50, 200, 10, 25, 6) $$, 'A note un aliment au déjeuner');
select throws_ok($$ insert into public.repas (jour, moment, nom, grammes, kcal) values ('2026-12-21', 'brunch', 'X', 10, 1) $$, '23514', null, 'moment inconnu refusé');
reset role;
insert into public.repas (user_id, jour, moment, nom, grammes, kcal) values ('00000000-0000-0000-0000-00000000000b', '2026-12-21', 'diner', 'Pâtes', 100, 150);
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
select is((select count(*)::int from public.repas), 1, 'A ne voit que ses propres repas');

-- Mes aliments et favoris (0021)
select is((select count(*)::int from public.mes_aliments where aliment_id = '60000000-0000-0000-0000-000000000001'), 1, 'un aliment créé arrive dans mes aliments');
select lives_ok($$ insert into public.mes_aliments (aliment_id, favori) select id, true from public.aliments where source = 'ciqual' limit 1 $$, 'A met un aliment Ciqual en favori');
select lives_ok($$ update public.mes_aliments set favori = true where aliment_id = '60000000-0000-0000-0000-000000000001' $$, 'A met son aliment en favori');
select lives_ok($$ insert into public.aliments (id, nom, code, source, kcal) values ('60000000-0000-0000-0000-000000000002', 'Biscuit scanné', '3000000000001', 'off', 450) $$, 'A enregistre un produit scanné');
update public.aliments set kcal = 470 where id = '60000000-0000-0000-0000-000000000002';
select is((select kcal::int from public.aliments where id = '60000000-0000-0000-0000-000000000002'), 470, 'A corrige un produit qu''il a scanné');
reset role;
insert into public.mes_aliments (user_id, aliment_id, favori) values ('00000000-0000-0000-0000-00000000000b', '60000000-0000-0000-0000-000000000001', true);
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
select is((select count(*)::int from public.mes_aliments where favori), 2, 'A ne voit que ses propres favoris');

-- Recettes (0020)
select lives_ok($$ insert into public.recettes (id, nom, portions, etapes) values ('70000000-0000-0000-0000-000000000001', 'Bowl poulet', 2, 'Cuire le riz') $$, 'A crée une recette');
select lives_ok($$ insert into public.recette_ingredients (recette_id, nom, grammes, kcal) values ('70000000-0000-0000-0000-000000000001', 'Riz', 150, 220) $$, 'A ajoute un ingrédient');
select throws_ok($$ insert into public.recettes (nom, portions) values ('Trop', 0) $$, '23514', null, 'au moins une portion');
reset role;
insert into public.recettes (id, user_id, nom, partagee) values ('70000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000000b', 'Secret de B', false),
  ('70000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-00000000000b', 'Crêpes de B', true);
insert into public.recette_ingredients (recette_id, nom, grammes, kcal) values ('70000000-0000-0000-0000-000000000002', 'Sel', 1, 0), ('70000000-0000-0000-0000-000000000003', 'Farine', 250, 870);
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
select is((select count(*)::int from public.recettes where user_id = '00000000-0000-0000-0000-00000000000b'), 1, 'A voit seulement la recette publiée de B');
select is((select count(*)::int from public.recette_ingredients where recette_id <> '70000000-0000-0000-0000-000000000001'), 1, 'et seulement ses ingrédients');
select throws_ok($$ insert into public.recette_ingredients (recette_id, nom, grammes, kcal) values ('70000000-0000-0000-0000-000000000003', 'Sucre', 10, 40) $$, '42501', null, 'A ne modifie pas la recette de B');
select lives_ok($$ insert into public.recettes_livre (recette_id) values ('70000000-0000-0000-0000-000000000003') $$, 'A enregistre la recette de B dans son livre');

-- Suppression de compte
select lives_ok($$ select public.delete_my_account() $$, 'A supprime son compte');
reset role;
select is((select count(*)::int from public.pesees where user_id = '00000000-0000-0000-0000-00000000000a'), 0, 'les données de A sont supprimées avec son compte');

select * from finish();
rollback;
