import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { emplacement, produit } from "@/db/schema";
import { and, eq } from "drizzle-orm";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const body = await request.json();
  const { designation, hauteurCm, longueurCm, largeurCm, stockDisponible, actif,
          zone, allee, numeroEmplacement, niveau } = body;

  // Resolve new codeEmplacement when address fields are sent
  let newCodeEmplacement: number | null | undefined;
  const addressProvided = zone !== undefined;
  if (addressProvided) {
    if (zone && allee && numeroEmplacement && niveau) {
      const existing = await db
        .select()
        .from(emplacement)
        .where(and(
          eq(emplacement.zone, zone),
          eq(emplacement.allee, Number(allee)),
          eq(emplacement.numeroEmplacement, Number(numeroEmplacement)),
          eq(emplacement.niveau, String(niveau)),
        ))
        .limit(1);

      if (existing.length > 0) {
        newCodeEmplacement = existing[0].codeEmplacement;
      } else {
        const [created] = await db
          .insert(emplacement)
          .values({ zone, allee: Number(allee), numeroEmplacement: Number(numeroEmplacement), niveau: String(niveau) })
          .returning();
        newCodeEmplacement = created.codeEmplacement;
      }
    } else if (!zone && !allee && !numeroEmplacement && !niveau) {
      // All fields empty/null → clear the address
      newCodeEmplacement = null;
    } else {
      return NextResponse.json(
        { error: "Adresse incomplète : zone, allée, emplacement et niveau sont tous requis" },
        { status: 400 },
      );
    }
  }

  const patch: Record<string, unknown> = {};
  if (designation !== undefined) patch.designation = designation;
  if (hauteurCm !== undefined) patch.hauteurCm = String(hauteurCm);
  if (longueurCm !== undefined) patch.longueurCm = String(longueurCm);
  if (largeurCm !== undefined) patch.largeurCm = String(largeurCm);
  if (stockDisponible !== undefined) patch.stockDisponible = stockDisponible;
  if (actif !== undefined) patch.actif = actif;
  if (addressProvided) patch.codeEmplacement = newCodeEmplacement ?? null;

  const updated = await db
    .update(produit)
    .set(patch)
    .where(eq(produit.codeProduit, id))
    .returning();

  if (updated.length === 0) {
    return NextResponse.json({ error: "Produit non trouvé" }, { status: 404 });
  }

  return NextResponse.json(updated[0]);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const existing = await db.select().from(produit).where(eq(produit.codeProduit, id)).limit(1);
  if (existing.length === 0) {
    return NextResponse.json({ error: "Produit non trouvé" }, { status: 404 });
  }

  await db.delete(produit).where(eq(produit.codeProduit, id));
  return NextResponse.json({ message: "Produit supprimé" });
}
