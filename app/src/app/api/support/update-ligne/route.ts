import { eq } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { ligneSupport } from "@/db/schema";
import { db } from "@/lib/db";

/**
 * POST /api/support/update-ligne
 *
 * Updates the status of a support line and its prepared/missing quantities.
 * Body: {
 *   ligneId: number,
 *   statut: "TERMINE" | "MANQUANT" | "A_PRELEVER" | "EN_COURS",
 *   quantiteManquante?: number  // only for MANQUANT status
 * }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { ligneId, statut, quantiteManquante } = body;

    if (!ligneId || !statut) {
      return NextResponse.json(
        { error: "ligneId et statut sont requis" },
        { status: 400 },
      );
    }

    const validStatuts = ["TERMINE", "MANQUANT", "A_PRELEVER", "EN_COURS"];
    if (!validStatuts.includes(statut)) {
      return NextResponse.json(
        {
          error: `statut invalide. Doit être l'un de: ${validStatuts.join(", ")}`,
        },
        { status: 400 },
      );
    }

    // Fetch existing line to get quantitePrevue
    const ligneExistante = await db
      .select()
      .from(ligneSupport)
      .where(eq(ligneSupport.codeLigneSupport, ligneId))
      .limit(1);

    if (ligneExistante.length === 0) {
      return NextResponse.json(
        { error: "Ligne de support non trouvée" },
        { status: 404 },
      );
    }

    const updateData: Record<string, unknown> = {
      statut: statut as "TERMINE" | "MANQUANT" | "A_PRELEVER" | "EN_COURS",
    };

    if (statut === "TERMINE") {
      // Full quantity picked, record the picking date
      updateData.quantitePreparee = ligneExistante[0].quantitePrevue;
      updateData.datePrelevement = new Date();
    }

    if (statut === "MANQUANT") {
      const missing =
        quantiteManquante != null
          ? quantiteManquante
          : ligneExistante[0].quantitePrevue;
      const prepared = ligneExistante[0].quantitePrevue - missing;
      updateData.quantiteManquante = missing;
      updateData.quantitePreparee = Math.max(0, prepared);
      updateData.datePrelevement = new Date();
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
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
