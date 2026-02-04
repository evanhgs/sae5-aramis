ALTER TABLE "utilisateur" ALTER COLUMN "role_utilisateur" SET DATA TYPE varchar(20);--> statement-breakpoint
ALTER TABLE "utilisateur" ALTER COLUMN "role_utilisateur" SET DEFAULT 'PREPARATEUR';