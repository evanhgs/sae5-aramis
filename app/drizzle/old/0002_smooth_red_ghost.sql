CREATE TYPE "public"."roleUtilisateur" AS ENUM('PREPARATEUR', 'SUPERVISEUR', 'ADMIN');--> statement-breakpoint
ALTER TABLE "utilisateur" RENAME COLUMN "code_role" TO "role_utilisateur";--> statement-breakpoint
ALTER TABLE "utilisateur" DROP CONSTRAINT "utilisateur_code_role_role_code_role_fk";
