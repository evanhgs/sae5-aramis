-- Script de peuplement de la base de données (Seed)

-- Nettoyage des données existantes (optionnel, attention aux contraintes FK)
-- TRUNCATE TABLE ligne_support, support, commande, produit, emplacement, quai, client, utilisateur CASCADE;

-- 1. Utilisateurs (Préparateur et Superviseur)
-- Mot de passe haché pour '012' (si bcrypt est utilisé, sinon le mettre en clair ou selon le format attendu)
-- Note: '012' aura 'password012' par défaut si on suit la logique de generatePassword(codePreparateur)
INSERT INTO utilisateur (code_preparateur, role_utilisateur, nom, prenom, password, actif)
VALUES 
('012', 'PREPARATEUR', 'Martin', 'Lucas', '$2b$10$YourHashedPasswordHere', true),
('001', 'SUPERVISEUR', 'Admin', 'Aramis', '$2b$10$YourHashedPasswordHere', true)
ON CONFLICT (code_preparateur) DO NOTHING;

-- 2. Clients
INSERT INTO client (code_client, nom_client, adresse)
VALUES ('11805', 'INTERMARCHE', 'Valence')
ON CONFLICT (code_client) DO NOTHING;

-- 3. Quais
INSERT INTO quai (numero_quai, designation)
VALUES ('Q1', 'Quai principal')
ON CONFLICT (numero_quai) DO NOTHING;

-- 4. Emplacements
INSERT INTO emplacement (zone, allee, numero_emplacement, niveau)
VALUES
('I', 8, 10, '0'), ('I', 8, 11, '0'), ('I', 8, 12, '0'), ('I', 8, 15, '0'),
('I', 8, 16, '0'), ('I', 8, 17, '0'), ('I', 8, 18, '0'), ('I', 8, 20, '0'),
('I', 8, 21, '0'), ('I', 8, 22, '0'), ('I', 8, 23, '0'), ('I', 8, 24, '0'),
('I', 8, 25, '0'), ('I', 8, 26, '0'), ('I', 8, 27, '0'), ('I', 8, 28, '0'),
('I', 8, 30, '0'), ('I', 8, 34, '0'), ('I', 8, 36, '0'), ('I', 8, 37, '0'),
('I', 8, 38, '0')
ON CONFLICT ON CONSTRAINT uk_emplacement DO NOTHING;

-- 5. Produits
-- On utilise les ID générés pour les emplacements (en supposant qu'ils commencent à 1)
-- Pour être plus sûr, on pourrait utiliser des sous-requêtes, mais ici on va suivre l'exemple du user
INSERT INTO produit (code_produit, designation, hauteur_cm, longueur_cm, largeur_cm, code_emplacement, stock_disponible)
VALUES
('47416374', 'ITM PAIN POLKA LONG PAC 500G', 10, 30, 12, (SELECT code_emplacement FROM emplacement WHERE zone='I' AND allee=8 AND numero_emplacement=10), 100),
('18302585', 'BAG A BASE FARINE LR PAC 250G', 8, 25, 10, (SELECT code_emplacement FROM emplacement WHERE zone='I' AND allee=8 AND numero_emplacement=11), 100),
('18153451', 'PAIN PAVE BIO PAC 400G', 9, 28, 11, (SELECT code_emplacement FROM emplacement WHERE zone='I' AND allee=8 AND numero_emplacement=12), 100),
('18111865', 'PAIN PAILLASSE DU LARZAC 450GR', 9, 30, 12, (SELECT code_emplacement FROM emplacement WHERE zone='I' AND allee=8 AND numero_emplacement=15), 100),
('47416384', 'PAVE MULTICEREALES PAC 400G', 9, 28, 11, (SELECT code_emplacement FROM emplacement WHERE zone='I' AND allee=8 AND numero_emplacement=16), 100),
('18083459', 'BAG CONSTANCE CEREALE PAC 250G', 8, 25, 10, (SELECT code_emplacement FROM emplacement WHERE zone='I' AND allee=8 AND numero_emplacement=17), 100),
('18111879', 'PAIN PAVE DU LARZAC 480GR', 9, 30, 12, (SELECT code_emplacement FROM emplacement WHERE zone='I' AND allee=8 AND numero_emplacement=21), 100),
('18206452', 'BAG. CEREALES BIO PAC 250G', 8, 25, 10, (SELECT code_emplacement FROM emplacement WHERE zone='I' AND allee=8 AND numero_emplacement=18), 100),
('47416110', 'PAIN CAMPAGNE PAC 350G', 9, 27, 11, (SELECT code_emplacement FROM emplacement WHERE zone='I' AND allee=8 AND numero_emplacement=20), 100),
('18027872', 'PAIN AUX CEREALES PAC 300G', 8, 26, 10, (SELECT code_emplacement FROM emplacement WHERE zone='I' AND allee=8 AND numero_emplacement=22), 100),
('18030738', 'PAIN PAVE 2 LINS PAC 300G', 8, 26, 10, (SELECT code_emplacement FROM emplacement WHERE zone='I' AND allee=8 AND numero_emplacement=23), 100),
('18120759', 'PAIN BASE FARINE LR PAC 450G', 9, 29, 11, (SELECT code_emplacement FROM emplacement WHERE zone='I' AND allee=8 AND numero_emplacement=24), 100),
('18120743', 'PAIN CAMPAGNARD PAC 400G', 9, 28, 11, (SELECT code_emplacement FROM emplacement WHERE zone='I' AND allee=8 AND numero_emplacement=25), 100),
('47416335', 'PAIN MAIS TOURNESOL PAC 300G', 8, 26, 10, (SELECT code_emplacement FROM emplacement WHERE zone='I' AND allee=8 AND numero_emplacement=27), 100),
('18111880', 'BAGUETTE MILLAVOISE 250GR', 7, 35, 8, (SELECT code_emplacement FROM emplacement WHERE zone='I' AND allee=8 AND numero_emplacement=26), 100),
('18227526', 'PAIN COMPLET BIO PAC 300G', 8, 26, 10, (SELECT code_emplacement FROM emplacement WHERE zone='I' AND allee=8 AND numero_emplacement=28), 100),
('18111858', 'BAGUET MILAVOISE 6 GRAINE 250G', 7, 35, 8, (SELECT code_emplacement FROM emplacement WHERE zone='I' AND allee=8 AND numero_emplacement=30), 100),
('47416327', 'PAIN AUX NOIX PAC 300G', 8, 26, 10, (SELECT code_emplacement FROM emplacement WHERE zone='I' AND allee=8 AND numero_emplacement=34), 100),
('18125572', 'PAIN BASE FAR COMPLT PAC 300G', 8, 26, 10, (SELECT code_emplacement FROM emplacement WHERE zone='I' AND allee=8 AND numero_emplacement=36), 100),
('18029004', 'PAIN 5CER/GR BIO PAC 300G', 8, 26, 10, (SELECT code_emplacement FROM emplacement WHERE zone='I' AND allee=8 AND numero_emplacement=37), 100),
('18137528', 'LA GENEREUSE PAC 300G', 8, 26, 10, (SELECT code_emplacement FROM emplacement WHERE zone='I' AND allee=8 AND numero_emplacement=38), 100)
ON CONFLICT (code_produit) DO NOTHING;

-- 6. Commandes
INSERT INTO commande (numero_commande, code_client, code_quai, code_preparateur, statut)
VALUES ('CMD-2026-0001', '11805', (SELECT code_quai FROM quai WHERE numero_quai='Q1'), (SELECT id FROM utilisateur WHERE code_preparateur='012'), 'EN_COURS')
ON CONFLICT (numero_commande) DO NOTHING;

-- 7. Supports
-- Note: statut 'EN_COURS' pour qu'ils apparaissent dans /api/support/actif
INSERT INTO support (numero_support, code_commande, code_preparateur, statut, ordre_circuit)
VALUES
('42435695', (SELECT code_commande FROM commande WHERE numero_commande='CMD-2026-0001'), (SELECT id FROM utilisateur WHERE code_preparateur='012'), 'EN_COURS', 1),
('42435696', (SELECT code_commande FROM commande WHERE numero_commande='CMD-2026-0001'), (SELECT id FROM utilisateur WHERE code_preparateur='012'), 'EN_ATTENTE', 2),
('42435697', (SELECT code_commande FROM commande WHERE numero_commande='CMD-2026-0001'), (SELECT id FROM utilisateur WHERE code_preparateur='012'), 'EN_ATTENTE', 3)
ON CONFLICT (numero_support) DO NOTHING;

-- 8. Lignes de support
-- Support 1
INSERT INTO ligne_support (code_support, code_produit, quantite_prevue, ordre_prelevement, statut)
VALUES
((SELECT code_support FROM support WHERE numero_support='42435695'), '47416374', 2, 1, 'A_PRELEVER'),
((SELECT code_support FROM support WHERE numero_support='42435695'), '18302585', 2, 2, 'A_PRELEVER'),
((SELECT code_support FROM support WHERE numero_support='42435695'), '18153451', 1, 3, 'A_PRELEVER'),
((SELECT code_support FROM support WHERE numero_support='42435695'), '18111865', 1, 4, 'A_PRELEVER'),
((SELECT code_support FROM support WHERE numero_support='42435695'), '47416384', 2, 5, 'A_PRELEVER'),
((SELECT code_support FROM support WHERE numero_support='42435695'), '18083459', 2, 6, 'A_PRELEVER'),
((SELECT code_support FROM support WHERE numero_support='42435695'), '18111879', 1, 7, 'A_PRELEVER')
ON CONFLICT ON CONSTRAINT uk_ligne_support DO NOTHING;

-- Support 2
INSERT INTO ligne_support (code_support, code_produit, quantite_prevue, ordre_prelevement, statut)
VALUES
((SELECT code_support FROM support WHERE numero_support='42435696'), '18206452', 1, 1, 'A_PRELEVER'),
((SELECT code_support FROM support WHERE numero_support='42435696'), '47416110', 2, 2, 'A_PRELEVER'),
((SELECT code_support FROM support WHERE numero_support='42435696'), '18027872', 1, 3, 'A_PRELEVER'),
((SELECT code_support FROM support WHERE numero_support='42435696'), '18030738', 1, 4, 'A_PRELEVER'),
((SELECT code_support FROM support WHERE numero_support='42435696'), '18120759', 2, 5, 'A_PRELEVER'),
((SELECT code_support FROM support WHERE numero_support='42435696'), '18120743', 2, 6, 'A_PRELEVER'),
((SELECT code_support FROM support WHERE numero_support='42435696'), '47416335', 1, 7, 'A_PRELEVER')
ON CONFLICT ON CONSTRAINT uk_ligne_support DO NOTHING;

-- Support 3
INSERT INTO ligne_support (code_support, code_produit, quantite_prevue, ordre_prelevement, statut)
VALUES
((SELECT code_support FROM support WHERE numero_support='42435697'), '18111880', 1, 1, 'A_PRELEVER'),
((SELECT code_support FROM support WHERE numero_support='42435697'), '47416335', 1, 2, 'A_PRELEVER'),
((SELECT code_support FROM support WHERE numero_support='42435697'), '18227526', 1, 3, 'A_PRELEVER'),
((SELECT code_support FROM support WHERE numero_support='42435697'), '18111858', 1, 4, 'A_PRELEVER'),
((SELECT code_support FROM support WHERE numero_support='42435697'), '47416327', 2, 5, 'A_PRELEVER'),
((SELECT code_support FROM support WHERE numero_support='42435697'), '18125572', 1, 6, 'A_PRELEVER'),
((SELECT code_support FROM support WHERE numero_support='42435697'), '18029004', 2, 7, 'A_PRELEVER'),
((SELECT code_support FROM support WHERE numero_support='42435697'), '18137528', 3, 8, 'A_PRELEVER')
ON CONFLICT ON CONSTRAINT uk_ligne_support DO NOTHING;
