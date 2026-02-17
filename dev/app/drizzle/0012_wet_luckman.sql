ALTER TABLE "statut_commande" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "type_contenant" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "statut_commande" CASCADE;--> statement-breakpoint
DROP TABLE "type_contenant" CASCADE;--> statement-breakpoint
ALTER TABLE "commande" DROP CONSTRAINT "commande_code_statut_statut_commande_code_statut_fk";
--> statement-breakpoint
ALTER TABLE "support" DROP CONSTRAINT "support_code_type_contenant_type_contenant_code_type_contenant_fk";
--> statement-breakpoint
DROP INDEX "idx_commande_statut";--> statement-breakpoint
ALTER TABLE "commande" ADD COLUMN "statut" varchar(20) DEFAULT 'EN_COURS' NOT NULL;--> statement-breakpoint
ALTER TABLE "client" DROP COLUMN "actif";--> statement-breakpoint
ALTER TABLE "commande" DROP COLUMN "code_statut";--> statement-breakpoint
ALTER TABLE "quai" DROP COLUMN "actif";--> statement-breakpoint
ALTER TABLE "support" DROP COLUMN "code_type_contenant";