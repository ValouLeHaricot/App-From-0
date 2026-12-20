# Étape 1 (séances + Mon suivi) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construire l'étape 1 de l'app : comptes sur invitation, base commune d'exercices, séances et programme de la semaine, séance en direct (même hors ligne), course à pied, fil des personnes suivies, Mon suivi (poids, mensurations, règles, calendrier), réglages et thèmes, import de l'ancienne app.

**Architecture:** Application web installable (PWA) construite avec Vite, publiée sur GitHub Pages par GitHub Actions. Toutes les données vivent dans Supabase (Postgres + Auth + Storage) protégées par des règles RLS. La logique métier pure (records, allure, semaine, import) est dans `src/domain/` et testée sans réseau ; l'accès aux données passe par `src/data/` ; la séance en cours et la file de synchronisation sont dans IndexedDB (`src/offline/`).

**Tech Stack:** TypeScript, Svelte 5, Vite, vite-plugin-pwa, @supabase/supabase-js v2, idb-keyval, Vitest + @testing-library/svelte + fake-indexeddb, Supabase CLI (migrations SQL + tests pgTAP).

**Spec:** `docs/superpowers/specs/2026-12-20-etape1-seances-suivi-design.md`

## Global Constraints

- Interface entièrement en français ; dates affichées `JJ/MM/AA`, semaine du lundi au dimanche, heure locale de l'appareil.
- Gratuit : GitHub Pages + offre gratuite Supabase. Aucun autre service payant ou serveur.
- Mobile d'abord (iPhone, Safari, « Sur l'écran d'accueil ») ; largeur de référence 390 px.
- Base path Vite : `/App-From-0/` ; routage par hash (`#/…`) pour GitHub Pages.
- La clé `anon` Supabase et l'URL du projet viennent de `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` (secrets GitHub Actions, `.env.local` en local, jamais la clé `service_role` dans le front).
- Poids, mensurations, règles : toujours privés. Une séance faite n'est lisible par d'autres que si `partagee = true` et que le lecteur suit l'auteur.
- Types d'exercice : `reps_poids`, `poids_du_corps`, `duree`, `distance_duree`.
- Thèmes : `clair` (défaut), `sombre`, `rose`.
- Zones de mensurations : `taille, poitrine, epaules, fesses, cuisse_g, cuisse_d, bras_g, bras_d` (cm).
- Saisir une série validée = une touche (valeurs pré-remplies avec l'objectif).
- Toute saisie numérique accepte la virgule décimale (`62,5`).

## Review Focus

1. **App tuée ou réseau coupé en pleine séance** : rouvrir l'app reprend la séance exactement où elle était, et les séries validées hors ligne arrivent dans la base au retour du réseau, sans doublon (test dans Task 8).
2. **Jour de la semaine** : dimanche doit donner l'index 6 du programme (pas 0 comme `Date.getDay()`), et la séance du jour est calculée à l'heure locale, y compris juste après minuit (test dans Task 4).
3. **Records sur des séries incomplètes** : séries sans poids, sans reps, ou d'un autre type ne produisent ni `NaN` ni record fantôme (test dans Task 4).
4. **Texte libre de l'ancienne app** : `"40 kg × 10"`, `"40kg x10"`, `"10 × 40"`, `"PDC × 12"`, `"62,5 kg × 8"`, `"20 min"`, `""` sont lus ou mis en note sans planter l'import (test dans Task 13).
5. **Erreurs Supabase visibles** : code d'invitation faux, mail déjà pris, projet en pause ou hors ligne affichent un message français clair, jamais un écran blanc (test dans Task 3).

---

## File Structure

```
index.html · vite.config.ts · package.json · tsconfig.json · .env.example
.github/workflows/deploy.yml          build + test + publication Pages
public/icon-512.png                   icône (rose, reprise de l'ancienne app)
supabase/migrations/0001_schema.sql   tables
supabase/migrations/0002_rls.sql      règles d'accès + fonctions
supabase/seed/exercices.sql           généré par scripts/build-exercises.ts
supabase/tests/rls.test.sql           tests pgTAP
scripts/build-exercises.ts            free-exercise-db + traductions → SQL
scripts/exercices-fr.json             traductions FR + type par exercice
docs/guide-supabase.md                guide pas à pas en français
src/main.ts · src/App.svelte          montage, garde d'auth, routes
src/lib/router.ts                     routeur hash
src/lib/supabase.ts                   client
src/lib/errors.ts                     erreurs → messages FR
src/lib/num.ts                        parse des nombres FR
src/lib/types.ts                      types partagés
src/ui/theme.ts · src/ui/themes.css   thèmes
src/domain/records.ts · pace.ts · week.ts · calendar.ts · legacy.ts
src/data/profiles.ts · exercises.ts · templates.ts · program.ts · sessions.ts · body.ts · social.ts
src/offline/active.ts · queue.ts · cache.ts
src/components/BottomNav · LineChart · MonthCalendar · RestTimer · FeedCard · NumberInput (.svelte)
src/screens/…                         un fichier par écran (noms dans chaque tâche)
tests/…                               même arborescence que src/
```

## Shared types (`src/lib/types.ts`, créé en Task 1, utilisé partout)

```ts
export type ExerciseType = 'reps_poids' | 'poids_du_corps' | 'duree' | 'distance_duree';
export type Theme = 'clair' | 'sombre' | 'rose';
export type Sexe = 'femme' | 'homme' | 'autre';
export interface Profile { id: string; prenom: string; sexe: Sexe; est_coach: boolean; theme: Theme;
  photo_url: string | null; poids_depart: number | null; poids_objectif: number | null; }
export interface Exercise { id: string; nom: string; description: string; type: ExerciseType;
  muscles: string[]; materiel: string | null; image_url: string | null; createur: string | null; }
export interface SetTarget { reps: number | null; poids: number | null; duree_s: number | null; distance_m: number | null; }
export interface TemplateExercise { exercice_id: string; ordre: number; repos_s: number; series: SetTarget[]; }
export interface Template { id: string; nom: string; exercices: TemplateExercise[]; }
export type WeekProgram = (string | null)[]; // 7 cases, index 0 = lundi, valeur = template id ou null (Repos)
export interface DoneSet { exercice_id: string; numero: number; reps: number | null; poids: number | null;
  duree_s: number | null; distance_m: number | null; note: string | null; }
export interface DoneSession { id: string; user_id: string; template_id: string | null; nom: string;
  debut: string; fin: string | null; partagee: boolean; series: DoneSet[]; }
export interface Weighing { id: string; date: string; kg: number; }
export type Zone = 'taille'|'poitrine'|'epaules'|'fesses'|'cuisse_g'|'cuisse_d'|'bras_g'|'bras_d';
export interface Measurement { id: string; date: string; valeurs: Partial<Record<Zone, number>>; }
export interface Period { id: string; debut: string; fin: string | null; }
```
Dates : `'AAAA-MM-JJ'` pour les jours, ISO complet pour `debut`/`fin` de séance.

---

### Task 1: Squelette, thèmes, routeur, publication

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `.env.example`, `.github/workflows/deploy.yml`, `public/icon-512.png`, `src/main.ts`, `src/App.svelte`, `src/lib/router.ts`, `src/lib/types.ts`, `src/lib/num.ts`, `src/ui/theme.ts`, `src/ui/themes.css`, `src/components/BottomNav.svelte`
- Test: `tests/lib/router.test.ts`, `tests/lib/num.test.ts`, `tests/ui/theme.test.ts`

**Interfaces:**
- Produces: `parseRoute(hash: string): { name: string; params: Record<string,string> }`, `navigate(path: string): void`, store `route`; `parseNum(s: string): number | null`; `applyTheme(t: Theme): void` (pose `data-theme` sur `<html>` et sauve dans `localStorage['theme']`), `initialTheme(): Theme`; `BottomNav` avec 5 onglets `#/`, `#/seances`, `#/demarrer`, `#/alimentation`, `#/suivi`.

- [ ] **Step 1: Initialiser** `npm create vite@latest . -- --template svelte-ts`, ajouter `vite-plugin-pwa`, `vitest`, `@testing-library/svelte`, `jsdom`, `fake-indexeddb`, `idb-keyval`, `@supabase/supabase-js`. Script `"test": "vitest run"`.
- [ ] **Step 2: Tests qui échouent**
```ts
expect(parseRoute('#/seances/abc')).toEqual({ name: 'seance', params: { id: 'abc' } });
expect(parseRoute('')).toEqual({ name: 'accueil', params: {} });
expect(parseRoute('#/inconnu')).toEqual({ name: 'accueil', params: {} });
expect(parseNum('62,5')).toBe(62.5); expect(parseNum(' 80 ')).toBe(80);
expect(parseNum('')).toBeNull(); expect(parseNum('abc')).toBeNull();
applyTheme('rose'); expect(document.documentElement.dataset.theme).toBe('rose');
localStorage.clear(); expect(initialTheme()).toBe('clair');
```
- [ ] **Step 3: Lancer** `npx vitest run tests/lib tests/ui` → FAIL (modules absents).
- [ ] **Step 4: Implémenter** les modules. Routes : `accueil, seances, seance (/seances/:id), exercice (/exercices/:id), programme, demarrer, seance-en-cours (/en-cours), exo-en-cours (/en-cours/:exo), fin-seance, course, alimentation, suivi, poids, mensurations, regles, seance-faite (/historique/:id), membres, reglages, import, connexion, inscription, profil-initial`. `themes.css` : variables `--bg --surface --text --muted --accent --accent-text` pour chaque `[data-theme]` ; le rose reprend `#D71B5F` / `#FFF5F8` de l'ancienne app. `vite.config.ts` : `base: '/App-From-0/'`, VitePWA (`registerType: 'autoUpdate'`, manifest nom « Mon suivi », `display: standalone`, cache des assets). Onglet Alimentation : écran « Bientôt ».
- [ ] **Step 5: Lancer** les tests → PASS ; `npm run build` → OK.
- [ ] **Step 6: Workflow** `deploy.yml` : sur push `main`, `npm ci && npm test && npm run build` avec les secrets `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`, puis `actions/upload-pages-artifact` + `actions/deploy-pages`.
- [ ] **Step 7: Commit** `git commit -m "Squelette PWA, thèmes, routeur et publication"`

### Task 2: Base de données, règles d'accès, guide

**Files:**
- Create: `supabase/config.toml` (via `supabase init`), `supabase/migrations/0001_schema.sql`, `supabase/migrations/0002_rls.sql`, `supabase/tests/rls.test.sql`, `docs/guide-supabase.md`

**Interfaces:**
- Produces (tables, toutes avec `id uuid default gen_random_uuid()` sauf indiqué) :
  `profils(id uuid pk = auth.users.id, prenom, sexe, est_coach, theme default 'clair', photo_url, poids_depart, poids_objectif, cree_le)`,
  `invitations(code text pk, actif bool)`,
  `exercices(nom, description, type, muscles text[], materiel, image_url, createur uuid null, nom_en text, source_id text unique)`,
  `modeles(user_id, nom, cree_le)`, `modeles_exercices(modele_id, exercice_id, ordre, repos_s, series jsonb /* SetTarget[] */)`,
  `programme(user_id, jour smallint 0..6, modele_id null, pk(user_id, jour))`,
  `seances_faites(id uuid pk fourni par le client, user_id, modele_id null, nom, debut, fin, partagee default false, importee default false, records_battus int default 0)`,
  `series_faites(seance_id, exercice_id, numero, reps, poids, duree_s, distance_m, note, unique(seance_id, exercice_id, numero))`,
  `pesees(user_id, date, kg)`, `mensurations(user_id, date, valeurs jsonb)`, `regles(user_id, debut, fin)`,
  `abonnements(suiveur, suivi, pk(suiveur, suivi))`.
  Fonctions : `check_invitation(code text) returns boolean` (security definer, appelable par `anon`), `delete_my_account() returns void` (security definer, supprime `auth.users` de `auth.uid()`, cascade partout).
  Trigger : à l'inscription, refuser si `raw_user_meta_data->>'invitation'` n'est pas un code actif (trigger `before insert` sur `auth.users`, lève une exception `invitation_invalide`).
  Bucket Storage `photos` public en lecture, écriture limitée au dossier `auth.uid()/`.

- [ ] **Step 1: Tests pgTAP qui échouent** dans `rls.test.sql` (deux utilisateurs A et B, A suit B) :
  - A ne lit aucune ligne de `pesees`, `mensurations`, `regles`, `modeles` de B.
  - A lit la séance de B si `partagee = true`, pas si `false` ; ne lit pas la séance partagée d'un C qu'il ne suit pas.
  - A lit les `series_faites` d'une séance qu'il peut lire, pas les autres.
  - A ne peut pas modifier une ligne de B (update renvoie 0 ligne).
  - A lit les exercices communs et les siens, pas les exercices perso de B.
  - tout utilisateur connecté lit `profils` (prénom, photo) de tous (liste des membres).
  - insertion dans `auth.users` avec `invitation = 'faux'` lève `invitation_invalide` ; avec un code actif, réussit et crée la ligne `profils`.
- [ ] **Step 2: Lancer** `supabase start && supabase test db` → FAIL. (Docker requis ; sans Docker, noter le blocage et passer les tests sur le projet de test du propriétaire à l'étape du guide.)
- [ ] **Step 3: Écrire** les migrations jusqu'au vert.
- [ ] **Step 4: Lancer** `supabase test db` → PASS.
- [ ] **Step 5: Guide** `docs/guide-supabase.md` en français, pour un débutant, captures décrites en mots : créer le compte et le projet (région Europe, Francfort ou Paris), copier-coller `0001` puis `0002` dans l'éditeur SQL, puis `seed/exercices.sql` (Task 3), insérer son code d'invitation (`insert into invitations values ('MONCODE', true)`), régler Auth → URL du site = `https://valouleharicot.github.io/App-From-0/`, désactiver la confirmation par mail ou non (expliquer le choix), copier URL + clé `anon` dans les secrets GitHub, créer un compte de test, que faire si le projet est en pause.
- [ ] **Step 6: Commit** `git commit -m "Schéma Supabase, règles d'accès et guide"`

### Task 3: Client, erreurs, inscription sur invitation, profil initial

**Files:**
- Create: `src/lib/supabase.ts`, `src/lib/errors.ts`, `src/data/profiles.ts`, `src/screens/Connexion.svelte`, `src/screens/Inscription.svelte`, `src/screens/ProfilInitial.svelte`
- Modify: `src/App.svelte` (garde : pas de session → `connexion` ; session sans profil complet → `profil-initial`)
- Test: `tests/lib/errors.test.ts`, `tests/screens/Inscription.test.ts`

**Interfaces:**
- Consumes: tables et fonctions de Task 2.
- Produces: `supabase` (client), `frMessage(err: unknown): string`, `signUp(email, password, invitation): Promise<void>` (appelle `check_invitation` d'abord, puis `auth.signUp` avec `data: { invitation }`), `signIn(email, password)`, `signOut()`, `getMyProfile(): Promise<Profile | null>`, `saveProfile(p: Partial<Profile>): Promise<Profile>`, store `me: Profile | null`.

- [ ] **Step 1: Tests qui échouent**
```ts
expect(frMessage({ message: 'invitation_invalide' })).toBe("Code d'invitation invalide.");
expect(frMessage({ message: 'User already registered' })).toBe('Un compte existe déjà avec ce mail.');
expect(frMessage({ message: 'Invalid login credentials' })).toBe('Mail ou mot de passe incorrect.');
expect(frMessage(new TypeError('Failed to fetch'))).toBe('Pas de connexion au serveur. Vérifie ton réseau, ou la base est peut-être en pause.');
expect(frMessage({ message: 'autre chose' })).toBe('Une erreur est survenue. Réessaie.');
// Inscription.test.ts : avec signUp mocké qui rejette {message:'invitation_invalide'},
// soumettre le formulaire affiche "Code d'invitation invalide." et le bouton redevient actif.
```
- [ ] **Step 2: Lancer** → FAIL.
- [ ] **Step 3: Implémenter.** Profil initial : prénom, sexe (femme / homme / autre), « Es-tu coach ? » (oui/non, enregistré, sans effet), photo facultative (upload dans `photos/<uid>/profil.jpg`).
- [ ] **Step 4: Lancer** → PASS.
- [ ] **Step 5: Commit** `git commit -m "Inscription sur invitation et profil"`

### Task 4: Logique métier pure (records, allure, semaine, calendrier)

**Files:**
- Create: `src/domain/records.ts`, `src/domain/pace.ts`, `src/domain/week.ts`, `src/domain/calendar.ts`
- Test: `tests/domain/*.test.ts`

**Interfaces:**
- Produces:
  - `epley(poids: number, reps: number): number` = `poids * (1 + reps / 30)`, arrondi à 0,1.
  - `records(type: ExerciseType, sets: (DoneSet & { date: string })[]): Record` où `Record = { poidsMax?: {poids, reps, date}; rm1?: {valeur, date}; repsMax?: {reps, date}; dureeMax?: {duree_s, date}; distanceMax?: {distance_m, date}; meilleureAllure?: {s_par_km, date} }`.
  - `paceSecPerKm(distance_m: number, duree_s: number): number | null`, `formatPace(s: number): string` (`"5:30 /km"`), `formatDuree(s: number): string` (`"52 min"`, `"1 h 05"`).
  - `weekdayIndex(d: Date): number` (lundi 0 … dimanche 6), `todayTemplateId(prog: WeekProgram, now: Date): string | null`.
  - `monthGrid(year: number, month0: number): (string | null)[][]` (semaines commençant lundi, `'AAAA-MM-JJ'` ou `null`), `daysInPeriods(periods: Period[], year: number, month0: number): Set<string>` (une période sans fin compte jusqu'à aujourd'hui).

- [ ] **Step 1: Tests qui échouent**
```ts
expect(epley(100, 10)).toBe(133.3);
const s = (o: Partial<DoneSet>, date='2026-12-01') => ({ exercice_id:'x', numero:1, reps:null, poids:null, duree_s:null, distance_m:null, note:null, date, ...o });
expect(records('reps_poids', [s({reps:10,poids:60}), s({reps:3,poids:80},'2026-12-08'), s({reps:null,poids:90}), s({reps:5,poids:null})]))
  .toEqual({ poidsMax:{poids:80,reps:3,date:'2026-12-08'}, rm1:{valeur:88,date:'2026-12-08'} }); // 60×10 → 80 ; 80×3 → 88
expect(records('reps_poids', [])).toEqual({});
expect(records('poids_du_corps', [s({reps:12}), s({reps:15,poids:10})]).repsMax).toEqual({reps:15,date:'2026-12-01'});
expect(records('distance_duree', [s({distance_m:5000,duree_s:1500}), s({distance_m:10000,duree_s:3300})]))
  .toEqual({ distanceMax:{distance_m:10000,date:'2026-12-01'}, meilleureAllure:{s_par_km:300,date:'2026-12-01'} });
expect(paceSecPerKm(0, 600)).toBeNull(); expect(formatPace(330)).toBe('5:30 /km');
expect(weekdayIndex(new Date(2026, 11, 20))).toBe(6); // dimanche
expect(weekdayIndex(new Date(2026, 11, 21, 0, 5))).toBe(0); // lundi 00:05
expect(todayTemplateId(['a',null,null,null,null,null,'z'], new Date(2026,11,20))).toBe('z');
expect(monthGrid(2026, 11)[0]).toEqual([null,'2026-12-01','2026-12-02','2026-12-03','2026-12-04','2026-12-05','2026-12-06']);
```
- [ ] **Step 2: Lancer** → FAIL. **Step 3: Implémenter.** **Step 4: Lancer** → PASS.
- [ ] **Step 5: Commit** `git commit -m "Records, allure, semaine et calendrier"`

### Task 5: Base commune d'exercices

**Files:**
- Create: `scripts/build-exercises.ts`, `scripts/exercices-fr.json`, `supabase/seed/exercices.sql`
- Test: `tests/scripts/build-exercises.test.ts`

**Interfaces:**
- Produces: `toRow(src: FreeExercise, fr: FrEntry | undefined): ExerciseRow` ; `typeFor(src: FreeExercise, fr?: FrEntry): ExerciseType` ; SQL `insert … on conflict (source_id) do update` pour pouvoir relancer.
- Source : `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json` (~900 entrées : `id, name, instructions[], primaryMuscles[], equipment, category, images[]`). Images : `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/<images[0]>`. Vérifier la licence du dépôt (Unlicense attendue) et la citer dans le guide.
- `exercices-fr.json` : clé = `id` source, valeur `{ nom, description, type? }`, au moins 100 exercices courants, dont les 22 de l'ancienne app (développé couché, développé incliné haltères, développé militaire, élévations latérales, tractions, rowing barre, tirage poitrine, curl biceps, triceps poulie, squat, presse à cuisses, fentes, leg extension, mollets debout, hip thrust, soulevé de terre roumain, leg curl, tapis de course, vélo, rameur, gainage, abdos). Ajouter « Course à pied » (`source_id = 'fr-course'`, `distance_duree`) qui n'existe pas dans la source.
- Règle `typeFor` : type explicite du JSON FR sinon `category === 'cardio'` → `distance_duree` ; `equipment === 'body only'` → `poids_du_corps` ; sinon `reps_poids`. Muscles traduits par une table fixe (17 valeurs de la source).

- [ ] **Step 1: Tests qui échouent** : `typeFor` sur une entrée cardio, body only, barbell ; `toRow` utilise le nom FR si présent, sinon le nom anglais, et `nom_en` toujours rempli ; l'apostrophe dans `"Farmer's Walk"` est échappée dans le SQL produit.
- [ ] **Step 2: Lancer** → FAIL. **Step 3: Implémenter**, générer `supabase/seed/exercices.sql` (`npx tsx scripts/build-exercises.ts`). **Step 4: Lancer** → PASS.
- [ ] **Step 5: Commit** `git commit -m "Base commune d'exercices traduite"`

### Task 6: Exercices (recherche, perso, fiche avec records)

**Files:**
- Create: `src/data/exercises.ts`, `src/screens/ChoixExercice.svelte`, `src/screens/FicheExercice.svelte`
- Test: `tests/screens/ChoixExercice.test.ts`

**Interfaces:**
- Consumes: `records`, `formatPace` (Task 4).
- Produces: `searchExercises(q: string, muscle?: string): Promise<Exercise[]>` (ilike sur `nom` et `nom_en`, 50 max), `createExercise(e: Omit<Exercise,'id'|'createur'|'image_url'>): Promise<Exercise>`, `getExercise(id)`, `exerciseHistory(id): Promise<(DoneSet & {date:string})[]>`. `ChoixExercice` émet `onpick(ex: Exercise)`, avec filtre par muscle et bouton « Créer mon exercice » (nom, description, muscle, type).
- [ ] **Step 1: Test qui échoue** : avec `searchExercises` mocké, taper « dév » affiche les résultats ; choisir un résultat appelle `onpick` avec l'exercice ; « Créer mon exercice » puis valider sans nom affiche « Donne un nom à l'exercice. ».
- [ ] **Step 2–4:** FAIL → implémenter (fiche : description, image, records selon le type, historique daté) → PASS.
- [ ] **Step 5: Commit** `git commit -m "Choix et fiche d'exercice"`

### Task 7: Séances modèles et programme de la semaine

**Files:**
- Create: `src/data/templates.ts`, `src/data/program.ts`, `src/screens/Seances.svelte`, `src/screens/EditionSeance.svelte`, `src/screens/Programme.svelte`
- Test: `tests/screens/EditionSeance.test.ts`

**Interfaces:**
- Produces: `listTemplates(): Promise<Template[]>`, `saveTemplate(t: Template): Promise<Template>` (remplace les lignes `modeles_exercices`), `duplicateTemplate(id)`, `deleteTemplate(id)`, `getProgram(): Promise<WeekProgram>`, `setProgramDay(jour: number, modeleId: string | null)`.
- Édition : nom ; exercices ordonnés (monter/descendre) ; par exercice : repos (défaut 90 s), nombre de séries (défaut 3), et par série les champs du type (`reps_poids` : reps + kg ; `poids_du_corps` : reps + lest ; `duree` : durée ; `distance_duree` : distance km + durée). « Même valeur pour toutes les séries » remplit les suivantes.
- [ ] **Step 1: Test qui échoue** : ajouter un exercice `reps_poids`, passer à 4 séries, saisir 10 reps / `62,5` kg sur S1 avec « même valeur partout » → `saveTemplate` reçoit 4 `SetTarget` `{reps:10,poids:62.5,duree_s:null,distance_m:null}` et `repos_s: 90` ; un exercice `distance_duree` n'affiche pas de champ kg.
- [ ] **Step 2–4:** FAIL → implémenter (Programme : 7 lignes Lun…Dim, menu séance ou « Repos ») → PASS.
- [ ] **Step 5: Commit** `git commit -m "Séances modèles et programme"`

### Task 8: Séance en cours protégée et hors ligne

**Files:**
- Create: `src/offline/active.ts`, `src/offline/queue.ts`, `src/offline/cache.ts`, `src/data/sessions.ts`
- Test: `tests/offline/active.test.ts`, `tests/offline/queue.test.ts`

**Interfaces:**
- Produces:
  - `startSession(t: Template): Promise<ActiveSession>` (`ActiveSession = DoneSession & { template: Template; exerciceCourant: string | null }`, `id = crypto.randomUUID()`), `getActive(): Promise<ActiveSession | null>`, `validateSet(s: DoneSet): Promise<void>` (écrit IndexedDB puis `enqueue`), `editSet`, `addSet(exId)`, `finishSession(): Promise<DoneSession>`, `discardSession()`.
  - `enqueue(op: { kind: 'upsertSession' | 'upsertSet' | 'setShared'; payload: unknown }): Promise<void>`, `flush(): Promise<{ sent: number; left: number }>` (ordre FIFO, s'arrête à la première erreur réseau, réessaie sur `online` et au démarrage), upserts idempotents (`seances_faites.id` client, `series_faites` unique `(seance_id, exercice_id, numero)`).
  - `cacheForOffline(): Promise<void>` (modèles, programme, exercices utilisés, dernière perf par exercice), `cached<T>(key): Promise<T | null>`, `lastPerf(exId): Promise<DoneSet[]>`.
  - `saveSession(s)`, `setShared(id, partagee)`, `listMySessions()`, `getSession(id)`.
- [ ] **Step 1: Tests qui échouent** (fake-indexeddb, Supabase mocké) :
  - valider 2 séries, recréer le module (simule app tuée) → `getActive()` rend les 2 séries et le même `exerciceCourant`.
  - `flush()` réseau KO → `{sent:0,left:3}` ; réseau OK → `{sent:3,left:0}` ; relancer `flush()` ne renvoie rien de plus ; le mock reçoit chaque série une seule fois même si une même série est validée puis corrigée (dernière valeur gagne).
  - `finishSession()` vide la séance active et met `fin`.
- [ ] **Step 2–4:** FAIL → implémenter → PASS. Configurer VitePWA pour que l'app s'ouvre hors ligne (precache) ; `cacheForOffline()` appelé à chaque démarrage connecté.
- [ ] **Step 5: Commit** `git commit -m "Séance en cours protégée et synchro hors ligne"`

### Task 9: Démarrer et faire une séance

**Files:**
- Create: `src/screens/Demarrer.svelte`, `src/screens/SeanceEnCours.svelte`, `src/screens/ExoEnCours.svelte`, `src/screens/FinSeance.svelte`, `src/components/RestTimer.svelte`, `src/components/NumberInput.svelte`
- Test: `tests/screens/ExoEnCours.test.ts`, `tests/components/RestTimer.test.ts`

**Interfaces:**
- Consumes: Task 8 (`startSession`, `validateSet`, `getActive`, `finishSession`, `lastPerf`, `setShared`), `todayTemplateId` (Task 4).
- Flux : Démarrer = liste des modèles, celui du jour en tête marqué « Aujourd'hui » ; si une séance est active, bouton « Reprendre ». SeanceEnCours = exercices avec état fait / en cours / à faire, et « Terminer ». ExoEnCours = objectif, « Dernière fois : … », une ligne par série pré-remplie, ✓ valide (une touche), « + série », « Passer ». FinSeance = durée, nombre d'exos, records battus (comparer `records` avant/après), « Partager sur mon fil ? » Oui / Non.
- `RestTimer` : props `seconds`, démarre à la validation d'une série et à la main ; compte à rebours basé sur l'heure de fin (`Date.now()`), pas sur un compteur, pour rester juste après mise en veille ; à zéro : `navigator.vibrate?.(400)` + bip court (Web Audio).
- [ ] **Step 1: Tests qui échouent** : ExoEnCours avec objectif 4×10 à 60 kg et dernière perf `10/10/9/8 à 60 kg` affiche ces deux lignes ; toucher ✓ sur S1 appelle `validateSet({numero:1,reps:10,poids:60,…})` sans autre saisie et démarre le minuteur à 1:30 ; RestTimer avec horloge simulée avancée de 95 s (même en sautant les ticks) affiche `0:00` et appelle `vibrate` une fois.
- [ ] **Step 2–4:** FAIL → implémenter → PASS.
- [ ] **Step 5: Commit** `git commit -m "Séance en direct, minuteur et partage"`

### Task 10: Course à pied seule

**Files:**
- Create: `src/screens/Course.svelte` ; Modify: `src/screens/Demarrer.svelte` (bouton « Enregistrer une course »)
- Test: `tests/screens/Course.test.ts`

**Interfaces:**
- Consumes: `saveSession`, `paceSecPerKm`, `formatPace`. Une course = `DoneSession` nommée « Course à pied », une seule série sur l'exercice `fr-course`.
- [ ] **Step 1: Test qui échoue** : saisir date, `5,2` km, `28` min `30` s → l'allure affichée est `5:29 /km` ; enregistrer appelle `saveSession` avec `distance_m: 5200, duree_s: 1710` puis propose le partage ; distance vide → « Indique la distance. ».
- [ ] **Step 2–4:** FAIL → implémenter → PASS. **Step 5: Commit** `git commit -m "Course à pied"`

### Task 11: Accueil, fil, abonnements, membres

**Files:**
- Create: `src/data/social.ts`, `src/screens/Accueil.svelte`, `src/screens/Membres.svelte`, `src/screens/SeanceFaite.svelte`, `src/components/FeedCard.svelte`
- Test: `tests/screens/Accueil.test.ts`

**Interfaces:**
- Produces: `feed(before?: string): Promise<FeedItem[]>` (`FeedItem = { session: DoneSession; auteur: Pick<Profile,'id'|'prenom'|'photo_url'>; nbExos: number; dureeS: number; recordsBattus: number }`, 20 par page, ses propres séances partagées + celles des suivis, tri `debut` décroissant), `follow(id)`, `unfollow(id)`, `listMembers(q?: string)`, `isFollowing(id)`.
- Accueil : « Bonjour {prénom} », tuile Kcal grisée « Bientôt », tuile Séance (`todayTemplateId` → nom + « À faire » / « Terminée » si une séance faite aujourd'hui vient de ce modèle, « Repos » sinon ; toucher démarre), puis le fil avec chargement de la page suivante en bas. Fil vide → « Suis des membres pour voir leurs séances » + lien Membres. FeedCard : bouton Suivre/Ne plus suivre sur les cartes des autres ; toucher → SeanceFaite (détail des séries).
- `recordsBattus` : calculé à la fin de séance (Task 9, via `records` avant/après) et stocké dans `seances_faites.records_battus`.
- [ ] **Step 1: Tests qui échouent** : programme dimanche = « Pecs », aucune séance faite → tuile « Pecs · À faire » ; avec une séance faite aujourd'hui de ce modèle → « Terminée » ; fil vide → message d'invitation à suivre.
- [ ] **Step 2–4:** FAIL → implémenter → PASS. **Step 5: Commit** `git commit -m "Accueil, fil et abonnements"`

### Task 12: Mon suivi

**Files:**
- Create: `src/data/body.ts`, `src/screens/Suivi.svelte`, `src/screens/Poids.svelte`, `src/screens/Mensurations.svelte`, `src/screens/Regles.svelte`, `src/components/LineChart.svelte`, `src/components/MonthCalendar.svelte`
- Test: `tests/screens/Suivi.test.ts`, `tests/components/MonthCalendar.test.ts`

**Interfaces:**
- Consumes: `monthGrid`, `daysInPeriods` (Task 4), `listMySessions` (Task 8).
- Produces: CRUD `listWeighings/addWeighing/updateWeighing/deleteWeighing`, idem `Measurement`, `Period`.
- Suivi : photo + prénom + ⚙ (→ Réglages), MonthCalendar (‹ › mois, pastille = séance faite, fond coloré = règles **seulement si `sexe === 'femme'`**, toucher un jour liste ce qui s'y est passé), tuiles Poids et Mensurations (mini-courbe, toucher → historique), liste des séances passées. Poids : départ, actuel, objectif, reste. LineChart : SVG maison, ligne d'objectif en pointillé facultative, gère 0 ou 1 point (« Pas encore assez de mesures »).
- [ ] **Step 1: Tests qui échouent** : profil `homme` → aucun accès Règles ni couleur règles ; profil `femme` avec une période 03→07/12 → 5 jours marqués en décembre 2026 ; séance faite le 12/12 → pastille le 12 ; poids départ 70, actuel 66,5, objectif 62 → « Reste 4,5 kg ».
- [ ] **Step 2–4:** FAIL → implémenter → PASS. **Step 5: Commit** `git commit -m "Mon suivi"`

### Task 13: Réglages et import de l'ancienne app

**Files:**
- Create: `src/domain/legacy.ts`, `src/screens/Reglages.svelte`, `src/screens/Import.svelte`
- Test: `tests/domain/legacy.test.ts`

**Interfaces:**
- Consumes: `saveProfile`, `applyTheme`, `signOut`, RPC `delete_my_account`, `saveTemplate`, `saveSession`, `addWeighing`, `addMeasurement`, `searchExercises`.
- Produces: `parseLegacySet(txt: string): { reps: number|null; poids: number|null; duree_s: number|null; note: string|null }`, `planLegacyImport(json: unknown, exByName: Map<string, Exercise>): LegacyPlan` (`{ templates: Template[]; sessions: DoneSession[]; weighings: Weighing[]; measurements: Measurement[]; poidsDepart: number|null; poidsObjectif: number|null; aCreer: string[]; illisibles: number }`). Format source : clé `suivi-v1` de l'ancienne app — `seances[].exercises[{id,name,series}]`, `seances[].sessions['AAAA-MM-JJ']['<exId>_<n>'] = '40 kg × 10'`, `poids.{start,goal,entries[{date,poids,taille,poitrine,epaules,fesses,cuisseG,cuisseD,brasG,brasD}]}`. Correspondance des 22 noms → `source_id` : table fixe dans `legacy.ts` ; nom inconnu → exercice perso à créer (`aCreer`). `diet` ignoré.
- Réglages : modifier prénom/photo/sexe/objectif de poids ; Thème Clair/Sombre/Rose (`applyTheme` + `saveProfile({theme})`, appliqué au démarrage depuis le profil) ; « Importer mon ancienne app » ; Se déconnecter ; Supprimer mon compte (double confirmation).
- [ ] **Step 1: Tests qui échouent**
```ts
expect(parseLegacySet('40 kg × 10')).toEqual({reps:10,poids:40,duree_s:null,note:null});
expect(parseLegacySet('40kg x10')).toEqual({reps:10,poids:40,duree_s:null,note:null});
expect(parseLegacySet('62,5 kg × 8')).toEqual({reps:8,poids:62.5,duree_s:null,note:null});
expect(parseLegacySet('PDC × 12')).toEqual({reps:12,poids:null,duree_s:null,note:null});
expect(parseLegacySet('20 min')).toEqual({reps:null,poids:null,duree_s:1200,note:null});
expect(parseLegacySet('bof')).toEqual({reps:null,poids:null,duree_s:null,note:'bof'});
// planLegacyImport sur un échantillon : 5 modèles, séances datées marquées non partagées,
// mensurations cuisseG → cuisse_g, entrée sans poids ne crée pas de pesée, illisibles compté.
```
- [ ] **Step 2–4:** FAIL → implémenter (écran Import : choisir le fichier, afficher le résumé du plan, « Importer », barre de progression, rapport final avec le nombre de séries illisibles) → PASS.
- [ ] **Step 5: Commit** `git commit -m "Réglages, thèmes et import de l'ancienne app"`

### Task 14: Finitions et vérification de bout en bout

**Files:** Modify: `README.md`, `docs/guide-supabase.md`

- [ ] **Step 1:** README : ce qu'est l'app, lien Pages, lien vers le guide, comment lancer en local (`npm i`, `.env.local`, `npm run dev`).
- [ ] **Step 2:** `npm test` → tout PASS ; `npm run build` → OK ; `supabase test db` → PASS (ou blocage Docker noté).
- [ ] **Step 3:** Parcours manuel en local contre le projet de test (`npm run dev`, viewport 390 px) : inscription avec code, profil femme, créer une séance de 2 exercices, programme du jour, faire la séance en coupant le réseau (DevTools offline) au milieu, recharger, finir, partager ; second compte qui suit le premier voit la séance au fil ; pesée, mensuration, période ; thème rose ; import d'un export de l'ancienne app.
- [ ] **Step 4: Commit** `git commit -m "README et vérifications"`
