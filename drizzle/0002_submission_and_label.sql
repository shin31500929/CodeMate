CREATE TABLE "label" (
	"user_id" text NOT NULL,
	"language" text NOT NULL,
	"level" smallint NOT NULL,
	"earned_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "label_user_id_language_level_pk" PRIMARY KEY("user_id","language","level"),
	CONSTRAINT "label_level_check" CHECK ("label"."level" between 1 and 5)
);
--> statement-breakpoint
CREATE TABLE "submission" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"problem_id" uuid NOT NULL,
	"code" text NOT NULL,
	"status" text DEFAULT 'grading' NOT NULL,
	"results" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "problem" ADD COLUMN "verified_at" timestamp;--> statement-breakpoint
ALTER TABLE "label" ADD CONSTRAINT "label_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "submission" ADD CONSTRAINT "submission_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "submission" ADD CONSTRAINT "submission_problem_id_problem_id_fk" FOREIGN KEY ("problem_id") REFERENCES "public"."problem"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "label_language_level_idx" ON "label" USING btree ("language","level");--> statement-breakpoint
CREATE INDEX "submission_userId_createdAt_idx" ON "submission" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "submission_problemId_userId_idx" ON "submission" USING btree ("problem_id","user_id");--> statement-breakpoint
CREATE INDEX "problem_publishedAt_idx" ON "problem" USING btree ("published_at");