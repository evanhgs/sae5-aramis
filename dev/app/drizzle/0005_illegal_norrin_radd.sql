ALTER TABLE "utilisateur" RENAME COLUMN "code_utilisateur" TO "id";--> statement-breakpoint
ALTER TABLE "utilisateur" DROP CONSTRAINT "utilisateur_login_unique";--> statement-breakpoint
ALTER TABLE "historique_preparation" DROP CONSTRAINT "historique_preparation_code_preparateur_utilisateur_code_utilisateur_fk";
--> statement-breakpoint
ALTER TABLE "support" DROP CONSTRAINT "support_code_preparateur_utilisateur_code_utilisateur_fk";
--> statement-breakpoint
ALTER TABLE "utilisateur" ADD COLUMN "code_preparateur" char(3) NOT NULL;--> statement-breakpoint
ALTER TABLE "historique_preparation" ADD CONSTRAINT "historique_preparation_code_preparateur_utilisateur_id_fk" FOREIGN KEY ("code_preparateur") REFERENCES "public"."utilisateur"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support" ADD CONSTRAINT "support_code_preparateur_utilisateur_id_fk" FOREIGN KEY ("code_preparateur") REFERENCES "public"."utilisateur"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "utilisateur" DROP COLUMN "login";--> statement-breakpoint
ALTER TABLE "utilisateur" ADD CONSTRAINT "utilisateur_code_preparateur_unique" UNIQUE("code_preparateur");