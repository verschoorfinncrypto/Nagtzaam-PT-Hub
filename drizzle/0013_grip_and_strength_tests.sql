CREATE TABLE "strength_tests" (
	"id" serial PRIMARY KEY NOT NULL,
	"client_id" integer NOT NULL,
	"date" date NOT NULL,
	"kind" text NOT NULL,
	"exercise" text NOT NULL,
	"reps" integer,
	"weight_kg" double precision,
	"left_value" double precision,
	"right_value" double precision,
	"unit" text,
	"note" text,
	"trainer_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "function_tests" ADD COLUMN "grip_left_kg" double precision;--> statement-breakpoint
ALTER TABLE "function_tests" ADD COLUMN "grip_right_kg" double precision;--> statement-breakpoint
ALTER TABLE "strength_tests" ADD CONSTRAINT "strength_tests_client_id_users_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "strength_tests" ADD CONSTRAINT "strength_tests_trainer_id_users_id_fk" FOREIGN KEY ("trainer_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "strength_tests_client_idx" ON "strength_tests" USING btree ("client_id","date");