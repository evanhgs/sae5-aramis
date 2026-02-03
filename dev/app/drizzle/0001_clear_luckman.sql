ALTER TABLE "utilisateur" ALTER COLUMN "prenom" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "utilisateur" ADD COLUMN "login" varchar(8) NOT NULL;--> statement-breakpoint
ALTER TABLE "utilisateur" ADD COLUMN "password" varchar(60) NOT NULL;--> statement-breakpoint
ALTER TABLE "utilisateur" ADD CONSTRAINT "utilisateur_login_unique" UNIQUE("login");