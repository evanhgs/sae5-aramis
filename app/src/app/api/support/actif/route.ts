import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { support, ligneSupport, produit, emplacement } from "@/db/schema";
import { eq, and } from "drizzle-orm";

/**
 * GET /api/support/actif?codePreparateur=1
 *
 * Récupère le support actif (EN_COURS) du préparateur connecté
 * avec toutes ses lignes de support, produits et emplacements
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const codePreparateur = searchParams.get("codePreparateur");

    if (!codePreparateur) {
      return NextResponse.json(
        { error: "codePreparateur est requis" },
        { status: 400 }
      );
    }

    const codePreparateurId = parseInt(codePreparateur);
    if (isNaN(codePreparateurId)) {
      return NextResponse.json(
        { error: "codePreparateur invalide" },
        { status: 400 }
      );
    }

    // Récupérer le support actif du préparateur
    const activeSupport = await db
      .select()
      .from(support)
      .where(
        and(
          eq(support.codePreparateur, codePreparateurId),
          eq(support.statut, "EN_COURS")
        )
      )
      .limit(1);

    if (activeSupport.length === 0) {
      return NextResponse.json([], { status: 200 });
    }

    const codeSupportActif = activeSupport[0].codeSupport;

    // Récupérer toutes les lignes du support avec les produits et emplacements
    const lignes = await db
      .select({
        id: ligneSupport.codeLigneSupport,
        codeLigneSupport: ligneSupport.codeLigneSupport,
        codeSupport: support.codeSupport,
        codeProduit: ligneSupport.codeProduit,
        quantitePrevue: ligneSupport.quantitePrevue,
        quantitePreparee: ligneSupport.quantitePreparee,
        statut: ligneSupport.statut,
        designation: produit.designation,
        position: {
          zone: emplacement.zone,
          allee: emplacement.allee,
          emplacement: emplacement.numeroEmplacement,
          niveau: emplacement.niveau,
        },
      })
      .from(ligneSupport)
      .leftJoin(produit, eq(ligneSupport.codeProduit, produit.codeProduit))
      .leftJoin(emplacement, eq(produit.codeEmplacement, emplacement.codeEmplacement))
      .leftJoin(support, eq(ligneSupport.codeSupport, support.codeSupport))
      .where(eq(ligneSupport.codeSupport, codeSupportActif));

    return NextResponse.json(lignes);
  } catch (error) {
    console.error("Erreur lors de la récupération du support actif:", error);
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    );
  }
}

