-- ============================================
-- PROJET ARAMIS - Base de données PostgreSQL
-- Système de gestion de préparation de commandes
-- ============================================

-- Table des rôles utilisateurs
CREATE TABLE role (
    code_role SERIAL PRIMARY KEY,
    designation VARCHAR(50) NOT NULL UNIQUE
);

-- Table des utilisateurs (préparateurs, superviseurs)
CREATE TABLE utilisateur (
    code_utilisateur SERIAL PRIMARY KEY,
    code_role INTEGER NOT NULL REFERENCES role(code_role),
    nom VARCHAR(100) NOT NULL,
    prenom VARCHAR(100),
    code_preparateur CHAR(3) UNIQUE, -- Code à 3 chiffres pour les préparateurs
    actif BOOLEAN DEFAULT TRUE,
    date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_code_preparateur CHECK (code_preparateur ~ '^[0-9]{3}$' OR code_preparateur IS NULL)
);

-- Table des emplacements dans l'entrepôt
-- Format: Zone (H/I) - Allée (1-8) - Emplacement (001-144) - Niveau (00-08, 10-40)
CREATE TABLE emplacement (
    code_emplacement SERIAL PRIMARY KEY,
    zone CHAR(1) NOT NULL CHECK (zone IN ('H', 'I')),
    allee INTEGER NOT NULL CHECK (allee BETWEEN 1 AND 8),
    numero_emplacement INTEGER NOT NULL CHECK (numero_emplacement BETWEEN 1 AND 144),
    niveau VARCHAR(2) NOT NULL, -- '00' pour sol, '01'-'08' pour racks, '10','20','30','40' pour hauteur
    actif BOOLEAN DEFAULT TRUE,
    CONSTRAINT uk_emplacement UNIQUE (zone, allee, numero_emplacement, niveau),
    CONSTRAINT chk_niveau CHECK (niveau IN ('00','01','02','03','04','05','06','07','08','10','20','30','40'))
);

-- Table des produits (colis)
CREATE TABLE produit (
    code_produit VARCHAR(20) PRIMARY KEY, -- Ex: 46295030
    designation VARCHAR(100) NOT NULL,
    hauteur_cm DECIMAL(6,2) NOT NULL CHECK (hauteur_cm > 0),
    longueur_cm DECIMAL(6,2) NOT NULL CHECK (longueur_cm > 0),
    largeur_cm DECIMAL(6,2) NOT NULL CHECK (largeur_cm > 0),
    code_emplacement INTEGER REFERENCES emplacement(code_emplacement),
    stock_disponible INTEGER DEFAULT 0 CHECK (stock_disponible >= 0),
    actif BOOLEAN DEFAULT TRUE,
    date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    date_modification TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table des types de contenants (palette, combi)
CREATE TABLE type_contenant (
    code_type_contenant SERIAL PRIMARY KEY,
    code VARCHAR(10) UNIQUE NOT NULL, -- Ex: '090' pour palette, '012' pour combi
    designation VARCHAR(50) NOT NULL,
    largeur_cm DECIMAL(6,2) NOT NULL CHECK (largeur_cm > 0),
    longueur_cm DECIMAL(6,2) NOT NULL CHECK (longueur_cm > 0),
    capacite_max_kg DECIMAL(8,2),
    actif BOOLEAN DEFAULT TRUE
);

-- Table des clients (magasins destinataires)
CREATE TABLE client (
    code_client CHAR(5) PRIMARY KEY, -- Code à 5 chiffres
    nom_client VARCHAR(100) NOT NULL,
    adresse TEXT,
    actif BOOLEAN DEFAULT TRUE,
    CONSTRAINT chk_code_client CHECK (code_client ~ '^[0-9]{5}$')
);

-- Table des quais d'expédition
CREATE TABLE quai (
    code_quai SERIAL PRIMARY KEY,
    numero_quai VARCHAR(10) UNIQUE NOT NULL, -- Code à 3 chiffres selon présentation
    designation VARCHAR(50),
    actif BOOLEAN DEFAULT TRUE
);

-- Table des statuts de commande
CREATE TABLE statut_commande (
    code_statut SERIAL PRIMARY KEY,
    designation VARCHAR(50) NOT NULL UNIQUE,
    ordre_affichage INTEGER
);

-- Table des commandes magasins
CREATE TABLE commande (
    code_commande SERIAL PRIMARY KEY,
    numero_commande VARCHAR(50) UNIQUE, -- Numéro de commande WMS
    code_client CHAR(5) NOT NULL REFERENCES client(code_client),
    code_quai INTEGER REFERENCES quai(code_quai),
    code_statut INTEGER NOT NULL REFERENCES statut_commande(code_statut),
    date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    date_preparation TIMESTAMP,
    date_expedition TIMESTAMP,
    commentaire TEXT
);

-- Table des supports physiques (instance de palette ou combi)
CREATE TABLE support (
    code_support SERIAL PRIMARY KEY,
    numero_support VARCHAR(50) UNIQUE, -- Ex: "09011802" du fichier Excel
    code_commande INTEGER NOT NULL REFERENCES commande(code_commande),
    code_type_contenant INTEGER NOT NULL REFERENCES type_contenant(code_type_contenant),
    code_preparateur INTEGER REFERENCES utilisateur(code_utilisateur),
    statut VARCHAR(20) DEFAULT 'EN_ATTENTE' CHECK (statut IN ('EN_ATTENTE', 'EN_COURS', 'TERMINE', 'EXPEDIE')),
    ordre_circuit INTEGER, -- Pour le tri selon le sens de circulation
    date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    date_debut_preparation TIMESTAMP,
    date_fin_preparation TIMESTAMP
);

-- Table des lignes de commande (détail produits par support)
CREATE TABLE ligne_support (
    code_ligne_support SERIAL PRIMARY KEY,
    code_support INTEGER NOT NULL REFERENCES support(code_support),
    code_produit VARCHAR(20) NOT NULL REFERENCES produit(code_produit),
    quantite_prevue INTEGER NOT NULL CHECK (quantite_prevue > 0),
    quantite_preparee INTEGER DEFAULT 0 CHECK (quantite_preparee >= 0),
    ordre_prelevement INTEGER, -- Ordre selon le circuit de circulation
    position_x DECIMAL(6,2), -- Position calculée sur le support (3D)
    position_y DECIMAL(6,2),
    position_z DECIMAL(6,2),
    statut VARCHAR(20) DEFAULT 'A_PRELEVER' CHECK (statut IN ('A_PRELEVER', 'EN_COURS', 'TERMINE', 'MANQUANT')),
    date_prelevement TIMESTAMP,
    CONSTRAINT uk_ligne_support UNIQUE (code_support, code_produit)
);

-- Table d'historique des préparations (pour le dashboard superviseur)
CREATE TABLE historique_preparation (
    code_historique SERIAL PRIMARY KEY,
    code_preparateur INTEGER NOT NULL REFERENCES utilisateur(code_utilisateur),
    code_support INTEGER NOT NULL REFERENCES support(code_support),
    code_produit VARCHAR(20) NOT NULL REFERENCES produit(code_produit),
    quantite INTEGER NOT NULL,
    date_action TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    type_action VARCHAR(20) CHECK (type_action IN ('PRELEVEMENT', 'VALIDATION', 'CORRECTION', 'MANQUANT'))
);

-- ============================================
-- INDEX pour optimiser les performances
-- ============================================

-- Index sur les emplacements pour recherche rapide
CREATE INDEX idx_emplacement_zone_allee ON emplacement(zone, allee);
CREATE INDEX idx_emplacement_complet ON emplacement(zone, allee, numero_emplacement, niveau);

-- Index sur les produits
CREATE INDEX idx_produit_emplacement ON produit(code_emplacement);
CREATE INDEX idx_produit_actif ON produit(actif) WHERE actif = TRUE;

-- Index sur les commandes
CREATE INDEX idx_commande_client ON commande(code_client);
CREATE INDEX idx_commande_statut ON commande(code_statut);
CREATE INDEX idx_commande_date ON commande(date_creation);

-- Index sur les supports
CREATE INDEX idx_support_commande ON support(code_commande);
CREATE INDEX idx_support_preparateur ON support(code_preparateur);
CREATE INDEX idx_support_statut ON support(statut);

-- Index sur les lignes de support
CREATE INDEX idx_ligne_support_support ON ligne_support(code_support);
CREATE INDEX idx_ligne_support_produit ON ligne_support(code_produit);
CREATE INDEX idx_ligne_support_statut ON ligne_support(statut);

-- Index sur l'historique
CREATE INDEX idx_historique_preparateur ON historique_preparation(code_preparateur);
CREATE INDEX idx_historique_date ON historique_preparation(date_action);

-- ============================================
-- DONNÉES DE RÉFÉRENCE
-- ============================================

-- Insertion des rôles
INSERT INTO role (designation) VALUES
    ('SUPERVISEUR'),
    ('PREPARATEUR'),
    ('ADMINISTRATEUR');

-- Insertion des types de contenants
INSERT INTO type_contenant (code, designation, largeur_cm, longueur_cm, capacite_max_kg) VALUES
    ('090', 'Palette plastique ITM LAI', 80, 120, 500),
    ('012', 'Combi rouge EVAC', 71.5, 76, 300);

-- Insertion des statuts de commande
INSERT INTO statut_commande (designation, ordre_affichage) VALUES
    ('NOUVELLE', 1),
    ('EN_PREPARATION', 2),
    ('PREPAREE', 3),
    ('EXPEDIEE', 4),
    ('ANNULEE', 5);

-- ============================================
-- VUES UTILES
-- ============================================

-- Vue pour afficher les emplacements avec adresse complète
CREATE VIEW v_emplacement_complet AS
SELECT 
    code_emplacement,
    CONCAT(zone, '-', allee, '-', LPAD(numero_emplacement::TEXT, 3, '0'), '-', niveau) AS adresse_complete,
    zone, allee, numero_emplacement, niveau, actif
FROM emplacement;

-- Vue pour le circuit de préparation (selon sens de circulation)
CREATE VIEW v_circuit_preparation AS
SELECT 
    ls.code_ligne_support,
    ls.code_support,
    s.numero_support,
    p.code_produit,
    p.designation AS designation_produit,
    ls.quantite_prevue,
    ls.quantite_preparee,
    ls.statut,
    e.zone,
    e.allee,
    e.numero_emplacement,
    e.niveau,
    CONCAT(e.zone, '-', e.allee, '-', LPAD(e.numero_emplacement::TEXT, 3, '0'), '-', e.niveau) AS adresse,
    -- Calcul de l'ordre de circulation : I-8 vers I-1, puis H-4 vers H-1
    CASE 
        WHEN e.zone = 'I' THEN (8 - e.allee) * 1000 + e.numero_emplacement
        WHEN e.zone = 'H' THEN 8000 + (4 - e.allee) * 1000 + e.numero_emplacement
    END AS ordre_circuit
FROM ligne_support ls
JOIN support s ON ls.code_support = s.code_support
JOIN produit p ON ls.code_produit = p.code_produit
JOIN emplacement e ON p.code_emplacement = e.code_emplacement
ORDER BY s.code_support, ordre_circuit;

-- Vue pour le dashboard superviseur
CREATE VIEW v_statistiques_preparateur AS
SELECT 
    u.code_utilisateur,
    u.nom,
    u.prenom,
    u.code_preparateur,
    COUNT(DISTINCT s.code_support) AS nombre_supports_prepares,
    COUNT(DISTINCT hp.code_produit) AS nombre_produits_preleves,
    SUM(hp.quantite) AS quantite_totale_preparee,
    DATE(hp.date_action) AS date_preparation
FROM utilisateur u
JOIN historique_preparation hp ON u.code_utilisateur = hp.code_preparateur
JOIN support s ON hp.code_support = s.code_support
WHERE hp.type_action = 'PRELEVEMENT'
GROUP BY u.code_utilisateur, u.nom, u.prenom, u.code_preparateur, DATE(hp.date_action);

-- Vue pour le suivi des commandes
CREATE VIEW v_suivi_commande AS
SELECT 
    c.code_commande,
    c.numero_commande,
    cl.code_client,
    cl.nom_client,
    sc.designation AS statut,
    q.numero_quai,
    COUNT(DISTINCT s.code_support) AS nombre_supports,
    COUNT(DISTINCT ls.code_produit) AS nombre_produits_distincts,
    SUM(ls.quantite_prevue) AS quantite_totale_prevue,
    SUM(ls.quantite_preparee) AS quantite_totale_preparee,
    c.date_creation,
    c.date_preparation,
    c.date_expedition
FROM commande c
JOIN client cl ON c.code_client = cl.code_client
JOIN statut_commande sc ON c.code_statut = sc.code_statut
LEFT JOIN quai q ON c.code_quai = q.code_quai
LEFT JOIN support s ON c.code_commande = s.code_commande
LEFT JOIN ligne_support ls ON s.code_support = ls.code_support
GROUP BY c.code_commande, c.numero_commande, cl.code_client, cl.nom_client, 
         sc.designation, q.numero_quai, c.date_creation, c.date_preparation, c.date_expedition;

-- ============================================
-- FONCTIONS UTILES
-- ============================================

-- Fonction pour mettre à jour automatiquement date_modification
CREATE OR REPLACE FUNCTION update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.date_modification = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger pour produit
CREATE TRIGGER update_produit_modtime
    BEFORE UPDATE ON produit
    FOR EACH ROW
    EXECUTE FUNCTION update_modified_column();

-- Fonction pour valider le circuit de circulation
CREATE OR REPLACE FUNCTION valider_circuit_circulation()
RETURNS TABLE (
    zone CHAR(1),
    allee INTEGER,
    ordre_passage INTEGER
) AS $$
BEGIN
    RETURN QUERY
    -- Zone I: allées 8 -> 1
    SELECT 'I'::CHAR(1), a::INTEGER, (8 - a + 1)::INTEGER
    FROM generate_series(8, 1, -1) AS a
    UNION ALL
    -- Zone H: allées 4 -> 1
    SELECT 'H'::CHAR(1), a::INTEGER, (8 + 4 - a + 1)::INTEGER
    FROM generate_series(4, 1, -1) AS a
    ORDER BY ordre_passage;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- COMMENTAIRES SUR LES TABLES
-- ============================================

COMMENT ON TABLE role IS 'Rôles des utilisateurs du système (superviseur, préparateur, etc.)';
COMMENT ON TABLE utilisateur IS 'Utilisateurs du système avec code préparateur à 3 chiffres';
COMMENT ON TABLE emplacement IS 'Emplacements physiques dans l''entrepôt (Zone-Allée-Emplacement-Niveau)';
COMMENT ON TABLE produit IS 'Catalogue des produits avec dimensions et emplacement de stockage';
COMMENT ON TABLE type_contenant IS 'Types de supports (palette 80x120cm, combi 71.5x76cm)';
COMMENT ON TABLE client IS 'Magasins destinataires identifiés par code 5 chiffres';
COMMENT ON TABLE quai IS 'Quais d''expédition identifiés par code 3 chiffres';
COMMENT ON TABLE commande IS 'Commandes des magasins';
COMMENT ON TABLE support IS 'Supports physiques (palettes/combis) assignés aux préparateurs';
COMMENT ON TABLE ligne_support IS 'Détail des produits à prélever pour chaque support avec positions 3D';
COMMENT ON TABLE historique_preparation IS 'Historique des actions de préparation pour le dashboard';