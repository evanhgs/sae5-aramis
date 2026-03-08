 ---                                                                                                           
  Module Préparateur                                                                                          
                                                                                                                
  Authentification                                                                                            

  - Login avec code à 3 chiffres uniquement (pas de mot de passe)
  - Redirection automatique vers l'interface préparateur
  - Route guard (accès refusé si mauvais rôle)

  Interface de picking — TraitementPage

  - Affichage colis précédent / actuel / suivant avec zone-allée-emplacement-niveau
  - Le colis actuel est mis en avant (fond orange, grande taille)
  - Tri des lignes par ordrePrelevement (sens de circulation entrepôt)
  - Compteur : Colis X/total + Support X/total
  - Bouton Retour (rouge), Manquant (cyan), Valider (vert)
  - Modal pour déclarer une quantité manquante (1 à N)
  - datePrelevement enregistrée à la validation

  Vocal — Web Speech API

  - TTS : énoncer automatiquement la localisation à chaque changement de colis (speakLigne)
  - STT : écoute continue, mots-clés FR → valider / manquant / retour
  - Dégradation gracieuse si API indisponible (boutons tactiles normaux)
  - Indicateur micro vert pulsant si actif, micro barré sinon

  Visualisation 3D — Three.js

  - Algorithme bin-packing (tri par volume, placement couche par couche)
  - Rendu 3D du support (PALETTE 80×120, COMBI 71.5×76)
  - Couleurs : beige (TERMINE), rouge semi-transparent (MANQUANT), orange (colis actuel)
  - Toggle entre vue 3D et vue picking depuis l'interface
  - Écran de fin : recap validés/manquants + bouton "Nouveau support"

  Panneau de droite — AideColisPage

  - Stats personnelles : supports faits aujourd'hui
  - Stats équipe : total supports faits aujourd'hui
  - Liste de mes supports assignés (EN_ATTENTE + EN_COURS) avec statut et date
  - Rafraîchissement automatique toutes les 15 secondes

  ---
  Module Superviseur

  Authentification

  - Login avec code + mot de passe (bcrypt)
  - Route guard superviseur

  Suivi / Dashboard

  - 4 compteurs temps réel : Supports faits, Colis prélevés, Restants, Manquants
  - Tableau par préparateur : supportsFaits / colisFaits / supportsRestants + ligne Total
  - Section colis manquants du jour

  Gestion Utilisateurs (CRUD complet)

  - Tableau : code, nom, prénom, rôle, actif
  - Créer un utilisateur (code auto-généré, password hashé)
  - Modifier (nom, prénom, actif)
  - Supprimer avec confirmation

  Gestion Supports

  - Tableau filtrable (Tous / EN_ATTENTE / EN_COURS / TERMINE)
  - Colonnes : N° support, commande, type (PALETTE/COMBI badge), statut, préparateur
  - Attribution d'un support à un préparateur (modal + passage EN_COURS)

  Commandes

  - Liste read-only : N° commande, client, quai, préparateur, statut, date

  Produits (CRUD complet)

  - Recherche par désignation
  - Créer / modifier / supprimer un produit (dimensions, stock, emplacement)

  Colis Manquants

  - Deux tableaux : aujourd'hui vs antérieurs
  - Colonnes : produit, qté manquante (badge rouge), qté prévue, support, préparateur, date

  ---
  Infrastructure & Transverse

  API REST (Next.js Route Handlers)

  ┌───────────────────────────────────┬─────────────────────────────────────────────────┐
  │             Endpoint              │                  Ce qu'il fait                  │
  ├───────────────────────────────────┼─────────────────────────────────────────────────┤
  │ POST /api/login/preparateur       │ Auth code seul                                  │
  ├───────────────────────────────────┼─────────────────────────────────────────────────┤
  │ POST /api/login/superviseur       │ Auth code + password                            │
  ├───────────────────────────────────┼─────────────────────────────────────────────────┤
  │ GET /api/me                       │ User depuis JWT                                 │
  ├───────────────────────────────────┼─────────────────────────────────────────────────┤
  │ GET/POST /api/users               │ CRUD utilisateurs                               │
  ├───────────────────────────────────┼─────────────────────────────────────────────────┤
  │ PUT/DELETE /api/users/[code]      │ Update/delete user                              │
  ├───────────────────────────────────┼─────────────────────────────────────────────────┤
  │ GET/POST /api/supports            │ Liste + création supports                       │
  ├───────────────────────────────────┼─────────────────────────────────────────────────┤
  │ GET/PUT/DELETE /api/supports/[id] │ Support unique                                  │
  ├───────────────────────────────────┼─────────────────────────────────────────────────┤
  │ GET /api/support/actif            │ Support EN_COURS du préparateur + lignes triées │
  ├───────────────────────────────────┼─────────────────────────────────────────────────┤
  │ POST /api/support/update-ligne    │ Valider/déclarer manquant une ligne             │
  ├───────────────────────────────────┼─────────────────────────────────────────────────┤
  │ POST /api/support/terminer        │ Terminer un support                             │
  ├───────────────────────────────────┼─────────────────────────────────────────────────┤
  │ GET/POST/PUT/DELETE /api/produits │ CRUD produits                                   │
  ├───────────────────────────────────┼─────────────────────────────────────────────────┤
  │ GET /api/commandes                │ Liste commandes                                 │
  ├───────────────────────────────────┼─────────────────────────────────────────────────┤
  │ GET /api/stats                    │ Stats du jour par préparateur                   │
  ├───────────────────────────────────┼─────────────────────────────────────────────────┤
  │ GET /api/lignes/manquants         │ Toutes les lignes MANQUANT                      │
  └───────────────────────────────────┴─────────────────────────────────────────────────┘

  Base de données (Drizzle + PostgreSQL)

  Tables : utilisateur, emplacement, produit, client, quai, commande, support, ligneSupport,
  historiquePreparation

  Enums : statuts support (EN_ATTENTE → EN_COURS → TERMINE → EXPEDIE), statuts ligne (A_PRELEVER →
  TERMINE/MANQUANT), typeContenant (PALETTE/COMBI)

  Seed de données de test

  - Superviseur : 001 / aramis2026
  - Préparateurs : 012 (Martin), 034 (Dubois), 078 (Nguyen)
  - 2 supports avec lignes (prêts à tester le workflow complet)

  ---
  Ce qui n'est pas encore implémenté

  - Import commandes depuis Excel (F-SUP-06)
  - Guide étape par étape aide à la création support (F-PREP-09 / F-SUP-09)
  - Mutations commandes côté superviseur (POST/PUT/DELETE)
  - Historique de préparation (table existante mais non exposée en API)