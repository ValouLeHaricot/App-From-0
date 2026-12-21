-- Thèmes de Fit From 0 : marine (défaut), volcan, bonbon, safran, agrumes. Les anciens thèmes passent en marine.
alter table public.profils drop constraint if exists profils_theme_check;
update public.profils set theme = 'marine' where theme not in ('marine', 'volcan', 'bonbon', 'safran', 'agrumes');
alter table public.profils alter column theme set default 'marine';
alter table public.profils add constraint profils_theme_check check (theme in ('marine', 'volcan', 'bonbon', 'safran', 'agrumes'));
