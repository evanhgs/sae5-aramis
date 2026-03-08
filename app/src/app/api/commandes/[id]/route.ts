import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { commande, support, utilisateur } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { z } from "zod";

const patchSchema = z.object({
  codePreparateur: z.number().int().positive(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const commandeId = parseInt(id, 10);
  if (Number.isNaN(commandeId)) {
    return NextResponse.json({ error: "ID invalide" }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }
  const { codePreparateur } = parsed.data;

  // Verify commande exists
  const [cmd] = await db
    .select({ codeCommande: commande.codeCommande })
    .from(commande)
    .where(eq(commande.codeCommande, commandeId))
    .limit(1);
  if (!cmd) {
    return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
  }

  // Verify preparateur exists
  const [prep] = await db
    .select({ id: utilisateur.id })
    .from(utilisateur)
    .where(eq(utilisateur.id, codePreparateur))
    .limit(1);
  if (!prep) {
    return NextResponse.json({ error: "Préparateur introuvable" }, { status: 404 });
  }

  // Update commande
  await db
    .update(commande)
    .set({ codePreparateur })
    .where(eq(commande.codeCommande, commandeId));

  // Update all EN_ATTENTE supports of this commande
  const updatedSupports = await db
    .update(support)
    .set({
      codePreparateur,
      statut: "EN_COURS",
      dateDebutPreparation: new Date(),
    })
    .where(
      and(
        eq(support.codeCommande, commandeId),
        eq(support.statut, "EN_ATTENTE"),
      ),
    )
    .returning({ codeSupport: support.codeSupport });

  return NextResponse.json({
    success: true,
    supportsAssignes: updatedSupports.length,
  });
}
