import { describe, it, expect, beforeAll } from "vitest";
import { db } from "@/lib/db";
import { utilisateur, role } from "@/db/schema";
import { seedTestData, cleanupDatabase } from "../setup";

// changer la config de db
const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:3000";

describe("API Users", () => {
  let testRoles: typeof role.$inferSelect[];
  let testUserId: number;

  beforeAll(async () => {
    await cleanupDatabase();
    const seeded = await seedTestData();
    testRoles = seeded.roles;
  });

  describe("POST /api/users", () => {
    it("devrait créer un nouvel utilisateur avec tous les champs", async () => {
      const newUser = {
        codeRole: testRoles[0].codeRole,
        nom: "Dupont",
        prenom: "Jean",
        codePreparateur: "123",
        actif: true,
      };

      const response = await fetch(`${BASE_URL}/api/users`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newUser),
      });

      expect(response.status).toBe(201);
      const user = await response.json();
      expect(user).toHaveProperty("codeUtilisateur");
      expect(user.nom).toBe(newUser.nom);
      expect(user.prenom).toBe(newUser.prenom);
      expect(user.codePreparateur).toBe(newUser.codePreparateur);
      expect(user.actif).toBe(true);
      expect(user.codeRole).toBe(newUser.codeRole);
      testUserId = user.codeUtilisateur;
    });

    it("devrait créer un utilisateur sans code_preparateur", async () => {
      const newUser = {
        codeRole: testRoles[0].codeRole,
        nom: "Martin",
        prenom: "Marie",
        actif: true,
      };

      const response = await fetch(`${BASE_URL}/api/users`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newUser),
      });

      expect(response.status).toBe(201);
      const user = await response.json();
      expect(user.nom).toBe(newUser.nom);
      expect(user.codePreparateur).toBeNull();
    });

    it("devrait rejeter un utilisateur sans nom", async () => {
      const invalidUser = {
        codeRole: testRoles[0].codeRole,
      };

      const response = await fetch(`${BASE_URL}/api/users`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(invalidUser),
      });

      expect(response.status).toBe(400);
      const error = await response.json();
      expect(error.error).toContain("requis");
    });

    it("devrait rejeter un code_preparateur invalide", async () => {
      const invalidUser = {
        codeRole: testRoles[0].codeRole,
        nom: "Test",
        codePreparateur: "12", // Doit être 3 chiffres
      };

      const response = await fetch(`${BASE_URL}/api/users`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(invalidUser),
      });

      expect(response.status).toBe(400);
      const error = await response.json();
      expect(error.error).toContain("3 chiffres");
    });

    it("devrait rejeter un code_preparateur dupliqué", async () => {
      // Créer le premier utilisateur
      await db.insert(utilisateur).values({
        codeRole: testRoles[0].codeRole,
        nom: "Premier",
        codePreparateur: "999",
      });

      // Essayer de créer un deuxième avec le même code
      const duplicateUser = {
        codeRole: testRoles[0].codeRole,
        nom: "Deuxième",
        codePreparateur: "999",
      };

      const response = await fetch(`${BASE_URL}/api/users`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(duplicateUser),
      });

      expect(response.status).toBe(409);
      const error = await response.json();
      expect(error.error).toContain("existe déjà");
    });
  });

  describe("GET /api/users", () => {
    beforeAll(async () => {
      // Créer quelques utilisateurs de test
      await db.insert(utilisateur).values([
        {
          codeRole: testRoles[0].codeRole,
          nom: "User1",
          prenom: "Test1",
          actif: true,
        },
        {
          codeRole: testRoles[1].codeRole,
          nom: "User2",
          prenom: "Test2",
          codePreparateur: "001",
          actif: true,
        },
        {
          codeRole: testRoles[0].codeRole,
          nom: "User3",
          prenom: "Test3",
          actif: false,
        },
      ]);
    });

    it("devrait récupérer tous les utilisateurs", async () => {
      const response = await fetch(`${BASE_URL}/api/users`);

      expect(response.status).toBe(200);
      const users = await response.json();
      expect(Array.isArray(users)).toBe(true);
      expect(users.length).toBeGreaterThanOrEqual(3);

      // Vérifier la structure d'un utilisateur
      if (users.length > 0) {
        expect(users[0]).toHaveProperty("codeUtilisateur");
        expect(users[0]).toHaveProperty("nom");
        expect(users[0]).toHaveProperty("codeRole");
        expect(users[0]).toHaveProperty("role");
      }
    });

    it("devrait récupérer un utilisateur spécifique par code_utilisateur", async () => {
      // Créer un utilisateur et récupérer son ID
      const createdUser = await db.insert(utilisateur).values({
        codeRole: testRoles[0].codeRole,
        nom: "Specific",
        prenom: "User",
      }).returning();

      const userId = createdUser[0].codeUtilisateur;

      const response = await fetch(
        `${BASE_URL}/api/users?code_utilisateur=${userId}`
      );

      expect(response.status).toBe(200);
      const user = await response.json();
      expect(user.codeUtilisateur).toBe(userId);
      expect(user.nom).toBe("Specific");
    });

    it("devrait retourner 404 pour un utilisateur inexistant", async () => {
      const response = await fetch(
        `${BASE_URL}/api/users?code_utilisateur=99999`
      );

      expect(response.status).toBe(404);
      const error = await response.json();
      expect(error.error).toContain("non trouvé");
    });
  });

  describe("GET /api/users/[codePrepa]", () => {
    let userId: number;

    beforeAll(async () => {
      const createdUser = await db.insert(utilisateur).values({
        codeRole: testRoles[0].codeRole,
        nom: "GetUser",
        prenom: "Test",
        codePreparateur: "456",
      }).returning();
      userId = createdUser[0].codeUtilisateur;
    });

    it("devrait récupérer un utilisateur par ID", async () => {
      const response = await fetch(`${BASE_URL}/api/users/${userId}`);

      expect(response.status).toBe(200);
      const user = await response.json();
      expect(user.codeUtilisateur).toBe(userId);
      expect(user.nom).toBe("GetUser");
      expect(user.codePreparateur).toBe("456");
      expect(user).toHaveProperty("role");
    });

    it("devrait retourner 404 pour un ID inexistant", async () => {
      const response = await fetch(`${BASE_URL}/api/users/99999`);

      expect(response.status).toBe(404);
      const error = await response.json();
      expect(error.error).toContain("non trouvé");
    });

    it("devrait retourner 400 pour un ID invalide", async () => {
      const response = await fetch(`${BASE_URL}/api/users/invalid`);

      expect(response.status).toBe(400);
      const error = await response.json();
      expect(error.error).toContain("invalide");
    });
  });

  describe("PUT /api/users/[codePrepa]", () => {
    let userId: number;

    beforeAll(async () => {
      const createdUser = await db.insert(utilisateur).values({
        codeRole: testRoles[0].codeRole,
        nom: "UpdateUser",
        prenom: "Original",
        actif: true,
      }).returning();
      userId = createdUser[0].codeUtilisateur;
    });

    it("devrait mettre à jour un utilisateur", async () => {
      const updateData = {
        nom: "UpdatedName",
        prenom: "UpdatedPrenom",
        actif: false,
      };

      const response = await fetch(`${BASE_URL}/api/users/${userId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updateData),
      });

      expect(response.status).toBe(200);
      const updatedUser = await response.json();
      expect(updatedUser.nom).toBe(updateData.nom);
      expect(updatedUser.prenom).toBe(updateData.prenom);
      expect(updatedUser.actif).toBe(false);
    });

    it("devrait mettre à jour seulement les champs fournis", async () => {
      // Récupérer l'utilisateur actuel
      const currentResponse = await fetch(`${BASE_URL}/api/users/${userId}`);
      const currentUser = await currentResponse.json();

      // Mettre à jour seulement le nom
      const updateData = {
        nom: "PartiallyUpdated",
      };

      const response = await fetch(`${BASE_URL}/api/users/${userId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updateData),
      });

      expect(response.status).toBe(200);
      const updatedUser = await response.json();
      expect(updatedUser.nom).toBe(updateData.nom);
      // Les autres champs doivent rester inchangés
      expect(updatedUser.prenom).toBe(currentUser.prenom);
    });

    it("devrait mettre à jour le code_preparateur", async () => {
      const updateData = {
        codePreparateur: "789",
      };

      const response = await fetch(`${BASE_URL}/api/users/${userId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updateData),
      });

      expect(response.status).toBe(200);
      const updatedUser = await response.json();
      expect(updatedUser.codePreparateur).toBe("789");
    });

    it("devrait rejeter un code_preparateur invalide", async () => {
      const updateData = {
        codePreparateur: "12", // Invalide
      };

      const response = await fetch(`${BASE_URL}/api/users/${userId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updateData),
      });

      expect(response.status).toBe(400);
      const error = await response.json();
      expect(error.error).toContain("3 chiffres");
    });

    it("devrait retourner 404 pour un utilisateur inexistant", async () => {
      const updateData = {
        nom: "Test",
      };

      const response = await fetch(`${BASE_URL}/api/users/99999`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updateData),
      });

      expect(response.status).toBe(404);
      const error = await response.json();
      expect(error.error).toContain("non trouvé");
    });
  });

  describe("DELETE /api/users/[codePrepa]", () => {
    it("devrait supprimer un utilisateur", async () => {
      // Créer un utilisateur à supprimer
      const createdUser = await db.insert(utilisateur).values({
        codeRole: testRoles[0].codeRole,
        nom: "ToDelete",
        prenom: "User",
      }).returning();
      const userIdToDelete = createdUser[0].codeUtilisateur;

      const response = await fetch(`${BASE_URL}/api/users/${userIdToDelete}`, {
        method: "DELETE",
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result.message).toContain("supprimé");

      // Vérifier que l'utilisateur n'existe plus
      const checkResponse = await fetch(`${BASE_URL}/api/users/${userIdToDelete}`);
      expect(checkResponse.status).toBe(404);
    });

    it("devrait retourner 404 pour un utilisateur inexistant", async () => {
      const response = await fetch(`${BASE_URL}/api/users/99999`, {
        method: "DELETE",
      });

      expect(response.status).toBe(404);
      const error = await response.json();
      expect(error.error).toContain("non trouvé");
    });

    it("devrait retourner 400 pour un ID invalide", async () => {
      const response = await fetch(`${BASE_URL}/api/users/invalid`, {
        method: "DELETE",
      });

      expect(response.status).toBe(400);
      const error = await response.json();
      expect(error.error).toContain("invalide");
    });
  });
});
