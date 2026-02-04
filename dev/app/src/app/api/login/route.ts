import { NextRequest, NextResponse } from "next/server";
import { loginRequest } from "@/types/auth";
import { db } from "@/lib/db";
import { utilisateur } from "@/db/schema";
import { eq } from "drizzle-orm";
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';

export async function POST(request: NextRequest) {
    try {
        const body: loginRequest = await request.json();
        const { login, password } = body;

        if (!login || !password) {
            return NextResponse.json({ error: "login et password sont requis" }, { status: 400 });
        }

        const [user] = await db
            .select()
            .from(utilisateur)
            .where(eq(utilisateur.login, login))
            .limit(1);

        if (!user || !await bcrypt.compare(password, user.password)) {
            return NextResponse.json({ error: "Identifiants invalides" }, { status: 401 });
        }

        if (!user.actif) {
            return NextResponse.json({ error: "Compte désactivé" }, { status: 403 });
        }

        const token = jwt.sign(
            {
                userId: user.codeUtilisateur,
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