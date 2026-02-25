ALTER TYPE "public"."roleUtilisateur" RENAME TO "roles";--> statement-breakpoint
ALTER TABLE "utilisateur" RENAME COLUMN "role_utilisateur" TO "role";