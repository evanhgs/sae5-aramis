import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {support, commande, utilisateur, ligneSupport} from "@/db/schema";
import {and, eq, sql} from "drizzle-orm";
import { SupportRequest } from "@/types/support";

// GET - Récupérer tous les supports (avec jointures)
// Option: ?code_support=123 pour en récupérer un seul
// Option: ?codePreparateur=1&statut=TERMINE pour l'historique
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const codeSupport = searchParams.get("code_support");
    const codePreparateur = searchParams.get("codePreparateur");
    const statut = searchParams.get("statut");

    let baseQuery = db
      .select()
      .from(support)
      .leftJoin(commande, eq(support.codeCommande, commande.codeCommande))
      .leftJoin(utilisateur, eq(support.codePreparateur, utilisateur.id));

    if (codeSupport) {
      const parsed = parseInt(codeSupport);
      if (isNaN(parsed)) {
        return NextResponse.json({ error: "code_support invalide" }, { status: 400 });
      }

      const result = await baseQuery.where(eq(support.codeSupport, parsed)).limit(1);

      if (result.length === 0) {
        return NextResponse.json({ error: "Support non trouvé" }, { status: 404 });
      }

      const row = result[0];
      const payload = {
        ...row.support,
        commande: row.commande,
        preparateur: row.utilisateur,
      };

      return NextResponse.json(payload);
    }

    if (codePreparateur) {
      const preparateurId = parseInt(codePreparateur);
      if (isNaN(preparateurId)) {
        return NextResponse.json({ error: "codePreparateur invalide" }, { status: 400 });
      }

      const conditions = [eq(support.codePreparateur, preparateurId)];
      if (statut) {
          conditions.push(eq(support.statut, statut as any));
      }

      const result = await baseQuery.where(and(...conditions));
      const supports = result.map((row) => ({
        ...row.support,
        commande: row.commande,
        preparateur: row.utilisateur,
      }));
      return NextResponse.json(supports);
    }

    // Filter by statut only (no specific preparateur) — used for team stats
    if (statut) {
      const result = await baseQuery.where(eq(support.statut, statut as any));
      return NextResponse.json(
        result.map((row) => ({ ...row.support, commande: row.commande, preparateur: row.utilisateur })),
      );
    }

    const result = await baseQuery;

    const supports = result.map((row) => ({
      ...row.support,
      commande: row.commande,
      preparateur: row.utilisateur,
    }));

    return NextResponse.json(supports);
  } catch (error) {
    console.error("Erreur lors de la récupération des supports:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// POST - Créer un nouveau support
// pour créer un support il faut un CLIENT, une COMMANDE, un PREPARATEUR (user), un TYPE_CONTENANT
export async function POST(request: NextRequest) {
  try {
    const body: SupportRequest = await request.json();

    const {
      numeroSupport,
      codeCommande,
      codePreparateur,
      statut,
      ordreCircuit,
      dateDebutPreparation,
      dateFinPreparation,
    } = body;

    // Validation des données minimales
    if (!codeCommande) {
      return NextResponse.json(
        { error: "codeCommande est requis" },
        { status: 400 }
      );
    }

    const allowedStatuts = ["EN_ATTENTE", "EN_COURS", "TERMINE", "EXPEDIE"];
    if (statut !== undefined && statut !== null && !allowedStatuts.includes(String(statut))) {
      return NextResponse.json(
        { error: "statut invalide (EN_ATTENTE | EN_COURS | TERMINE | EXPEDIE)" },
        { status: 400 }
      );
    }

    const [inserted] = await db
      .insert(support)
      .values({
        numeroSupport: numeroSupport ?? null,
        codeCommande,
        codePreparateur: codePreparateur ?? null,
        statut: statut ?? "EN_ATTENTE",
        ordreCircuit: ordreCircuit ?? null,
        dateDebutPreparation: dateDebutPreparation ? new Date(dateDebutPreparation) : null,
        dateFinPreparation: dateFinPreparation ? new Date(dateFinPreparation) : null,
      })
      .returning();

    return NextResponse.json(inserted, { status: 201 });
  } catch (error: any) {
    console.error("Erreur lors de la création du support:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}


export async function PUT(req: Request) {
  const { ligneId, statut } = await req.json();

  await db.update(ligneSupport)
      .set({
        statut,
        quantitePreparee: sql`quantite_prevue`
      })
      .where(eq(ligneSupport.codeLigneSupport, ligneId));

  return Response.json({ success: true });
}

// PATCH - Terminer un support (passer toutes les lignes à terminé)
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { codeSupportId } = body;

    if (!codeSupportId) {
      return NextResponse.json(
        { error: "codeSupportId est requis" },
        { status: 400 }
      );
    }

    // Mettre à jour le support à TERMINE
    const updated = await db
      .update(support)
      .set({
        statut: "TERMINE",
        dateFinPreparation: new Date(),
      })
      .where(eq(support.codeSupport, codeSupportId))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json(
        { error: "Support non trouvé" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      support: updated[0],
    });
  } catch (error) {
    console.error("Erreur lors de la terminaison du support:", error);
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    );
  }
}

