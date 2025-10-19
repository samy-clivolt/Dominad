ALTER TABLE "analysis_tasks" ADD COLUMN "user_id" text NOT NULL;--> statement-breakpoint
ALTER TABLE "competitors" ADD COLUMN "user_id" text NOT NULL;--> statement-breakpoint
ALTER TABLE "reports" ADD COLUMN "user_id" text NOT NULL;--> statement-breakpoint
CREATE INDEX "analysis_tasks_user_id_idx" ON "analysis_tasks" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "competitors_user_id_idx" ON "competitors" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "reports_user_id_idx" ON "reports" USING btree ("user_id");