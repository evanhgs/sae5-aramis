import { NextRequest, NextResponse } from "next/server";
import {DecodedUser, loginRequest, loginRequestPreparateur} from "@/types/auth";
import { db } from "@/lib/db";
import { utilisateur } from "@/db/schema";
import { eq } from "drizzle-orm";
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';

export async function POST(request: NextRequest) {
    try {
        const body: loginRequestPreparateur = await request.json();
        const { codePreparateur } = body;

        if (!codePreparateur) {
            return NextResponse.json({ error: "codePreparateur et password sont requis" }, { status: 400 });
        }

        const [user] = await db
            .select()
            .from(utilisateur)
            .where(eq(utilisateur.codePreparateur, codePreparateur))
            .limit(1);

        if (!user) {
            return NextResponse.json({ error: "Code préparateur invalide" }, { status: 401 });
        }

        if (!user.actif) {
            return NextResponse.json({ error: "Compte désactivé" }, { status: 403 });
        }

        const token = jwt.sign(
            {
                userId: user.id,
                roleUtilisateur: user.roleUtilisateur,
                nom: user.nom,
                prenom: user.prenom,
            },
            process.env.JWT_SECRET!,
            {
                expiresIn: "12h"
            }
        );

        return NextResponse.json({ token: token }, { status: 200 });
    } catch (error) {
        console.error("Erreur lors de l'authentification:", error);
        return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
    }
}

