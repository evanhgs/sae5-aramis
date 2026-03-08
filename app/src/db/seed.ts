/**
 * Seed script — populate the database with realistic test data.
 * Run with: npm run db:seed
 *
 * Test accounts:
 *   Superviseur : code 001 / password: aramis2026
 *   Préparateur : code 012 (Martin Lucas)   — no password
 *   Préparateur : code 034 (Dubois Emma)    — no password
 *   Préparateur : code 078 (Nguyen Thomas)  — no password
 */

import bcrypt from "bcrypt";
import { and, eq } from "drizzle-orm";
import { db } from "../lib/db";
import {
  client,
  commande,
  emplacement,
  ligneSupport,
  produit,
  quai,
  support,
  utilisateur,
} from "./schema";

async function seed() {
  console.log("🌱 Starting seed...");

  // ── 1. Utilisateurs ──────────────────────────────────────────────────
  const superviseurHash = await bcrypt.hash("aramis2026", 10);

  await db
    .insert(utilisateur)
    .values([
      {
        codePreparateur: "001",
        roleUtilisateur: "SUPERVISEUR",
        nom: "Admin",
        prenom: "Aramis",
        password: superviseurHash,
        actif: true,
      },
      {
        codePreparateur: "012",
        roleUtilisateur: "PREPARATEUR",
        nom: "Martin",
        prenom: "Lucas",
        actif: true,
      },
      {
        codePreparateur: "034",
        roleUtilisateur: "PREPARATEUR",
        nom: "Dubois",
        prenom: "Emma",
        actif: true,
      },
      {
        codePreparateur: "078",
        roleUtilisateur: "PREPARATEUR",
        nom: "Nguyen",
        prenom: "Thomas",
        actif: true,
      },
    ])
    .onConflictDoNothing();

  const users = await db.select().from(utilisateur);
  const superviseur = users.find((u) => u.codePreparateur === "001")!;
  const prep012 = users.find((u) => u.codePreparateur === "012")!;
  const prep034 = users.find((u) => u.codePreparateur === "034")!;
  const prep078 = users.find((u) => u.codePreparateur === "078")!;

  console.log("✓ Utilisateurs créés");

  // ── 2. Clients ───────────────────────────────────────────────────────
  await db
    .insert(client)
    .values([
      { codeClient: "11805", nomClient: "INTERMARCHE VALENCE", adresse: "26000 Valence" },
      { codeClient: "22430", nomClient: "INTERMARCHE ROMANS", adresse: "26100 Romans-sur-Isère" },
      { codeClient: "35712", nomClient: "INTERMARCHE CREST", adresse: "26400 Crest" },
    ])
    .onConflictDoNothing();

  console.log("✓ Clients créés");

  // ── 3. Quais ─────────────────────────────────────────────────────────
  await db
    .insert(quai)
    .values([
      { numeroQuai: "Q01", designation: "Quai Nord" },
      { numeroQuai: "Q02", designation: "Quai Sud" },
      { numeroQuai: "Q03", designation: "Quai Est" },
    ])
    .onConflictDoNothing();

  const quais = await db.select().from(quai);
  const q1 = quais.find((q) => q.numeroQuai === "Q01")!;
  const q2 = quais.find((q) => q.numeroQuai === "Q02")!;

  console.log("✓ Quais créés");

  // ── 4. Emplacements (Zone I + Zone H) ────────────────────────────────
  // Zone I : allées 5-8, numéros variés
  const emplacementsData = [
    // Zone I allée 8
    ...[ 10,11,12,15,16,17,18,20,21,22,23,24,25,26,27,28,30,34,36,37,38 ].map((n) => ({
      zone: "I" as const, allee: 8, numeroEmplacement: n, niveau: "00",
    })),
    // Zone I allée 7
    ...[ 5,10,15,20,25,30,35,40,45,50 ].map((n) => ({
      zone: "I" as const, allee: 7, numeroEmplacement: n, niveau: "00",
    })),
    // Zone I allée 6
    ...[ 8,16,24,32,40,48,56,64 ].map((n) => ({
      zone: "I" as const, allee: 6, numeroEmplacement: n, niveau: "00",
    })),
    // Zone H allée 4
    ...[ 12,24,36,48,60,72,84,96,108,120 ].map((n) => ({
      zone: "H" as const, allee: 4, numeroEmplacement: n, niveau: "00",
    })),
    // Zone H allée 3
    ...[ 10,20,30,40,50,60,70,80,90,100 ].map((n) => ({
      zone: "H" as const, allee: 3, numeroEmplacement: n, niveau: "01",
    })),
    // Zone H allée 2
    ...[ 5,15,25,35,45,55,65,75 ].map((n) => ({
      zone: "H" as const, allee: 2, numeroEmplacement: n, niveau: "00",
    })),
    // Zone H allée 1
    ...[ 10,20,30,40,50,60,70,80 ].map((n) => ({
      zone: "H" as const, allee: 1, numeroEmplacement: n, niveau: "00",
    })),
  ];

  await db.insert(emplacement).values(emplacementsData).onConflictDoNothing();

  const emps = await db.select().from(emplacement);
  function getEmp(zone: string, allee: number, num: number) {
    return emps.find(
      (e) => e.zone === zone && e.allee === allee && e.numeroEmplacement === num,
    );
  }

  console.log("✓ Emplacements créés");

  // ── 5. Produits ──────────────────────────────────────────────────────
  const produitsData = [
    // Zone I allée 8
    { codeProduit: "47416374", designation: "ITM PAIN POLKA LONG PAC 500G",      hauteurCm: "10", longueurCm: "30", largeurCm: "12", emp: getEmp("I",8,10) },
    { codeProduit: "18302585", designation: "BAG A BASE FARINE LR PAC 250G",     hauteurCm: "8",  longueurCm: "25", largeurCm: "10", emp: getEmp("I",8,11) },
    { codeProduit: "18153451", designation: "PAIN PAVE BIO PAC 400G",            hauteurCm: "9",  longueurCm: "28", largeurCm: "11", emp: getEmp("I",8,12) },
    { codeProduit: "18111865", designation: "PAIN PAILLASSE DU LARZAC 450GR",    hauteurCm: "9",  longueurCm: "30", largeurCm: "12", emp: getEmp("I",8,15) },
    { codeProduit: "47416384", designation: "PAVE MULTICEREALES PAC 400G",       hauteurCm: "9",  longueurCm: "28", largeurCm: "11", emp: getEmp("I",8,16) },
    { codeProduit: "18083459", designation: "BAG CONSTANCE CEREALE PAC 250G",    hauteurCm: "8",  longueurCm: "25", largeurCm: "10", emp: getEmp("I",8,17) },
    { codeProduit: "18206452", designation: "BAG. CEREALES BIO PAC 250G",        hauteurCm: "8",  longueurCm: "25", largeurCm: "10", emp: getEmp("I",8,18) },
    { codeProduit: "47416110", designation: "PAIN CAMPAGNE PAC 350G",            hauteurCm: "9",  longueurCm: "27", largeurCm: "11", emp: getEmp("I",8,20) },
    { codeProduit: "18111879", designation: "PAIN PAVE DU LARZAC 480GR",         hauteurCm: "9",  longueurCm: "30", largeurCm: "12", emp: getEmp("I",8,21) },
    { codeProduit: "18027872", designation: "PAIN AUX CEREALES PAC 300G",        hauteurCm: "8",  longueurCm: "26", largeurCm: "10", emp: getEmp("I",8,22) },
    { codeProduit: "18030738", designation: "PAIN PAVE 2 LINS PAC 300G",         hauteurCm: "8",  longueurCm: "26", largeurCm: "10", emp: getEmp("I",8,23) },
    { codeProduit: "18120759", designation: "PAIN BASE FARINE LR PAC 450G",      hauteurCm: "9",  longueurCm: "29", largeurCm: "11", emp: getEmp("I",8,24) },
    { codeProduit: "18120743", designation: "PAIN CAMPAGNARD PAC 400G",          hauteurCm: "9",  longueurCm: "28", largeurCm: "11", emp: getEmp("I",8,25) },
    { codeProduit: "18111880", designation: "BAGUETTE MILLAVOISE 250GR",         hauteurCm: "7",  longueurCm: "35", largeurCm: "8",  emp: getEmp("I",8,26) },
    { codeProduit: "47416335", designation: "PAIN MAIS TOURNESOL PAC 300G",      hauteurCm: "8",  longueurCm: "26", largeurCm: "10", emp: getEmp("I",8,27) },
    { codeProduit: "18227526", designation: "PAIN COMPLET BIO PAC 300G",         hauteurCm: "8",  longueurCm: "26", largeurCm: "10", emp: getEmp("I",8,28) },
    { codeProduit: "18111858", designation: "BAGUET MILAVOISE 6 GRAINE 250G",    hauteurCm: "7",  longueurCm: "35", largeurCm: "8",  emp: getEmp("I",8,30) },
    { codeProduit: "47416327", designation: "PAIN AUX NOIX PAC 300G",            hauteurCm: "8",  longueurCm: "26", largeurCm: "10", emp: getEmp("I",8,34) },
    { codeProduit: "18125572", designation: "PAIN BASE FAR COMPLT PAC 300G",     hauteurCm: "8",  longueurCm: "26", largeurCm: "10", emp: getEmp("I",8,36) },
    { codeProduit: "18029004", designation: "PAIN 5CER/GR BIO PAC 300G",         hauteurCm: "8",  longueurCm: "26", largeurCm: "10", emp: getEmp("I",8,37) },
    { codeProduit: "18137528", designation: "LA GENEREUSE PAC 300G",             hauteurCm: "8",  longueurCm: "26", largeurCm: "10", emp: getEmp("I",8,38) },
    // Zone I allée 7
    { codeProduit: "22001001", designation: "BRIOCHE TRANCHEE 500G",             hauteurCm: "14", longueurCm: "22", largeurCm: "12", emp: getEmp("I",7,5)  },
    { codeProduit: "22001002", designation: "PAIN DE MIE COMPLET 500G",          hauteurCm: "12", longueurCm: "20", largeurCm: "10", emp: getEmp("I",7,10) },
    { codeProduit: "22001003", designation: "PAIN DE MIE NATURE 400G",           hauteurCm: "11", longueurCm: "20", largeurCm: "10", emp: getEmp("I",7,15) },
    { codeProduit: "22001004", designation: "VIENNOISE PEPITES CHOCO 6X45G",     hauteurCm: "10", longueurCm: "30", largeurCm: "18", emp: getEmp("I",7,20) },
    { codeProduit: "22001005", designation: "PAIN VIENNOIS NATURE 6X45G",        hauteurCm: "10", longueurCm: "30", largeurCm: "18", emp: getEmp("I",7,25) },
    // Zone H allée 4
    { codeProduit: "33001001", designation: "CROISSANT BEURRE X6 270G",          hauteurCm: "8",  longueurCm: "20", largeurCm: "25", emp: getEmp("H",4,12) },
    { codeProduit: "33001002", designation: "PAIN AU CHOCOLAT X6 300G",          hauteurCm: "8",  longueurCm: "20", largeurCm: "25", emp: getEmp("H",4,24) },
    { codeProduit: "33001003", designation: "CHAUSSON POMMES X4 260G",           hauteurCm: "7",  longueurCm: "22", largeurCm: "22", emp: getEmp("H",4,36) },
    { codeProduit: "33001004", designation: "ECLAIR CAFE X2 160G",               hauteurCm: "6",  longueurCm: "25", largeurCm: "12", emp: getEmp("H",4,48) },
    // Zone H allée 2
    { codeProduit: "44001001", designation: "PIZZA MARGHERITA 400G",             hauteurCm: "4",  longueurCm: "30", largeurCm: "30", emp: getEmp("H",2,5)  },
    { codeProduit: "44001002", designation: "PIZZA REINE 430G",                  hauteurCm: "4",  longueurCm: "30", largeurCm: "30", emp: getEmp("H",2,15) },
    { codeProduit: "44001003", designation: "QUICHE LORRAINE 400G",              hauteurCm: "5",  longueurCm: "25", largeurCm: "25", emp: getEmp("H",2,25) },
  ];

  await db
    .insert(produit)
    .values(
      produitsData
        .filter((p) => p.emp)
        .map((p) => ({
          codeProduit: p.codeProduit,
          designation: p.designation,
          hauteurCm: p.hauteurCm,
          longueurCm: p.longueurCm,
          largeurCm: p.largeurCm,
          codeEmplacement: p.emp!.codeEmplacement,
          stockDisponible: 100,
          actif: true,
        })),
    )
    .onConflictDoNothing();

  console.log("✓ Produits créés");

  // ── 6. Commandes ─────────────────────────────────────────────────────
  await db
    .insert(commande)
    .values([
      {
        numeroCommande: "CMD-2026-0001",
        codeClient: "11805",
        codeQuai: q1.codeQuai,
        codePreparateur: prep012.id,
        statut: "EN_COURS",
      },
      {
        numeroCommande: "CMD-2026-0002",
        codeClient: "22430",
        codeQuai: q2.codeQuai,
        codePreparateur: prep034.id,
        statut: "EN_COURS",
      },
      {
        numeroCommande: "CMD-2026-0003",
        codeClient: "35712",
        codeQuai: q1.codeQuai,
        codePreparateur: prep012.id,
        statut: "EN_COURS",
      },
    ])
    .onConflictDoNothing();

  const commandes = await db.select().from(commande);
  const cmd1 = commandes.find((c) => c.numeroCommande === "CMD-2026-0001")!;
  const cmd2 = commandes.find((c) => c.numeroCommande === "CMD-2026-0002")!;
  const cmd3 = commandes.find((c) => c.numeroCommande === "CMD-2026-0003")!;

  console.log("✓ Commandes créées");

  // ── 7. Supports ──────────────────────────────────────────────────────
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  await db
    .insert(support)
    .values([
      // Supports pour prep012 (commande 1) — 3 supports
      {
        numeroSupport: "42435695",
        codeCommande: cmd1.codeCommande,
        codePreparateur: prep012.id,
        typeContenant: "PALETTE",
        statut: "EN_COURS",
        ordreCircuit: 1,
        dateDebutPreparation: new Date(),
      },
      {
        numeroSupport: "42435696",
        codeCommande: cmd1.codeCommande,
        codePreparateur: prep012.id,
        typeContenant: "COMBI",
        statut: "EN_ATTENTE",
        ordreCircuit: 2,
      },
      {
        numeroSupport: "42435697",
        codeCommande: cmd1.codeCommande,
        codePreparateur: prep012.id,
        typeContenant: "PALETTE",
        statut: "EN_ATTENTE",
        ordreCircuit: 3,
      },
      // Support terminé hier (stats du jour = 0 avant seed)
      {
        numeroSupport: "42435690",
        codeCommande: cmd3.codeCommande,
        codePreparateur: prep012.id,
        typeContenant: "PALETTE",
        statut: "TERMINE",
        ordreCircuit: 1,
        dateDebutPreparation: yesterday,
        dateFinPreparation: yesterday,
      },
      // Support pour prep034 (commande 2)
      {
        numeroSupport: "42435700",
        codeCommande: cmd2.codeCommande,
        codePreparateur: prep034.id,
        typeContenant: "COMBI",
        statut: "EN_COURS",
        ordreCircuit: 1,
        dateDebutPreparation: new Date(),
      },
      {
        numeroSupport: "42435701",
        codeCommande: cmd2.codeCommande,
        codePreparateur: prep034.id,
        typeContenant: "PALETTE",
        statut: "EN_ATTENTE",
        ordreCircuit: 2,
      },
    ])
    .onConflictDoNothing();

  const supports = await db.select().from(support);
  const s695 = supports.find((s) => s.numeroSupport === "42435695")!;
  const s696 = supports.find((s) => s.numeroSupport === "42435696")!;
  const s697 = supports.find((s) => s.numeroSupport === "42435697")!;
  const s690 = supports.find((s) => s.numeroSupport === "42435690")!;
  const s700 = supports.find((s) => s.numeroSupport === "42435700")!;

  console.log("✓ Supports créés");

  // ── 8. Lignes de support ─────────────────────────────────────────────
  // Support 42435695 (EN_COURS, prep012) — circuit complet I8 → I7
  await db
    .insert(ligneSupport)
    .values([
      { codeSupport: s695.codeSupport, codeProduit: "47416374", quantitePrevue: 2, ordrePrelevement: 1,  statut: "A_PRELEVER" },
      { codeSupport: s695.codeSupport, codeProduit: "18302585", quantitePrevue: 2, ordrePrelevement: 2,  statut: "A_PRELEVER" },
      { codeSupport: s695.codeSupport, codeProduit: "18153451", quantitePrevue: 1, ordrePrelevement: 3,  statut: "A_PRELEVER" },
      { codeSupport: s695.codeSupport, codeProduit: "18111865", quantitePrevue: 3, ordrePrelevement: 4,  statut: "A_PRELEVER" },
      { codeSupport: s695.codeSupport, codeProduit: "47416384", quantitePrevue: 2, ordrePrelevement: 5,  statut: "A_PRELEVER" },
      { codeSupport: s695.codeSupport, codeProduit: "18083459", quantitePrevue: 2, ordrePrelevement: 6,  statut: "A_PRELEVER" },
      { codeSupport: s695.codeSupport, codeProduit: "18111879", quantitePrevue: 1, ordrePrelevement: 7,  statut: "A_PRELEVER" },
      { codeSupport: s695.codeSupport, codeProduit: "22001001", quantitePrevue: 4, ordrePrelevement: 8,  statut: "A_PRELEVER" },
      { codeSupport: s695.codeSupport, codeProduit: "22001002", quantitePrevue: 3, ordrePrelevement: 9,  statut: "A_PRELEVER" },
      { codeSupport: s695.codeSupport, codeProduit: "22001003", quantitePrevue: 2, ordrePrelevement: 10, statut: "A_PRELEVER" },
    ])
    .onConflictDoNothing();

  // Support 42435696 (EN_ATTENTE, prep012) — zone H
  await db
    .insert(ligneSupport)
    .values([
      { codeSupport: s696.codeSupport, codeProduit: "33001001", quantitePrevue: 6, ordrePrelevement: 1, statut: "A_PRELEVER" },
      { codeSupport: s696.codeSupport, codeProduit: "33001002", quantitePrevue: 4, ordrePrelevement: 2, statut: "A_PRELEVER" },
      { codeSupport: s696.codeSupport, codeProduit: "33001003", quantitePrevue: 3, ordrePrelevement: 3, statut: "A_PRELEVER" },
      { codeSupport: s696.codeSupport, codeProduit: "44001001", quantitePrevue: 2, ordrePrelevement: 4, statut: "A_PRELEVER" },
      { codeSupport: s696.codeSupport, codeProduit: "44001002", quantitePrevue: 2, ordrePrelevement: 5, statut: "A_PRELEVER" },
    ])
    .onConflictDoNothing();

  // Support 42435697 (EN_ATTENTE, prep012) — mix I+H
  await db
    .insert(ligneSupport)
    .values([
      { codeSupport: s697.codeSupport, codeProduit: "18206452", quantitePrevue: 1, ordrePrelevement: 1, statut: "A_PRELEVER" },
      { codeSupport: s697.codeSupport, codeProduit: "47416110", quantitePrevue: 2, ordrePrelevement: 2, statut: "A_PRELEVER" },
      { codeSupport: s697.codeSupport, codeProduit: "18027872", quantitePrevue: 1, ordrePrelevement: 3, statut: "A_PRELEVER" },
      { codeSupport: s697.codeSupport, codeProduit: "18030738", quantitePrevue: 3, ordrePrelevement: 4, statut: "A_PRELEVER" },
      { codeSupport: s697.codeSupport, codeProduit: "44001003", quantitePrevue: 2, ordrePrelevement: 5, statut: "A_PRELEVER" },
      { codeSupport: s697.codeSupport, codeProduit: "47416327", quantitePrevue: 1, ordrePrelevement: 6, statut: "A_PRELEVER" },
    ])
    .onConflictDoNothing();

  // Support 42435690 (TERMINE, hier) — lignes terminées pour historique
  await db
    .insert(ligneSupport)
    .values([
      { codeSupport: s690.codeSupport, codeProduit: "18120759", quantitePrevue: 2, quantitePreparee: 2, ordrePrelevement: 1, statut: "TERMINE", datePrelevement: yesterday },
      { codeSupport: s690.codeSupport, codeProduit: "18120743", quantitePrevue: 3, quantitePreparee: 3, ordrePrelevement: 2, statut: "TERMINE", datePrelevement: yesterday },
      { codeSupport: s690.codeSupport, codeProduit: "47416335", quantitePrevue: 1, quantitePreparee: 0, quantiteManquante: 1, ordrePrelevement: 3, statut: "MANQUANT", datePrelevement: yesterday },
    ])
    .onConflictDoNothing();

  // Support 42435700 (EN_COURS, prep034)
  await db
    .insert(ligneSupport)
    .values([
      { codeSupport: s700.codeSupport, codeProduit: "22001004", quantitePrevue: 5, ordrePrelevement: 1, statut: "A_PRELEVER" },
      { codeSupport: s700.codeSupport, codeProduit: "22001005", quantitePrevue: 3, ordrePrelevement: 2, statut: "A_PRELEVER" },
      { codeSupport: s700.codeSupport, codeProduit: "33001004", quantitePrevue: 2, ordrePrelevement: 3, statut: "A_PRELEVER" },
      { codeSupport: s700.codeSupport, codeProduit: "18111858", quantitePrevue: 4, ordrePrelevement: 4, statut: "A_PRELEVER" },
    ])
    .onConflictDoNothing();

  console.log("✓ Lignes de support créées");

  console.log(`
✅ Seed terminé !

Comptes de test :
  Superviseur  → code: 001 / password: aramis2026
  Préparateur  → code: 012 (Martin Lucas)
  Préparateur  → code: 034 (Dubois Emma)
  Préparateur  → code: 078 (Nguyen Thomas — aucun support assigné)

Supports créés :
  42435695 — prep012 — EN_COURS  (10 colis, PALETTE, Zone I+I7)
  42435696 — prep012 — EN_ATTENTE (5 colis, COMBI, Zone H)
  42435697 — prep012 — EN_ATTENTE (6 colis, PALETTE, mix)
  42435700 — prep034 — EN_COURS  (4 colis, COMBI, Zone I7)
  42435701 — prep034 — EN_ATTENTE (pas de lignes)
  `);

  process.exit(0);
}

seed().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
