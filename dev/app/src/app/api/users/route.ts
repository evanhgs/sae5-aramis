import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { utilisateur, role } from "@/db/schema";
import { eq } from "drizzle-orm";

// GET - Récupérer tous les utilisateurs
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const codeUtilisateur = searchParams.get("code_utilisateur");

    if (codeUtilisateur) {
      // Récupérer un utilisateur spécifique avec son rôle
      const result = await db
        .select()
        .from(utilisateur)
        .leftJoin(role, eq(utilisateur.codeRole, role.codeRole))
        .where(eq(utilisateur.codeUtilisateur, parseInt(codeUtilisateur)))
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
    }

    // Récupérer tous les utilisateurs avec leurs rôles
    const result = await db
      .select()
      .from(utilisateur)
      .leftJoin(role, eq(utilisateur.codeRole, role.codeRole));

    const users = result.map((row) => ({
      ...row.utilisateur,
      role: row.role,
    }));

    return NextResponse.json(users);
  } catch (error) {
    console.error("Erreur lors de la récupération des utilisateurs:", error);
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    );
  }
}

// POST - Créer un nouvel utilisateur
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { codeRole, nom, prenom, codePreparateur, actif } = body;

    // Validation des données
    if (!codeRole || !nom) {
      return NextResponse.json(
        { error: "codeRole et nom sont requis" },
        { status: 400 }
      );
    }

    // Validation et nettoyage du code_preparateur si fourni
    let cleanedCodePreparateur: string | null = null;
    if (codePreparateur !== undefined && codePreparateur !== null && codePreparateur !== "") {
      const codeStr = String(codePreparateur).trim();
      if (codeStr !== "") {
        if (!/^[0-9]{3}$/.test(codeStr)) {
          return NextResponse.json(
            { error: "codePreparateur doit être un code à 3 chiffres" },
            { status: 400 }
          );
        }
        cleanedCodePreparateur = codeStr;
      }
    }

    const newUser = await db
      .insert(utilisateur)
      .values({
        codeRole,
        nom,
        prenom: prenom || null,
        codePreparateur: cleanedCodePreparateur,
        actif: actif !== undefined ? actif : true,
      })
      .returning();

    return NextResponse.json(newUser[0], { status: 201 });
  } catch (error: any) {
    console.error("Erreur lors de la création de l'utilisateur:", error);
    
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
