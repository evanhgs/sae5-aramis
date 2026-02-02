import { pgTable, serial, varchar, integer, boolean, timestamp, char } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// Table des rôles utilisateurs
export const role = pgTable("role", {
  codeRole: serial("code_role").primaryKey(),
  designation: varchar("designation", { length: 50 }).notNull().unique(),
});

// Table des utilisateurs (préparateurs, superviseurs)
export const utilisateur = pgTable("utilisateur", {
  codeUtilisateur: serial("code_utilisateur").primaryKey(),
  codeRole: integer("code_role").notNull().references(() => role.codeRole),
  nom: varchar("nom", { length: 100 }).notNull(),
  prenom: varchar("prenom", { length: 100 }),
  codePreparateur: char("code_preparateur", { length: 3 }),
  actif: boolean("actif").default(true).notNull(),
  dateCreation: timestamp("date_creation").defaultNow().notNull(),
});

// Relations
export const roleRelations = relations(role, ({ many }) => ({
  utilisateurs: many(utilisateur),
}));

export const utilisateurRelations = relations(utilisateur, ({ one }) => ({
  role: one(role, {
    fields: [utilisateur.codeRole],
    references: [role.codeRole],
  }),
}));

// Types pour TypeScript
export type Role = typeof role.$inferSelect;
export type NewRole = typeof role.$inferInsert;
export type Utilisateur = typeof utilisateur.$inferSelect;
export type NewUtilisateur = typeof utilisateur.$inferInsert;
