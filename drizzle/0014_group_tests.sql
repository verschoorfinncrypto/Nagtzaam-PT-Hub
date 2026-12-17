CREATE TABLE "group_tests" (
	"id" serial PRIMARY KEY NOT NULL,
	"participant_id" integer NOT NULL,
	"date" date NOT NULL,
	"chair_stand" integer,
	"tug_sec" double precision,
	"walk40_sec" double precision,
	"walk6min_m" integer,
	"grip_left_kg" double precision,
	"grip_right_kg" double precision,
	"pain" integer,
	"aid" text,
	"note" text,
	"trainer_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "test_participants" (
	"id" serial PRIMARY KEY NOT NULL,
	"label" text NOT NULL,
	"group_label" text,
	"note" text,
	"active" boolean DEFAULT true NOT NULL,
	"created_by" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "group_tests" ADD CONSTRAINT "group_tests_participant_id_test_participants_id_fk" FOREIGN KEY ("participant_id") REFERENCES "public"."test_participants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "group_tests" ADD CONSTRAINT "group_tests_trainer_id_users_id_fk" FOREIGN KEY ("trainer_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "test_participants" ADD CONSTRAINT "test_participants_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "group_tests_participant_date_uq" ON "group_tests" USING btree ("participant_id","date");