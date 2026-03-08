# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Aramis** is a warehouse order preparation management system (WMS). It has two user roles:
- **Préparateur** (warehouse picker): logs in with a 3-digit code only, processes picking orders (supports) on a tablet
- **Superviseur**: logs in with code + password, manages orders, products, users, and monitors activity

The app is a Next.js full-stack application. All source code is in `app/`.

## Commands

All commands must be run from the `app/` directory.

```bash
# Development
npm run dev          # Start Next.js dev server on :3000

# Build & production
npm run build
npm run start

# Linting & formatting
npm run lint         # biome check
npm run format       # biome format --write

# Database
npm run db:generate  # Generate Drizzle migration from schema changes
npm run db:migrate   # Apply migrations
npm run db:push      # Push schema directly (dev only)
npm run db:studio    # Open Drizzle Studio (DB browser)

# Testing
npm run test         # vitest (watch mode)
npm run test:run     # vitest run (CI mode, single pass)
npm run test:ui      # vitest with UI
```

## Infrastructure

**Database**: PostgreSQL 16 via Docker. Start with:
```bash
cd app && docker compose up -d
```

**Environment**: Copy `app/.env.example` to `app/.env`. Required variables:
- `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_PORT`
- `JWT_SECRET`
- `POSTGRES_HOST` (defaults to `localhost`)

## Architecture

### Tech Stack
- **Next.js** (App Router) with TypeScript
- **Drizzle ORM** + PostgreSQL (`src/db/schema.ts` is the single source of truth for the DB schema)
- **Tailwind CSS v4** for styling
- **Biome** for linting/formatting (replaces ESLint + Prettier; 2-space indent)
- **Vitest** for tests
- **JWT** (jsonwebtoken) stored in `localStorage` for auth; **bcrypt** for supervisor passwords
- **Zod** for request validation

### Directory Structure (`app/src/`)
```
app/src/
├── app/
│   ├── (auth)/login/        # Login page (single page for both roles)
│   ├── (auth)/logout/
│   ├── api/                 # Next.js Route Handlers (API endpoints)
│   │   ├── login/preparateur/   # Login with code only (no password)
│   │   ├── login/superviseur/   # Login with code + password
│   │   ├── me/                  # Get current user from JWT
│   │   ├── users/               # CRUD users
│   │   ├── supports/            # CRUD supports (picking orders)
│   │   ├── support/             # Operational endpoints (actif, update-ligne, terminer)
│   │   └── preparateur/         # Preparateur-specific endpoints
│   ├── preparateur/         # Preparateur UI (tablet-optimized)
│   │   ├── page.tsx         # Main page: TraitementPage + AideColisPage side-by-side
│   │   ├── traitement/      # Active support picking workflow
│   │   └── creation-colis/  # Package creation helper
│   └── superviseur/         # Supervisor UI (desktop)
│       ├── commandes/, colis/, produits/, supports/, suivi/, users/
├── db/schema.ts             # Drizzle schema — all DB tables/relations/types
├── lib/
│   ├── db.ts                # Drizzle client (singleton pool)
│   ├── auth.tsx             # AuthContext + AuthProvider (React context for auth state)
│   ├── preparateur-routes.tsx  # Route guard for preparateur pages
│   └── superviseur-routes.tsx  # Route guard for superviseur pages
├── features/                # Feature-specific components
│   ├── auth/                # Login/logout forms
│   ├── users/components/    # Add/update/delete user components
│   └── vocal/recognition.ts # Voice recognition feature
└── types/                   # TypeScript interfaces (separate from Drizzle-inferred types)
```

### Database Schema (key tables)
- `utilisateur`: users with `codePreparateur` (3-char, unique), `roleUtilisateur` (PREPARATEUR/SUPERVISEUR), `password` (only set for superviseurs)
- `support`: a picking order assigned to a preparateur; statuses: `EN_ATTENTE → EN_COURS → TERMINE → EXPEDIE`
- `ligne_support`: individual product lines within a support; statuses: `A_PRELEVER → EN_COURS → TERMINE | MANQUANT`
- `commande`: customer order containing multiple supports
- `produit`: products with physical dimensions and `codeEmplacement` (warehouse location)
- `historique_preparation`: audit log of all picking actions

### Auth Flow
- JWT stored in `localStorage`. The `AuthProvider` (`src/lib/auth.tsx`) loads user on mount from `/api/me`.
- Preparateur login: POST to `/api/login/preparateur` with `codePreparateur` only (no password).
- Superviseur login: POST to `/api/login/superviseur` with `codePreparateur` + `password`.
- Route guards (`preparateur-routes.tsx`, `superviseur-routes.tsx`) redirect unauthorized users.

### API Conventions
- API routes are Next.js Route Handlers in `src/app/api/`
- Auth is checked by reading the `Authorization: Bearer <token>` header and verifying the JWT
- Responses follow standard HTTP status codes (200/201/400/404/409/500)
- Request bodies are validated with Zod

### Tests
Tests in `src/test/` use Vitest and call the live API (requires a running dev server and DB). The `setup.ts` exports `cleanupDatabase()` and `seedTestData()` helpers.

# PROJET ARAMIS — SAÉ S5.A.01
## Synthèse complète des besoins et spécifications

> **Commanditaire :** Samy FAHAM — Chef d'équipe logistique, ITM LAI (Mousquetaires)
> **Contexte académique :** BUT3 Informatique — IUT de Valence — Département Informatique
> **Équipe :** Groupe de 4 étudiants (exceptionnellement 3) du même groupe de TD

---

## 1. CONTEXTE MÉTIER

### 1.1 Supply chain — Flux de marchandises

```
Fournisseurs → [1] Réception → [2] PRÉPARATION ← focus → [3] Expédition → Points de vente
```

> L'application se concentre exclusivement sur la **phase de préparation**.

### 1.2 Entrepôt surgelés

- Surface : **6 000 m²** à **-18°C**
- Gestion informatisée via un WMS (INFOLOG) — **hors périmètre du projet**
- Données importables depuis le WMS : catalogue produits + adresses, commandes pré-calculées (format Excel)
- Client destinataire : identifié par un **code à 5 chiffres**
- Quai d'expédition : identifié par un **code à 3 chiffres**

### 1.3 Adressage dans l'entrepôt

Format d'une adresse picking : `Zone - Allée - Emplacement - Niveau`

**Exemple :** `H-004-0101-00`

**Sens unique de circulation obligatoire :**
```
I-8-0001 → I-8-0144
→ Allée 7 → Allée 6 → Allée 5
→ H-4-0001 → H-4-0144
→ Allée 3 → Allée 2 → Allée 1
→ H-1-0144  (fin du circuit)
```

**Règle fondamentale :** `1 produit = 1 adresse picking (unique)`

### 1.4 Niveaux de stockage

| Niveau | Type |
|--------|------|
| `00` | Palette complète au sol |
| `01` à `08` | Racks dynamiques |
| `10`, `20`, `30`, `40` | Stockage en hauteur |

### 1.5 Contenants (supports)

| Contenant | Nom | Dimensions | Code |
|-----------|-----|------------|------|
| Palette plastique noire | ITM LAI | 80 × 120 cm | `090` |
| Combi rouge (rolls) | EVAC | 71.5 × 76 cm | `012` |

Un chariot double-fourche peut transporter :
- 1 ou 2 **palettes plastique**
- 1, 2 ou 3 **combis rouges**

---

## 2. ACTEURS DU SYSTÈME

### 2.1 Préparateur
- Identifié par un **code à 3 chiffres** + nom/prénom
- Accède à ses supports assignés
- Travaille sur terminal embarqué (Zebra), **sans clavier ni souris**
- Utilise l'**écran tactile** et le **casque vocal**
- Porte des **gants épais** → boutons larges obligatoires

### 2.2 Superviseur
- **Un seul et unique superviseur**
- Droits complets : gestion utilisateurs, supports, produits, commandes, statistiques
- Accède à un tableau de bord

---

## 3. BESOINS FONCTIONNELS DÉTAILLÉS

### 3.1 MODULE PRÉPARATEUR

#### F-PREP-01 — Connexion
- Saisie login + mot de passe sur écran tactile
- Redirection vers interface préparateur si identifiants valides
- Message d'erreur sinon

#### F-PREP-02 — Consultation des supports assignés
- Affichage de la liste des supports attribués au préparateur connecté
- Filtrée par son identifiant

#### F-PREP-03 — Circuit de préparation guidé (aide à la création)
- Affichage colis par colis, dans l'ordre du **sens de circulation**
- Pour chaque colis affiché :
  - **Colis précédent** (rappel, taille réduite)
  - **Colis actuel** → Zone / Allée / Emplacement / Niveau (mis en avant, grande taille)
  - **Colis suivant** (aperçu, taille réduite)
- Compteur : `Colis n°X / nb_colis_total` et `Support n°X / nb_supports`
- Navigation : bouton **Retour** (rouge vif) / bouton **Valider** (vert pomme)
- Bouton **Manquant** (cyan/bleu électrique) pour signaler un colis absent

#### F-PREP-04 — Validation / Déclaration colis
- Valider la prise d'un colis → passe au suivant
- Déclarer un colis **manquant** avec saisie de la quantité manquante
- Ces actions peuvent être réalisées **par voix** ou **par écran tactile**

#### F-PREP-05 — Visualisation 3D du support (palette/combi)
- Affichage 3D interactif du support en cours de construction (Three.js)
- Le colis en cours de placement est mis en surbrillance (couleur orange éclatant)
- Navigation depuis l'interface adresse colis ↔ interface palette 3D
- Boutons **Retour** (rouge) et **Valider** (vert)

#### F-PREP-06 — Interactions vocales (mains libres)
- **Synthèse vocale (TTS) :** énoncer la ligne de commande (zone, allée, emplacement, niveau, quantité)
- **Reconnaissance vocale (STT) :** confirmer l'emplacement, valider la prise du colis (quantité), déclarer un manquant
- Compatible casque Bluetooth/filaire
- API utilisée : **Web Speech API**

#### F-PREP-07 — Statistiques personnelles
- Nombre de supports réalisés dans la journée (personnel)
- Nombre de supports réalisés par l'équipe dans la journée

---

### 3.2 MODULE SUPERVISEUR

#### F-SUP-01 — Connexion
- Identique à celle du préparateur, avec redirection vers tableau de bord superviseur

#### F-SUP-02 — Tableau de bord (dashboard)
- Vue globale de l'activité du jour
- Compteur de **colis manquants du jour** (temps réel)
- Nombre de supports et colis réalisés

#### F-SUP-03 — Gestion des utilisateurs (CRUD complet)
- Créer un utilisateur (préparateur ou superviseur) avec ses informations et son rôle
- Modifier les données d'un utilisateur existant
- Supprimer un utilisateur
- Met à jour la table `users`

#### F-SUP-04 — Gestion des supports et produits (CRUD complet)
- Créer / modifier / supprimer un **support** (unité de préparation)
- Créer / modifier / supprimer un **produit** avec ses dimensions (hauteur, longueur, largeur) et son adresse picking
- Met à jour les tables `supports` et `produits`

#### F-SUP-05 — Attribution des supports
- Consulter la liste des supports disponibles (non attribués)
- Assigner un support à un préparateur spécifique ou à soi-même
- Le support passe à l'état `assigné`

#### F-SUP-06 — Import des commandes
- Import d'un fichier **Excel** fourni par le WMS
- Lecture et injection des données dans la base
- Confirmation affichée après import réussi

#### F-SUP-07 — Gestion des colis manquants
- Déclarer un colis manquant (avec quantité) → via bouton ou dictée vocale
- Consulter la liste des colis manquants du jour (tableau : Colis / Nb manquant / Entreprise / Contacter)
- Seuls les colis avec manquants apparaissent dans la liste
- Possibilité de contacter l'entreprise fournisseur depuis la liste

#### F-SUP-08 — Statistiques globales
- Tableau : Préparateur / Supports faits / Colis faits / Supports restants
- Ligne **Total** en bas du tableau
- Sélection de la date (par défaut : aujourd'hui)
- Filtrable par préparateur

#### F-SUP-09 — Aide à la création du support
- Guide interactif étape par étape pour créer un support
- Accessible aussi bien par le superviseur que par le préparateur

---

## 4. MODÈLE DE DONNÉES

```
┌─────────────┐       ┌──────────────┐       ┌─────────────────┐
│    Colis    │       │   Reference  │       │   Contenant     │
├─────────────┤       ├──────────────┤       ├─────────────────┤
│ code_colis  │──────▷│ code_ref     │       │ code_contenant  │
│ designation │       │ zone         │       │ type            │
│ hauteur     │       │ allee        │       │ largeur         │
│ longueur    │       │ emplacement  │       │ longueur        │
│ largeur     │       │ niveau       │       └─────────────────┘
│ p_reference │       └──────────────┘               ▲
└─────────────┘                                       │
       │                                              │
       │           ┌─────────────┐                   │
       │           │   Support   │───────────────────▷│
       └──────────▷├─────────────┤
                   │ code_support│
                   │ p_contenant │
                   └──────┬──────┘
                          │
       ┌──────────────────┼───────────────────┐
       ▼                  ▼                   ▼
┌────────────┐    ┌─────────────┐    ┌────────────┐
│  Commande  │    │ Utilisateur │    │   Client   │
├────────────┤    ├─────────────┤    ├────────────┤
│ code_cmd   │    │ code_u      │    │ code_client│
│ p_colis    │    │ p_role      │    │ client_nom │
│ p_utilisat │    │ nom         │    └────────────┘
│ p_support  │    │ prenom      │
│ p_client   │    └──────┬──────┘
│ qte_colis  │           │
└────────────┘    ┌──────▼──────┐
                  │    Role     │
                  ├─────────────┤
                  │ code_r      │
                  │ designation │
                  └─────────────┘
```

### Tables

| Table | Champs clés |
|-------|------------|
| `Colis` | `code_colis`, designation_colis, hauteur, longueur, largeur, p_reference |
| `Reference` | `code_reference`, zone, allee, emplacement, niveau |
| `Support` | `code_support`, p_contenant |
| `Contenant` | `code_contenant`, type, largeur, longueur |
| `Commande` | `code_commande`, p_colis, p_utilisateur, p_support, p_client, quantite_colis |
| `Utilisateur` | `code_u`, p_role, nom, prenom |
| `Role` | `code_r`, designation |
| `Client` | `code_client`, client_nom |

---

## 5. INTERFACES UTILISATEUR

### 5.1 Charte graphique (couleurs vives — entrepôt frigorifique)

| Couleur | Usage |
|---------|-------|
| 🔴 Rouge vif | Bouton **Retour** |
| 🟡 Jaune citron | Fond général / accentuation |
| 🟠 Orange éclatant | Colis actuel / en cours |
| 🔵 Bleu électrique | Boutons Adresse / Navigation |
| 🟢 Vert pomme | Bouton **Valider** |
| 🩵 Cyan | Bouton **Manquant** |

> Contrainte : couleurs vives avec fort contraste (conditions de travail en entrepôt froid, luminosité variable)

### 5.2 Écrans décrits dans le cahier des charges

| Écran | Description |
|-------|-------------|
| `5.1` | Page de **connexion** — Login + Mot de passe + bouton Connexion |
| `5.2` | **Interface de préparation** — Colis précédent/actuel/suivant + Zone/Allée/Empl./Niv. + boutons Retour / Manquant / Valider |
| `5.3` | **Visualisation 3D** — Support en 3D avec colis actuel en surbrillance orange + Retour / Valider |
| `5.4` | **Colis manquants** — Tableau : Colis / Nb manquant / Entreprise / Contacter + Retour / Valider |
| `5.5` | **Statistiques superviseur** — Tableau : Préparateur / Support fait / Colis fait / Support restant + Total |
| `5.6` | **Attribution** — Sélecteur rotatif Support + Préparateur + Retour / Valider |

### 5.3 Contraintes UX spécifiques

- **Écran tactile uniquement** (pas de clavier ni souris)
- **Boutons larges** (préparateurs portent des gants épais)
- Interface **optimisée tablette**
- Utilisable sur terminal embarqué type **Zebra**

---

## 6. STACK TECHNIQUE RETENUE

| Composant | Technologie | Justification |
|-----------|-------------|---------------|
| Fullstack | **Next.js** | Rapide, moderne, compatible tablette, SSR/CSR |
| Backend API | **Node.js** (via Next.js API routes) | REST simple et efficace |
| Base de données | **SQLite3** | Légère, portable, sans installation, déploiement minimal |
| Visualisation 3D | **Three.js** | Idéal pour palette/colis 3D dans le navigateur |
| Voix | **Web Speech API** | Reconnaissance + synthèse vocale intégrée navigateur |
| Plateforme cible | Web browser / Android / Linux | Compatible Zebra embarqué |

> ⚠️ Aucune dépendance native requise. Déploiement minimal : un seul serveur Node.

---

## 7. CONTRAINTES TECHNIQUES ET MATÉRIELLES

- Application devant tourner sur : **navigateur web**, **Android**, ou **distribution Linux**
- Terminal embarqué type **Zebra** (chariot élévateur)
- **Pas de clavier, pas de souris** — écran tactile + casque + voix uniquement
- Les données de commandes sont fournies **sous format Excel** par le WMS (INFOLOG)
- Le WMS est **hors périmètre** — aucun accès direct, aucune intégration temps réel
- Code de l'application rédigé **en anglais** (variables, méthodes, commentaires)

---

## 8. LIVRABLES ATTENDUS

### 8.1 Document d'analyse et de conception (Cahier des charges détaillé)
- [ ] Cas d'utilisation détaillés et documentés
- [ ] Modèle de données
- [ ] Interfaces utilisateurs (maquettes)
- [ ] Choix argumentés des technologies

### 8.2 Document de suivi de projet
- [ ] Planning de développement (grandes étapes, sprints)
- [ ] Organisation Git, méthodes de test
- [ ] Répartition des tâches entre membres

### 8.3 Code de l'application
- [ ] Commenté selon les règles de l'art
- [ ] Rédigé **en anglais** (variables, méthodes, commentaires)

### 8.4 Jeux d'essais
- [ ] Comptes utilisateurs de test
- [ ] Scénarios documentés couvrant les cas d'utilisation principaux

### 8.5 Guide d'utilisation (destiné au donneur d'ordre)
- [ ] Guide de prise en main (utilisateurs finaux)
- [ ] Guide de maintenance (administrateur non-informaticien)

### 8.6 Revue finale
- [ ] Soutenance orale + démonstration en présence du tuteur

---

## 9. PLANNING

| Étape | Groupe A | Groupe B |
|-------|----------|----------|
| Présentation projet | 1er sept. 2025 | 1er sept. 2025 |
| 1er RDV donneur d'ordre | Sem. 29/09 | Sem. 06/10 |
| 2e RDV donneur d'ordre (validation CDC) | Sem. 01/12 | Sem. 08/12 |
| **Rendu CDC brouillon + suivi projet** | **05/12 — 18h** | **12/12 — 18h** |
| Début développement | 08/12 | 17/12 |
| **Rendu CDC définitif** | **09/01 — 18h** | **09/01 — 18h** |
| 3e RDV donneur d'ordre (validation dev) | Sem. 26/01 | Sem. 02/02 |
| **Revue finale + rendu code + jeux d'essais + guide** | **20/03 — 18h** | **27/03 — 18h** |

---

## 10. CAS D'UTILISATION — RÉCAPITULATIF

### Superviseur (UC1 à UC11)

| ID | Cas d'utilisation |
|----|-------------------|
| UC1 | Se connecter à l'application |
| UC2 | Assigner la préparation d'un support |
| UC3 | Gérer les utilisateurs (CRUD) |
| UC4 | Gérer les supports et produits (CRUD) |
| UC5 | Consulter le nombre de supports/colis réalisés |
| UC6 | Consulter les supports qui lui sont attribués |
| UC7 | Consulter l'aide à la création du support |
| UC8 | Déclarer un colis manquant |
| UC9 | Visualiser les colis manquants |
| UC10 | Consulter le compteur de colis manquants du jour |
| UC11 | Importer des commandes (fichier Excel) |

### Préparateur (UC12 à UC17)

| ID | Cas d'utilisation |
|----|-------------------|
| UC12 | Se connecter à l'application |
| UC13 | Voir les supports attribués |
| UC14 | Accéder à l'outil d'aide à la création du support |
| UC15 | Déclarer un colis manquant ou valider la prise du colis |
| UC16 | Voir le nombre de supports réalisés dans la journée (personnel) |
| UC17 | Voir le nombre total de supports réalisés par l'équipe |

---

## 11. TÂCHES FONCTIONNELLES — RÉCAPITULATIF DÉVELOPPEMENT

### Module Préparation
- [ ] Affichage commande complète
- [ ] Circuit de préparation guidé (sens de circulation)
- [ ] Interactions vocales (TTS + STT)
- [ ] Validation étape par étape
- [ ] Rendu 3D du support (Three.js)
- [ ] Récapitulatif + validation finale
- [ ] Déclaration colis manquants

### Module Supervision
- [ ] Dashboard global (compteurs temps réel)
- [ ] Gestion utilisateurs / supports / produits (CRUD)
- [ ] Attribution des commandes aux préparateurs
- [ ] Suivi des colis manquants
- [ ] Import commandes (Excel)
- [ ] Statistiques journalières par préparateur

---

## 12. NOTES ET POINTS D'ATTENTION

> **Architecture 3D :** L'algorithme de placement des colis sur palette doit calculer automatiquement les positions (x, y, z) en respectant les dimensions du contenant (80×120 cm pour palette, 71.5×76 cm pour combi) et maximiser le remplissage sans dépasser les bords.

> **Dictée vocale :** La Web Speech API fonctionne principalement sur Chrome/Chromium. Vérifier la compatibilité avec le navigateur embarqué du terminal Zebra.

> **Données de test :** Des supports tests et un catalogue produits avec dimensions seront fournis par le donneur d'ordre. Ne pas les générer manuellement.

> **Un seul superviseur :** La contrainte est explicite — un seul compte superviseur dans le système.

> **Couleurs :** Utiliser des couleurs vives avec fort contraste. L'entrepôt est à -18°C, les écrans peuvent avoir un rendu différent. Privilégier rouge vif, vert pomme, bleu électrique, orange éclatant.

> **Boutons :** Dimensionner les éléments tactiles pour une utilisation avec des gants épais (taille minimum recommandée : 60-80px de hauteur pour les boutons principaux).

---

## 13. DÉTAILS TECHNIQUES D'IMPLÉMENTATION

### 13.1 Note importante — Divergence stack initiale vs implémentation réelle

Le document de conception initial spécifiait **SQLite3 / better-sqlite3** (sans ORM, requêtes SQL brutes) et un JWT en **cookie httpOnly**. L'équipe a finalement retenu :
- **PostgreSQL 16** (via Docker) + **Drizzle ORM** — schéma dans `app/src/db/schema.ts`
- **JWT stocké dans `localStorage`** — lu par `AuthProvider` via `/api/me`

Ne pas réintroduire SQLite ou better-sqlite3. Toute la DB passe par Drizzle.

---

### 13.2 Algorithme de tri du circuit de préparation (sort_order)

Le champ `ordrePrelevement` dans `ligne_support` encode l'ordre de passage dans l'entrepôt selon le sens unique de circulation :

```
Zone I : allées 8 → 7 → 6 → 5 (décroissant), slots 1 → 144 (croissant)
Zone H : allées 4 → 3 → 2 → 1 (décroissant), slots 1 → 144 (croissant)
```

Implémentation de référence :

```typescript
function computeSortOrder(zone: string, aisle: number, slot: number): number {
  // Zone I : allées 5-8 → offset 0, allées décroissantes (8→5)
  // Zone H : allées 1-4 → après Zone I, allées décroissantes (4→1)
  const MAX_SLOTS = 144;
  const MAX_AISLES_I = 4; // allées 5,6,7,8

  if (zone === 'I') {
    const aisleOrder = 8 - aisle; // 8→0, 7→1, 6→2, 5→3
    return aisleOrder * MAX_SLOTS + (slot - 1);
  } else { // zone H
    const aisleOrder = 4 - aisle; // 4→0, 3→1, 2→2, 1→3
    return MAX_AISLES_I * MAX_SLOTS + aisleOrder * MAX_SLOTS + (slot - 1);
  }
}
```

---

### 13.3 Algorithme de bin-packing 3D (visualisation palette/combi)

Pour la visualisation Three.js, les colis sont placés sur le support selon ces règles :

- **Tri préalable :** colis triés par volume décroissant (plus grands en premier, en bas)
- **Stratégie shelf (couche par couche) :**
  1. Placer les colis de gauche à droite, d'avant en arrière sur la couche courante
  2. Quand la largeur est dépassée → nouvelle rangée sur la même couche
  3. Quand la profondeur est dépassée → nouvelle couche (y += hauteur max de la couche)
- **Contraintes :** ne pas dépasser la largeur/longueur du contenant (palette 80×120 cm, combi 71.5×76 cm)
- **Sortie :** positions `{ x, y, z }` en cm depuis le coin bas-gauche-avant, compatibles `THREE.BoxGeometry`
- Le colis actuel (en cours de prélèvement) est affiché en **orange** (`0xff6600`), les autres en gris/beige

---

### 13.4 Commandes vocales — Web Speech API

Fichier : `app/src/features/vocal/recognition.ts`

**TTS (synthèse vocale) :** énoncer automatiquement à chaque étape :
> "Zone H, allée 2, emplacement 42, niveau 01, quantité 3"

**STT (reconnaissance) — mots-clés FR acceptés :**

| Mots reconnus | Action déclenchée |
|---------------|-------------------|
| `valider`, `validé`, `ok`, `oui` | Valider le prélèvement |
| `manquant`, `absent`, `manque` | Déclarer un manquant |
| `retour`, `précédent` | Revenir au colis précédent |
| Tout chiffre parlé (`un`, `deux`… ou `1`, `2`…) | Quantité manquante |

**Dégradation gracieuse :** si `window.SpeechRecognition` est indisponible, afficher les boutons tactiles normalement sans erreur.

**Compatibilité :** Web Speech API fonctionne principalement sur **Chrome/Chromium**. À vérifier sur le navigateur embarqué du terminal Zebra.

---

### 13.5 Contraintes touch targets (Tailwind)

```
Boutons standards :       min-h-[64px] min-w-[120px] text-2xl font-bold rounded-xl
Actions primaires
(Retour / Valider) :      min-h-[80px] w-full text-3xl font-bold rounded-xl
Pas de boutons icône seul — toujours un label texte visible
```

Classes couleurs Tailwind par action :

| Bouton | Classes |
|--------|---------|
| Retour | `bg-red-600 hover:bg-red-700 text-white` |
| Valider | `bg-green-500 hover:bg-green-600 text-white` |
| Manquant | `bg-cyan-400 hover:bg-cyan-500 text-black` |
| Colis actuel | `bg-orange-500 text-white` |
| Navigation/Adresse | `bg-blue-600 text-white` |

---

## 14. VOCALIZATION — TTS + STT

Fichier : `app/src/features/vocal/recognition.ts`

### TTS
- `speakLigne(zone, allee, emplacement, niveau, quantite)` → annule l'utterance précédente, parle en `fr-FR` à `rate=0.9`
- `speakMessage(message)` → message libre (ex: "Support terminé. Bien joué !")
- Déclenché automatiquement dans `TraitementPage` via `useEffect([currentIndex, lignes])`

### STT
- `startVoiceRecognition({ onValider, onManquant, onRetour })` → retourne cleanup ou null si indisponible
- `continuous = true`, `lang = "fr-FR"`, `interimResults = false`
- Mots-clés : valider/validé/ok/oui/suivant → onValider ; manquant/absent/manque → onManquant ; retour/précédent/annuler → onRetour
- `onend` auto-restart pour Android/mobile
- `isSpeechRecognitionAvailable()` → détection avant d'afficher l'indicateur micro

### Indicateur UI
- Micro vert + point pulsant si STT actif
- Micro barré (`MicOff`) si STT non disponible

---

## 15. VISUALISATION 3D — ÉCRAN DE FIN DE SUPPORT

### Déclenchement
Quand `supportTermine === true` dans `TraitementPage`, à la place du simple message texte.

### Fichiers
- `app/src/features/packing/binPack.ts` — algorithme shelf (tri par volume, couche par couche)
- `app/src/features/packing/SupportViewer3D.tsx` — composant Three.js vanilla SSR-safe

### Schema
`app/src/db/schema.ts` — `typeContenantEnum` + champ `typeContenant` dans `support` :
- `PALETTE` → 80×120 cm
- `COMBI` → 71.5×76 cm

### Couleurs 3D
| Statut | Couleur |
|--------|---------|
| TERMINE | `0xd4b896` beige |
| MANQUANT | `0xef4444` rouge semi-transparent (opacity 0.4) |
| Colis actuel (`currentLigneId`) | `0xf97316` orange |
| Base palette | `0x8b7355` marron bois |

### API modifiée
`/api/support/actif` retourne maintenant : `hauteurCm`, `longueurCm`, `largeurCm`, `typeContenant` en plus des champs existants, et trie par `ordrePrelevement ASC`.

### Intégration TraitementPage
- Pendant le parcours : `SupportViewer3D` peut remplacer le panneau droit (AideColisPage)
- Fin de support : plein écran avec récap validés/manquants + bouton "Nouveau support"