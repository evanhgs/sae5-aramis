import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { db } from "@/lib/db";
import {
  client,
  commande,
  emplacement,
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
    const prep012 = users.find((u) => u.codePreparateur === "012")!;
    const prep034 = users.find((u) => u.codePreparateur === "034")!;
    const prep078 = users.find((u) => u.codePreparateur === "078")!;

    // ── 2. Clients ───────────────────────────────────────────────────────
    await db
      .insert(client)
      .values([
        { codeClient: "11805", nomClient: "INTERMARCHE VALENCE", adresse: "26000 Valence" },
        { codeClient: "22430", nomClient: "INTERMARCHE ROMANS", adresse: "26100 Romans-sur-Isère" },
        { codeClient: "35712", nomClient: "INTERMARCHE CREST", adresse: "26400 Crest" },
      ])
      .onConflictDoNothing();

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

    // ── 4. Emplacements ───────────────────────────────────────────────────
    const emplacementsData = [
      ...[10, 11, 12, 15, 16, 17, 18, 20, 21, 22, 23, 24, 25, 26, 27, 28, 30, 34, 36, 37, 38].map((n) => ({
        zone: "I" as const, allee: 8, numeroEmplacement: n, niveau: "00",
      })),
      ...[5, 10, 15, 20, 25, 30, 35, 40, 45, 50].map((n) => ({
        zone: "I" as const, allee: 7, numeroEmplacement: n, niveau: "00",
      })),
      ...[8, 16, 24, 32, 40, 48, 56, 64].map((n) => ({
        zone: "I" as const, allee: 6, numeroEmplacement: n, niveau: "00",
      })),
      ...[12, 24, 36, 48, 60, 72, 84, 96, 108, 120].map((n) => ({
        zone: "H" as const, allee: 4, numeroEmplacement: n, niveau: "00",
      })),
      ...[10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((n) => ({
        zone: "H" as const, allee: 3, numeroEmplacement: n, niveau: "01",
      })),
      ...[5, 15, 25, 35, 45, 55, 65, 75].map((n) => ({
        zone: "H" as const, allee: 2, numeroEmplacement: n, niveau: "00",
      })),
      ...[10, 20, 30, 40, 50, 60, 70, 80].map((n) => ({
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

    // ── 5. Produits ───────────────────────────────────────────────────────
    const produitsData = [
      { codeProduit: "47416374", designation: "ITM PAIN POLKA LONG PAC 500G",   hauteurCm: "10", longueurCm: "30", largeurCm: "12", emp: getEmp("I", 8, 10) },
      { codeProduit: "18302585", designation: "BAG A BASE FARINE LR PAC 250G",  hauteurCm: "8",  longueurCm: "25", largeurCm: "10", emp: getEmp("I", 8, 11) },
      { codeProduit: "18153451", designation: "PAIN PAVE BIO PAC 400G",         hauteurCm: "9",  longueurCm: "28", largeurCm: "11", emp: getEmp("I", 8, 12) },
      { codeProduit: "18111865", designation: "PAIN PAILLASSE DU LARZAC 450GR", hauteurCm: "9",  longueurCm: "30", largeurCm: "12", emp: getEmp("I", 8, 15) },
      { codeProduit: "47416384", designation: "PAVE MULTICEREALES PAC 400G",    hauteurCm: "9",  longueurCm: "28", largeurCm: "11", emp: getEmp("I", 8, 16) },
      { codeProduit: "18083459", designation: "BAG CONSTANCE CEREALE PAC 250G", hauteurCm: "8",  longueurCm: "25", largeurCm: "10", emp: getEmp("I", 8, 17) },
      { codeProduit: "18206452", designation: "BAG. CEREALES BIO PAC 250G",     hauteurCm: "8",  longueurCm: "25", largeurCm: "10", emp: getEmp("I", 8, 18) },
      { codeProduit: "47416110", designation: "PAIN CAMPAGNE PAC 350G",         hauteurCm: "9",  longueurCm: "27", largeurCm: "11", emp: getEmp("I", 8, 20) },
      { codeProduit: "18111879", designation: "PAIN PAVE DU LARZAC 480GR",      hauteurCm: "9",  longueurCm: "30", largeurCm: "12", emp: getEmp("I", 8, 21) },
      { codeProduit: "18027872", designation: "PAIN AUX CEREALES PAC 300G",     hauteurCm: "8",  longueurCm: "26", largeurCm: "10", emp: getEmp("I", 8, 22) },
      { codeProduit: "18030738", designation: "PAIN PAVE 2 LINS PAC 300G",      hauteurCm: "8",  longueurCm: "26", largeurCm: "10", emp: getEmp("I", 8, 23) },
      { codeProduit: "18120759", designation: "PAIN BASE FARINE LR PAC 450G",   hauteurCm: "9",  longueurCm: "29", largeurCm: "11", emp: getEmp("I", 8, 24) },
      { codeProduit: "18120743", designation: "PAIN CAMPAGNARD PAC 400G",       hauteurCm: "9",  longueurCm: "28", largeurCm: "11", emp: getEmp("I", 8, 25) },
      { codeProduit: "18111880", designation: "BAGUETTE MILLAVOISE 250GR",      hauteurCm: "7",  longueurCm: "35", largeurCm: "8",  emp: getEmp("I", 8, 26) },
      { codeProduit: "47416335", designation: "PAIN MAIS TOURNESOL PAC 300G",   hauteurCm: "8",  longueurCm: "26", largeurCm: "10", emp: getEmp("I", 8, 27) },
      { codeProduit: "18227526", designation: "PAIN COMPLET BIO PAC 300G",      hauteurCm: "8",  longueurCm: "26", largeurCm: "10", emp: getEmp("I", 8, 28) },
      { codeProduit: "18111858", designation: "BAGUET MILAVOISE 6 GRAINE 250G", hauteurCm: "7",  longueurCm: "35", largeurCm: "8",  emp: getEmp("I", 8, 30) },
      { codeProduit: "47416327", designation: "PAIN AUX NOIX PAC 300G",         hauteurCm: "8",  longueurCm: "26", largeurCm: "10", emp: getEmp("I", 8, 34) },
      { codeProduit: "18125572", designation: "PAIN BASE FAR COMPLT PAC 300G",  hauteurCm: "8",  longueurCm: "26", largeurCm: "10", emp: getEmp("I", 8, 36) },
      { codeProduit: "18029004", designation: "PAIN 5CER/GR BIO PAC 300G",      hauteurCm: "8",  longueurCm: "26", largeurCm: "10", emp: getEmp("I", 8, 37) },
      { codeProduit: "18137528", designation: "LA GENEREUSE PAC 300G",          hauteurCm: "8",  longueurCm: "26", largeurCm: "10", emp: getEmp("I", 8, 38) },
      { codeProduit: "22001001", designation: "BRIOCHE TRANCHEE 500G",          hauteurCm: "14", longueurCm: "22", largeurCm: "12", emp: getEmp("I", 7, 5)  },
      { codeProduit: "22001002", designation: "PAIN DE MIE COMPLET 500G",       hauteurCm: "12", longueurCm: "20", largeurCm: "10", emp: getEmp("I", 7, 10) },
      { codeProduit: "22001003", designation: "PAIN DE MIE NATURE 400G",        hauteurCm: "11", longueurCm: "20", largeurCm: "10", emp: getEmp("I", 7, 15) },
      { codeProduit: "22001004", designation: "VIENNOISE PEPITES CHOCO 6X45G",  hauteurCm: "10", longueurCm: "30", largeurCm: "18", emp: getEmp("I", 7, 20) },
      { codeProduit: "22001005", designation: "PAIN VIENNOIS NATURE 6X45G",     hauteurCm: "10", longueurCm: "30", largeurCm: "18", emp: getEmp("I", 7, 25) },
      { codeProduit: "33001001", designation: "CROISSANT BEURRE X6 270G",       hauteurCm: "8",  longueurCm: "20", largeurCm: "25", emp: getEmp("H", 4, 12) },
      { codeProduit: "33001002", designation: "PAIN AU CHOCOLAT X6 300G",       hauteurCm: "8",  longueurCm: "20", largeurCm: "25", emp: getEmp("H", 4, 24) },
      { codeProduit: "33001003", designation: "CHAUSSON POMMES X4 260G",        hauteurCm: "7",  longueurCm: "22", largeurCm: "22", emp: getEmp("H", 4, 36) },
      { codeProduit: "33001004", designation: "ECLAIR CAFE X2 160G",            hauteurCm: "6",  longueurCm: "25", largeurCm: "12", emp: getEmp("H", 4, 48) },
      { codeProduit: "44001001", designation: "PIZZA MARGHERITA 400G",          hauteurCm: "4",  longueurCm: "30", largeurCm: "30", emp: getEmp("H", 2, 5)  },
      { codeProduit: "44001002", designation: "PIZZA REINE 430G",               hauteurCm: "4",  longueurCm: "30", largeurCm: "30", emp: getEmp("H", 2, 15) },
      { codeProduit: "44001003", designation: "QUICHE LORRAINE 400G",           hauteurCm: "5",  longueurCm: "25", largeurCm: "25", emp: getEmp("H", 2, 25) },
      // Zone I allée 7 (slots restants : 30,35,40,45,50)
      { codeProduit: "22001006", designation: "PAIN BURGER X4 320G",            hauteurCm: "10", longueurCm: "22", largeurCm: "18", emp: getEmp("I", 7, 30) },
      { codeProduit: "22001007", designation: "PAIN HOT-DOG X6 240G",           hauteurCm: "9",  longueurCm: "28", largeurCm: "10", emp: getEmp("I", 7, 35) },
      { codeProduit: "22001008", designation: "BAGUETTE PRECUITE X4 280G",      hauteurCm: "8",  longueurCm: "36", largeurCm: "9",  emp: getEmp("I", 7, 40) },
      { codeProduit: "22001009", designation: "PAIN CIABATTA X2 300G",          hauteurCm: "7",  longueurCm: "28", largeurCm: "14", emp: getEmp("I", 7, 45) },
      { codeProduit: "22001010", designation: "FOCACCIA NATURE 250G",           hauteurCm: "6",  longueurCm: "25", largeurCm: "20", emp: getEmp("I", 7, 50) },
      // Zone I allée 6 (slots : 8,16,24,32,40,48,56,64)
      { codeProduit: "55001001", designation: "CAKE CITRON PAC 300G",           hauteurCm: "8",  longueurCm: "20", largeurCm: "10", emp: getEmp("I", 6, 8)  },
      { codeProduit: "55001002", designation: "MUFFIN MYRTILLE X4 240G",        hauteurCm: "9",  longueurCm: "18", largeurCm: "12", emp: getEmp("I", 6, 16) },
      { codeProduit: "55001003", designation: "BROWNIE CHOCO X6 270G",          hauteurCm: "5",  longueurCm: "22", largeurCm: "16", emp: getEmp("I", 6, 24) },
      { codeProduit: "55001004", designation: "TARTE POMMES FEUILLETEE 600G",   hauteurCm: "5",  longueurCm: "26", largeurCm: "26", emp: getEmp("I", 6, 32) },
      { codeProduit: "55001005", designation: "FONDANT CHOCOLAT X2 180G",       hauteurCm: "6",  longueurCm: "16", largeurCm: "12", emp: getEmp("I", 6, 40) },
      { codeProduit: "55001006", designation: "GATEAU YAOURT PAC 500G",         hauteurCm: "9",  longueurCm: "22", largeurCm: "12", emp: getEmp("I", 6, 48) },
      { codeProduit: "55001007", designation: "QUATRE-QUARTS BRETON 400G",      hauteurCm: "8",  longueurCm: "20", largeurCm: "10", emp: getEmp("I", 6, 56) },
      { codeProduit: "55001008", designation: "PALMIER SUCRE X8 200G",          hauteurCm: "4",  longueurCm: "18", largeurCm: "14", emp: getEmp("I", 6, 64) },
      // Zone H allée 3 (slots : 10,20,30,40,50,60,70,80,90,100)
      { codeProduit: "66001001", designation: "LASAGNES BOLOGNAISE 400G",       hauteurCm: "6",  longueurCm: "22", largeurCm: "18", emp: getEmp("H", 3, 10)  },
      { codeProduit: "66001002", designation: "GRATIN DAUPHINOIS 450G",         hauteurCm: "6",  longueurCm: "22", largeurCm: "18", emp: getEmp("H", 3, 20)  },
      { codeProduit: "66001003", designation: "HACHIS PARMENTIER 380G",         hauteurCm: "5",  longueurCm: "20", largeurCm: "16", emp: getEmp("H", 3, 30)  },
      { codeProduit: "66001004", designation: "MOUSSAKA 350G",                  hauteurCm: "5",  longueurCm: "20", largeurCm: "16", emp: getEmp("H", 3, 40)  },
      { codeProduit: "66001005", designation: "BLANQUETTE VEAU 300G",           hauteurCm: "8",  longueurCm: "14", largeurCm: "14", emp: getEmp("H", 3, 50)  },
      { codeProduit: "66001006", designation: "BOEUF BOURGUIGNON 350G",         hauteurCm: "8",  longueurCm: "14", largeurCm: "14", emp: getEmp("H", 3, 60)  },
      { codeProduit: "66001007", designation: "POULET BASQUAISE 320G",          hauteurCm: "7",  longueurCm: "14", largeurCm: "14", emp: getEmp("H", 3, 70)  },
      { codeProduit: "66001008", designation: "CABILLAUD SAUCE VIERGE 280G",    hauteurCm: "4",  longueurCm: "22", largeurCm: "14", emp: getEmp("H", 3, 80)  },
      { codeProduit: "66001009", designation: "SAUMON EPINARDS 300G",           hauteurCm: "4",  longueurCm: "22", largeurCm: "14", emp: getEmp("H", 3, 90)  },
      { codeProduit: "66001010", designation: "COLIN MEUNIERE 260G",            hauteurCm: "4",  longueurCm: "22", largeurCm: "14", emp: getEmp("H", 3, 100) },
      // Zone H allée 4 (slots restants : 60,72,84,96,108,120)
      { codeProduit: "33001005", designation: "MILLE-FEUILLE X2 220G",          hauteurCm: "7",  longueurCm: "18", largeurCm: "10", emp: getEmp("H", 4, 60)  },
      { codeProduit: "33001006", designation: "PARIS-BREST X2 200G",            hauteurCm: "8",  longueurCm: "20", largeurCm: "14", emp: getEmp("H", 4, 72)  },
      { codeProduit: "33001007", designation: "TARTE CITRON MERINGUEE 500G",    hauteurCm: "6",  longueurCm: "24", largeurCm: "24", emp: getEmp("H", 4, 84)  },
      { codeProduit: "33001008", designation: "TARTE FRAISE 480G",              hauteurCm: "6",  longueurCm: "24", largeurCm: "24", emp: getEmp("H", 4, 96)  },
      { codeProduit: "33001009", designation: "OPERA 400G",                     hauteurCm: "7",  longueurCm: "22", largeurCm: "12", emp: getEmp("H", 4, 108) },
      { codeProduit: "33001010", designation: "CHARLOTTE FRAMBOISE 480G",       hauteurCm: "10", longueurCm: "18", largeurCm: "18", emp: getEmp("H", 4, 120) },
      // Zone H allée 1 (slots : 10,20,30,40,50,60,70,80)
      { codeProduit: "77001001", designation: "FRITES EXTRA CROUSTILLANTES 1KG",hauteurCm: "10", longueurCm: "24", largeurCm: "16", emp: getEmp("H", 1, 10) },
      { codeProduit: "77001002", designation: "POMMES NOISETTES X30 500G",      hauteurCm: "7",  longueurCm: "22", largeurCm: "14", emp: getEmp("H", 1, 20) },
      { codeProduit: "77001003", designation: "GALETTES SARRASIN X8 400G",      hauteurCm: "3",  longueurCm: "26", largeurCm: "26", emp: getEmp("H", 1, 30) },
      { codeProduit: "77001004", designation: "CREPETTES BEURRE X8 320G",       hauteurCm: "3",  longueurCm: "26", largeurCm: "26", emp: getEmp("H", 1, 40) },
      { codeProduit: "77001005", designation: "STEAK HACHE 15% MG X4 480G",     hauteurCm: "5",  longueurCm: "22", largeurCm: "16", emp: getEmp("H", 1, 50) },
      { codeProduit: "77001006", designation: "ESCALOPE POULET PANEE X4 400G",  hauteurCm: "5",  longueurCm: "24", largeurCm: "16", emp: getEmp("H", 1, 60) },
      { codeProduit: "77001007", designation: "NUGGETS POULET X12 336G",        hauteurCm: "5",  longueurCm: "22", largeurCm: "16", emp: getEmp("H", 1, 70) },
      { codeProduit: "77001008", designation: "CORDONS BLEUS X4 400G",          hauteurCm: "5",  longueurCm: "24", largeurCm: "16", emp: getEmp("H", 1, 80) },
      // Zone H allée 2 (slots restants : 35,45,55,65,75)
      { codeProduit: "44001004", designation: "PIZZA 4 FROMAGES 430G",          hauteurCm: "4",  longueurCm: "30", largeurCm: "30", emp: getEmp("H", 2, 35) },
      { codeProduit: "44001005", designation: "PIZZA PEPPERONI 420G",           hauteurCm: "4",  longueurCm: "30", largeurCm: "30", emp: getEmp("H", 2, 45) },
      { codeProduit: "44001006", designation: "TARTE FLAMBEE ALSACIENNE 380G",  hauteurCm: "3",  longueurCm: "32", largeurCm: "22", emp: getEmp("H", 2, 55) },
      { codeProduit: "44001007", designation: "QUICHE SAUMON EPINARDS 400G",    hauteurCm: "5",  longueurCm: "25", largeurCm: "25", emp: getEmp("H", 2, 65) },
      { codeProduit: "44001008", designation: "FLAMICHE POIREAUX 360G",         hauteurCm: "5",  longueurCm: "25", largeurCm: "25", emp: getEmp("H", 2, 75) },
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

    // ── 6. Commandes ──────────────────────────────────────────────────────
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
        {
          numeroCommande: "CMD-2026-0004",
          codeClient: "11805",
          codeQuai: q2.codeQuai,
          codePreparateur: prep078.id,
          statut: "EN_COURS",
        },
      ])
      .onConflictDoNothing();

    const commandes = await db.select().from(commande);
    const cmd1 = commandes.find((c) => c.numeroCommande === "CMD-2026-0001")!;
    const cmd2 = commandes.find((c) => c.numeroCommande === "CMD-2026-0002")!;
    const cmd3 = commandes.find((c) => c.numeroCommande === "CMD-2026-0003")!;
    const cmd4 = commandes.find((c) => c.numeroCommande === "CMD-2026-0004")!;

    // ── 7. Supports ───────────────────────────────────────────────────────
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    await db
      .insert(support)
      .values([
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
        // Support gros volume (55 lignes) — prep078
        {
          numeroSupport: "42435720",
          codeCommande: cmd4.codeCommande,
          codePreparateur: prep078.id,
          typeContenant: "PALETTE",
          statut: "EN_COURS",
          ordreCircuit: 1,
          dateDebutPreparation: new Date(),
        },
      ])
      .onConflictDoNothing();

    const supports = await db.select().from(support);
    const s695 = supports.find((s) => s.numeroSupport === "42435695")!;
    const s696 = supports.find((s) => s.numeroSupport === "42435696")!;
    const s697 = supports.find((s) => s.numeroSupport === "42435697")!;
    const s690 = supports.find((s) => s.numeroSupport === "42435690")!;
    const s700 = supports.find((s) => s.numeroSupport === "42435700")!;
    const s720 = supports.find((s) => s.numeroSupport === "42435720")!;

    // ── 8. Lignes de support ──────────────────────────────────────────────
    await db
      .insert(ligneSupport)
      .values([
        // Support 42435695 (EN_COURS, prep012) — 35 lignes, circuit I8→I7→I6→H4→H3→H2→H1
        // Zone I allée 8
        { codeSupport: s695.codeSupport, codeProduit: "47416374", quantitePrevue: 2, ordrePrelevement: 1,  statut: "A_PRELEVER" },
        { codeSupport: s695.codeSupport, codeProduit: "18302585", quantitePrevue: 2, ordrePrelevement: 2,  statut: "A_PRELEVER" },
        { codeSupport: s695.codeSupport, codeProduit: "18153451", quantitePrevue: 1, ordrePrelevement: 3,  statut: "A_PRELEVER" },
        { codeSupport: s695.codeSupport, codeProduit: "18111865", quantitePrevue: 3, ordrePrelevement: 4,  statut: "A_PRELEVER" },
        { codeSupport: s695.codeSupport, codeProduit: "47416384", quantitePrevue: 2, ordrePrelevement: 5,  statut: "A_PRELEVER" },
        { codeSupport: s695.codeSupport, codeProduit: "18083459", quantitePrevue: 2, ordrePrelevement: 6,  statut: "A_PRELEVER" },
        { codeSupport: s695.codeSupport, codeProduit: "18206452", quantitePrevue: 3, ordrePrelevement: 7,  statut: "A_PRELEVER" },
        { codeSupport: s695.codeSupport, codeProduit: "47416110", quantitePrevue: 2, ordrePrelevement: 8,  statut: "A_PRELEVER" },
        { codeSupport: s695.codeSupport, codeProduit: "18111879", quantitePrevue: 1, ordrePrelevement: 9,  statut: "A_PRELEVER" },
        { codeSupport: s695.codeSupport, codeProduit: "18027872", quantitePrevue: 4, ordrePrelevement: 10, statut: "A_PRELEVER" },
        { codeSupport: s695.codeSupport, codeProduit: "18030738", quantitePrevue: 2, ordrePrelevement: 11, statut: "A_PRELEVER" },
        { codeSupport: s695.codeSupport, codeProduit: "18120759", quantitePrevue: 3, ordrePrelevement: 12, statut: "A_PRELEVER" },
        { codeSupport: s695.codeSupport, codeProduit: "18120743", quantitePrevue: 1, ordrePrelevement: 13, statut: "A_PRELEVER" },
        { codeSupport: s695.codeSupport, codeProduit: "18111880", quantitePrevue: 5, ordrePrelevement: 14, statut: "A_PRELEVER" },
        { codeSupport: s695.codeSupport, codeProduit: "47416335", quantitePrevue: 2, ordrePrelevement: 15, statut: "A_PRELEVER" },
        { codeSupport: s695.codeSupport, codeProduit: "18227526", quantitePrevue: 3, ordrePrelevement: 16, statut: "A_PRELEVER" },
        { codeSupport: s695.codeSupport, codeProduit: "18111858", quantitePrevue: 2, ordrePrelevement: 17, statut: "A_PRELEVER" },
        { codeSupport: s695.codeSupport, codeProduit: "47416327", quantitePrevue: 4, ordrePrelevement: 18, statut: "A_PRELEVER" },
        { codeSupport: s695.codeSupport, codeProduit: "18125572", quantitePrevue: 2, ordrePrelevement: 19, statut: "A_PRELEVER" },
        { codeSupport: s695.codeSupport, codeProduit: "18029004", quantitePrevue: 3, ordrePrelevement: 20, statut: "A_PRELEVER" },
        { codeSupport: s695.codeSupport, codeProduit: "18137528", quantitePrevue: 2, ordrePrelevement: 21, statut: "A_PRELEVER" },
        // Zone I allée 7
        { codeSupport: s695.codeSupport, codeProduit: "22001001", quantitePrevue: 4, ordrePrelevement: 22, statut: "A_PRELEVER" },
        { codeSupport: s695.codeSupport, codeProduit: "22001002", quantitePrevue: 3, ordrePrelevement: 23, statut: "A_PRELEVER" },
        { codeSupport: s695.codeSupport, codeProduit: "22001003", quantitePrevue: 2, ordrePrelevement: 24, statut: "A_PRELEVER" },
        { codeSupport: s695.codeSupport, codeProduit: "22001004", quantitePrevue: 5, ordrePrelevement: 25, statut: "A_PRELEVER" },
        { codeSupport: s695.codeSupport, codeProduit: "22001005", quantitePrevue: 3, ordrePrelevement: 26, statut: "A_PRELEVER" },
        { codeSupport: s695.codeSupport, codeProduit: "22001006", quantitePrevue: 4, ordrePrelevement: 27, statut: "A_PRELEVER" },
        { codeSupport: s695.codeSupport, codeProduit: "22001007", quantitePrevue: 2, ordrePrelevement: 28, statut: "A_PRELEVER" },
        // Zone I allée 6
        { codeSupport: s695.codeSupport, codeProduit: "55001001", quantitePrevue: 3, ordrePrelevement: 29, statut: "A_PRELEVER" },
        { codeSupport: s695.codeSupport, codeProduit: "55001002", quantitePrevue: 4, ordrePrelevement: 30, statut: "A_PRELEVER" },
        { codeSupport: s695.codeSupport, codeProduit: "55001003", quantitePrevue: 2, ordrePrelevement: 31, statut: "A_PRELEVER" },
        // Zone H allée 4
        { codeSupport: s695.codeSupport, codeProduit: "33001001", quantitePrevue: 6, ordrePrelevement: 32, statut: "A_PRELEVER" },
        { codeSupport: s695.codeSupport, codeProduit: "33001002", quantitePrevue: 4, ordrePrelevement: 33, statut: "A_PRELEVER" },
        // Zone H allée 2
        { codeSupport: s695.codeSupport, codeProduit: "44001001", quantitePrevue: 3, ordrePrelevement: 34, statut: "A_PRELEVER" },
        // Zone H allée 1
        { codeSupport: s695.codeSupport, codeProduit: "77001001", quantitePrevue: 5, ordrePrelevement: 35, statut: "A_PRELEVER" },
        // Support 42435696 (EN_ATTENTE, prep012)
        { codeSupport: s696.codeSupport, codeProduit: "33001001", quantitePrevue: 6, ordrePrelevement: 1, statut: "A_PRELEVER" },
        { codeSupport: s696.codeSupport, codeProduit: "33001002", quantitePrevue: 4, ordrePrelevement: 2, statut: "A_PRELEVER" },
        { codeSupport: s696.codeSupport, codeProduit: "33001003", quantitePrevue: 3, ordrePrelevement: 3, statut: "A_PRELEVER" },
        { codeSupport: s696.codeSupport, codeProduit: "44001001", quantitePrevue: 2, ordrePrelevement: 4, statut: "A_PRELEVER" },
        { codeSupport: s696.codeSupport, codeProduit: "44001002", quantitePrevue: 2, ordrePrelevement: 5, statut: "A_PRELEVER" },
        // Support 42435697 (EN_ATTENTE, prep012)
        { codeSupport: s697.codeSupport, codeProduit: "18206452", quantitePrevue: 1, ordrePrelevement: 1, statut: "A_PRELEVER" },
        { codeSupport: s697.codeSupport, codeProduit: "47416110", quantitePrevue: 2, ordrePrelevement: 2, statut: "A_PRELEVER" },
        { codeSupport: s697.codeSupport, codeProduit: "18027872", quantitePrevue: 1, ordrePrelevement: 3, statut: "A_PRELEVER" },
        { codeSupport: s697.codeSupport, codeProduit: "18030738", quantitePrevue: 3, ordrePrelevement: 4, statut: "A_PRELEVER" },
        { codeSupport: s697.codeSupport, codeProduit: "44001003", quantitePrevue: 2, ordrePrelevement: 5, statut: "A_PRELEVER" },
        { codeSupport: s697.codeSupport, codeProduit: "47416327", quantitePrevue: 1, ordrePrelevement: 6, statut: "A_PRELEVER" },
        // Support 42435690 (TERMINE, hier)
        { codeSupport: s690.codeSupport, codeProduit: "18120759", quantitePrevue: 2, quantitePreparee: 2, ordrePrelevement: 1, statut: "TERMINE",  datePrelevement: yesterday },
        { codeSupport: s690.codeSupport, codeProduit: "18120743", quantitePrevue: 3, quantitePreparee: 3, ordrePrelevement: 2, statut: "TERMINE",  datePrelevement: yesterday },
        { codeSupport: s690.codeSupport, codeProduit: "47416335", quantitePrevue: 1, quantitePreparee: 0, quantiteManquante: 1, ordrePrelevement: 3, statut: "MANQUANT", datePrelevement: yesterday },
        // Support 42435700 (EN_COURS, prep034)
        { codeSupport: s700.codeSupport, codeProduit: "22001004", quantitePrevue: 5, ordrePrelevement: 1, statut: "A_PRELEVER" },
        { codeSupport: s700.codeSupport, codeProduit: "22001005", quantitePrevue: 3, ordrePrelevement: 2, statut: "A_PRELEVER" },
        { codeSupport: s700.codeSupport, codeProduit: "33001004", quantitePrevue: 2, ordrePrelevement: 3, statut: "A_PRELEVER" },
        { codeSupport: s700.codeSupport, codeProduit: "18111858", quantitePrevue: 4, ordrePrelevement: 4, statut: "A_PRELEVER" },
        // Support 42435720 (EN_COURS, prep078) — 55 lignes, circuit complet I8→I7→I6→H4→H3→H2→H1
        { codeSupport: s720.codeSupport, codeProduit: "47416374", quantitePrevue: 3,  ordrePrelevement: 1,  statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "18302585", quantitePrevue: 2,  ordrePrelevement: 2,  statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "18153451", quantitePrevue: 4,  ordrePrelevement: 3,  statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "18111865", quantitePrevue: 2,  ordrePrelevement: 4,  statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "47416384", quantitePrevue: 3,  ordrePrelevement: 5,  statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "18083459", quantitePrevue: 1,  ordrePrelevement: 6,  statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "18206452", quantitePrevue: 2,  ordrePrelevement: 7,  statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "47416110", quantitePrevue: 3,  ordrePrelevement: 8,  statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "18111879", quantitePrevue: 2,  ordrePrelevement: 9,  statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "18027872", quantitePrevue: 4,  ordrePrelevement: 10, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "18030738", quantitePrevue: 2,  ordrePrelevement: 11, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "18120759", quantitePrevue: 3,  ordrePrelevement: 12, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "18120743", quantitePrevue: 1,  ordrePrelevement: 13, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "18111880", quantitePrevue: 5,  ordrePrelevement: 14, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "47416335", quantitePrevue: 2,  ordrePrelevement: 15, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "18227526", quantitePrevue: 3,  ordrePrelevement: 16, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "18111858", quantitePrevue: 2,  ordrePrelevement: 17, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "47416327", quantitePrevue: 4,  ordrePrelevement: 18, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "18125572", quantitePrevue: 2,  ordrePrelevement: 19, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "18029004", quantitePrevue: 3,  ordrePrelevement: 20, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "18137528", quantitePrevue: 2,  ordrePrelevement: 21, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "22001001", quantitePrevue: 6,  ordrePrelevement: 22, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "22001002", quantitePrevue: 4,  ordrePrelevement: 23, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "22001003", quantitePrevue: 3,  ordrePrelevement: 24, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "22001004", quantitePrevue: 5,  ordrePrelevement: 25, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "22001005", quantitePrevue: 2,  ordrePrelevement: 26, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "22001006", quantitePrevue: 4,  ordrePrelevement: 27, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "22001007", quantitePrevue: 3,  ordrePrelevement: 28, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "22001008", quantitePrevue: 6,  ordrePrelevement: 29, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "22001009", quantitePrevue: 2,  ordrePrelevement: 30, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "22001010", quantitePrevue: 3,  ordrePrelevement: 31, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "55001001", quantitePrevue: 4,  ordrePrelevement: 32, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "55001002", quantitePrevue: 2,  ordrePrelevement: 33, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "55001003", quantitePrevue: 3,  ordrePrelevement: 34, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "55001004", quantitePrevue: 1,  ordrePrelevement: 35, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "55001005", quantitePrevue: 5,  ordrePrelevement: 36, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "55001006", quantitePrevue: 2,  ordrePrelevement: 37, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "55001007", quantitePrevue: 4,  ordrePrelevement: 38, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "55001008", quantitePrevue: 3,  ordrePrelevement: 39, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "33001001", quantitePrevue: 6,  ordrePrelevement: 40, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "33001002", quantitePrevue: 4,  ordrePrelevement: 41, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "33001003", quantitePrevue: 2,  ordrePrelevement: 42, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "33001005", quantitePrevue: 3,  ordrePrelevement: 43, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "33001006", quantitePrevue: 2,  ordrePrelevement: 44, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "66001001", quantitePrevue: 5,  ordrePrelevement: 45, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "66001002", quantitePrevue: 3,  ordrePrelevement: 46, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "66001003", quantitePrevue: 4,  ordrePrelevement: 47, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "66001004", quantitePrevue: 2,  ordrePrelevement: 48, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "44001001", quantitePrevue: 3,  ordrePrelevement: 49, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "44001004", quantitePrevue: 4,  ordrePrelevement: 50, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "44001005", quantitePrevue: 2,  ordrePrelevement: 51, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "77001001", quantitePrevue: 6,  ordrePrelevement: 52, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "77001002", quantitePrevue: 4,  ordrePrelevement: 53, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "77001005", quantitePrevue: 3,  ordrePrelevement: 54, statut: "A_PRELEVER" },
        { codeSupport: s720.codeSupport, codeProduit: "77001007", quantitePrevue: 5,  ordrePrelevement: 55, statut: "A_PRELEVER" },
      ])
      .onConflictDoNothing();

    return NextResponse.json({
      ok: true,
      message: "Seed terminé",
      comptes: {
        superviseur: { code: "001", password: "aramis2026" },
        preparateurs: ["012 (Martin Lucas)", "034 (Dubois Emma)", "078 (Nguyen Thomas)"],
      },
      supports: [
        "42435695 — prep012 — EN_COURS  (35 lignes, PALETTE) ← circuit complet",
        "42435696 — prep012 — EN_ATTENTE (5 lignes, COMBI)",
        "42435697 — prep012 — EN_ATTENTE (6 lignes, PALETTE)",
        "42435700 — prep034 — EN_COURS  (4 lignes, COMBI)",
        "42435701 — prep034 — EN_ATTENTE (0 ligne)",
        "42435720 — prep078 — EN_COURS  (55 lignes, PALETTE) ← gros volume",
      ],
    });
  } catch (err) {
    console.error("Seed error:", err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
