INSERT INTO client (code_client, nom_client, adresse)
VALUES
    ('22001', 'CARREFOUR', 'Lyon'),
    ('33002', 'AUCHAN', 'Grenoble'),
    ('44003', 'SYSTEME U', 'Marseille')
    ON CONFLICT (code_client) DO NOTHING;

INSERT INTO quai (numero_quai, designation)
VALUES
    ('Q2', 'Quai secondaire'),
    ('Q3', 'Quai express')
    ON CONFLICT (numero_quai) DO NOTHING;

INSERT INTO commande (numero_commande, code_client, code_quai, code_preparateur, statut)
VALUES
    ('CMD-2026-0002', '22001',
     (SELECT code_quai FROM quai WHERE numero_quai='Q2'),
     (SELECT id FROM utilisateur WHERE code_preparateur='012'),
     'EN_COURS')
    ON CONFLICT (numero_commande) DO NOTHING;

INSERT INTO support
(numero_support, code_commande, code_preparateur, statut, ordre_circuit, date_debut_preparation)
VALUES
    ('50000001',
     (SELECT code_commande FROM commande WHERE numero_commande='CMD-2026-0002'),
     (SELECT id FROM utilisateur WHERE code_preparateur='012'),
     'EN_COURS', 1, NOW()),

    ('50000002',
     (SELECT code_commande FROM commande WHERE numero_commande='CMD-2026-0002'),
     (SELECT id FROM utilisateur WHERE code_preparateur='012'),
     'TERMINE', 2, NOW())
    ON CONFLICT (numero_support) DO NOTHING;

INSERT INTO ligne_support
(code_support, code_produit, quantite_prevue, quantite_preparee, ordre_prelevement, statut)
VALUES
    ((SELECT code_support FROM support WHERE numero_support='50000001'),
     '47416374', 10, 4, 1, 'EN_COURS'),

    ((SELECT code_support FROM support WHERE numero_support='50000001'),
     '18302585', 5, 0, 2, 'A_PRELEVER'),

    ((SELECT code_support FROM support WHERE numero_support='50000001'),
     '18153451', 8, 8, 3, 'TERMINE'),

    ((SELECT code_support FROM support WHERE numero_support='50000001'),
     '18111865', 3, 1, 4, 'EN_COURS')
    ON CONFLICT ON CONSTRAINT uk_ligne_support DO NOTHING;

INSERT INTO ligne_support
(code_support, code_produit, quantite_prevue, quantite_preparee, ordre_prelevement, statut, date_prelevement)
VALUES
    ((SELECT code_support FROM support WHERE numero_support='50000002'),
     '47416384', 4, 4, 1, 'TERMINE', NOW()),

    ((SELECT code_support FROM support WHERE numero_support='50000002'),
     '18083459', 6, 6, 2, 'TERMINE', NOW())
    ON CONFLICT ON CONSTRAINT uk_ligne_support DO NOTHING;

INSERT INTO commande
(numero_commande, code_client, code_quai, code_preparateur, statut, date_preparation, date_expedition)
VALUES
    ('CMD-2026-0003', '33002',
     (SELECT code_quai FROM quai WHERE numero_quai='Q3'),
     (SELECT id FROM utilisateur WHERE code_preparateur='012'),
     'EXPEDIE', NOW(), NOW())
    ON CONFLICT (numero_commande) DO NOTHING;

INSERT INTO support
(numero_support, code_commande, code_preparateur, statut, ordre_circuit, date_debut_preparation, date_fin_preparation)
VALUES
    ('60000001',
     (SELECT code_commande FROM commande WHERE numero_commande='CMD-2026-0003'),
     (SELECT id FROM utilisateur WHERE code_preparateur='012'),
     'EXPEDIE', 1, NOW(), NOW())
    ON CONFLICT (numero_support) DO NOTHING;

INSERT INTO historique_preparation
(code_preparateur, code_support, code_produit, quantite, type_action)
VALUES
    (
        (SELECT id FROM utilisateur WHERE code_preparateur='012'),
        (SELECT code_support FROM support WHERE numero_support='50000001'),
        '47416374', 4, 'PRELEVEMENT'
    ),

    (
        (SELECT id FROM utilisateur WHERE code_preparateur='012'),
        (SELECT code_support FROM support WHERE numero_support='50000001'),
        '18153451', 8, 'VALIDATION'
    ),

    (
        (SELECT id FROM utilisateur WHERE code_preparateur='012'),
        (SELECT code_support FROM support WHERE numero_support='50000002'),
        '47416384', 4, 'VALIDATION'
    );
