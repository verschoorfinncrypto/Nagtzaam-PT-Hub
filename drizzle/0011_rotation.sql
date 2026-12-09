CREATE TABLE "app_settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rotation_slots" (
	"id" serial PRIMARY KEY NOT NULL,
	"block" integer NOT NULL,
	"variant" text NOT NULL,
	"program_id" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "rotation_slots" ADD CONSTRAINT "rotation_slots_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "rotation_slots_block_variant_uq" ON "rotation_slots" USING btree ("block","variant");