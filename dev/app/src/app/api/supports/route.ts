import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { support, commande, typeContenant, utilisateur } from "@/db/schema";
import { eq } from "drizzle-orm";

// GET - Récupérer tous les supports (avec jointures)
// Option: ?code_support=123 pour en récupérer un seul
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const codeSupport = searchParams.get("code_support");

    const baseQuery = db
      .select()
      .from(support)
      .leftJoin(commande, eq(support.codeCommande, commande.codeCommande))
      .leftJoin(typeContenant, eq(support.codeTypeContenant, typeContenant.codeTypeContenant))
      .leftJoin(utilisateur, eq(support.codePreparateur, utilisateur.codeUtilisateur));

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
        typeContenant: row.type_contenant,
        preparateur: row.utilisateur,
      };

      return NextResponse.json(payload);
    }

    const result = await baseQuery;

    const supports = result.map((row) => ({
      ...row.support,
      commande: row.commande,
      typeContenant: row.type_contenant,
      preparateur: row.utilisateur,
    }));

    return NextResponse.json(supports);
  } catch (error) {
    console.error("Erreur lors de la récupération des supports:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// POST - Créer un nouveau support
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const {
      numeroSupport,
      codeCommande,
      codeTypeContenant,
      codePreparateur,
      statut,
      ordreCircuit,
      dateDebutPreparation,
      dateFinPreparation,
    } = body;

    // Validation des données minimales
    if (!codeCommande || !codeTypeContenant) {
      return NextResponse.json(
        { error: "codeCommande et codeTypeContenant sont requis" },
        { status: 400 }
      );
    }

    // petit contrôle "soft" sur statut (ton enum côté DB fera foi de toute façon)
    const allowedStatuts = ["EN_ATTENTE", "EN_COURS", "TERMINE", "EXPEDIE"];
    if (statut !== undefined && statut !== null && !allowedStatuts.includes(String(statut))) {
      return NextResponse.json(
        { error: "statut invalide (EN_ATTENTE | EN_COURS | TERMINE | EXPEDIE)" },
        { status: 400 }
      );
    }

    const inserted = await db
      .insert(support)
      .values({
        numeroSupport: numeroSupport ?? null,
        codeCommande,
        codeTypeContenant,
        codePreparateur: codePreparateur ?? null,
        statut: statut ?? "EN_ATTENTE",
        ordreCircuit: ordreCircuit ?? null,
        dateDebutPreparation: dateDebutPreparation ? new Date(dateDebutPreparation) : null,
        dateFinPreparation: dateFinPreparation ? new Date(dateFinPreparation) : null,
      })
      .returning();

    return NextResponse.json(inserted[0], { status: 201 });
  } catch (error: any) {
    console.error("Erreur lors de la création du support:", error);

    // Contrainte unique (ex: numero_support unique)
    if (error.code === "23505") {
      return NextResponse.json(
        { error: "Un support avec ce numero_support existe déjà" },
        { status: 409 }
      );
    }

    // Contrainte FK (code_commande / code_type_contenant / code_preparateur)
    if (error.code === "23503") {
      return NextResponse.json(
        { error: "Référence invalide (commande, type_contenant ou préparateur inexistant)" },
        { status: 409 }
      );
    }

    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
