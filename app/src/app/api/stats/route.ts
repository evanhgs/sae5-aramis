import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { ligneSupport, support, utilisateur } from "@/db/schema";
import { eq, gte } from "drizzle-orm";

export async function GET() {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [preps, allSupports, lignesTerminees] = await Promise.all([
    db.select().from(utilisateur).where(eq(utilisateur.roleUtilisateur, "PREPARATEUR")),
    db.select().from(support),
    db
      .select({ codeSupport: ligneSupport.codeSupport })
      .from(ligneSupport)
      .where(eq(ligneSupport.statut, "TERMINE"))
      .where(gte(ligneSupport.datePrelevement, todayStart)),
  ]);

  const stats = preps.map((prep) => {
    const prepSupports = allSupports.filter((s) => s.codePreparateur === prep.id);

    const supportsFaits = prepSupports.filter(
      (s) =>
        s.statut === "TERMINE" &&
        s.dateFinPreparation &&
        new Date(s.dateFinPreparation) >= todayStart,
    ).length;

    const supportsRestants = prepSupports.filter(
      (s) => s.statut === "EN_ATTENTE" || s.statut === "EN_COURS",
    ).length;

    const prepSupportIds = new Set(prepSupports.map((s) => s.codeSupport));
    const colisFaits = lignesTerminees.filter((l) => prepSupportIds.has(l.codeSupport)).length;

    return {
      id: prep.id,
      nom: prep.nom,
      prenom: prep.prenom,
      codePreparateur: prep.codePreparateur,
      supportsFaits,
      colisFaits,
      supportsRestants,
    };
  });

  return NextResponse.json(stats);
}
