CREATE TYPE "public"."historique_action" AS ENUM('PRELEVEMENT', 'VALIDATION', 'CORRECTION', 'MANQUANT');--> statement-breakpoint
CREATE TYPE "public"."ligne_support_statut" AS ENUM('A_PRELEVER', 'EN_COURS', 'TERMINE', 'MANQUANT');--> statement-breakpoint
CREATE TYPE "public"."support_statut" AS ENUM('EN_ATTENTE', 'EN_COURS', 'TERMINE', 'EXPEDIE');--> statement-breakpoint
CREATE TABLE "client" (
	"code_client" char(5) PRIMARY KEY NOT NULL,
	"nom_client" varchar(100) NOT NULL,
	"adresse" text,
	"actif" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "commande" (
	"code_commande" serial PRIMARY KEY NOT NULL,
	"numero_commande" varchar(50),
	"code_client" char(5) NOT NULL,
	"code_quai" integer,
	"code_statut" integer NOT NULL,
	"date_creation" timestamp DEFAULT now() NOT NULL,
	"date_preparation" timestamp,
	"date_expedition" timestamp,
	"commentaire" text,
	CONSTRAINT "commande_numero_commande_unique" UNIQUE("numero_commande")
);
--> statement-breakpoint
CREATE TABLE "emplacement" (
	"code_emplacement" serial PRIMARY KEY NOT NULL,
	"zone" char(1) NOT NULL,
	"allee" integer NOT NULL,
	"numero_emplacement" integer NOT NULL,
	"niveau" varchar(2) NOT NULL,
	"actif" boolean DEFAULT true NOT NULL,
	CONSTRAINT "uk_emplacement" UNIQUE("zone","allee","numero_emplacement","niveau")
);
--> statement-breakpoint
CREATE TABLE "historique_preparation" (
	"code_historique" serial PRIMARY KEY NOT NULL,
	"code_preparateur" integer NOT NULL,
	"code_support" integer NOT NULL,
	"code_produit" varchar(20) NOT NULL,
	"quantite" integer NOT NULL,
	"date_action" timestamp DEFAULT now() NOT NULL,
	"type_action" "historique_action"
);
--> statement-breakpoint
CREATE TABLE "ligne_support" (
	"code_ligne_support" serial PRIMARY KEY NOT NULL,
	"code_support" integer NOT NULL,
	"code_produit" varchar(20) NOT NULL,
	"quantite_prevue" integer NOT NULL,
	"quantite_preparee" integer DEFAULT 0 NOT NULL,
	"ordre_prelevement" integer,
	"position_x" numeric(6, 2),
	"position_y" numeric(6, 2),
	"position_z" numeric(6, 2),
	"statut" "ligne_support_statut" DEFAULT 'A_PRELEVER' NOT NULL,
	"date_prelevement" timestamp,
	CONSTRAINT "uk_ligne_support" UNIQUE("code_support","code_produit")
);
--> statement-breakpoint
CREATE TABLE "produit" (
	"code_produit" varchar(20) PRIMARY KEY NOT NULL,
	"designation" varchar(100) NOT NULL,
	"hauteur_cm" numeric(6, 2) NOT NULL,
	"longueur_cm" numeric(6, 2) NOT NULL,
	"largeur_cm" numeric(6, 2) NOT NULL,
	"code_emplacement" integer,
	"stock_disponible" integer DEFAULT 0 NOT NULL,
	"actif" boolean DEFAULT true NOT NULL,
	"date_creation" timestamp DEFAULT now() NOT NULL,
	"date_modification" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "quai" (
	"code_quai" serial PRIMARY KEY NOT NULL,
	"numero_quai" varchar(10) NOT NULL,
	"designation" varchar(50),
	"actif" boolean DEFAULT true NOT NULL,
	CONSTRAINT "quai_numero_quai_unique" UNIQUE("numero_quai")
);
--> statement-breakpoint
CREATE TABLE "role" (
	"code_role" serial PRIMARY KEY NOT NULL,
	"designation" varchar(50) NOT NULL,
	CONSTRAINT "role_designation_unique" UNIQUE("designation")
);
--> statement-breakpoint
CREATE TABLE "statut_commande" (
	"code_statut" serial PRIMARY KEY NOT NULL,
	"designation" varchar(50) NOT NULL,
	"ordre_affichage" integer,
	CONSTRAINT "statut_commande_designation_unique" UNIQUE("designation")
);
--> statement-breakpoint
CREATE TABLE "support" (
	"code_support" serial PRIMARY KEY NOT NULL,
	"numero_support" varchar(50),
	"code_commande" integer NOT NULL,
	"code_type_contenant" integer NOT NULL,
	"code_preparateur" integer,
	"statut" "support_statut" DEFAULT 'EN_ATTENTE' NOT NULL,
	"ordre_circuit" integer,
	"date_creation" timestamp DEFAULT now() NOT NULL,
	"date_debut_preparation" timestamp,
	"date_fin_preparation" timestamp,
	CONSTRAINT "support_numero_support_unique" UNIQUE("numero_support")
);
--> statement-breakpoint
CREATE TABLE "type_contenant" (
	"code_type_contenant" serial PRIMARY KEY NOT NULL,
	"code" varchar(10) NOT NULL,
	"designation" varchar(50) NOT NULL,
	"largeur_cm" numeric(6, 2) NOT NULL,
	"longueur_cm" numeric(6, 2) NOT NULL,
	"capacite_max_kg" numeric(8, 2),
	"actif" boolean DEFAULT true NOT NULL,
	CONSTRAINT "type_contenant_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "utilisateur" (
	"code_utilisateur" serial PRIMARY KEY NOT NULL,
	"code_role" integer NOT NULL,
	"nom" varchar(100) NOT NULL,
	"prenom" varchar(100),
	"code_preparateur" char(3),
	"actif" boolean DEFAULT true NOT NULL,
	"date_creation" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "commande" ADD CONSTRAINT "commande_code_client_client_code_client_fk" FOREIGN KEY ("code_client") REFERENCES "public"."client"("code_client") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "commande" ADD CONSTRAINT "commande_code_quai_quai_code_quai_fk" FOREIGN KEY ("code_quai") REFERENCES "public"."quai"("code_quai") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "commande" ADD CONSTRAINT "commande_code_statut_statut_commande_code_statut_fk" FOREIGN KEY ("code_statut") REFERENCES "public"."statut_commande"("code_statut") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "historique_preparation" ADD CONSTRAINT "historique_preparation_code_preparateur_utilisateur_code_utilisateur_fk" FOREIGN KEY ("code_preparateur") REFERENCES "public"."utilisateur"("code_utilisateur") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "historique_preparation" ADD CONSTRAINT "historique_preparation_code_support_support_code_support_fk" FOREIGN KEY ("code_support") REFERENCES "public"."support"("code_support") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "historique_preparation" ADD CONSTRAINT "historique_preparation_code_produit_produit_code_produit_fk" FOREIGN KEY ("code_produit") REFERENCES "public"."produit"("code_produit") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ligne_support" ADD CONSTRAINT "ligne_support_code_support_support_code_support_fk" FOREIGN KEY ("code_support") REFERENCES "public"."support"("code_support") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ligne_support" ADD CONSTRAINT "ligne_support_code_produit_produit_code_produit_fk" FOREIGN KEY ("code_produit") REFERENCES "public"."produit"("code_produit") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "produit" ADD CONSTRAINT "produit_code_emplacement_emplacement_code_emplacement_fk" FOREIGN KEY ("code_emplacement") REFERENCES "public"."emplacement"("code_emplacement") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support" ADD CONSTRAINT "support_code_commande_commande_code_commande_fk" FOREIGN KEY ("code_commande") REFERENCES "public"."commande"("code_commande") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support" ADD CONSTRAINT "support_code_type_contenant_type_contenant_code_type_contenant_fk" FOREIGN KEY ("code_type_contenant") REFERENCES "public"."type_contenant"("code_type_contenant") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support" ADD CONSTRAINT "support_code_preparateur_utilisateur_code_utilisateur_fk" FOREIGN KEY ("code_preparateur") REFERENCES "public"."utilisateur"("code_utilisateur") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "utilisateur" ADD CONSTRAINT "utilisateur_code_role_role_code_role_fk" FOREIGN KEY ("code_role") REFERENCES "public"."role"("code_role") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_commande_client" ON "commande" USING btree ("code_client");--> statement-breakpoint
CREATE INDEX "idx_commande_statut" ON "commande" USING btree ("code_statut");--> statement-breakpoint
CREATE INDEX "idx_commande_date" ON "commande" USING btree ("date_creation");--> statement-breakpoint
CREATE INDEX "idx_emplacement_zone_allee" ON "emplacement" USING btree ("zone","allee");--> statement-breakpoint
CREATE INDEX "idx_emplacement_complet" ON "emplacement" USING btree ("zone","allee","numero_emplacement","niveau");--> statement-breakpoint
CREATE INDEX "idx_historique_preparateur" ON "historique_preparation" USING btree ("code_preparateur");--> statement-breakpoint
CREATE INDEX "idx_historique_date" ON "historique_preparation" USING btree ("date_action");--> statement-breakpoint
CREATE INDEX "idx_ligne_support_support" ON "ligne_support" USING btree ("code_support");--> statement-breakpoint
CREATE INDEX "idx_ligne_support_produit" ON "ligne_support" USING btree ("code_produit");--> statement-breakpoint
CREATE INDEX "idx_ligne_support_statut" ON "ligne_support" USING btree ("statut");--> statement-breakpoint
CREATE INDEX "idx_produit_emplacement" ON "produit" USING btree ("code_emplacement");--> statement-breakpoint
CREATE INDEX "idx_produit_actif" ON "produit" USING btree ("actif");--> statement-breakpoint
CREATE INDEX "idx_support_commande" ON "support" USING btree ("code_commande");--> statement-breakpoint
CREATE INDEX "idx_support_preparateur" ON "support" USING btree ("code_preparateur");--> statement-breakpoint
CREATE INDEX "idx_support_statut" ON "support" USING btree ("statut");