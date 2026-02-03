import { beforeEach } from "vitest";
import { db } from "@/lib/db";
import { utilisateur, role } from "@/db/schema";

// Nettoyer la base de données avant chaque test
export async function cleanupDatabase() {
  await db.delete(utilisateur);
  await db.delete(role);
}

// Créer des données de test
export async function seedTestData() {
  // Créer des rôles de test
  const roles = await db
    .insert(role)
    .values([
      { designation: "Superviseur" },
      { designation: "Préparateur" },
    ])
    .returning();

  return { roles };
}

// Nettoyer la base de données avant chaque test
beforeEach(async () => {
  await cleanupDatabase();
});
