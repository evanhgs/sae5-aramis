import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  client,
  commande,
  emplacement,
  produit,
  support,
  ligneSupport,
} from "@/db/schema";
import { and, eq } from "drizzle-orm";

// ─── Warehouse circuit sort order ────────────────────────────────────────────
// Zone I: aisles 8→5 (descending), slots 1→144 (ascending)
// Zone H: aisles 4→1 (descending), slots 1→144 (ascending)
function computeSortOrder(zone: string, aisle: number, slot: number): number {
  const MAX_SLOTS = 144;
  const MAX_AISLES_I = 4;
  if (zone === "I") {
    return (8 - aisle) * MAX_SLOTS + (slot - 1);
  }
  return MAX_AISLES_I * MAX_SLOTS + (4 - aisle) * MAX_SLOTS + (slot - 1);
}

// ─── CSV parser ───────────────────────────────────────────────────────────────
// Expects a tab-separated file exported by the WMS.
// Columns: N° Support | Codemb | Cliliv | Nomcli | ITM 8 | Désignation | Nb Colis | Z | All | Dpl | Niv
type CsvRow = {
  numeroSupport: string;
  codeClient: string;   // Cliliv, 5-char
  nomClient: string;    // Nomcli
  codeProduit: string;  // ITM 8
  designation: string;  // Désignation
  nbColis: number;      // Nb Colis
  zone: string;         // Z
  allee: number;        // All
  dpl: number;          // Dpl (emplacement number)
  niveau: string;       // Niv, zero-padded to 2 chars
};

function parseCsv(text: string): CsvRow[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) return [];

  // Detect separator: tab, semicolon, or multiple spaces
  const header = lines[0];
  const sep = header.includes("\t") ? /\t/ : header.includes(";") ? /;/ : /\s{2,}/;

  const headers = header.split(sep).map((h) => h.trim());

  const idx = (names: string[]): number => {
    for (const name of names) {
      const i = headers.findIndex((h) => h.toLowerCase().includes(name.toLowerCase()));
      if (i !== -1) return i;
    }
    return -1;
  };

  const COL = {
    num:  idx(["N° Support", "support"]),
    cli:  idx(["Cliliv"]),
    nom:  idx(["Nomcli"]),
    itm:  idx(["ITM"]),
    des:  idx(["Désignation", "Designation"]),
    nb:   idx(["Nb Colis", "Colis"]),
    z:    idx(["Z"]),
    all:  idx(["All"]),
    dpl:  idx(["Dpl"]),
    niv:  idx(["Niv"]),
  };

  const rows: CsvRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(sep).map((c) => c.trim());

    const numStr = COL.num >= 0 ? (cols[COL.num] ?? "") : "";
    if (!numStr) continue; // skip blank/separator rows

    const zone = COL.z >= 0 ? (cols[COL.z] ?? "") : "";
    const dpl  = COL.dpl >= 0 ? (Number.parseInt(cols[COL.dpl] ?? "0") || 0) : 0;
    const niv  = String(COL.niv >= 0 ? Number.parseInt(cols[COL.niv] ?? "0") || 0 : 0).padStart(2, "0");

    // Pad client code to exactly 5 chars (right-pad with spaces, then trim to 5)
    const rawClient = COL.cli >= 0 ? (cols[COL.cli] ?? "").trim() : "";
    const codeClient = rawClient.padEnd(5, " ").slice(0, 5);

    rows.push({
      numeroSupport: numStr,
      codeClient,
      nomClient:    COL.nom >= 0 ? (cols[COL.nom] ?? "").trim() : "",
      codeProduit:  COL.itm >= 0 ? (cols[COL.itm] ?? "").trim() : "",
      designation:  COL.des >= 0 ? (cols[COL.des] ?? "").trim() : "",
      nbColis:      COL.nb  >= 0 ? (Number.parseInt(cols[COL.nb] ?? "1") || 1) : 1,
      zone,
      allee:  COL.all >= 0 ? (Number.parseInt(cols[COL.all] ?? "0") || 0) : 0,
      dpl,
      niveau: niv,
    });
  }

  return rows;
}

// ─── Route handler ────────────────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const typeContenantParam = (formData.get("typeContenant") as string) ?? "PALETTE";
    const typeContenantValue = typeContenantParam === "COMBI" ? "COMBI" as const : "PALETTE" as const;

    if (!file) {
      return NextResponse.json({ error: "Fichier CSV requis" }, { status: 400 });
    }

    const text = await file.text();
    const rows = parseCsv(text);

    if (rows.length === 0) {
      return NextResponse.json(
        { error: "Fichier vide ou format non reconnu (séparateur tabulation attendu)" },
        { status: 400 },
      );
    }

    let createdSupports = 0;
    let createdLignes = 0;
    let createdProduits = 0;
    let createdEmplacements = 0;

    // ── 1. Clients ──────────────────────────────────────────────────────────
    const clientsMap = new Map<string, string>(); // codeClient → nomClient
    for (const row of rows) {
      if (row.codeClient.trim() && !clientsMap.has(row.codeClient)) {
        clientsMap.set(row.codeClient, row.nomClient || "Client importé");
      }
    }

    const commandeByClient = new Map<string, number>(); // codeClient → codeCommande

    for (const [codeClient, nomClient] of clientsMap) {
      await db
        .insert(client)
        .values({ codeClient, nomClient })
        .onConflictDoNothing();

      // Find an open commande for this client, or create one
      const existing = await db
        .select()
        .from(commande)
        .where(
          and(
            eq(commande.codeClient, codeClient),
            eq(commande.statut, "EN_COURS"),
          ),
        )
        .limit(1);

      if (existing.length > 0) {
        commandeByClient.set(codeClient, existing[0].codeCommande);
      } else {
        const [newCmd] = await db
          .insert(commande)
          .values({ codeClient, statut: "EN_COURS" })
          .returning();
        commandeByClient.set(codeClient, newCmd.codeCommande);
      }
    }

    // ── 2. Emplacements ──────────────────────────────────────────────────────
    const emplacementMap = new Map<string, number>(); // "Z-All-Dpl-Niv" → id

    for (const row of rows) {
      if (!row.zone) continue;
      const key = `${row.zone}-${row.allee}-${row.dpl}-${row.niveau}`;
      if (emplacementMap.has(key)) continue;

      const existing = await db
        .select()
        .from(emplacement)
        .where(
          and(
            eq(emplacement.zone, row.zone as "I" | "H"),
            eq(emplacement.allee, row.allee),
            eq(emplacement.numeroEmplacement, row.dpl),
            eq(emplacement.niveau, row.niveau),
          ),
        )
        .limit(1);

      if (existing.length > 0) {
        emplacementMap.set(key, existing[0].codeEmplacement);
      } else {
        const [newEmp] = await db
          .insert(emplacement)
          .values({
            zone: row.zone as "I" | "H",
            allee: row.allee,
            numeroEmplacement: row.dpl,
            niveau: row.niveau,
          })
          .returning();
        emplacementMap.set(key, newEmp.codeEmplacement);
        createdEmplacements++;
      }
    }

    // ── 3. Produits ──────────────────────────────────────────────────────────
    const seenProduits = new Set<string>();

    for (const row of rows) {
      if (!row.codeProduit || seenProduits.has(row.codeProduit)) continue;
      seenProduits.add(row.codeProduit);

      const empKey = `${row.zone}-${row.allee}-${row.dpl}-${row.niveau}`;
      const codeEmplacement = emplacementMap.get(empKey) ?? null;

      const existing = await db
        .select()
        .from(produit)
        .where(eq(produit.codeProduit, row.codeProduit))
        .limit(1);

      if (existing.length > 0) {
        // Fill in missing emplacement if possible
        if (codeEmplacement && !existing[0].codeEmplacement) {
          await db
            .update(produit)
            .set({ codeEmplacement })
            .where(eq(produit.codeProduit, row.codeProduit));
        }
      } else {
        // Create with default dimensions — supervisor can update via CRUD later
        await db.insert(produit).values({
          codeProduit: row.codeProduit,
          designation: row.designation || row.codeProduit,
          hauteurCm: "30",
          longueurCm: "30",
          largeurCm: "30",
          codeEmplacement,
          stockDisponible: 0,
        });
        createdProduits++;
      }
    }

    // ── 4. Supports ──────────────────────────────────────────────────────────
    const supportMap = new Map<string, number>(); // numeroSupport → codeSupport

    // Group rows by support number to process each support once
    const rowsBySupport = new Map<string, CsvRow[]>();
    for (const row of rows) {
      const g = rowsBySupport.get(row.numeroSupport) ?? [];
      g.push(row);
      rowsBySupport.set(row.numeroSupport, g);
    }

    for (const [numeroSupport, supportRows] of rowsBySupport) {
      const codeClient = supportRows[0].codeClient;
      const codeCommandeId = commandeByClient.get(codeClient);
      if (!codeCommandeId) continue;

      const existing = await db
        .select()
        .from(support)
        .where(eq(support.numeroSupport, numeroSupport))
        .limit(1);

      if (existing.length > 0) {
        supportMap.set(numeroSupport, existing[0].codeSupport);
        continue;
      }

      const [newSupport] = await db
        .insert(support)
        .values({
          numeroSupport,
          codeCommande: codeCommandeId,
          typeContenant: typeContenantValue,
          statut: "EN_ATTENTE",
        })
        .returning();

      supportMap.set(numeroSupport, newSupport.codeSupport);
      createdSupports++;
    }

    // ── 5. Lignes de support ─────────────────────────────────────────────────
    for (const row of rows) {
      if (!row.codeProduit) continue;
      const codeSupportId = supportMap.get(row.numeroSupport);
      if (!codeSupportId) continue;

      const ordrePrelevement = row.zone
        ? computeSortOrder(row.zone, row.allee, row.dpl)
        : null;

      const inserted = await db
        .insert(ligneSupport)
        .values({
          codeSupport: codeSupportId,
          codeProduit: row.codeProduit,
          quantitePrevue: row.nbColis,
          ordrePrelevement,
          statut: "A_PRELEVER",
        })
        .onConflictDoNothing()
        .returning();

      if (inserted.length > 0) createdLignes++;
    }

    return NextResponse.json({
      success: true,
      summary: {
        supports: createdSupports,
        lignes: createdLignes,
        produits: createdProduits,
        emplacements: createdEmplacements,
      },
    });
  } catch (error) {
    console.error("Erreur import CSV:", error);
    return NextResponse.json({ error: "Erreur lors de l'import" }, { status: 500 });
  }
}
