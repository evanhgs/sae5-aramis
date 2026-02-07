import { NextRequest, NextResponse } from "next/server";
import {DecodedUser, loginRequest} from "@/types/auth";
import { db } from "@/lib/db";
import { utilisateur } from "@/db/schema";
import { eq } from "drizzle-orm";
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';

export async function POST(request: NextRequest) {
    try {
        const body: loginRequest = await request.json();
        const { codePreparateur, password } = body;

        if (!codePreparateur || !password) {
            return NextResponse.json({ error: "codePreparateur et password sont requis" }, { status: 400 });
        }

        const [user] = await db
            .select()
            .from(utilisateur)
            .where(eq(utilisateur.codePreparateur, codePreparateur))
            .limit(1);
        if (!password) {
            return NextResponse.json({error:"password est requis"}, {status: 401})
        }
        // @ts-ignore
        if (!user || !await bcrypt.compare(password, user.password)) {
            return NextResponse.json({ error: "Identifiants invalides" }, { status: 401 });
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

export function decodeToken(token: string): DecodedUser | null {
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET!) as DecodedUser;
        return {
            userId: decoded.userId,
            roleUtilisateur: decoded.roleUtilisateur,
            nom: decoded.nom,
            prenom: decoded.prenom,
            iat: decoded.iat,
            exp: decoded.exp
        };
    } catch (error) {
        console.error("Erreur lors du décodage du token:", error);
        return null;
    }
}