import { beforeEach } from "vitest";
import { db } from "@/lib/db";
import {
  historiquePreparation,
  ligneSupport,
  support,
  commande,
  produit,
  emplacement,
  client,
  quai,
  utilisateur,
} from "@/db/schema";

/**
 * Delete all rows in FK-safe order (children before parents).
 */
export async function cleanupDatabase() {
  await db.delete(historiquePreparation);
  await db.delete(ligneSupport);
  await db.delete(support);
  await db.delete(commande);
  await db.delete(produit);
  await db.delete(emplacement);
  await db.delete(client);
  await db.delete(quai);
  await db.delete(utilisateur);
}

/**
 * Seed minimal test data: one superviseur + one preparateur (code 012).
 * Returns inserted rows so tests can reference their IDs.
 */
export async function seedTestData() {
  const [superviseur] = await db
    .insert(utilisateur)
    .values({
      codePreparateur: "001",
      roleUtilisateur: "SUPERVISEUR",
      nom: "Admin",
      prenom: "Test",
      password: "$2b$10$hashedpassword",
      actif: true,
    })
    .returning();

  const [preparateur012] = await db
    .insert(utilisateur)
    .values({
      codePreparateur: "012",
      roleUtilisateur: "PREPARATEUR",
      nom: "Martin",
      prenom: "Lucas",
      actif: true,
    })
    .returning();

  return { superviseur, preparateur012 };
}

beforeEach(async () => {
  await cleanupDatabase();
});
