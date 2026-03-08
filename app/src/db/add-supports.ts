/**
 * Add extra EN_ATTENTE supports for all preparateurs.
 * Run with: npm run db:add-supports
 */

import { db } from "../lib/db";
import {
  commande,
  ligneSupport,
  support,
  utilisateur,
} from "./schema";

async function addSupports() {
  const users = await db.select().from(utilisateur);
  const commandes = await db.select().from(commande);

  const prep012 = users.find((u) => u.codePreparateur === "012");
  const prep034 = users.find((u) => u.codePreparateur === "034");
  const prep078 = users.find((u) => u.codePreparateur === "078");

  if (!prep012 || !prep034 || !prep078) {
    console.error("Préparateurs introuvables — lancez d'abord npm run db:seed");
    process.exit(1);
  }

  const cmd1 = commandes.find((c) => c.numeroCommande === "CMD-2026-0001");
  const cmd2 = commandes.find((c) => c.numeroCommande === "CMD-2026-0002");
  const cmd3 = commandes.find((c) => c.numeroCommande === "CMD-2026-0003");

  if (!cmd1 || !cmd2 || !cmd3) {
    console.error("Commandes introuvables — lancez d'abord npm run db:seed");
    process.exit(1);
  }

  // Insert new supports (unique numeroSupport values)
  const inserted = await db
    .insert(support)
    .values([
      // prep012 — 3 nouveaux supports
      { numeroSupport: "42435710", codeCommande: cmd1.codeCommande, codePreparateur: prep012.id, typeContenant: "PALETTE", statut: "EN_ATTENTE", ordreCircuit: 4 },
      { numeroSupport: "42435711", codeCommande: cmd1.codeCommande, codePreparateur: prep012.id, typeContenant: "COMBI",   statut: "EN_ATTENTE", ordreCircuit: 5 },
      { numeroSupport: "42435712", codeCommande: cmd3.codeCommande, codePreparateur: prep012.id, typeContenant: "PALETTE", statut: "EN_ATTENTE", ordreCircuit: 2 },
      // prep034 — 2 nouveaux supports
      { numeroSupport: "42435720", codeCommande: cmd2.codeCommande, codePreparateur: prep034.id, typeContenant: "PALETTE", statut: "EN_ATTENTE", ordreCircuit: 3 },
      { numeroSupport: "42435721", codeCommande: cmd2.codeCommande, codePreparateur: prep034.id, typeContenant: "COMBI",   statut: "EN_ATTENTE", ordreCircuit: 4 },
      // prep078 — 2 supports (il n'en avait aucun)
      { numeroSupport: "42435730", codeCommande: cmd3.codeCommande, codePreparateur: prep078.id, typeContenant: "PALETTE", statut: "EN_COURS",   ordreCircuit: 1, dateDebutPreparation: new Date() },
      { numeroSupport: "42435731", codeCommande: cmd3.codeCommande, codePreparateur: prep078.id, typeContenant: "COMBI",   statut: "EN_ATTENTE", ordreCircuit: 2 },
    ])
    .onConflictDoNothing()
    .returning();

  if (inserted.length === 0) {
    console.log("ℹ️  Tous ces supports existent déjà (onConflictDoNothing).");
    process.exit(0);
  }

  const sup730 = inserted.find((s) => s.numeroSupport === "42435730");

  // Add lines to prep078's EN_COURS support
  if (sup730) {
    await db
      .insert(ligneSupport)
      .values([
        { codeSupport: sup730.codeSupport, codeProduit: "18302585", quantitePrevue: 2, ordrePrelevement: 1, statut: "A_PRELEVER" },
        { codeSupport: sup730.codeSupport, codeProduit: "18153451", quantitePrevue: 1, ordrePrelevement: 2, statut: "A_PRELEVER" },
        { codeSupport: sup730.codeSupport, codeProduit: "18111865", quantitePrevue: 3, ordrePrelevement: 3, statut: "A_PRELEVER" },
        { codeSupport: sup730.codeSupport, codeProduit: "47416384", quantitePrevue: 2, ordrePrelevement: 4, statut: "A_PRELEVER" },
        { codeSupport: sup730.codeSupport, codeProduit: "22001001", quantitePrevue: 4, ordrePrelevement: 5, statut: "A_PRELEVER" },
        { codeSupport: sup730.codeSupport, codeProduit: "33001001", quantitePrevue: 6, ordrePrelevement: 6, statut: "A_PRELEVER" },
      ])
      .onConflictDoNothing();
  }

  console.log(`✅ ${inserted.length} supports ajoutés :`);
  for (const s of inserted) {
    console.log(`  ${s.numeroSupport} — prep${users.find((u) => u.id === s.codePreparateur)?.codePreparateur} — ${s.statut} — ${s.typeContenant}`);
  }

  process.exit(0);
}

addSupports().catch((err) => {
  console.error("❌ Erreur:", err);
  process.exit(1);
});
