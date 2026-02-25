ALTER TABLE "commande" ADD COLUMN "code_preparateur" integer;--> statement-breakpoint
ALTER TABLE "commande" ADD CONSTRAINT "commande_code_preparateur_utilisateur_id_fk" FOREIGN KEY ("code_preparateur") REFERENCES "utilisateur"("id");--> statement-breakpoint
CREATE INDEX "idx_commande_preparateur" ON "commande" ("code_preparateur");

