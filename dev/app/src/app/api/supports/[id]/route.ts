import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { support, commande, typeContenant, utilisateur } from "@/db/schema";
import { eq } from "drizzle-orm";

// GET - Récupérer un support par ID (avec jointures)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const codeSupport = parseInt(id);

    if (isNaN(codeSupport)) {
      return NextResponse.json({ error: "ID invalide" }, { status: 400 });
    }

    const result = await db
      .select()
      .from(support)
      .leftJoin(commande, eq(support.codeCommande, commande.codeCommande))
      .leftJoin(typeContenant, eq(support.codeTypeContenant, typeContenant.codeTypeContenant))
      .leftJoin(utilisateur, eq(support.codePreparateur, utilisateur.codeUtilisateur))
      .where(eq(support.codeSupport, codeSupport))
      .limit(1);

    if (result.length === 0) {
      return NextResponse.json({ error: "Support non trouvé" }, { status: 404 });
    }

    const row = result[0];
    const payload = {
      ...row.support,
      commande: row.commande,
      typeContenant: row.type_contenant,
      preparateur: row.utilisateur,
    };

    return NextResponse.json(payload);
  } catch (error) {
    console.error("Erreur lors de la récupération du support:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// PUT - Mettre à jour un support
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const codeSupport = parseInt(id);

    if (isNaN(codeSupport)) {
      return NextResponse.json({ error: "ID invalide" }, { status: 400 });
    }

    const body = await request.json();
    const {
      numeroSupport,
      codeCommande,
      codeTypeContenant,
      codePreparateur,
      statut,
      ordreCircuit,
      dateDebutPreparation,
      dateFinPreparation,
    } = body;

    // Vérifier existence
    const existing = await db
      .select()
      .from(support)
      .where(eq(support.codeSupport, codeSupport))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({ error: "Support non trouvé" }, { status: 404 });
    }

    const allowedStatuts = ["EN_ATTENTE", "EN_COURS", "TERMINE", "EXPEDIE"];
    if (statut !== undefined && statut !== null && !allowedStatuts.includes(String(statut))) {
      return NextResponse.json(
        { error: "statut invalide (EN_ATTENTE | EN_COURS | TERMINE | EXPEDIE)" },
        { status: 400 }
      );
    }

    // Construire update partiel
    const updateData: any = {};
    if (numeroSupport !== undefined) updateData.numeroSupport = numeroSupport ?? null;
    if (codeCommande !== undefined) updateData.codeCommande = codeCommande;
    if (codeTypeContenant !== undefined) updateData.codeTypeContenant = codeTypeContenant;
    if (codePreparateur !== undefined) updateData.codePreparateur = codePreparateur ?? null;
    if (statut !== undefined) updateData.statut = statut;
    if (ordreCircuit !== undefined) updateData.ordreCircuit = ordreCircuit ?? null;

    if (dateDebutPreparation !== undefined) {
      updateData.dateDebutPreparation = dateDebutPreparation
        ? new Date(dateDebutPreparation)
        : null;
    }

    if (dateFinPreparation !== undefined) {
      updateData.dateFinPreparation = dateFinPreparation ? new Date(dateFinPreparation) : null;
    }

    const updated = await db
      .update(support)
      .set(updateData)
      .where(eq(support.codeSupport, codeSupport))
      .returning();

    return NextResponse.json(updated[0]);
  } catch (error: any) {
    console.error("Erreur lors de la mise à jour du support:", error);

    if (error.code === "23505") {
      return NextResponse.json(
        { error: "Un support avec ce numero_support existe déjà" },
        { status: 409 }
      );
    }

    if (error.code === "23503") {
      return NextResponse.json(
        { error: "Référence invalide (commande, type_contenant ou préparateur inexistant)" },
        { status: 409 }
      );
    }

    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// DELETE - Supprimer un support
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const codeSupport = parseInt(id);

    if (isNaN(codeSupport)) {
      return NextResponse.json({ error: "ID invalide" }, { status: 400 });
    }

    // Vérifier existence
    const existing = await db
      .select()
      .from(support)
      .where(eq(support.codeSupport, codeSupport))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({ error: "Support non trouvé" }, { status: 404 });
    }

    await db.delete(support).where(eq(support.codeSupport, codeSupport));

    return NextResponse.json({ message: "Support supprimé avec succès" }, { status: 200 });
  } catch (error: any) {
    console.error("Erreur lors de la suppression du support:", error);

    // FK: si des ligne_support / historique_preparation référencent le support
    if (error.code === "23503") {
      return NextResponse.json(
        { error: "Impossible de supprimer le support car il est référencé ailleurs" },
        { status: 409 }
      );
    }

    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
