/**
 * traitement.test.ts
 *
 * Full picking workflow test:
 *   preparateur 012 → commande → support EN_COURS → lignes → picking
 *
 * All API handlers are called directly (no HTTP server required).
 */
import { describe, it, expect, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import {
  utilisateur,
  client,
  commande,
  support,
  emplacement,
  produit,
  ligneSupport,
} from "@/db/schema";
import { cleanupDatabase } from "../setup";

import { GET as getActif } from "@/app/api/support/actif/route";
import { POST as updateLigne } from "@/app/api/support/update-ligne/route";
import { POST as terminerSupport } from "@/app/api/support/terminer/route";

// ─── Shared seed data ──────────────────────────────────────────────────────────

let prepId: number;
let supportId: number;
let ligne1Id: number;
let ligne2Id: number;
let ligne3Id: number;

async function seedWorkflow() {
  // 1. Preparateur code 012
  const [prep] = await db
    .insert(utilisateur)
    .values({
      codePreparateur: "012",
      roleUtilisateur: "PREPARATEUR",
      nom: "Martin",
      prenom: "Lucas",
      actif: true,
    })
    .returning();
  prepId = prep.id;

  // 2. Client
  await db.insert(client).values({ codeClient: "10001", nomClient: "Intermarché Lyon" });

  // 3. Commande assigned to prep 012
  const [cmd] = await db
    .insert(commande)
    .values({
      numeroCommande: "CMD-TEST-001",
      codeClient: "10001",
      codePreparateur: prepId,
      statut: "EN_COURS",
    })
    .returning();

  // 4. Support EN_COURS assigned to prep 012
  const [sup] = await db
    .insert(support)
    .values({
      codeCommande: cmd.codeCommande,
      codePreparateur: prepId,
      statut: "EN_COURS",
      typeContenant: "PALETTE",
      dateDebutPreparation: new Date(),
    })
    .returning();
  supportId = sup.codeSupport;

  // 5. Emplacements (zone H, allée 2)
  const [empl1] = await db
    .insert(emplacement)
    .values({ zone: "H", allee: 2, numeroEmplacement: 10, niveau: "01" })
    .returning();
  const [empl2] = await db
    .insert(emplacement)
    .values({ zone: "H", allee: 2, numeroEmplacement: 25, niveau: "00" })
    .returning();
  const [empl3] = await db
    .insert(emplacement)
    .values({ zone: "H", allee: 3, numeroEmplacement: 5, niveau: "02" })
    .returning();

  // 6. Produits avec dimensions
  await db.insert(produit).values([
    {
      codeProduit: "P001",
      designation: "Surgelé Poulet Rôti 1kg",
      hauteurCm: "20.00",
      longueurCm: "30.00",
      largeurCm: "15.00",
      codeEmplacement: empl1.codeEmplacement,
      stockDisponible: 50,
    },
    {
      codeProduit: "P002",
      designation: "Pizza Margherita 400g",
      hauteurCm: "5.00",
      longueurCm: "32.00",
      largeurCm: "32.00",
      codeEmplacement: empl2.codeEmplacement,
      stockDisponible: 100,
    },
    {
      codeProduit: "P003",
      designation: "Glace Vanille 1L",
      hauteurCm: "15.00",
      longueurCm: "10.00",
      largeurCm: "10.00",
      codeEmplacement: empl3.codeEmplacement,
      stockDisponible: 30,
    },
  ]);

  // 7. Lignes de support (ordre de prélèvement selon circuit)
  const [l1] = await db
    .insert(ligneSupport)
    .values({
      codeSupport: supportId,
      codeProduit: "P003",
      quantitePrevue: 2,
      ordrePrelevement: 1, // zone H allée 3 → premier dans circuit
      statut: "A_PRELEVER",
    })
    .returning();
  ligne1Id = l1.codeLigneSupport;

  const [l2] = await db
    .insert(ligneSupport)
    .values({
      codeSupport: supportId,
      codeProduit: "P001",
      quantitePrevue: 3,
      ordrePrelevement: 2,
      statut: "A_PRELEVER",
    })
    .returning();
  ligne2Id = l2.codeLigneSupport;

  const [l3] = await db
    .insert(ligneSupport)
    .values({
      codeSupport: supportId,
      codeProduit: "P002",
      quantitePrevue: 5,
      ordrePrelevement: 3,
      statut: "A_PRELEVER",
    })
    .returning();
  ligne3Id = l3.codeLigneSupport;
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("Workflow traitement — préparateur 012", () => {
  beforeEach(async () => {
    await cleanupDatabase();
    await seedWorkflow();
  });

  // ── GET /api/support/actif ───────────────────────────────────────────────────

  describe("GET /api/support/actif", () => {
    it("retourne les lignes du support actif triées par ordrePrelevement", async () => {
      const req = new NextRequest(
        `http://localhost:3000/api/support/actif?codePreparateur=${prepId}`,
      );
      const res = await getActif(req);
      expect(res.status).toBe(200);

      const lignes = await res.json();
      expect(Array.isArray(lignes)).toBe(true);
      expect(lignes).toHaveLength(3);

      // Tri par ordrePrelevement
      expect(lignes[0].codeLigneSupport).toBe(ligne1Id);
      expect(lignes[1].codeLigneSupport).toBe(ligne2Id);
      expect(lignes[2].codeLigneSupport).toBe(ligne3Id);
    });

    it("inclut designation, dimensions et position de chaque produit", async () => {
      const req = new NextRequest(
        `http://localhost:3000/api/support/actif?codePreparateur=${prepId}`,
      );
      const res = await getActif(req);
      const lignes = await res.json();

      const first = lignes[0];
      expect(first.designation).toBeDefined();
      expect(first.hauteurCm).toBeDefined();
      expect(first.longueurCm).toBeDefined();
      expect(first.largeurCm).toBeDefined();
      expect(first.position).toBeDefined();
      expect(first.position.zone).toBeDefined();
      expect(first.position.allee).toBeDefined();
      expect(first.typeContenant).toBe("PALETTE");
    });

    it("retourne tableau vide si aucun support EN_COURS", async () => {
      // Mettre le support en TERMINE
      const termReq = new NextRequest("http://localhost:3000/api/support/terminer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ codeSupportId: supportId }),
      });
      await terminerSupport(termReq);

      const req = new NextRequest(
        `http://localhost:3000/api/support/actif?codePreparateur=${prepId}`,
      );
      const res = await getActif(req);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(Array.isArray(data)).toBe(true);
      expect(data).toHaveLength(0);
    });

    it("retourne 400 si codePreparateur manquant", async () => {
      const req = new NextRequest("http://localhost:3000/api/support/actif");
      const res = await getActif(req);
      expect(res.status).toBe(400);
    });

    it("retourne 400 si codePreparateur invalide (non numérique)", async () => {
      const req = new NextRequest(
        "http://localhost:3000/api/support/actif?codePreparateur=abc",
      );
      const res = await getActif(req);
      expect(res.status).toBe(400);
    });
  });

  // ── POST /api/support/update-ligne — TERMINE ──────────────────────────────────

  describe("POST /api/support/update-ligne — valider un colis (TERMINE)", () => {
    it("passe la ligne à TERMINE et enregistre quantitePreparee + datePrelevement", async () => {
      const req = new NextRequest("http://localhost:3000/api/support/update-ligne", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ligneId: ligne2Id, statut: "TERMINE" }),
      });
      const res = await updateLigne(req);
      expect(res.status).toBe(200);

      const data = await res.json();
      expect(data.success).toBe(true);
      expect(data.ligne.statut).toBe("TERMINE");
      expect(data.ligne.quantitePreparee).toBe(3); // = quantitePrevue
      expect(data.ligne.datePrelevement).not.toBeNull();
    });

    it("valide les 3 lignes successivement", async () => {
      for (const ligneId of [ligne1Id, ligne2Id, ligne3Id]) {
        const req = new NextRequest("http://localhost:3000/api/support/update-ligne", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ligneId, statut: "TERMINE" }),
        });
        const res = await updateLigne(req);
        expect(res.status).toBe(200);
        const data = await res.json();
        expect(data.ligne.statut).toBe("TERMINE");
      }
    });

    it("retourne 404 pour une ligne inexistante", async () => {
      const req = new NextRequest("http://localhost:3000/api/support/update-ligne", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ligneId: 999999, statut: "TERMINE" }),
      });
      const res = await updateLigne(req);
      expect(res.status).toBe(404);
    });

    it("retourne 400 pour un statut invalide", async () => {
      const req = new NextRequest("http://localhost:3000/api/support/update-ligne", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ligneId: ligne1Id, statut: "INVALIDE" }),
      });
      const res = await updateLigne(req);
      expect(res.status).toBe(400);
    });

    it("retourne 400 si ligneId manquant", async () => {
      const req = new NextRequest("http://localhost:3000/api/support/update-ligne", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ statut: "TERMINE" }),
      });
      const res = await updateLigne(req);
      expect(res.status).toBe(400);
    });
  });

  // ── POST /api/support/update-ligne — MANQUANT ─────────────────────────────────

  describe("POST /api/support/update-ligne — déclarer un manquant", () => {
    it("déclare la totalité d'une ligne comme manquante", async () => {
      const req = new NextRequest("http://localhost:3000/api/support/update-ligne", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ligneId: ligne3Id, statut: "MANQUANT" }),
      });
      const res = await updateLigne(req);
      expect(res.status).toBe(200);

      const data = await res.json();
      expect(data.ligne.statut).toBe("MANQUANT");
      expect(data.ligne.quantiteManquante).toBe(5); // quantitePrevue = 5
      expect(data.ligne.quantitePreparee).toBe(0);
    });

    it("déclare une quantité partielle manquante (2 sur 3)", async () => {
      const req = new NextRequest("http://localhost:3000/api/support/update-ligne", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ligneId: ligne2Id, statut: "MANQUANT", quantiteManquante: 2 }),
      });
      const res = await updateLigne(req);
      expect(res.status).toBe(200);

      const data = await res.json();
      expect(data.ligne.statut).toBe("MANQUANT");
      expect(data.ligne.quantiteManquante).toBe(2);
      expect(data.ligne.quantitePreparee).toBe(1); // 3 - 2
    });
  });

  // ── POST /api/support/terminer ────────────────────────────────────────────────

  describe("POST /api/support/terminer", () => {
    it("passe le support à TERMINE et enregistre dateFinPreparation", async () => {
      const req = new NextRequest("http://localhost:3000/api/support/terminer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ codeSupportId: supportId }),
      });
      const res = await terminerSupport(req);
      expect(res.status).toBe(200);

      const data = await res.json();
      expect(data.success).toBe(true);
      expect(data.support.statut).toBe("TERMINE");
      expect(data.support.dateFinPreparation).not.toBeNull();
    });

    it("retourne 404 pour un support inexistant", async () => {
      const req = new NextRequest("http://localhost:3000/api/support/terminer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ codeSupportId: 999999 }),
      });
      const res = await terminerSupport(req);
      expect(res.status).toBe(404);
    });

    it("retourne 400 si codeSupportId manquant", async () => {
      const req = new NextRequest("http://localhost:3000/api/support/terminer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const res = await terminerSupport(req);
      expect(res.status).toBe(400);
    });

    it("après terminer, le support n'est plus retourné par /actif", async () => {
      // Terminer le support
      const termReq = new NextRequest("http://localhost:3000/api/support/terminer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ codeSupportId: supportId }),
      });
      await terminerSupport(termReq);

      // Vérifier que /actif ne le remonte plus
      const actifReq = new NextRequest(
        `http://localhost:3000/api/support/actif?codePreparateur=${prepId}`,
      );
      const actifRes = await getActif(actifReq);
      const lignes = await actifRes.json();
      expect(lignes).toHaveLength(0);
    });
  });

  // ── Workflow complet de bout en bout ──────────────────────────────────────────

  describe("Workflow complet — 3 colis pour prep 012", () => {
    it("valide 2 lignes, déclare 1 manquant, termine le support", async () => {
      // Valider ligne 1
      await updateLigne(
        new NextRequest("http://localhost:3000/api/support/update-ligne", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ligneId: ligne1Id, statut: "TERMINE" }),
        }),
      );

      // Valider ligne 2
      await updateLigne(
        new NextRequest("http://localhost:3000/api/support/update-ligne", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ligneId: ligne2Id, statut: "TERMINE" }),
        }),
      );

      // Déclarer ligne 3 manquante (3 sur 5 manquants)
      const manqRes = await updateLigne(
        new NextRequest("http://localhost:3000/api/support/update-ligne", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ligneId: ligne3Id, statut: "MANQUANT", quantiteManquante: 3 }),
        }),
      );
      const manqData = await manqRes.json();
      expect(manqData.ligne.quantitePreparee).toBe(2); // 5 - 3

      // Terminer le support
      const termRes = await terminerSupport(
        new NextRequest("http://localhost:3000/api/support/terminer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ codeSupportId: supportId }),
        }),
      );
      const termData = await termRes.json();
      expect(termData.support.statut).toBe("TERMINE");

      // /actif ne retourne plus rien
      const actifRes = await getActif(
        new NextRequest(
          `http://localhost:3000/api/support/actif?codePreparateur=${prepId}`,
        ),
      );
      expect(await actifRes.json()).toHaveLength(0);
    });
  });
});
