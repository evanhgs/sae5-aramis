import { describe, it, expect, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { utilisateur } from "@/db/schema";
import { cleanupDatabase } from "../setup";

import { GET as getUsers, POST as createUser } from "@/app/api/users/route";
import {
  GET as getUserByCode,
  PUT as updateUser,
  DELETE as deleteUser,
} from "@/app/api/users/[codePrepa]/route";

describe("API Users Handlers", () => {
  beforeEach(async () => {
    await cleanupDatabase();
  });

  // ─── POST /api/users ────────────────────────────────────────────────────────

  describe("POST /api/users", () => {
    it("crée un préparateur avec nom et prénom", async () => {
      const req = new NextRequest("http://localhost:3000/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roleUtilisateur: "PREPARATEUR", nom: "Dupont", prenom: "Jean" }),
      });

      const res = await createUser(req);
      expect(res.status).toBe(201);

      const user = await res.json();
      expect(user).toHaveProperty("id");
      expect(user.nom).toBe("Dupont");
      expect(user.prenom).toBe("Jean");
      expect(user.roleUtilisateur).toBe("PREPARATEUR");
      // codePreparateur auto-generated as 3-char string
      expect(user.codePreparateur).toMatch(/^\d{3}$/);
    });

    it("crée un superviseur", async () => {
      const req = new NextRequest("http://localhost:3000/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roleUtilisateur: "SUPERVISEUR", nom: "Chef", prenom: "Marie" }),
      });

      const res = await createUser(req);
      expect(res.status).toBe(201);
      const user = await res.json();
      expect(user.roleUtilisateur).toBe("SUPERVISEUR");
    });

    it("rejette si nom manquant", async () => {
      const req = new NextRequest("http://localhost:3000/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roleUtilisateur: "PREPARATEUR", prenom: "Jean" }),
      });

      const res = await createUser(req);
      expect(res.status).toBe(400);
      const err = await res.json();
      expect(err.error).toBeDefined();
    });

    it("rejette si prenom manquant", async () => {
      const req = new NextRequest("http://localhost:3000/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roleUtilisateur: "PREPARATEUR", nom: "Dupont" }),
      });

      const res = await createUser(req);
      expect(res.status).toBe(400);
    });

    it("rejette si roleUtilisateur invalide", async () => {
      const req = new NextRequest("http://localhost:3000/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roleUtilisateur: "UNKNOWN", nom: "X", prenom: "Y" }),
      });

      const res = await createUser(req);
      expect(res.status).toBe(400);
    });
  });

  // ─── GET /api/users ──────────────────────────────────────────────────────────

  describe("GET /api/users", () => {
    beforeEach(async () => {
      await db.insert(utilisateur).values([
        { codePreparateur: "011", roleUtilisateur: "PREPARATEUR", nom: "User1", prenom: "Test1", actif: true },
        { codePreparateur: "022", roleUtilisateur: "PREPARATEUR", nom: "User2", prenom: "Test2", actif: true },
        { codePreparateur: "033", roleUtilisateur: "SUPERVISEUR", nom: "Sup",   prenom: "Test3", actif: true },
      ]);
    });

    it("retourne tous les utilisateurs", async () => {
      const req = new NextRequest("http://localhost:3000/api/users", { method: "GET" });
      const res = await getUsers(req);
      expect(res.status).toBe(200);

      const users = await res.json();
      expect(Array.isArray(users)).toBe(true);
      expect(users.length).toBeGreaterThanOrEqual(3);
      expect(users[0]).toHaveProperty("id");
      expect(users[0]).toHaveProperty("codePreparateur");
      expect(users[0]).toHaveProperty("roleUtilisateur");
    });

    it("filtre par roleUtilisateur=PREPARATEUR", async () => {
      const req = new NextRequest(
        "http://localhost:3000/api/users?roleUtilisateur=PREPARATEUR",
        { method: "GET" },
      );
      const res = await getUsers(req);
      expect(res.status).toBe(200);

      const users = await res.json();
      expect(Array.isArray(users)).toBe(true);
      expect(users.every((u: { roleUtilisateur: string }) => u.roleUtilisateur === "PREPARATEUR")).toBe(true);
    });

    it("retourne 404 pour code_utilisateur inexistant", async () => {
      const req = new NextRequest(
        "http://localhost:3000/api/users?code_utilisateur=99999",
        { method: "GET" },
      );
      const res = await getUsers(req);
      expect(res.status).toBe(404);
    });
  });

  // ─── GET /api/users/[codePrepa] ───────────────────────────────────────────────

  describe("GET /api/users/[codePrepa]", () => {
    beforeEach(async () => {
      await db.insert(utilisateur).values({
        codePreparateur: "042",
        roleUtilisateur: "PREPARATEUR",
        nom: "Leblanc",
        prenom: "Pierre",
        actif: true,
      });
    });

    it("retourne l'utilisateur par codePreparateur", async () => {
      const req = new NextRequest("http://localhost:3000/api/users/042", { method: "GET" });
      const res = await getUserByCode(req, { params: Promise.resolve({ codePrepa: "042" }) });

      expect(res.status).toBe(200);
      const user = await res.json();
      expect(user.codePreparateur).toBe("042");
      expect(user.nom).toBe("Leblanc");
    });

    it("retourne 404 pour un code inexistant", async () => {
      const req = new NextRequest("http://localhost:3000/api/users/999", { method: "GET" });
      const res = await getUserByCode(req, { params: Promise.resolve({ codePrepa: "999" }) });
      expect(res.status).toBe(404);
    });

    it("retourne 400 pour un code invalide (< 3 chars)", async () => {
      const req = new NextRequest("http://localhost:3000/api/users/ab", { method: "GET" });
      const res = await getUserByCode(req, { params: Promise.resolve({ codePrepa: "ab" }) });
      expect(res.status).toBe(400);
    });
  });

  // ─── PUT /api/users/[codePrepa] ───────────────────────────────────────────────

  describe("PUT /api/users/[codePrepa]", () => {
    beforeEach(async () => {
      await db.insert(utilisateur).values({
        codePreparateur: "055",
        roleUtilisateur: "PREPARATEUR",
        nom: "Original",
        prenom: "Prénom",
        actif: true,
      });
    });

    it("met à jour le nom et prénom", async () => {
      const req = new NextRequest("http://localhost:3000/api/users/055", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nom: "Modifié", prenom: "Nouveau" }),
      });
      const res = await updateUser(req, { params: Promise.resolve({ codePrepa: "055" }) });

      expect(res.status).toBe(200);
      const user = await res.json();
      expect(user.nom).toBe("Modifié");
      expect(user.prenom).toBe("Nouveau");
    });

    it("met à jour seulement les champs fournis (prénom intact)", async () => {
      const req = new NextRequest("http://localhost:3000/api/users/055", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nom: "NouveauNom" }),
      });
      const res = await updateUser(req, { params: Promise.resolve({ codePrepa: "055" }) });

      expect(res.status).toBe(200);
      const user = await res.json();
      expect(user.nom).toBe("NouveauNom");
      expect(user.prenom).toBe("Prénom"); // unchanged
    });

    it("met à jour actif=false", async () => {
      const req = new NextRequest("http://localhost:3000/api/users/055", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actif: false }),
      });
      const res = await updateUser(req, { params: Promise.resolve({ codePrepa: "055" }) });

      expect(res.status).toBe(200);
      const user = await res.json();
      expect(user.actif).toBe(false);
    });

    it("retourne 404 pour un code inexistant", async () => {
      const req = new NextRequest("http://localhost:3000/api/users/999", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nom: "X" }),
      });
      const res = await updateUser(req, { params: Promise.resolve({ codePrepa: "999" }) });
      expect(res.status).toBe(404);
    });
  });

  // ─── DELETE /api/users/[codePrepa] ────────────────────────────────────────────

  describe("DELETE /api/users/[codePrepa]", () => {
    it("supprime l'utilisateur", async () => {
      await db.insert(utilisateur).values({
        codePreparateur: "077",
        roleUtilisateur: "PREPARATEUR",
        nom: "ASupprimer",
        prenom: "User",
        actif: true,
      });

      const req = new NextRequest("http://localhost:3000/api/users/077", { method: "DELETE" });
      const res = await deleteUser(req, { params: Promise.resolve({ codePrepa: "077" }) });

      expect(res.status).toBe(200);
      const result = await res.json();
      expect(result.message).toContain("supprimé");

      // confirm gone
      const checkReq = new NextRequest("http://localhost:3000/api/users/077", { method: "GET" });
      const checkRes = await getUserByCode(checkReq, { params: Promise.resolve({ codePrepa: "077" }) });
      expect(checkRes.status).toBe(404);
    });

    it("retourne 404 pour un code inexistant", async () => {
      const req = new NextRequest("http://localhost:3000/api/users/999", { method: "DELETE" });
      const res = await deleteUser(req, { params: Promise.resolve({ codePrepa: "999" }) });
      expect(res.status).toBe(404);
    });

    it("retourne 400 pour un code invalide", async () => {
      const req = new NextRequest("http://localhost:3000/api/users/ab", { method: "DELETE" });
      const res = await deleteUser(req, { params: Promise.resolve({ codePrepa: "ab" }) });
      expect(res.status).toBe(400);
    });
  });
});
