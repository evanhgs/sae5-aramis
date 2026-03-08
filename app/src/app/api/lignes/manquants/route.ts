import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { ligneSupport, produit, support, utilisateur } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET() {
  const result = await db
    .select({
      codeLigneSupport: ligneSupport.codeLigneSupport,
      quantiteManquante: ligneSupport.quantiteManquante,
      quantitePrevue: ligneSupport.quantitePrevue,
      datePrelevement: ligneSupport.datePrelevement,
      codeProduit: produit.codeProduit,
      designation: produit.designation,
      numeroSupport: support.numeroSupport,
      codeSupport: support.codeSupport,
      nomPreparateur: utilisateur.nom,
      prenomPreparateur: utilisateur.prenom,
      codePreparateur: utilisateur.codePreparateur,
    })
    .from(ligneSupport)
    .leftJoin(produit, eq(ligneSupport.codeProduit, produit.codeProduit))
    .leftJoin(support, eq(ligneSupport.codeSupport, support.codeSupport))
    .leftJoin(utilisateur, eq(support.codePreparateur, utilisateur.id))
    .where(eq(ligneSupport.statut, "MANQUANT"));

  return NextResponse.json(result);
}
