-- Droits d'accès explicites pour l'app (rôle authenticated).
-- Depuis 2026, Supabase n'ouvre plus automatiquement les nouvelles tables à l'API : sans ces GRANT,
-- l'app reçoit « permission denied » même connectée. Les règles RLS (0002) restent le filtre
-- qui limite chacun à ses propres données. profils est déjà réglé colonne par colonne (0003),
-- invitations reste fermée (lue seulement par check_invitation).
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on
  public.exercices, public.modeles, public.modeles_exercices, public.programme,
  public.seances_faites, public.series_faites, public.pesees, public.mensurations,
  public.regles, public.abonnements
  to authenticated;
