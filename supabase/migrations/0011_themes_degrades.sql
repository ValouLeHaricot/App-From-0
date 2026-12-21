-- Themes en degrade : volcan, crepuscule, ocean, lilas, neon, foret, peche, bonbon.
-- Anciens themes : marine devient lilas, safran devient volcan, agrumes devient peche.
alter table public.profils drop constraint if exists profils_theme_check;
update public.profils set theme = 'lilas' where theme = 'marine';
update public.profils set theme = 'peche' where theme = 'agrumes';
update public.profils set theme = 'volcan' where theme not in ('volcan', 'crepuscule', 'ocean', 'lilas', 'neon', 'foret', 'peche', 'bonbon');
alter table public.profils alter column theme set default 'volcan';
alter table public.profils add constraint profils_theme_check check (theme in ('volcan', 'crepuscule', 'ocean', 'lilas', 'neon', 'foret', 'peche', 'bonbon'));
