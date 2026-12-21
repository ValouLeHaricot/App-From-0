-- Photos, videos et commentaires par exercice pendant une seance.
alter table public.seances_faites add column if not exists medias_partages boolean not null default false;

create table if not exists public.exos_notes (
  seance_id uuid not null references public.seances_faites (id) on delete cascade,
  exercice_id uuid not null references public.exercices (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  commentaire text not null default '' check (char_length(commentaire) <= 1000),
  primary key (seance_id, exercice_id)
);

create table if not exists public.medias (
  id uuid primary key,
  seance_id uuid not null references public.seances_faites (id) on delete cascade,
  exercice_id uuid not null references public.exercices (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  chemin text not null unique,
  type text not null check (type in ('image', 'video')),
  cree_le timestamptz not null default now()
);
create index if not exists medias_seance_idx on public.medias (seance_id);

alter table public.exos_notes enable row level security;
alter table public.medias enable row level security;

create policy notes_lecture on public.exos_notes for select to authenticated
  using (user_id = auth.uid() or exists (select 1 from public.seances_faites s where s.id = seance_id and s.medias_partages));
create policy notes_ecriture on public.exos_notes for all to authenticated
  using (user_id = auth.uid() and exists (select 1 from public.seances_faites s where s.id = seance_id and s.user_id = auth.uid()))
  with check (user_id = auth.uid() and exists (select 1 from public.seances_faites s where s.id = seance_id and s.user_id = auth.uid()));

create policy medias_lecture on public.medias for select to authenticated
  using (user_id = auth.uid() or exists (select 1 from public.seances_faites s where s.id = seance_id and s.medias_partages));
create policy medias_ecriture on public.medias for all to authenticated
  using (user_id = auth.uid() and exists (select 1 from public.seances_faites s where s.id = seance_id and s.user_id = auth.uid()))
  with check (user_id = auth.uid() and exists (select 1 from public.seances_faites s where s.id = seance_id and s.user_id = auth.uid()));

grant select, insert, update, delete on public.exos_notes, public.medias to authenticated;

-- Stockage prive : 25 Mo max, images et videos seulement.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('medias', 'medias', false, 26214400, array['image/*', 'video/*'])
on conflict (id) do nothing;

create policy medias_fichier_ajout on storage.objects for insert to authenticated
  with check (bucket_id = 'medias' and (storage.foldername(name))[1] = auth.uid()::text);
create policy medias_fichier_suppr on storage.objects for delete to authenticated
  using (bucket_id = 'medias' and (storage.foldername(name))[1] = auth.uid()::text);
create policy medias_fichier_lecture on storage.objects for select to authenticated
  using (bucket_id = 'medias' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (select 1 from public.medias m where m.chemin = name)
  ));
