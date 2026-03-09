import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  client,
  commande,
  emplacement,
  historiquePreparation,
  ligneSupport,
  produit,
  quai,
  support,
  utilisateur,
} from "@/db/schema";

export async function GET() {
  //if (process.env.NODE_ENV === "production") {
  //  return NextResponse.json({ error: "Not available in production" }, { status: 403 });
  //}

  try {
    // Delete in FK-safe order (children before parents)
    await db.delete(historiquePreparation);
    await db.delete(ligneSupport);
    await db.delete(support);
    await db.delete(commande);
    await db.delete(produit);
    await db.delete(emplacement);
    await db.delete(quai);
    await db.delete(client);
    await db.delete(utilisateur);

    return NextResponse.json({ ok: true, message: "Base de données vidée" });
  } catch (err) {
    console.error("Reset error:", err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
