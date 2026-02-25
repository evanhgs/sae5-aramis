import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { ligneSupport } from "@/db/schema";
import { eq } from "drizzle-orm";

/**
 * POST /api/support/update-ligne
 *
 * Met à jour le statut d'une ligne de support et sa quantité préparée
 * Body: { ligneId: number, statut: "TERMINE" | "MANQUANT" | "A_PRELEVER" | "EN_COURS" }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { ligneId, statut } = body;

    if (!ligneId || !statut) {
      return NextResponse.json(
        { error: "ligneId et statut sont requis" },
        { status: 400 }
      );
    }

    const validStatuts = ["TERMINE", "MANQUANT", "A_PRELEVER", "EN_COURS"];
    if (!validStatuts.includes(statut)) {
      return NextResponse.json(
        { error: `statut invalide. Doit être l'un de: ${validStatuts.join(", ")}` },
        { status: 400 }
      );
    }

    // Récupérer la ligne pour connaître la quantité prévue
    const ligneExistante = await db
      .select()
      .from(ligneSupport)
      .where(eq(ligneSupport.codeLigneSupport, ligneId))
      .limit(1);

    if (ligneExistante.length === 0) {
      return NextResponse.json(
        { error: "Ligne de support non trouvée" },
        { status: 404 }
      );
    }

    const updateData: any = {
      statut: statut as any,
    };

    // Si statut = TERMINE, mettre quantitePreparee à quantitePrevue
    if (statut === "TERMINE") {
      updateData.quantitePreparee = ligneExistante[0].quantitePrevue;
    }

    const updated = await db
      .update(ligneSupport)
      .set(updateData)
      .where(eq(ligneSupport.codeLigneSupport, ligneId))
      .returning();

    return NextResponse.json({
      success: true,
      ligne: updated[0],
    });
  } catch (error) {
    console.error("Erreur lors de la mise à jour de la ligne:", error);
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    );
  }
}
