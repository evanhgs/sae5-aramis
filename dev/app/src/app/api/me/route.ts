import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { utilisateur } from "@/db/schema";
import { eq } from "drizzle-orm";
import jwt from 'jsonwebtoken';
import { User } from "@/types/user";
import { DecodedUser } from "@/types/auth";

export async function GET(request: NextRequest) {
    try {
        const authHeader = request.headers.get("authorization");

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return NextResponse.json({ error: "Token manquant" }, { status: 401 });
        }

        const token = authHeader.substring(7);

        // Vérifier et décoder le token
        let decoded: DecodedUser;
        try {
            decoded = jwt.verify(token, process.env.JWT_SECRET!) as DecodedUser;
        } catch (error) {
            return NextResponse.json({ error: "Token invalide ou expiré" }, { status: 401 });
        }

        // Récupérer l'utilisateur complet depuis la base de données
        const [user] = await db
            .select({
                id: utilisateur.id,
                codePreparateur: utilisateur.codePreparateur,
                roleUtilisateur: utilisateur.roleUtilisateur,
                nom: utilisateur.nom,
                prenom: utilisateur.prenom,
                actif: utilisateur.actif,
                dateCreation: utilisateur.dateCreation,
            })
            .from(utilisateur)
            .where(eq(utilisateur.id, decoded.userId))
            .limit(1);

        if (!user) {
            return NextResponse.json({ error: "Utilisateur introuvable" }, { status: 404 });
        }

        if (!user.actif) {
            return NextResponse.json({ error: "Compte désactivé" }, { status: 403 });
        }

        const userResponse: User = {
            id: user.id,
            codePreparateur: user.codePreparateur,
            roleUtilisateur: user.roleUtilisateur as "PREPARATEUR" | "SUPERVISEUR" | "ADMIN",
            nom: user.nom,
            prenom: user.prenom,
            actif: user.actif,
            dateCreation: user.dateCreation,
        };

        return NextResponse.json(userResponse, { status: 200 });
    } catch (error) {
        console.error("Erreur lors de la récupération de l'utilisateur:", error);
        return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
    }
}