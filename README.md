# Aramis — WMS Préparation de commandes

[![Licence CC BY-NC 4.0](https://img.shields.io/badge/Licence-CC%20BY--NC%204.0-lightgrey.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-15-black)](https://nextjs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-blue)](https://www.postgresql.org/)
[![Déployé sur Vercel](https://img.shields.io/badge/Vercel-saearamis.vercel.app-black)](https://saearamis.vercel.app)

Application de gestion de la préparation de commandes (WMS) développée dans le cadre du SAÉ S5.A.01 — BUT3 Informatique, IUT de Valence.
Commanditaire : **Samy FAHAM**, chef d'équipe logistique chez ITM LAI (Mousquetaires).

> **Application accessible en ligne :** [https://saearamis.vercel.app](https://saearamis.vercel.app)

---

## Sommaire

1. [Présentation](#présentation)
2. [Parcours Préparateur](#parcours-préparateur)
3. [Fonctionnalités Superviseur](#fonctionnalités-superviseur)
4. [Base de données](#base-de-données)
5. [Installation et environnement de développement](#installation-et-environnement-de-développement)
6. [Licence et droits d'auteurs](#licence-et-droits-dauteurs)

---

## Présentation

Aramis guide les préparateurs de commandes dans un entrepôt frigorifique à **-18°C**, pas à pas dans leur circuit de prélèvement. L'interface est conçue pour une utilisation sur **tablette tactile avec gants épais** — boutons larges, couleurs vives à fort contraste, commandes vocales mains-libres.

### Deux profils utilisateur

| Rôle | Connexion | Interface cible |
|------|-----------|-----------------|
| **Préparateur** | Code à 3 chiffres uniquement | Tablette (Zebra embarqué) |
| **Superviseur** | Code + mot de passe | Desktop, tableau de bord |

---

## Parcours Préparateur

### 1. Connexion

Rendez-vous sur [saearamis.vercel.app](https://saearamis.vercel.app) et saisissez votre **code préparateur** (3 chiffres) sur l'écran tactile. Aucun mot de passe n'est requis.

### 2. Interface de traitement — adresse de prélèvement

Dès la connexion, votre support actif s'affiche. L'écran indique en grand l'adresse du colis à prélever au format **Zone – Allée – Emplacement – Niveau**, ainsi que le produit et la quantité attendue. Le colis précédent et le colis suivant sont visibles en taille réduite pour anticiper le déplacement.

![Interface préparateur — adresse picking](docs/screenshots%20app/story%20preparateur/Screenshot%20From%202026-03-08%2017-09-17.png)

Un compteur indique la progression : `Colis n°X / Total`.

#### Boutons d'action

| Bouton | Couleur | Action |
| --- | --- | --- |
| **Retour** | Rouge vif | Revenir au colis précédent |
| **Manquant** | Cyan | Déclarer un ou plusieurs colis absents |
| **Valider** | Vert pomme | Confirmer le prélèvement et passer au suivant |

### 3. Déclarer un manquant

Un appui sur **Manquant** ouvre un pavé numérique tactile pour saisir la quantité manquante. La ligne est enregistrée avec la date et l'heure.

![Saisie manquant](docs/screenshots%20app/story%20preparateur/Screenshot%20From%202026-03-08%2017-10-55.png)

### 4. Visualisation 3D du support

À tout moment, un bouton permet de basculer vers la vue 3D interactive du support en cours de construction. Les colis déjà validés apparaissent en beige, les manquants en rouge semi-transparent, le colis actuellement en cours en orange éclatant.

L'algorithme de bin-packing trie les colis par volume décroissant et les empile couche par couche en respectant les dimensions exactes du contenant (Palette 80×120 cm, Combi 71,5×76 cm).

![Vue 3D palette](docs/screenshots%20app/story%20preparateur/Screenshot%20From%202026-03-08%2017-10-14.png)

### 5. Fin de support

Une fois tous les colis traités, un récapitulatif s'affiche avec la vue 3D finale de la palette, le décompte des colis validés et le nombre de manquants. Un bouton **Nouveau support** permet de passer immédiatement au support suivant.

![Support terminé](docs/screenshots%20app/story%20preparateur/Screenshot%20From%202026-03-13%2020-27-46.png)

### 6. Commandes vocales — mains libres

L'application annonce automatiquement chaque adresse à voix haute (synthèse vocale TTS) au changement de colis :
> *« Zone H, allée 2, emplacement 42, niveau 01, quantité 3 »*

La reconnaissance vocale (STT) écoute en continu et accepte les commandes suivantes :

| Mots reconnus | Action déclenchée |
| --- | --- |
| `valider`, `validé`, `ok`, `oui`, `suivant` | Valider le prélèvement |
| `manquant`, `absent`, `manque` | Déclarer un manquant |
| `retour`, `précédent`, `annuler` | Revenir au colis précédent |
| Tout chiffre (`un`, `deux`… ou `1`, `2`…) | Saisir la quantité manquante |

Un **indicateur micro vert pulsant** confirme que l'écoute est active. Si la reconnaissance vocale n'est pas disponible (navigateur non compatible), les boutons tactiles fonctionnent normalement sans erreur.

> La Web Speech API est compatible **Chrome / Chromium**. À vérifier sur le navigateur embarqué du terminal Zebra.

### 7. Panneau de droite — mes supports

En parallèle de l'interface de picking, un panneau affiche :

- Le nombre de supports réalisés **par le préparateur** aujourd'hui
- Le nombre total de supports réalisés **par l'équipe** aujourd'hui
- La liste des supports assignés (en attente et en cours) avec leur statut

---

## Fonctionnalités Superviseur

Connectez-vous avec votre **code** + **mot de passe** sur [saearamis.vercel.app](https://saearamis.vercel.app) pour accéder au tableau de bord.

### Tableau de bord principal

Vue d'ensemble rapide avec 4 compteurs et raccourcis vers chaque module.

### Suivi & Statistiques

![Tableau de bord suivi](docs/screenshots%20app/story%20superviseur/Screenshot%20From%202026-03-08%2017-26-59.png)

Vue temps réel de l'activité du jour, rafraîchie automatiquement toutes les **30 secondes** :

- **4 compteurs** : Supports faits / Colis prélevés / Supports restants / Manquants
- **Tableau par préparateur** : supports faits, colis faits, supports restants, avec ligne **Total**
- **Section colis manquants** en bas de page (en rouge) si des manquants ont été déclarés

### Gestion des Utilisateurs

![Gestion utilisateurs](docs/screenshots%20app/story%20superviseur/Screenshot%20From%202026-03-08%2017-27-11.png)

CRUD complet sur les comptes :

- **Créer** un préparateur ou superviseur — le code à 3 chiffres est généré automatiquement, le mot de passe est haché (bcrypt)
- **Modifier** nom, prénom et statut actif/inactif
- **Supprimer** un utilisateur avec fenêtre de confirmation

![Création utilisateur](docs/screenshots%20app/story%20superviseur/Screenshot%20From%202026-03-08%2017-28-17.png)

### Gestion des Supports

Liste de tous les supports avec filtres par statut (`Tous`, `En attente`, `En cours`, `Terminé`).

- **Assigner** un support en attente à un préparateur via une modale de sélection — le support passe automatiquement en statut `EN_COURS`
- **Importer des supports** depuis un fichier CSV exporté du WMS : une modale affiche un aperçu complet des lignes (N° support, code produit, désignation, quantité, adresse) avant confirmation

### Gestion des Commandes

Liste complète des commandes avec client, quai d'expédition, préparateur assigné, statut et date. Les commandes non encore attribuées affichent un bouton **Assigner** pour les lier à un préparateur.

### Catalogue Produits

![Catalogue produits](docs/screenshots%20app/story%20superviseur/Screenshot%20From%202026-03-08%2017-27-26.png)

- Recherche en temps réel par code produit ou désignation
- CRUD complet : code, désignation, dimensions H×L×l (cm), stock disponible
- Adresse picking affichée au format `Zone-Allée-Emplacement-Niveau`
- Alerte visuelle si le stock est inférieur à 10 unités

### Colis Manquants

Tableau récapitulatif de tous les manquants déclarés, séparés en deux sections :

- **Aujourd'hui** : manquants déclarés dans la journée
- **Antérieurs** : manquants des jours précédents

Colonnes : produit (code + désignation), quantité manquante, quantité prévue, N° support, préparateur, date.

---

## Base de données

### Moteur et ORM

**PostgreSQL 16** + **Drizzle ORM**. Le fichier `app/src/db/schema.ts` est la **source de vérité unique** du schéma — toute modification de la structure passe par ce fichier.

En **production** (Vercel), la base est hébergée sur **Neon** (PostgreSQL serverless).
En **développement local**, un conteneur Docker est fourni (`app/docker-compose.yml`).

### Tables principales

| Table | Description |
| --- | --- |
| `utilisateur` | Préparateurs et superviseurs, code à 3 chiffres unique, rôle, mot de passe (superviseur uniquement) |
| `support` | Unité de préparation — type `PALETTE` (80×120 cm) ou `COMBI` (71,5×76 cm) |
| `ligne_support` | Ligne de picking : produit + adresse + quantité prévue + statut + ordre de prélèvement |
| `commande` | Commande client regroupant plusieurs supports |
| `produit` | Catalogue avec dimensions physiques (H×L×l) et référence d'emplacement |
| `emplacement` | Adresse picking : Zone, Allée, Numéro d'emplacement, Niveau |
| `client` | Client destinataire (code à 5 chiffres, nom) |
| `quai` | Quai d'expédition (code à 3 chiffres) |
| `historique_preparation` | Journal d'audit de toutes les actions de prélèvement |

### Cycle de vie d'un support

```text
EN_ATTENTE  →  EN_COURS  →  TERMINE  →  EXPEDIE
```

### Authentification

- Les **JWT** sont stockés en `localStorage` et lus par l'`AuthProvider` via `/api/me`
- Les mots de passe des **superviseurs** sont hachés avec **bcrypt**
- Les **préparateurs** n'ont pas de mot de passe

---

## Installation et environnement de développement

### Prérequis

- Node.js 20+
- Docker + Docker Compose
- npm

### 1. Cloner le dépôt

```bash
git clone https://gitlab.iut-valence.fr/huguesev/sae5_aramis
cd sae5_aramis
```

### 2. Configurer les variables d'environnement

```bash
cd app
cp .env.example .env
```

Les valeurs par défaut du fichier `.env.example` fonctionnent directement avec Docker :

```env
POSTGRES_DB=aramis_db
POSTGRES_USER=aramis_user
POSTGRES_PASSWORD=aramis_password_2026
POSTGRES_PORT=5432
JWT_SECRET=<remplacer_par_un_secret_fort>
TZ=Europe/Paris
```

### 3. Démarrer la base de données PostgreSQL

```bash
docker compose up -d
```

### 4. Installer les dépendances

```bash
npm install
```

### 5. Appliquer le schéma et peupler la base

```bash
npm run db:push     # Applique le schéma Drizzle directement (dev uniquement)
npm run db:seed     # Insère les données de démonstration
```

### 6. Lancer le serveur de développement

```bash
npm run dev
```

L'application est disponible sur **<http://localhost:3000>**.

### Comptes de démonstration (après seed)

| Rôle | Code | Mot de passe |
| --- | --- | --- |
| Superviseur | `001` | `aramis2026` |
| Préparateur | `012` | *(aucun)* |
| Préparateur | `034` | *(aucun)* |
| Préparateur | `078` | *(aucun)* |

### Toutes les commandes npm

```bash
# Développement
npm run dev           # Serveur de développement sur le port 3000

# Build et production
npm run build         # Build Next.js optimisé
npm run start         # Serveur de production (après build)

# Qualité du code
npm run lint          # Vérification Biome (lint)
npm run format        # Formatage automatique Biome

# Base de données
npm run db:generate   # Générer une migration depuis les changements de schéma
npm run db:migrate    # Appliquer les migrations en attente
npm run db:push       # Pousser le schéma directement (dev uniquement)
npm run db:studio     # Ouvrir Drizzle Studio — navigateur de base de données
npm run db:seed       # Peupler la base avec les données de démonstration

# Tests
npm run test          # Vitest en mode watch (développement)
npm run test:run      # Vitest en mode CI — passe unique
npm run test:ui       # Vitest avec interface graphique
```

> Toutes les commandes doivent être exécutées depuis le répertoire `app/`.

---

## Licence et droits d'auteurs

Ce projet est distribué sous la licence **Creative Commons Attribution-NonCommercial 4.0 International (CC BY-NC 4.0)**.

Vous êtes libre de partager et d'adapter ce travail **à des fins non commerciales uniquement**, à condition de citer les auteurs originaux et d'indiquer les modifications apportées. Toute utilisation commerciale est interdite sans accord préalable.

> Texte complet de la licence : [LICENSE](LICENSE)

**© 2025-2026 — Équipe Aramis**
Projet académique SAÉ S5.A.01 — BUT3 Informatique, IUT de Valence
Commanditaire : Samy FAHAM — ITM LAI, Groupe Mousquetaires
