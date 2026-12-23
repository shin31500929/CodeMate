CREATE TABLE "problem" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"language" text NOT NULL,
	"level" smallint NOT NULL,
	"title" text NOT NULL,
	"statement" text NOT NULL,
	"input_format" text NOT NULL,
	"output_format" text NOT NULL,
	"given_code" text NOT NULL,
	"starter_code" text NOT NULL,
	"reference_solution" text NOT NULL,
	"sample_tests" jsonb NOT NULL,
	"hidden_tests" jsonb NOT NULL,
	"model" text NOT NULL,
	"published_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "problem_level_check" CHECK ("problem"."level" between 1 and 5)
);
--> statement-breakpoint
ALTER TABLE "problem" ADD CONSTRAINT "problem_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "problem_userId_createdAt_idx" ON "problem" USING btree ("user_id","created_at");