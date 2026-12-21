# Fit From 0 — sport, suivi perso (et bientôt nutrition)

App web installable sur iPhone, pensée comme un petit réseau social façon Strava : on enregistre ses
séances de muscu et ses courses, on suit son poids, ses mensurations et ses règles, et on partage ses
séances avec les personnes qui nous suivent.

**Étape 1 (cette version)** : comptes sur invitation, base commune de ~900 exercices, séances et
programme de la semaine, séance en direct avec minuteur de repos (marche sans réseau), course à pied,
fil d'activité et abonnements, Mon suivi avec calendrier, thèmes Volcan (défaut) / Lilas / Bonbon / Safran / Agrumes (l'icône suit le thème), import de
l'ancienne app « App-Sport-and-Nutri ».
À venir : nutrition (étape 2), espace coach (étape 3).

- App en ligne : https://valouleharicot.github.io/App-From-0/
- Mettre en place la base de données : [docs/guide-supabase.md](docs/guide-supabase.md)
- Conception : [docs/superpowers/specs/](docs/superpowers/specs/)

## Sur iPhone

Ouvre le lien dans Safari → **Partager** → **Sur l'écran d'accueil**.

## Développer

```bash
npm install
cp .env.example .env.local   # puis remplir avec l'URL et la clé anon de Supabase
npm run dev                  # http://localhost:5173/App-From-0/
npm test                     # tests de l'app (Vitest)
npm run test:db              # tests des règles d'accès (Postgres local + pgTAP)
npx tsx scripts/build-exercises.ts   # régénère supabase/seed/exercices.sql
```

Technique : Svelte 5 + TypeScript + Vite, PWA (vite-plugin-pwa), Supabase (Postgres, Auth, Storage),
publication automatique sur GitHub Pages à chaque push sur `main`.
