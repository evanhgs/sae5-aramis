### Liste des Endpoints de l'API

Ce document répertorie tous les points d'entrée (endpoints) de l'API de l'application, organisés par catégorie.

#### 1. Authentification
*   **POST `/api/login/preparateur`** : Authentifie un préparateur via son `codePreparateur` et retourne un token JWT.
*   **POST `/api/login/superviseur`** : Authentifie un superviseur via son `codePreparateur` et `password`, retourne un token JWT.
*   **GET `/api/me`** : Récupère les informations détaillées de l'utilisateur actuellement connecté à partir de son token JWT.

#### 2. Utilisateurs
*   **GET `/api/users`** : Récupère la liste de tous les utilisateurs ou un utilisateur spécifique si le paramètre `code_utilisateur` est fourni.
*   **POST `/api/users`** : Crée un nouvel utilisateur (préparateur, superviseur ou administrateur).
*   **GET `/api/users/[codePrepa]`** : Récupère un utilisateur spécifique à partir de son code préparateur (3 chiffres).
*   **PUT `/api/users/[id]`** : Met à jour les informations d'un utilisateur existant par son ID.
*   **DELETE `/api/users/[id]`** : Supprime un utilisateur de la base de données par son ID.

#### 3. Supports de préparation
*   **GET `/api/supports`** : Récupère tous les supports de préparation. Peut être filtré par `code_support`.
*   **POST `/api/supports`** : Crée un nouveau support de préparation lié à une commande.
*   **PATCH `/api/supports`** : Marque un support comme terminé (statut "TERMINE").
*   **GET `/api/supports/[id]`** : Récupère les détails d'un support spécifique par son ID.
*   **PUT `/api/supports/[id]`** : Met à jour les informations d'un support existant.
*   **DELETE `/api/supports/[id]`** : Supprime un support de préparation.

#### 4. Opérations de Préparation
*   **GET `/api/support/actif`** : Récupère le support actuellement en cours (`EN_COURS`) pour un préparateur donné, avec le détail des lignes, produits et emplacements.
*   **POST `/api/support/update-ligne`** : Met à jour le statut d'une ligne de support (ex: "TERMINE", "MANQUANT") et ajuste les quantités.
*   **POST `/api/support/terminer`** : Clôture officiellement la préparation d'un support en enregistrant la date de fin.
*   **GET `/api/preparateur/emplacements`** : Liste tous les emplacements de stockage et les produits associés pour les supports assignés à un préparateur.
