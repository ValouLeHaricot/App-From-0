-- Planning : un jour peut porter une activite (natation, ski...) ; les jours crees par une recurrence partagent un identifiant de serie.
alter table public.programme add column if not exists activite text
  check (activite in ('course', 'natation', 'randonnee', 'equitation', 'ski', 'hyrox'));
alter table public.programme_dates add column if not exists activite text
  check (activite in ('course', 'natation', 'randonnee', 'equitation', 'ski', 'hyrox'));
alter table public.programme_dates add column if not exists serie uuid;
create index if not exists programme_dates_serie_idx on public.programme_dates (serie);
