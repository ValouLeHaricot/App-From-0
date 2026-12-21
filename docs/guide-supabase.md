# Mettre en place la base de données (Supabase), pas à pas

Ce guide est écrit pour quelqu'un qui n'a jamais utilisé Supabase. Compte environ 20 minutes.
Supabase est le service gratuit qui garde les comptes, les séances, le suivi et les photos.

## 1. Créer le compte et le projet

1. Va sur **supabase.com** et clique sur **Start your project**. Connecte-toi avec ton compte GitHub
   (le plus simple).
2. Clique sur **New project**.
   - **Name** : `mon-suivi` (ou ce que tu veux).
   - **Database Password** : clique sur **Generate a password** et **garde-le** dans ton gestionnaire de
     mots de passe. L'app n'en a pas besoin, mais toi oui si tu veux un jour te connecter à la base.
   - **Region** : choisis une région en Europe (**Paris** si elle est proposée, sinon **Frankfurt**).
   - Offre : **Free**.
3. Clique sur **Create new project** et attends 1 à 2 minutes que le projet soit prêt.

## 2. Créer les tables et les règles d'accès

1. Dans le menu de gauche, ouvre **SQL Editor**, puis **New query**.
2. Ouvre le fichier [`supabase/migrations/0001_schema.sql`](../supabase/migrations/0001_schema.sql) du dépôt,
   copie **tout** son contenu, colle-le dans l'éditeur et clique sur **Run**. Tu dois voir
   « Success. No rows returned ».
3. Recommence avec [`supabase/migrations/0002_rls.sql`](../supabase/migrations/0002_rls.sql), puis
   [`supabase/migrations/0003_corrections.sql`](../supabase/migrations/0003_corrections.sql), puis
   [`supabase/migrations/0004_droits.sql`](../supabase/migrations/0004_droits.sql), puis
   [`supabase/migrations/0005_favoris_emoji.sql`](../supabase/migrations/0005_favoris_emoji.sql), puis
   [`supabase/migrations/0006_themes.sql`](../supabase/migrations/0006_themes.sql), puis
   [`supabase/migrations/0007_volcan_defaut.sql`](../supabase/migrations/0007_volcan_defaut.sql), puis
   [`supabase/migrations/0008_medias.sql`](../supabase/migrations/0008_medias.sql), puis
   [`supabase/migrations/0009_fil_social.sql`](../supabase/migrations/0009_fil_social.sql), puis
   [`supabase/migrations/0010_programme_dates.sql`](../supabase/migrations/0010_programme_dates.sql), puis
   [`supabase/migrations/0011_themes_degrades.sql`](../supabase/migrations/0011_themes_degrades.sql), puis
   [`supabase/migrations/0012_supersets_exercices.sql`](../supabase/migrations/0012_supersets_exercices.sql),
   [`supabase/migrations/0013_regles_jours.sql`](../supabase/migrations/0013_regles_jours.sql),
   [`supabase/migrations/0014_sports.sql`](../supabase/migrations/0014_sports.sql),
   [`supabase/migrations/0015_activites_hors_exercices.sql`](../supabase/migrations/0015_activites_hors_exercices.sql),
   [`supabase/migrations/0016_planning_activites.sql`](../supabase/migrations/0016_planning_activites.sql),
   [`supabase/migrations/0017_hyrox.sql`](../supabase/migrations/0017_hyrox.sql),
   [`supabase/migrations/0018_alimentation.sql`](../supabase/migrations/0018_alimentation.sql),
   [`supabase/migrations/0019_aliments_ciqual.sql`](../supabase/migrations/0019_aliments_ciqual.sql),
   [`supabase/migrations/0020_recettes.sql`](../supabase/migrations/0020_recettes.sql),
   [`supabase/migrations/0021_mes_aliments.sql`](../supabase/migrations/0021_mes_aliments.sql),
   [`supabase/migrations/0022_aliments_tri.sql`](../supabase/migrations/0022_aliments_tri.sql),
   [`supabase/migrations/0023_aliments_categories.sql`](../supabase/migrations/0023_aliments_categories.sql). **L'ordre compte.**
   Si Supabase propose « Run and enable RLS », choisis-le.

Ces fichiers contiennent les **règles d'accès** : chacun ne voit que ses propres données, sauf les
séances qu'il partage, visibles par les personnes qui le suivent. Poids, mensurations et règles restent
toujours privés, et les autres membres ne voient de ton profil que ton prénom et ta photo.

## 3. Importer la base commune d'exercices

1. Toujours dans **SQL Editor** → **New query**.
2. Copie le contenu de [`supabase/seed/exercices.sql`](../supabase/seed/exercices.sql) et clique sur **Run**.
   Le fichier est long (environ 900 exercices), c'est normal.
3. Vérifie : dans **Table Editor**, la table `exercices` doit contenir environ 900 lignes.

Les exercices viennent du projet libre *free-exercise-db* (domaine public). Les plus courants sont
traduits en français, les autres gardent leur nom anglais pour l'instant. Tu peux relancer ce fichier
plus tard sans créer de doublons.

## 4. Choisir le code d'invitation

Seules les personnes qui connaissent ce code peuvent créer un compte.

1. **SQL Editor** → **New query**, tape (en remplaçant `MONCODE` par ton code) :

   ```sql
   insert into invitations (code, actif) values ('MONCODE', true);
   ```

2. Clique sur **Run**. Pour changer de code plus tard : ajoute le nouveau, puis désactive l'ancien avec
   `update invitations set actif = false where code = 'ANCIENCODE';`.

## 5. Régler la connexion

1. Menu de gauche → **Authentication** → **URL Configuration**.
   - **Site URL** : `https://valouleharicot.github.io/App-From-0/`
2. **Authentication** → **Sign In / Providers** → **Email** :
   - Laisse **Enable Email provider** activé.
   - **Confirm email** : je te conseille de le **désactiver** pendant les tests. Sinon chaque testeur
     doit cliquer sur un lien reçu par mail avant de se connecter, et l'offre gratuite limite le nombre
     de mails envoyés par heure. Tu pourras le réactiver avant une vraie publication.

## 6. Brancher l'app sur ta base

1. Menu de gauche → **Project Settings** → **API** (ou **Data API**).
2. Note deux valeurs :
   - **Project URL** (ressemble à `https://abcdefgh.supabase.co`) ;
   - la clé **anon public** (longue suite de caractères commençant par `eyJ`).
   La clé `anon` peut être publique : ce sont les règles d'accès de l'étape 2 qui protègent les données.
   **Ne copie jamais la clé `service_role`** dans l'app ni sur GitHub.
3. Sur GitHub, ouvre le dépôt **App-From-0** → **Settings** → **Secrets and variables** → **Actions** →
   **New repository secret**, et crée deux secrets :
   - `VITE_SUPABASE_URL` = la Project URL ;
   - `VITE_SUPABASE_ANON_KEY` = la clé anon public.
4. Toujours dans **Settings** → **Pages** : **Source** = **GitHub Actions**.
5. Onglet **Actions** du dépôt → **Publier sur GitHub Pages** → **Run workflow**. Au bout de 2 minutes,
   l'app est en ligne sur `https://valouleharicot.github.io/App-From-0/`.

## 7. Vérifier que tout marche

1. Ouvre l'adresse de l'app sur ton iPhone dans Safari.
2. Crée un compte avec ton code d'invitation.
3. Dans Supabase → **Table Editor** → `profils`, ta ligne doit apparaître.
4. Sur iPhone : bouton **Partager** → **Sur l'écran d'accueil** pour l'installer comme une app.

## Si la base est « en pause »

En offre gratuite, Supabase met le projet en pause après **7 jours sans aucune activité**. L'app affiche
alors « Pas de connexion au serveur ». Pour la relancer : connecte-toi sur supabase.com, ouvre le projet
et clique sur **Restore project**. Tes données ne sont pas perdues.

## Pour les développeurs

- Tester les règles d'accès en local : `npm run test:db` (Postgres local + pgTAP, sans Docker), ou
  `npx supabase start` puis `npx supabase test db` si Docker est disponible.
- Lancer l'app en local : copier `.env.example` en `.env.local`, le remplir, puis `npm run dev`.
