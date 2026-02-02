import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { utilisateur, role } from "@/db/schema";
import { eq } from "drizzle-orm";

// GET - Récupérer un utilisateur par ID
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const codeUtilisateur = parseInt(id);

    if (isNaN(codeUtilisateur)) {
      return NextResponse.json(
        { error: "ID invalide" },
        { status: 400 }
      );
    }

    const result = await db
      .select()
      .from(utilisateur)
      .leftJoin(role, eq(utilisateur.codeRole, role.codeRole))
      .where(eq(utilisateur.codeUtilisateur, codeUtilisateur))
      .limit(1);

    if (result.length === 0) {
      return NextResponse.json(
        { error: "Utilisateur non trouvé" },
        { status: 404 }
      );
    }

    const userData = result[0];
    const user = {
      ...userData.utilisateur,
      role: userData.role,
    };

    return NextResponse.json(user);
  } catch (error) {
    console.error("Erreur lors de la récupération de l'utilisateur:", error);
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    );
  }
}

// PUT - Mettre à jour un utilisateur
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const codeUtilisateur = parseInt(id);

    if (isNaN(codeUtilisateur)) {
      return NextResponse.json(
        { error: "ID invalide" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { codeRole, nom, prenom, codePreparateur, actif } = body;

    // Validation et nettoyage du code_preparateur si fourni
    let cleanedCodePreparateur: string | null | undefined = undefined;
    if (codePreparateur !== undefined) {
      if (codePreparateur === null || codePreparateur === "") {
        cleanedCodePreparateur = null;
      } else {
        const codeStr = String(codePreparateur).trim();
        if (codeStr === "") {
          cleanedCodePreparateur = null;
        } else {
          if (!/^[0-9]{3}$/.test(codeStr)) {
            return NextResponse.json(
              { error: "codePreparateur doit être un code à 3 chiffres" },
              { status: 400 }
            );
          }
          cleanedCodePreparateur = codeStr;
        }
      }
    }

    // Vérifier que l'utilisateur existe
    const existingUserResult = await db
      .select()
      .from(utilisateur)
      .where(eq(utilisateur.codeUtilisateur, codeUtilisateur))
      .limit(1);

    if (existingUserResult.length === 0) {
      return NextResponse.json(
        { error: "Utilisateur non trouvé" },
        { status: 404 }
      );
    }

    // Construire l'objet de mise à jour avec seulement les champs fournis
    const updateData: any = {};
    if (codeRole !== undefined) updateData.codeRole = codeRole;
    if (nom !== undefined) updateData.nom = nom;
    if (prenom !== undefined) updateData.prenom = prenom;
    if (cleanedCodePreparateur !== undefined) updateData.codePreparateur = cleanedCodePreparateur;
    if (actif !== undefined) updateData.actif = actif;

    const updatedUser = await db
      .update(utilisateur)
      .set(updateData)
      .where(eq(utilisateur.codeUtilisateur, codeUtilisateur))
      .returning();

    return NextResponse.json(updatedUser[0]);
  } catch (error: any) {
    console.error("Erreur lors de la mise à jour de l'utilisateur:", error);
    
    // Gestion des erreurs de contrainte unique
    if (error.code === "23505") {
      return NextResponse.json(
        { error: "Un utilisateur avec ce code_preparateur existe déjà" },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    );
  }
}

// DELETE - Supprimer un utilisateur
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const codeUtilisateur = parseInt(id);

    if (isNaN(codeUtilisateur)) {
      return NextResponse.json(
        { error: "ID invalide" },
        { status: 400 }
      );
    }

    // Vérifier que l'utilisateur existe
    const existingUserResult = await db
      .select()
      .from(utilisateur)
      .where(eq(utilisateur.codeUtilisateur, codeUtilisateur))
      .limit(1);

    if (existingUserResult.length === 0) {
      return NextResponse.json(
        { error: "Utilisateur non trouvé" },
        { status: 404 }
      );
    }

    await db
      .delete(utilisateur)
      .where(eq(utilisateur.codeUtilisateur, codeUtilisateur));

    return NextResponse.json(
      { message: "Utilisateur supprimé avec succès" },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Erreur lors de la suppression de l'utilisateur:", error);
    
    // Gestion des erreurs de contrainte de clé étrangère
    if (error.code === "23503") {
      return NextResponse.json(
        { error: "Impossible de supprimer l'utilisateur car il est référencé ailleurs" },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    );
  }
}
