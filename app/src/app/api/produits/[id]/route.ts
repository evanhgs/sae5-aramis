import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { produit } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const body = await request.json();
  const { designation, hauteurCm, longueurCm, largeurCm, stockDisponible, actif } = body;

  const updated = await db
    .update(produit)
    .set({
      ...(designation !== undefined && { designation }),
      ...(hauteurCm !== undefined && { hauteurCm: String(hauteurCm) }),
      ...(longueurCm !== undefined && { longueurCm: String(longueurCm) }),
      ...(largeurCm !== undefined && { largeurCm: String(largeurCm) }),
      ...(stockDisponible !== undefined && { stockDisponible }),
      ...(actif !== undefined && { actif }),
    })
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
