import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { client, commande, quai, utilisateur } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET() {
  const result = await db
    .select()
    .from(commande)
    .leftJoin(client, eq(commande.codeClient, client.codeClient))
    .leftJoin(quai, eq(commande.codeQuai, quai.codeQuai))
    .leftJoin(utilisateur, eq(commande.codePreparateur, utilisateur.id));

  const commandes = result.map((row) => ({
    ...row.commande,
    client: row.client,
    quai: row.quai,
    preparateur: row.utilisateur,
  }));

  return NextResponse.json(commandes);
}
