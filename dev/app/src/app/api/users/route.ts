import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { utilisateur } from "@/db/schema";
import { eq } from "drizzle-orm";
import { CreateUserRequest } from "@/types/user";
import bcrypt from "bcrypt";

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
        .where(eq(utilisateur.codeUtilisateur, parseInt(codeUtilisateur)))
        .limit(1);

      if (result.length === 0) {
        return NextResponse.json(
          { error: "Utilisateur non trouvé" },
          { status: 404 }
        );
      }
      return NextResponse.json(result[0]);
    }

    // Récupérer tous les utilisateurs avec leurs rôles
    const result = await db
      .select()
      .from(utilisateur);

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
    const { roleUtilisateur, nom, prenom, codePreparateur } = body;

    // Validation des données
    if (!roleUtilisateur || !nom || !prenom) {
      return NextResponse.json(
        { error: "codeRole et nom/prénom sont requis" },
        { status: 400 }
      );
    }

    // check codePrepa
    if (codePreparateur !== undefined && codePreparateur !== null) {
      if (codePreparateur.length !== 3) {
        return NextResponse.json(
          { error: "codePreparateur doit être un code à 3 caractères" },
          { status: 400 }
        );
      }

      if (!/^\d{3}$/.test(codePreparateur)) {
        return NextResponse.json(
          { error: "codePreparateur doit contenir uniquement 3 chiffres (ex: '001', '123')" },
          { status: 400 }
        );
      }
    }

    const userLogin: string = createLogin(nom, prenom);

    const userPassword: string = createRandomPassword(userLogin);

    const [newUser] = await db
      .insert(utilisateur)
      .values({
        roleUtilisateur,
        nom: nom,
        prenom: prenom,
        login: userLogin,
        password: userPassword,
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

export function createLogin(nom: string, prenom: string) {
  return nom.toLowerCase().slice(0, 7) + prenom.toLowerCase().slice(0, 1);
}

export function createRandomPassword(login: string) {
  return bcrypt.hashSync(login, 10);
}