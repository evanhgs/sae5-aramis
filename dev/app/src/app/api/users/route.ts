import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {utilisateur, role} from "@/db/schema";
import { eq } from "drizzle-orm";
import {CreateUserRequest} from "@/types/user";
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
    const body: CreateUserRequest = await request.json();
    const { codeRole, nom, prenom, codePreparateur } = body;

    // Validation des données
    if (!codeRole || !nom) {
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
          codeRole: codeRole,
          nom: nom,
          prenom: prenom,
          login: userLogin,
          password: userPassword,
          codePreparateur: codePreparateur ?? null,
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