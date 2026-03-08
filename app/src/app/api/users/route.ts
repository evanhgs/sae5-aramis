import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { utilisateur } from "@/db/schema";
import { eq } from "drizzle-orm";
import { CreateUserRequest } from "@/types/user";
import {createCodePreparateur, generatePassword} from "@/lib/utils";

// GET - Récupérer tous les utilisateurs
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const codeUtilisateur = searchParams.get("code_utilisateur");
    const roleFilter = searchParams.get("roleUtilisateur");

    if (codeUtilisateur) {
      // Récupérer un utilisateur spécifique avec son rôle
      const result = await db
        .select()
        .from(utilisateur)
        .where(eq(utilisateur.id, parseInt(codeUtilisateur)))
        .limit(1);

      if (result.length === 0) {
        return NextResponse.json(
          { error: "Utilisateur non trouvé" },
          { status: 404 }
        );
      }
      return NextResponse.json(result[0]);
    }

    // Récupérer tous les utilisateurs (avec filtre optionnel par rôle)
    const result = await db
      .select()
      .from(utilisateur)
      .where(roleFilter ? eq(utilisateur.roleUtilisateur, roleFilter) : undefined);

    return NextResponse.json(result);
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
    const body: CreateUserRequest = await request.json();
    const { roleUtilisateur, nom, prenom } = body;

    // Validation des données
    if (!roleUtilisateur || !nom || !prenom) {
      return NextResponse.json(
        { error: "codeRole et nom/prénom sont requis" },
        { status: 400 }
      );
    }

    if (!["PREPARATEUR", "SUPERVISEUR", "ADMIN"].includes(roleUtilisateur)) {
      return NextResponse.json(
          {error: "roleUtilisateur invalide (PREPARATEUR | SUPERVISEUR)"},
          {status: 400}
      )
    }


    const codePreparateur = await createCodePreparateur();

    const [newUser] = await db
      .insert(utilisateur)
      .values({
        codePreparateur: codePreparateur,
        roleUtilisateur: roleUtilisateur,
        nom: nom,
        prenom: prenom,
        password: generatePassword(codePreparateur),
        actif: true,
      })
      .returning();

    return NextResponse.json(newUser, { status: 201 });
  } catch (error: any) {
    console.error("Erreur lors de la création de l'utilisateur:", error);

    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    );
  }
}