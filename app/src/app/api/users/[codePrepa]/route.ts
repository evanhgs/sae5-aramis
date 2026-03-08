import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { utilisateur } from "@/db/schema";
import { eq } from "drizzle-orm";

// GET /api/users/[codePrepa] — fetch user by 3-char codePreparateur
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ codePrepa: string }> },
) {
  try {
    const { codePrepa } = await params;

    if (!codePrepa || codePrepa.length !== 3) {
      return NextResponse.json({ error: "ID invalide" }, { status: 400 });
    }

    const result = await db
      .select()
      .from(utilisateur)
      .where(eq(utilisateur.codePreparateur, codePrepa))
      .limit(1);

    if (result.length === 0) {
      return NextResponse.json({ error: "Utilisateur non trouvé" }, { status: 404 });
    }

    return NextResponse.json(result[0]);
  } catch (error) {
    console.error("Erreur lors de la récupération de l'utilisateur:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// PUT /api/users/[codePrepa] — update user by 3-char codePreparateur
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ codePrepa: string }> },
) {
  try {
    const { codePrepa } = await params;

    if (!codePrepa || codePrepa.length !== 3) {
      return NextResponse.json({ error: "ID invalide" }, { status: 400 });
    }

    const body = await request.json();
    const { nom, prenom, roleUtilisateur, actif } = body;

    // Verify user exists
    const existing = await db
      .select()
      .from(utilisateur)
      .where(eq(utilisateur.codePreparateur, codePrepa))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({ error: "Utilisateur non trouvé" }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {};
    if (nom !== undefined) updateData.nom = nom;
    if (prenom !== undefined) updateData.prenom = prenom;
    if (roleUtilisateur !== undefined) updateData.roleUtilisateur = roleUtilisateur;
    if (actif !== undefined) updateData.actif = actif;

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(existing[0]);
    }

    const [updated] = await db
      .update(utilisateur)
      .set(updateData)
      .where(eq(utilisateur.codePreparateur, codePrepa))
      .returning();

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Erreur lors de la mise à jour de l'utilisateur:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// DELETE /api/users/[codePrepa] — delete user by 3-char codePreparateur
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ codePrepa: string }> },
) {
  try {
    const { codePrepa } = await params;

    if (!codePrepa || codePrepa.length !== 3) {
      return NextResponse.json({ error: "ID invalide" }, { status: 400 });
    }

    const existing = await db
      .select()
      .from(utilisateur)
      .where(eq(utilisateur.codePreparateur, codePrepa))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({ error: "Utilisateur non trouvé" }, { status: 404 });
    }

    await db.delete(utilisateur).where(eq(utilisateur.codePreparateur, codePrepa));

    return NextResponse.json({ message: "Utilisateur supprimé avec succès" });
  } catch (error) {
    console.error("Erreur lors de la suppression de l'utilisateur:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
