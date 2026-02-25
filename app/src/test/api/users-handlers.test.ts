import { describe, it, expect, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { utilisateur, role } from "@/db/schema";
import { cleanupDatabase, seedTestData } from "../setup";

// Importer les handlers directement
import { GET as getUsers, POST as createUser } from "@/app/api/users/route";
import {
  GET as getUserById,
  PUT as updateUser,
  DELETE as deleteUser,
} from "@/app/api/users/[codePrepa]/route";

describe("API Users Handlers", () => {
  let testRoles: typeof role.$inferSelect[];

  beforeEach(async () => {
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

      const request = new NextRequest("http://localhost:3000/api/users", {
        method: "POST",
        body: JSON.stringify(newUser),
        headers: {
          "Content-Type": "application/json",
        },
      });

      const response = await createUser(request);
      expect(response.status).toBe(201);

      const user = await response.json();
      expect(user).toHaveProperty("codeUtilisateur");
      expect(user.nom).toBe(newUser.nom);
      expect(user.prenom).toBe(newUser.prenom);
      expect(user.codePreparateur).toBe(newUser.codePreparateur);
      expect(user.actif).toBe(true);
    });

    it("devrait créer un utilisateur sans code_preparateur", async () => {
      const newUser = {
        codeRole: testRoles[0].codeRole,
        nom: "Martin",
        prenom: "Marie",
        actif: true,
      };

      const request = new NextRequest("http://localhost:3000/api/users", {
        method: "POST",
        body: JSON.stringify(newUser),
        headers: {
          "Content-Type": "application/json",
        },
      });

      const response = await createUser(request);
      expect(response.status).toBe(201);

      const user = await response.json();
      expect(user.nom).toBe(newUser.nom);
      expect(user.codePreparateur).toBeNull();
    });

    it("devrait rejeter un utilisateur sans nom", async () => {
      const invalidUser = {
        codeRole: testRoles[0].codeRole,
      };

      const request = new NextRequest("http://localhost:3000/api/users", {
        method: "POST",
        body: JSON.stringify(invalidUser),
        headers: {
          "Content-Type": "application/json",
        },
      });

      const response = await createUser(request);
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

      const request = new NextRequest("http://localhost:3000/api/users", {
        method: "POST",
        body: JSON.stringify(invalidUser),
        headers: {
          "Content-Type": "application/json",
        },
      });

      const response = await createUser(request);
      expect(response.status).toBe(400);

      const error = await response.json();
      expect(error.error).toContain("3 chiffres");
    });
  });

  describe("GET /api/users", () => {
    beforeEach(async () => {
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
      ]);
    });

    it("devrait récupérer tous les utilisateurs", async () => {
      const request = new NextRequest("http://localhost:3000/api/users", {
        method: "GET",
      });

      const response = await getUsers(request);
      expect(response.status).toBe(200);

      const users = await response.json();
      expect(Array.isArray(users)).toBe(true);
      expect(users.length).toBeGreaterThanOrEqual(2);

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

      const request = new NextRequest(
        `http://localhost:3000/api/users?code_utilisateur=${userId}`,
        {
          method: "GET",
        }
      );

      const response = await getUsers(request);
      expect(response.status).toBe(200);

      const user = await response.json();
      expect(user.codeUtilisateur).toBe(userId);
      expect(user.nom).toBe("Specific");
    });

    it("devrait retourner 404 pour un utilisateur inexistant", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/users?code_utilisateur=99999",
        {
          method: "GET",
        }
      );

      const response = await getUsers(request);
      expect(response.status).toBe(404);

      const error = await response.json();
      expect(error.error).toContain("non trouvé");
    });
  });

  describe("GET /api/users/[codePrepa]", () => {
    it("devrait récupérer un utilisateur par ID", async () => {
      const createdUser = await db.insert(utilisateur).values({
        codeRole: testRoles[0].codeRole,
        nom: "GetUser",
        prenom: "Test",
        codePreparateur: "456",
      }).returning();

      const userId = createdUser[0].codeUtilisateur;

      const request = new NextRequest(
        `http://localhost:3000/api/users/${userId}`,
        {
          method: "GET",
        }
      );

      const response = await getUserById(request, {
        params: Promise.resolve({ codePrepa: userId.toString() }),
      });
      expect(response.status).toBe(200);

      const user = await response.json();
      expect(user.codeUtilisateur).toBe(userId);
      expect(user.nom).toBe("GetUser");
      expect(user.codePreparateur).toBe("456");
      expect(user).toHaveProperty("role");
    });

    it("devrait retourner 404 pour un ID inexistant", async () => {
      const request = new NextRequest("http://localhost:3000/api/users/99999", {
        method: "GET",
      });

      const response = await getUserById(request, {
        params: Promise.resolve({ codePrepa: "99999" }),
      });
      expect(response.status).toBe(404);

      const error = await response.json();
      expect(error.error).toContain("non trouvé");
    });

    it("devrait retourner 400 pour un ID invalide", async () => {
      const request = new NextRequest("http://localhost:3000/api/users/invalid", {
        method: "GET",
      });

      const response = await getUserById(request, {
        params: Promise.resolve({ codePrepa: "invalid" }),
      });
      expect(response.status).toBe(400);

      const error = await response.json();
      expect(error.error).toContain("invalide");
    });
  });

  describe("PUT /api/users/[codePrepa]", () => {
    it("devrait mettre à jour un utilisateur", async () => {
      const createdUser = await db.insert(utilisateur).values({
        codeRole: testRoles[0].codeRole,
        nom: "UpdateUser",
        prenom: "Original",
        actif: true,
      }).returning();

      const userId = createdUser[0].codeUtilisateur;

      const updateData = {
        nom: "UpdatedName",
        prenom: "UpdatedPrenom",
        actif: false,
      };

      const request = new NextRequest(
        `http://localhost:3000/api/users/${userId}`,
        {
          method: "PUT",
          body: JSON.stringify(updateData),
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      const response = await updateUser(request, {
        params: Promise.resolve({ id: userId.toString() }),
      });
      expect(response.status).toBe(200);

      const updatedUser = await response.json();
      expect(updatedUser.nom).toBe(updateData.nom);
      expect(updatedUser.prenom).toBe(updateData.prenom);
      expect(updatedUser.actif).toBe(false);
    });

    it("devrait mettre à jour seulement les champs fournis", async () => {
      const createdUser = await db.insert(utilisateur).values({
        codeRole: testRoles[0].codeRole,
        nom: "Original",
        prenom: "KeepThis",
        actif: true,
      }).returning();

      const userId = createdUser[0].codeUtilisateur;

      // Mettre à jour seulement le nom
      const updateData = {
        nom: "PartiallyUpdated",
      };

      const request = new NextRequest(
        `http://localhost:3000/api/users/${userId}`,
        {
          method: "PUT",
          body: JSON.stringify(updateData),
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      const response = await updateUser(request, {
        params: Promise.resolve({ id: userId.toString() }),
      });
      expect(response.status).toBe(200);

      const updatedUser = await response.json();
      expect(updatedUser.nom).toBe(updateData.nom);
      expect(updatedUser.prenom).toBe("KeepThis"); // Doit rester inchangé
    });

    it("devrait retourner 404 pour un utilisateur inexistant", async () => {
      const updateData = {
        nom: "Test",
      };

      const request = new NextRequest("http://localhost:3000/api/users/99999", {
        method: "PUT",
        body: JSON.stringify(updateData),
        headers: {
          "Content-Type": "application/json",
        },
      });

      const response = await updateUser(request, {
        params: Promise.resolve({ id: "99999" }),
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

      const request = new NextRequest(
        `http://localhost:3000/api/users/${userIdToDelete}`,
        {
          method: "DELETE",
        }
      );

      const response = await deleteUser(request, {
        params: Promise.resolve({ id: userIdToDelete.toString() }),
      });
      expect(response.status).toBe(200);

      const result = await response.json();
      expect(result.message).toContain("supprimé");

      // Vérifier que l'utilisateur n'existe plus
      const checkRequest = new NextRequest(
        `http://localhost:3000/api/users/${userIdToDelete}`,
        {
          method: "GET",
        }
      );

      const checkResponse = await getUserById(checkRequest, {
        params: Promise.resolve({ codePrepa: userIdToDelete.toString() }),
      });
      expect(checkResponse.status).toBe(404);
    });

    it("devrait retourner 404 pour un utilisateur inexistant", async () => {
      const request = new NextRequest("http://localhost:3000/api/users/99999", {
        method: "DELETE",
      });

      const response = await deleteUser(request, {
        params: Promise.resolve({ id: "99999" }),
      });
      expect(response.status).toBe(404);

      const error = await response.json();
      expect(error.error).toContain("non trouvé");
    });
  });
});
