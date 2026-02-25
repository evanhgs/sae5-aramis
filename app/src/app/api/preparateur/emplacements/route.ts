import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { support, commande, ligneSupport, produit, emplacement, utilisateur } from "@/db/schema";
import { eq, and, inArray } from "drizzle-orm";

/**
 * GET /api/preparateur/emplacements
 *
 * Récupère tous les emplacements des produits assignés à un préparateur
 * à partir de son support actif.
 *
 * Query params:
 * - codePreparateur (ou depuis le JWT): ID du préparateur
 * - statut (optionnel): filtrer par statut du support (EN_ATTENTE, EN_COURS, etc.)
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const codePreparateur = searchParams.get("codePreparateur");
    const supportStatut = searchParams.get("statut") || "EN_COURS";

    if (!codePreparateur) {
      return NextResponse.json(
        { error: "codePreparateur est requis" },
        { status: 400 }
      );
    }

    const codePreparateurId = parseInt(codePreparateur);
    if (isNaN(codePreparateurId)) {
      return NextResponse.json(
        { error: "codePreparateur invalide" },
        { status: 400 }
      );
    }

    // Récupérer tous les supports du préparateur
    const supportsResult = await db
      .select({
        support: support,
        commande: commande,
        preparateur: utilisateur,
      })
      .from(support)
      .leftJoin(commande, eq(support.codeCommande, commande.codeCommande))
      .leftJoin(utilisateur, eq(commande.codePreparateur, utilisateur.id))
      .where(
        and(
          eq(commande.codePreparateur, codePreparateurId),
          supportStatut ? eq(support.statut, supportStatut as any) : undefined
        )
      );

    if (supportsResult.length === 0) {
      return NextResponse.json({
        message: "Aucun support trouvé pour ce préparateur",
        emplacements: [],
      });
    }

    // Récupérer les codes des supports
    const supportIds = supportsResult.map((s) => s.support.codeSupport);

    // Récupérer toutes les lignes de support avec les produits et emplacements
    const lignesResult = await db
      .select({
        ligneSupport: ligneSupport,
        produit: produit,
        emplacement: emplacement,
      })
      .from(ligneSupport)
      .leftJoin(produit, eq(ligneSupport.codeProduit, produit.codeProduit))
      .leftJoin(emplacement, eq(produit.codeEmplacement, emplacement.codeEmplacement))
      .where(inArray(ligneSupport.codeSupport, supportIds));

    if (lignesResult.length === 0) {
      return NextResponse.json({
        message: "Aucune ligne de support trouvée",
        supports: supportsResult.map((s) => ({
          ...s.support,
          commande: s.commande,
          preparateur: s.preparateur,
        })),
        emplacements: [],
      });
    }

    // Formater la réponse avec les emplacements uniques
    const emplacements = lignesResult
      .filter((ligne) => ligne.emplacement !== null)
      .map((ligne) => ({
        codeEmplacement: ligne.emplacement!.codeEmplacement,
        zone: ligne.emplacement!.zone,
        allee: ligne.emplacement!.allee,
        numeroEmplacement: ligne.emplacement!.numeroEmplacement,
        niveau: ligne.emplacement!.niveau,
        produits: [
          {
            codeProduit: ligne.produit!.codeProduit,
            designation: ligne.produit!.designation,
            hauteurCm: ligne.produit!.hauteurCm,
            longueurCm: ligne.produit!.longueurCm,
            largeurCm: ligne.produit!.largeurCm,
            quantitePrevue: ligne.ligneSupport.quantitePrevue,
            quantitePreparee: ligne.ligneSupport.quantitePreparee,
            statut: ligne.ligneSupport.statut,
          },
        ],
      }));

    // Grouper par emplacement
    const emplacementsMap = new Map();
    for (const emp of emplacements) {
      const key = `${emp.zone}-${emp.allee}-${emp.numeroEmplacement}-${emp.niveau}`;
      if (emplacementsMap.has(key)) {
        emplacementsMap.get(key).produits.push(emp.produits[0]);
      } else {
        emplacementsMap.set(key, emp);
      }
    }

    return NextResponse.json({
      preparateur: supportsResult[0].preparateur,
      supportsCount: supportsResult.length,
      emplacements: Array.from(emplacementsMap.values()),
    });
  } catch (error) {
    console.error("Erreur lors de la récupération des emplacements:", error);
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    );
  }
}
