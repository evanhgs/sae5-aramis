import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { emplacement, produit } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET() {
  const result = await db
    .select({
      codeProduit: produit.codeProduit,
      designation: produit.designation,
      hauteurCm: produit.hauteurCm,
      longueurCm: produit.longueurCm,
      largeurCm: produit.largeurCm,
      stockDisponible: produit.stockDisponible,
      actif: produit.actif,
      codeEmplacement: produit.codeEmplacement,
      zone: emplacement.zone,
      allee: emplacement.allee,
      numeroEmplacement: emplacement.numeroEmplacement,
      niveau: emplacement.niveau,
    })
    .from(produit)
    .leftJoin(emplacement, eq(produit.codeEmplacement, emplacement.codeEmplacement));

  return NextResponse.json(result);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { codeProduit, designation, hauteurCm, longueurCm, largeurCm, codeEmplacement, stockDisponible } = body;

  if (!codeProduit || !designation || !hauteurCm || !longueurCm || !largeurCm) {
    return NextResponse.json({ error: "Champs requis manquants" }, { status: 400 });
  }

  const [inserted] = await db
    .insert(produit)
    .values({
      codeProduit,
      designation,
      hauteurCm: String(hauteurCm),
      longueurCm: String(longueurCm),
      largeurCm: String(largeurCm),
      codeEmplacement: codeEmplacement ?? null,
      stockDisponible: stockDisponible ?? 0,
      actif: true,
    })
    .returning();

  return NextResponse.json(inserted, { status: 201 });
}
