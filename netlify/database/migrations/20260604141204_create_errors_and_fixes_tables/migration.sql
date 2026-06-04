CREATE TABLE "errors" (
	"id" serial PRIMARY KEY,
	"url" text NOT NULL,
	"error_type" varchar(100) NOT NULL,
	"message" text NOT NULL,
	"severity" varchar(20) DEFAULT 'medium' NOT NULL,
	"status" varchar(20) DEFAULT 'open' NOT NULL,
	"stack_trace" text,
	"user_agent" text,
	"created_at" timestamp DEFAULT now(),
	"resolved_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "fixes" (
	"id" serial PRIMARY KEY,
	"error_id" integer NOT NULL,
	"suggestion" text NOT NULL,
	"explanation" text NOT NULL,
	"code_snippet" text,
	"ai_model" varchar(100),
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "fixes" ADD CONSTRAINT "fixes_error_id_errors_id_fkey" FOREIGN KEY ("error_id") REFERENCES "errors"("id");