# App fitness, nutrition et suivi perso : étape 1 (séances + Mon suivi)

Date : 20/12/2026 · Statut : en attente de validation

## 1. Intention

Une app de suivi sport, nutrition et suivi perso, pensée comme un réseau social façon Strava :
chacun enregistre ses séances (et plus tard ses repas et recettes) et peut les partager sur un fil.
À terme, un volet pro permet à des coachs de s'inscrire, et aux pratiquants de choisir un coach,
de recevoir des séances et de lui renvoyer leurs suivis sport et nutrition.

Elle s'inspire de l'app existante « App-Sport-and-Nutri » (une page web installable sur iPhone,
données dans le téléphone, 5 séances fixes, tableau exercice × séries, calories, poids et
mensurations). La nouvelle app repart de zéro dans le dépôt `App-From-0`, avec des comptes et une
vraie base de données, pour pouvoir partager et, plus tard, coacher.

**Phase de test** : l'app tourne depuis GitHub (GitHub Pages) avec une base de données gratuite.
**Plus tard, peut-être** : une app iPhone native (Xcode, App Store) et une base plus grosse.
La conception doit rendre ce passage possible sans migrer les données.

## 2. Découpage en étapes (décidé)

1. **Étape 1 (ce document)** : comptes, gestion des séances, démarrer une séance, Mon suivi,
   accueil avec un fil minimal, réglages et thèmes.
2. Étape 2 : nutrition (base d'aliments avec macros, repas, Kcal sur l'accueil, recettes partagées).
3. Étape 3 : partie pro (comptes coach, affiliation, envoi de séances, retour des suivis, onglet clients).

Chaque étape doit être utilisable seule avant la suivante.

## 3. Objectifs, non-objectifs, anti-objectifs

**Objectifs de l'étape 1**
- Créer un compte, se connecter, retrouver ses données sur n'importe quel appareil.
- Créer ses séances à partir d'une base commune d'exercices, définir son programme de la semaine.
- Faire une séance en direct depuis le téléphone à la salle : voir la dernière perf, saisir ses
  séries, lancer le repos.
- Voir ses records par exercice.
- Suivre poids, mensurations et (profil femme) règles, avec un calendrier du mois.
- Partager une séance terminée sur son fil, et voir le fil des autres sur l'accueil.

**Non-objectifs de l'étape 1** : nutrition, recettes, coaching, commentaires et likes,
messagerie, notifications push, app native.

**Anti-objectifs (ce qui serait un échec même si ça marche)**
- Saisir une série à la salle demande plus de deux ou trois touches.
- Perdre une séance en cours parce que le réseau coupe ou que l'écran se verrouille.
- Une structure de base qu'il faudra casser pour ajouter la nutrition ou les coachs.
- Les données d'un utilisateur visibles par d'autres sans qu'il l'ait partagé.

## 4. Contraintes

- Gratuit pendant la phase de test : GitHub Pages + offre gratuite Supabase (500 Mo, projet mis en
  pause après 7 jours sans activité, relancé en un clic).
- Utilisé surtout sur iPhone, ajouté à l'écran d'accueil depuis Safari.
- Sur iPhone, une app web ne peut pas faire sonner la fin du repos écran verrouillé :
  le minuteur fonctionne tant que l'app est ouverte à l'écran.
- Interface en français.
- L'utilisateur n'a jamais configuré de base de données : la mise en place de Supabase doit être
  guidée pas à pas (voir § 9).

## 5. Approches considérées

| | Approche | Pour | Contre |
|---|---|---|---|
| **A (choisie)** | App web installable sur GitHub Pages + Supabase (Postgres, comptes, stockage) | Données très reliées (séances, séries, records, abonnés, coach → clients) bien servies par une base relationnelle. Une future app iPhone se branche sur la même base. Proche de l'app actuelle. | Pause après 7 jours d'inactivité en gratuit. |
| B | App web + Firebase | Pas de pause, bon hors ligne. | Base documents peu adaptée aux records, stats et fil ; se complique au coaching. |
| C | Flutter (web + iOS d'un seul code) | Passage Xcode = compilation. | Plus lourd dans le navigateur, rupture avec l'existant. |

L'utilisateur a choisi **A**.

## 6. Ce que voit l'utilisateur

### 6.1 Création de compte et profil
Inscription par mail et mot de passe. Profil : prénom (nom affiché), mail, sexe (femme / homme /
autre), photo de profil (facultative), et la question « Es-tu coach ? ».
- Sexe = femme : le suivi des règles apparaît dans Mon suivi.
- La réponse coach est enregistrée dès maintenant mais n'a pas d'effet avant l'étape 3.

### 6.2 Navigation
Menu fixe en bas, 5 onglets : **Accueil · Gestion des séances · Démarrer (bouton central) ·
Alimentation · Mon suivi**. À l'étape 1, l'onglet Alimentation affiche « Bientôt ».
(Étape 3 : un onglet « Mes clients » s'ajoute pour les coachs.)

### 6.3 Accueil
```
Bonjour Jade                      
┌──────────────┬───────────────┐
│ ◔ Kcal       │ ✓ Séance du   │
│ (étape 2)    │ jour : Pecs   │
│              │ À faire       │
└──────────────┴───────────────┘
Fil d'activité
┌──────────────────────────────┐
│ Léa · Dos-Bras · il y a 2 h  │
│ 6 exos · 52 min · 3 records  │
└──────────────────────────────┘
```
- En haut, un bref suivi. Tuile **Séance** : séance prévue aujourd'hui par le programme,
  marquée « À faire » ou « Terminée » ; « Repos » si rien n'est prévu. Toucher la tuile démarre
  cette séance. La tuile **Kcal** est un emplacement vide à l'étape 1.
- En dessous, le **fil** : séances partagées, les siennes et celles des autres, de la plus récente
  à la plus ancienne. Chaque carte : prénom, photo, nom de la séance, date, nombre d'exercices,
  durée, records battus ; toucher la carte montre le détail (exercices et séries).
- **Abonnements** (le but est de se connecter aux gens pour voir ce qu'ils postent) : on peut
  suivre d'autres membres depuis une liste des membres avec recherche par prénom, et depuis leur
  carte dans le fil. Le fil montre ses propres partages et ceux des personnes suivies. Appel du
  concepteur : suivre est direct, sans demande à accepter, ce qui suffit entre testeurs invités.
- **Inscription sur invitation** (décidé) : un code d'invitation est demandé à l'inscription.
  Le propriétaire de l'app le choisit et peut le changer dans la base.

### 6.4 Gestion des séances
- Liste de ses séances (ex. « Séance 1 : Pecs-Épaules »). Créer, modifier, dupliquer, supprimer.
- Une séance = un nom + une liste ordonnée d'exercices. Pour chaque exercice : nombre de séries,
  temps de repos (par exercice), et pour chaque série l'objectif selon le **type de l'exercice**
  (décidé : tous les types dès l'étape 1) :
  - **reps × poids** (développé couché) ;
  - **poids du corps** : reps, avec lest facultatif (tractions) ;
  - **durée** (gainage) ;
  - **distance + durée** (course à pied, vélo, rameur, tapis), allure calculée.
- **Course à pied** : on peut aussi enregistrer une sortie seule, hors séance (distance, durée,
  date, allure calculée), partageable sur le fil. Saisie à la main : pas de suivi GPS à l'étape 1
  (appel du concepteur : une app web ne peut pas suivre le GPS écran verrouillé).
- Choisir un exercice : recherche dans la **base commune** (nom, description, muscles, matériel,
  image) filtrable par muscle ; bouton « Créer mon exercice » (nom, description, muscle) visible
  uniquement par son créateur.
- **Programme de la semaine** : pour chaque jour du lundi au dimanche, une séance ou « Repos ».
- **Records** : pour chaque exercice, la meilleure perf selon son type, avec la date. Reps × poids :
  poids le plus lourd (avec ses reps) et meilleur 1RM estimé (Epley). Poids du corps : plus de reps
  en une série. Durée : plus longue. Distance + durée : plus longue distance et meilleure allure. Visibles depuis la fiche de
  l'exercice, avec l'historique des perfs.

### 6.5 Démarrer une séance
```
Choisir la séance  →  Liste des exos  →  Écran de l'exo
(celle du jour en      de la séance,      Développé couché
 premier, mais libre)  état fait/à faire  Objectif : 4 × 10 à 60 kg
                                          Dernière fois : 10/10/9/8 à 60 kg
                                          S1 [10][60] ✓   ⏱ Repos 1:30
                                          S2 [  ][  ] ✓
                       ← retour à la liste, exo suivant…
Terminer → résumé (durée, volume, records battus) → « Partager sur mon fil ? »
```
- On n'est pas obligé de faire la séance du jour.
- Sur l'écran d'un exercice : l'objectif, la perf de la dernière fois, et une ligne par série,
  pré-remplie avec l'objectif. Valider une série = une touche ; on corrige reps/poids si besoin.
- Valider une série lance automatiquement le minuteur de repos (on peut aussi le lancer ou
  l'arrêter à la main). Vibration et son à la fin si l'app est à l'écran.
- On peut ajouter une série ou sauter un exercice.
- **Séance en cours protégée** : chaque série validée est gardée dans le téléphone tout de suite,
  et envoyée à la base dès que le réseau le permet. Fermer l'app et la rouvrir reprend la séance.
- **Sans réseau à la salle** (appel du concepteur) : l'app s'ouvre hors ligne et permet de faire
  une séance de bout en bout. Elle garde en local ses séances, son programme, la dernière perf de
  chaque exercice et les exercices utilisés. Le reste (fil, Mon suivi, recherche dans toute la base
  d'exercices) demande le réseau.
- À la fin : résumé, puis partager ou non. Une séance non partagée reste privée.

### 6.6 Mon suivi
```
(photo) Jade                    ⚙
┌──────────────────────────────┐
│  Janvier 2027   ‹ ›          │
│  calendrier du mois          │
│  • séance faite  ▪ règles    │
└──────────────────────────────┘
┌─────────────┐┌───────────────┐
│ Poids       ││ Mensurations  │
│ (courbe)    ││ (courbe)      │
└─────────────┘└───────────────┘
Séances passées
┌──────────────────────────────┐
│ Pecs-Épaules       12/12/26  │
│ 6 exos · 55 min              │
└──────────────────────────────┘
```
- **Calendrier** du mois : une pastille les jours avec une séance faite ; les jours de règles
  colorés (profil femme seulement). Toucher un jour montre ce qui s'y est passé.
- **Règles** (profil femme) : saisir une période (date de début, date de fin). Pas de prédiction à
  l'étape 1.
- **Poids** : ajouter une pesée (date, kg). Courbe + départ, actuel, objectif, reste.
- **Mensurations** : ajouter une mesure (date + taille, poitrine, épaules, fesses, cuisse G,
  cuisse D, bras G, bras D, en cm, tous facultatifs ; mêmes zones que l'ancienne app). Courbe par zone.
- Toucher une tuile ouvre l'historique complet avec ajout, modification, suppression.
- **Séances passées** : liste, toucher ouvre le détail.
- Poids, mensurations et règles sont **toujours privés**.

### 6.7 Réglages (engrenage)
- Modifier le profil (prénom, photo, sexe, objectif de poids).
- **Thème** : Clair (par défaut), Sombre, Rose. Le choix est gardé sur le compte.
- Unités : kg (lbs plus tard si besoin).
- Se déconnecter, supprimer son compte.

## 7. Données (vue d'ensemble)

Base Postgres dans Supabase, avec des règles d'accès par ligne (chacun ne lit et n'écrit que ses
données ; les séances marquées partagées sont lisibles par tous les connectés).

- `profils` : prénom, photo, sexe, est_coach, thème, objectif de poids.
- `exercices` : base commune (créateur vide) + exercices perso (créateur = l'utilisateur).
- `seances_modeles` + `seances_modeles_exercices` (ordre, repos par exercice ; reps et poids par série).
- `programme_semaine` : jour → séance.
- `exercices.type` : reps_poids, poids_du_corps, duree, distance_duree.
- `seances_faites` (début, fin, partagée oui/non ; une sortie course seule est une séance faite à
  un seul exercice) + `series_faites` (exercice, n°, reps, poids, durée, distance ; champs vides
  selon le type).
- `abonnements` (qui suit qui), `invitations` (code valide).
- Records calculés à partir de `series_faites` (pas stockés en double).
- `pesees`, `mensurations`, `regles`.
- Photos de profil dans le stockage Supabase.

Les étapes 2 et 3 ajouteront des tables (aliments, repas, recettes, liens coach-client) sans
toucher à celles-ci.

**Base commune d'exercices** : pré-remplie depuis le projet libre `free-exercise-db`
(~900 exercices avec instructions, muscles, matériel, images). Noms et descriptions traduits en
français pour les exercices courants (au moins une centaine), le reste en anglais au départ.

## 7 bis. Reprise de l'historique de l'ancienne app (décidé)

L'historique de « App-Sport-and-Nutri » est importé dans la base. L'utilisateur exporte un fichier
avec le bouton « Sauvegarder » de l'ancienne app (JSON, clé `suivi-v1`), puis l'importe depuis les
Réglages de la nouvelle app (« Importer mon ancienne app »).
- Pesées et mensurations : reprises telles quelles (poids de départ et objectif compris).
- Séances : les 5 séances deviennent des séances modèles ; chaque exercice est relié à l'exercice
  correspondant de la base commune (table de correspondance fournie pour les ~22 noms de l'ancienne
  app, exercice perso créé sinon). Les séries passées, stockées en texte libre (« 40 kg × 10 »),
  sont lues au mieux ; une série illisible est gardée en note et signalée à la fin de l'import.
- Calories (diet) : appel du concepteur, gardées pour l'étape 2 (nutrition), où le même fichier
  pourra être importé à nouveau pour cette partie.
- L'import est privé : les séances importées ne sont pas partagées sur le fil.

## 8. Technique (décidé et appels du concepteur)

- Décidé : page web installable (manifest, icône, « Sur l'écran d'accueil ») hébergée sur
  GitHub Pages ; Supabase pour comptes, base et photos.
- Appel du concepteur : l'app grossit trop pour un seul fichier JS comme l'app actuelle. Un outil
  de construction léger (Vite) avec un framework léger, publié automatiquement sur GitHub Pages à
  chaque modification via GitHub Actions. Le choix précis du framework est laissé au plan.
- La clé publique Supabase est dans le code (normal) ; la sécurité repose sur les règles d'accès
  par ligne, qui doivent être testées.

## 9. Accompagnement pour la base de données

L'utilisateur veut être guidé. Le plan comprend un guide pas à pas en français, écrit pour quelqu'un
qui n'a jamais utilisé Supabase :
1. Créer le compte et le projet Supabase (région Europe).
2. Coller le script de création des tables et des règles d'accès (fourni, prêt à coller).
3. Importer la base commune d'exercices (script fourni).
4. Activer l'inscription par mail, régler l'adresse du site (GitHub Pages), choisir le code
   d'invitation.
5. Récupérer l'adresse du projet et la clé publique, et les mettre dans l'app.
6. Vérifier que tout marche (créer un compte de test).
Plus : que faire quand le projet est en pause.

## 10. Laissé au constructeur

Choix du framework front, découpage du code, style visuel détaillé des trois thèmes (le rose
reprend l'esprit de l'app actuelle), icônes, formules d'affichage des graphiques, liste exacte des
exercices traduits, outils de test.
