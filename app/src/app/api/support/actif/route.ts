import { and, asc, eq } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { emplacement, ligneSupport, produit, support } from "@/db/schema";
import { db } from "@/lib/db";

/**
 * GET /api/support/actif?codePreparateur=1
 *
 * Retrieves the active support (EN_COURS) for the logged-in preparateur
 * with all its lines, products and locations, sorted by ordrePrelevement.
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const codePreparateur = searchParams.get("codePreparateur");

    if (!codePreparateur) {
      return NextResponse.json(
        { error: "codePreparateur est requis" },
        { status: 400 },
      );
    }

    const codePreparateurId = parseInt(codePreparateur, 10);
    if (Number.isNaN(codePreparateurId)) {
      return NextResponse.json(
        { error: "codePreparateur invalide" },
        { status: 400 },
      );
    }

    // Find the active support for this preparateur
    const activeSupport = await db
      .select()
      .from(support)
      .where(
        and(
          eq(support.codePreparateur, codePreparateurId),
          eq(support.statut, "EN_COURS"),
        ),
      )
      .limit(1);

    if (activeSupport.length === 0) {
      return NextResponse.json([], { status: 200 });
    }

    const codeSupportActif = activeSupport[0].codeSupport;

    // Fetch all lines with product dimensions and location, sorted by picking order
    const lignes = await db
      .select({
        id: ligneSupport.codeLigneSupport,
        codeLigneSupport: ligneSupport.codeLigneSupport,
        codeSupport: support.codeSupport,
        codeProduit: ligneSupport.codeProduit,
        quantitePrevue: ligneSupport.quantitePrevue,
        quantitePreparee: ligneSupport.quantitePreparee,
        quantiteManquante: ligneSupport.quantiteManquante,
        statut: ligneSupport.statut,
        designation: produit.designation,
        hauteurCm: produit.hauteurCm,
        longueurCm: produit.longueurCm,
        largeurCm: produit.largeurCm,
        typeContenant: support.typeContenant,
        position: {
          zone: emplacement.zone,
          allee: emplacement.allee,
          emplacement: emplacement.numeroEmplacement,
          niveau: emplacement.niveau,
        },
      })
      .from(ligneSupport)
      .leftJoin(produit, eq(ligneSupport.codeProduit, produit.codeProduit))
      .leftJoin(
        emplacement,
        eq(produit.codeEmplacement, emplacement.codeEmplacement),
      )
      .leftJoin(support, eq(ligneSupport.codeSupport, support.codeSupport))
      .where(eq(ligneSupport.codeSupport, codeSupportActif))
      .orderBy(asc(ligneSupport.ordrePrelevement));

    return NextResponse.json(lignes);
  } catch (error) {
    console.error("Erreur lors de la récupération du support actif:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
