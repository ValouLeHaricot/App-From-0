# Alimentation — conception (lot A : la base)

Validé avec l'utilisateur le 21/12/2026.

## Pourquoi
Deuxième étape de l'app : suivre ce qu'on mange face à un objectif de kcal calculé selon son profil et ses séances.

## Lots
- **A (ce document)** : objectif kcal + macros, page Alimentation (anneaux + journée par repas), bibliothèque d'aliments, aliments perso, tuile kcal sur l'accueil.
- **B** : scan de code-barres (Open Food Facts), qui crée un aliment dans la même bibliothèque.
- **C** : livre de recettes, publication de recettes avec photo dans le fil (comme une activité).

## Approches envisagées
1. Saisie libre par repas (nom + kcal) : rapide mais pas de bibliothèque. Écartée : l'utilisateur veut une base de données.
2. **Bibliothèque partagée (retenue)** : une table `aliments` (valeurs pour 100 g) alimentée par une petite base Ciqual, les aliments perso et, au lot B, les produits scannés. Un repas = des lignes (aliment, grammes).
3. Interroger Open Food Facts en direct pour tout : dépend du réseau et de la qualité variable des fiches ; gardé pour le scan seulement.

## Calcul de l'objectif
- Mifflin-St Jeor : 10 × poids + 6,25 × taille − 5 × âge + 5 (homme) / − 161 (femme ; « autre » = moyenne −78).
- Poids = dernière pesée, sinon poids de départ, sinon 70 kg.
- Activité selon le nombre de séances programmées dans la semaine type : 0 → 1,2 ; 1-2 → 1,375 ; 3-4 → 1,55 ; 5+ → 1,725.
- Objectif : perdre −15 %, maintenir 0, prendre +10 % ; arrondi à 10 kcal.
- Macros : protéines 2 g/kg, lipides 1 g/kg, glucides = le reste (≥ 0).
- Toutes les valeurs (kcal, P, G, L) sont modifiables à la main ; « Recalculer » revient au calcul.
- Âge (date de naissance) et taille ajoutés au profil.

## Écrans
- **Mon suivi** : carte « Alimentation » (objectif + kcal du jour) → écran Objectif.
- **Accueil** : la tuile Kcal affiche consommé / objectif du jour.
- **Alimentation** : jour (← →), grand anneau kcal (reste), trois anneaux P/G/L, puis Petit-déjeuner, Déjeuner, Collation, Dîner avec leurs aliments et un ＋ chacun.
- **Ajout** : recherche dans la bibliothèque, choix des grammes (valeurs recalculées en direct), « Créer un aliment » (nom, marque, kcal/P/G/L pour 100 g).
- Toucher une ligne : changer les grammes ou supprimer.

## Données (migration 0018)
- `profils` : `date_naissance`, `taille_cm`, `objectif_nutrition` (perdre/maintenir/prendre), `kcal_obj`, `proteines_obj`, `glucides_obj`, `lipides_obj` (null = calcul auto).
- `aliments` : nom, marque, code (unique : code-barres ou « ciqual-XXXX »), source (ciqual/perso/off), kcal, protéines, glucides, lipides pour 100 g, createur. Lecture par tous les membres, ajout de ses propres aliments, modification/suppression de ses aliments perso.
- `repas` : user_id, jour, moment (petit_dejeuner/dejeuner/collation/diner), aliment_id, nom, grammes, et les valeurs calculées (copie, pour que l'historique ne bouge pas). Visible par soi seul.

## Laissé au constructeur
La sélection exacte des aliments Ciqual (groupes utiles au quotidien, valeurs complètes), le style des anneaux.
