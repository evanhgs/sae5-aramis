import {
    pgTable,
    pgView,
    pgEnum,
    serial,
    varchar,
    integer,
    boolean,
    timestamp,
    char,
    text,
    decimal,
    unique,
    index,
} from "drizzle-orm/pg-core";
import { relations, sql } from "drizzle-orm";

// ============================================
// ENUMS (pour les CHECK de statut)
// ============================================
export const supportStatutEnum = pgEnum("support_statut", [
    "EN_ATTENTE",
    "EN_COURS",
    "TERMINE",
    "EXPEDIE",
]);

export const ligneSupportStatutEnum = pgEnum("ligne_support_statut", [
    "A_PRELEVER",
    "EN_COURS",
    "TERMINE",
    "MANQUANT",
]);

export const historiqueActionEnum = pgEnum("historique_action", [
    "PRELEVEMENT",
    "VALIDATION",
    "CORRECTION",
    "MANQUANT",
]);

// ============================================
// TABLES
// ============================================

// Table des rôles utilisateurs
export const role = pgTable("role", {
    codeRole: serial("code_role").primaryKey(),
    designation: varchar("designation", { length: 50 }).notNull().unique(),
});

// Table des utilisateurs (préparateurs, superviseurs)
export const utilisateur = pgTable("utilisateur", {
    codeUtilisateur: serial("code_utilisateur").primaryKey(),
    codeRole: integer("code_role")
        .notNull()
        .references(() => role.codeRole),
    nom: varchar("nom", { length: 100 }).notNull(),
    prenom: varchar("prenom", { length: 100 }).notNull(),
    login: varchar("login", { length: 8 }).notNull().unique(),
    password: varchar("password", { length: 60 }).notNull(),
    codePreparateur: char("code_preparateur", { length: 3 }), // chk en DB
    actif: boolean("actif").default(true).notNull(),
    dateCreation: timestamp("date_creation").defaultNow().notNull(),
});

// Table des emplacements
export const emplacement = pgTable(
    "emplacement",
    {
        codeEmplacement: serial("code_emplacement").primaryKey(),
        zone: char("zone", { length: 1 }).notNull(), // chk en DB
        allee: integer("allee").notNull(), // chk en DB
        numeroEmplacement: integer("numero_emplacement").notNull(), // chk en DB
        niveau: varchar("niveau", { length: 2 }).notNull(), // chk en DB
        actif: boolean("actif").default(true).notNull(),
    },
    (t) => ({
        // UNIQUE (zone, allee, numero_emplacement, niveau)
        ukEmplacement: unique("uk_emplacement").on(
            t.zone,
            t.allee,
            t.numeroEmplacement,
            t.niveau,
        ),
        idxEmplacementZoneAllee: index("idx_emplacement_zone_allee").on(t.zone, t.allee),
        idxEmplacementComplet: index("idx_emplacement_complet").on(
            t.zone,
            t.allee,
            t.numeroEmplacement,
            t.niveau,
        ),
    }),
);

// Table des produits
export const produit = pgTable(
    "produit",
    {
        codeProduit: varchar("code_produit", { length: 20 }).primaryKey(), // ex 46295030
        designation: varchar("designation", { length: 100 }).notNull(),
        hauteurCm: decimal("hauteur_cm", { precision: 6, scale: 2 }).notNull(),
        longueurCm: decimal("longueur_cm", { precision: 6, scale: 2 }).notNull(),
        largeurCm: decimal("largeur_cm", { precision: 6, scale: 2 }).notNull(),
        codeEmplacement: integer("code_emplacement").references(() => emplacement.codeEmplacement),
        stockDisponible: integer("stock_disponible").default(0).notNull(),
        actif: boolean("actif").default(true).notNull(),
        dateCreation: timestamp("date_creation").defaultNow().notNull(),
        dateModification: timestamp("date_modification").defaultNow().notNull(),
    },
    (t) => ({
        idxProduitEmplacement: index("idx_produit_emplacement").on(t.codeEmplacement),
        idxProduitActif: index("idx_produit_actif").on(t.actif),
    }),
);

// Table des types de contenants
export const typeContenant = pgTable("type_contenant", {
    codeTypeContenant: serial("code_type_contenant").primaryKey(),
    code: varchar("code", { length: 10 }).notNull().unique(), // '090', '012'
    designation: varchar("designation", { length: 50 }).notNull(),
    largeurCm: decimal("largeur_cm", { precision: 6, scale: 2 }).notNull(),
    longueurCm: decimal("longueur_cm", { precision: 6, scale: 2 }).notNull(),
    capaciteMaxKg: decimal("capacite_max_kg", { precision: 8, scale: 2 }),
    actif: boolean("actif").default(true).notNull(),
});

// Table des clients
export const client = pgTable("client", {
    codeClient: char("code_client", { length: 5 }).primaryKey(), // chk en DB
    nomClient: varchar("nom_client", { length: 100 }).notNull(),
    adresse: text("adresse"),
    actif: boolean("actif").default(true).notNull(),
});

// Table des quais
export const quai = pgTable("quai", {
    codeQuai: serial("code_quai").primaryKey(),
    numeroQuai: varchar("numero_quai", { length: 10 }).notNull().unique(),
    designation: varchar("designation", { length: 50 }),
    actif: boolean("actif").default(true).notNull(),
});

// Table des statuts de commande
export const statutCommande = pgTable("statut_commande", {
    codeStatut: serial("code_statut").primaryKey(),
    designation: varchar("designation", { length: 50 }).notNull().unique(),
    ordreAffichage: integer("ordre_affichage"),
});

// Table des commandes
export const commande = pgTable(
    "commande",
    {
        codeCommande: serial("code_commande").primaryKey(),
        numeroCommande: varchar("numero_commande", { length: 50 }).unique(),
        codeClient: char("code_client", { length: 5 })
            .notNull()
            .references(() => client.codeClient),
        codeQuai: integer("code_quai").references(() => quai.codeQuai),
        codeStatut: integer("code_statut")
            .notNull()
            .references(() => statutCommande.codeStatut),
        dateCreation: timestamp("date_creation").defaultNow().notNull(),
        datePreparation: timestamp("date_preparation"),
        dateExpedition: timestamp("date_expedition"),
        commentaire: text("commentaire"),
    },
    (t) => ({
        idxCommandeClient: index("idx_commande_client").on(t.codeClient),
        idxCommandeStatut: index("idx_commande_statut").on(t.codeStatut),
        idxCommandeDate: index("idx_commande_date").on(t.dateCreation),
    }),
);

// Table des supports physiques
export const support = pgTable(
    "support",
    {
        codeSupport: serial("code_support").primaryKey(),
        numeroSupport: varchar("numero_support", { length: 50 }).unique(),
        codeCommande: integer("code_commande")
            .notNull()
            .references(() => commande.codeCommande),
        codeTypeContenant: integer("code_type_contenant")
            .notNull()
            .references(() => typeContenant.codeTypeContenant),
        codePreparateur: integer("code_preparateur").references(() => utilisateur.codeUtilisateur),
        statut: supportStatutEnum("statut").default("EN_ATTENTE").notNull(),
        ordreCircuit: integer("ordre_circuit"),
        dateCreation: timestamp("date_creation").defaultNow().notNull(),
        dateDebutPreparation: timestamp("date_debut_preparation"),
        dateFinPreparation: timestamp("date_fin_preparation"),
    },
    (t) => ({
        idxSupportCommande: index("idx_support_commande").on(t.codeCommande),
        idxSupportPreparateur: index("idx_support_preparateur").on(t.codePreparateur),
        idxSupportStatut: index("idx_support_statut").on(t.statut),
    }),
);

// Table des lignes de support
export const ligneSupport = pgTable(
    "ligne_support",
    {
        codeLigneSupport: serial("code_ligne_support").primaryKey(),
        codeSupport: integer("code_support")
            .notNull()
            .references(() => support.codeSupport),
        codeProduit: varchar("code_produit", { length: 20 })
            .notNull()
            .references(() => produit.codeProduit),
        quantitePrevue: integer("quantite_prevue").notNull(),
        quantitePreparee: integer("quantite_preparee").default(0).notNull(),
        ordrePrelevement: integer("ordre_prelevement"),
        positionX: decimal("position_x", { precision: 6, scale: 2 }),
        positionY: decimal("position_y", { precision: 6, scale: 2 }),
        positionZ: decimal("position_z", { precision: 6, scale: 2 }),
        statut: ligneSupportStatutEnum("statut").default("A_PRELEVER").notNull(),
        datePrelevement: timestamp("date_prelevement"),
    },
    (t) => ({
        ukLigneSupport: unique("uk_ligne_support").on(t.codeSupport, t.codeProduit),
        idxLigneSupportSupport: index("idx_ligne_support_support").on(t.codeSupport),
        idxLigneSupportProduit: index("idx_ligne_support_produit").on(t.codeProduit),
        idxLigneSupportStatut: index("idx_ligne_support_statut").on(t.statut),
    }),
);

// Table historique de préparation
export const historiquePreparation = pgTable(
    "historique_preparation",
    {
        codeHistorique: serial("code_historique").primaryKey(),
        codePreparateur: integer("code_preparateur")
            .notNull()
            .references(() => utilisateur.codeUtilisateur),
        codeSupport: integer("code_support")
            .notNull()
            .references(() => support.codeSupport),
        codeProduit: varchar("code_produit", { length: 20 })
            .notNull()
            .references(() => produit.codeProduit),
        quantite: integer("quantite").notNull(),
        dateAction: timestamp("date_action").defaultNow().notNull(),
        typeAction: historiqueActionEnum("type_action"),
    },
    (t) => ({
        idxHistoriquePreparateur: index("idx_historique_preparateur").on(t.codePreparateur),
        idxHistoriqueDate: index("idx_historique_date").on(t.dateAction),
    }),
);

// ============================================
// RELATIONS
// ============================================

export const roleRelations = relations(role, ({ many }) => ({
    utilisateurs: many(utilisateur),
}));

export const utilisateurRelations = relations(utilisateur, ({ one, many }) => ({
    role: one(role, {
        fields: [utilisateur.codeRole],
        references: [role.codeRole],
    }),
    supports: many(support),
    historiques: many(historiquePreparation),
}));

export const emplacementRelations = relations(emplacement, ({ many }) => ({
    produits: many(produit),
}));

export const produitRelations = relations(produit, ({ one, many }) => ({
    emplacement: one(emplacement, {
        fields: [produit.codeEmplacement],
        references: [emplacement.codeEmplacement],
    }),
    lignesSupport: many(ligneSupport),
    historiques: many(historiquePreparation),
}));

export const typeContenantRelations = relations(typeContenant, ({ many }) => ({
    supports: many(support),
}));

export const clientRelations = relations(client, ({ many }) => ({
    commandes: many(commande),
}));

export const quaiRelations = relations(quai, ({ many }) => ({
    commandes: many(commande),
}));

export const statutCommandeRelations = relations(statutCommande, ({ many }) => ({
    commandes: many(commande),
}));

export const commandeRelations = relations(commande, ({ one, many }) => ({
    client: one(client, {
        fields: [commande.codeClient],
        references: [client.codeClient],
    }),
    quai: one(quai, {
        fields: [commande.codeQuai],
        references: [quai.codeQuai],
    }),
    statut: one(statutCommande, {
        fields: [commande.codeStatut],
        references: [statutCommande.codeStatut],
    }),
    supports: many(support),
}));

export const supportRelations = relations(support, ({ one, many }) => ({
    commande: one(commande, {
        fields: [support.codeCommande],
        references: [commande.codeCommande],
    }),
    typeContenant: one(typeContenant, {
        fields: [support.codeTypeContenant],
        references: [typeContenant.codeTypeContenant],
    }),
    preparateur: one(utilisateur, {
        fields: [support.codePreparateur],
        references: [utilisateur.codeUtilisateur],
    }),
    lignes: many(ligneSupport),
    historiques: many(historiquePreparation),
}));

export const ligneSupportRelations = relations(ligneSupport, ({ one }) => ({
    support: one(support, {
        fields: [ligneSupport.codeSupport],
        references: [support.codeSupport],
    }),
    produit: one(produit, {
        fields: [ligneSupport.codeProduit],
        references: [produit.codeProduit],
    }),
}));

export const historiquePreparationRelations = relations(historiquePreparation, ({ one }) => ({
    preparateur: one(utilisateur, {
        fields: [historiquePreparation.codePreparateur],
        references: [utilisateur.codeUtilisateur],
    }),
    support: one(support, {
        fields: [historiquePreparation.codeSupport],
        references: [support.codeSupport],
    }),
    produit: one(produit, {
        fields: [historiquePreparation.codeProduit],
        references: [produit.codeProduit],
    }),
}));

// ============================================
// TYPES
// ============================================

export type Role = typeof role.$inferSelect;
export type NewRole = typeof role.$inferInsert;

export type Utilisateur = typeof utilisateur.$inferSelect;
export type NewUtilisateur = typeof utilisateur.$inferInsert;

export type Emplacement = typeof emplacement.$inferSelect;
export type NewEmplacement = typeof emplacement.$inferInsert;

export type Produit = typeof produit.$inferSelect;
export type NewProduit = typeof produit.$inferInsert;

export type TypeContenant = typeof typeContenant.$inferSelect;
export type NewTypeContenant = typeof typeContenant.$inferInsert;

export type Client = typeof client.$inferSelect;
export type NewClient = typeof client.$inferInsert;

export type Quai = typeof quai.$inferSelect;
export type NewQuai = typeof quai.$inferInsert;

export type StatutCommande = typeof statutCommande.$inferSelect;
export type NewStatutCommande = typeof statutCommande.$inferInsert;

export type Commande = typeof commande.$inferSelect;
export type NewCommande = typeof commande.$inferInsert;

export type Support = typeof support.$inferSelect;
export type NewSupport = typeof support.$inferInsert;

export type LigneSupport = typeof ligneSupport.$inferSelect;
export type NewLigneSupport = typeof ligneSupport.$inferInsert;

export type HistoriquePreparation = typeof historiquePreparation.$inferSelect;
export type NewHistoriquePreparation = typeof historiquePreparation.$inferInsert;

