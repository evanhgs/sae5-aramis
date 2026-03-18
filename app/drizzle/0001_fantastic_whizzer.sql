CREATE TYPE "public"."type_contenant" AS ENUM('PALETTE', 'COMBI');--> statement-breakpoint
ALTER TABLE "ligne_support" ADD COLUMN "quantite_manquante" integer;--> statement-breakpoint
ALTER TABLE "support" ADD COLUMN "type_contenant" "type_contenant" DEFAULT 'PALETTE' NOT NULL;