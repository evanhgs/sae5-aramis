import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { support } from "@/db/schema";
import { eq } from "drizzle-orm";

/**
 * POST /api/support/terminer
 *
 * Termine un support (passe son statut à TERMINE et enregistre la date fin)
 * Body: { codeSupportId: number }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { codeSupportId } = body;

    if (!codeSupportId) {
      return NextResponse.json(
        { error: "codeSupportId est requis" },
        { status: 400 }
      );
    }

    // Vérifier que le support existe
    const supportExistant = await db
      .select()
      .from(support)
      .where(eq(support.codeSupport, codeSupportId))
      .limit(1);

    if (supportExistant.length === 0) {
      return NextResponse.json(
        { error: "Support non trouvé" },
        { status: 404 }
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

