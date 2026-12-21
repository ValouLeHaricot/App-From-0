-- Volcan devient le thème par défaut des nouveaux profils.
alter table public.profils alter column theme set default 'volcan';
