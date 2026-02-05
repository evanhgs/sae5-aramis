import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { utilisateur } from "@/db/schema";
import { eq } from "drizzle-orm";
import { decodeToken } from "@/lib/utils";
import { User } from "@/types/user";

export async function GET(request: NextRequest) {
    try {
        const authHeader = request.headers.get("authorization");

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return NextResponse.json(
                { error: "Token manquant" },
                { status: 401 }
            );
        }

        const token = authHeader.substring(7);
        const decoded: any = decodeToken(token);

        if (!decoded) {
            return NextResponse.json(
                { error: "Token invalide" },
                { status: 401 }
            );
        }

        const [user] = await db
            .select({
                id: utilisateur.id,
                nom: utilisateur.nom,
                prenom: utilisateur.prenom,
                codePreparateur: utilisateur.codePreparateur,
                roleUtilisateur: utilisateur.roleUtilisateur,
                actif: utilisateur.actif
            })
            .from(utilisateur)
            .where(eq(utilisateur.id, decoded.id))
            .limit(1);

        if (!user) {
            return NextResponse.json(
                { error: "Utilisateur introuvable" },
                { status: 404 }
            );
        }

        return NextResponse.json({ user }, { status: 200 });
    } catch (error) {
        console.error("Erreur lors de la récupération du profil", error);
        return NextResponse.json(
            { error: "Erreur serveur" },
            { status: 500 }
        );
    }
}