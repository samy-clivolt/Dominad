CREATE TABLE "ad_creatives" (
	"id" text PRIMARY KEY NOT NULL,
	"competitor_id" text NOT NULL,
	"advertiser_id" text NOT NULL,
	"advertiser_name" text NOT NULL,
	"format" text NOT NULL,
	"platform" text NOT NULL,
	"preview_url" text NOT NULL,
	"video_url" text,
	"ad_type" text NOT NULL,
	"first_seen_date" text NOT NULL,
	"last_seen_date" text NOT NULL,
	"detected_date" text NOT NULL,
	"status" text DEFAULT 'Active' NOT NULL,
	"impressions_lower_bound" integer,
	"impressions_upper_bound" integer,
	"views" integer,
	"regions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ad_insights" (
	"id" text PRIMARY KEY NOT NULL,
	"competitor_id" text NOT NULL,
	"metric_name" text NOT NULL,
	"value" integer NOT NULL,
	"previous_value" integer NOT NULL,
	"trend" text NOT NULL,
	"period" text NOT NULL,
	"category" text NOT NULL,
	"ai_analysis" jsonb,
	"landing_page_analysis" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ad_region_stats" (
	"id" text PRIMARY KEY NOT NULL,
	"creative_id" text NOT NULL,
	"region_code" text NOT NULL,
	"region_name" text NOT NULL,
	"first_shown" text NOT NULL,
	"last_shown" text NOT NULL,
	"impressions_lower_bound" integer,
	"impressions_upper_bound" integer,
	"snapshot_date" text NOT NULL,
	"surface_stats" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ad_variations" (
	"id" text PRIMARY KEY NOT NULL,
	"creative_id" text NOT NULL,
	"headline" text NOT NULL,
	"description" text NOT NULL,
	"click_through_url" text,
	"image_url" text,
	"target_keywords" jsonb DEFAULT '[]'::jsonb,
	"first_seen_date" text NOT NULL,
	"last_seen_date" text NOT NULL,
	"status" text DEFAULT 'Active' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ads" (
	"id" text PRIMARY KEY NOT NULL,
	"competitor_id" text NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"platform" text NOT NULL,
	"image_url" text,
	"detected_date" text NOT NULL,
	"first_seen_date" text NOT NULL,
	"last_seen_date" text NOT NULL,
	"status" text DEFAULT 'Active' NOT NULL,
	"ad_type" text NOT NULL,
	"target_keywords" jsonb,
	"click_through_url" text,
	"preview_url" text,
	"video_url" text,
	"impressions_lower_bound" integer,
	"impressions_upper_bound" integer,
	"regions" jsonb,
	"variations" jsonb,
	"region_stats" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "analysis_tasks" (
	"id" text PRIMARY KEY NOT NULL,
	"competitor_id" text NOT NULL,
	"type" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"parameters" jsonb NOT NULL,
	"start_date" text NOT NULL,
	"end_date" text,
	"progress" integer DEFAULT 0 NOT NULL,
	"results" text,
	"error_message" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "competitors" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"website" text NOT NULL,
	"domain" text NOT NULL,
	"status" text DEFAULT 'Active' NOT NULL,
	"google_advertiser_id" text NOT NULL,
	"target_countries" jsonb DEFAULT '[]'::jsonb,
	"target_languages" jsonb DEFAULT '[]'::jsonb,
	"niche" text DEFAULT '' NOT NULL,
	"industry" text DEFAULT '' NOT NULL,
	"last_analysis_date" text,
	"is_monitoring" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "report_ads" (
	"id" text PRIMARY KEY NOT NULL,
	"report_id" text NOT NULL,
	"ad_id" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reports" (
	"id" text PRIMARY KEY NOT NULL,
	"competitor_id" text NOT NULL,
	"competitor_name" text NOT NULL,
	"type" text NOT NULL,
	"name" text NOT NULL,
	"date" text NOT NULL,
	"status" text DEFAULT 'Published' NOT NULL,
	"analysis_type" text NOT NULL,
	"filters" jsonb,
	"results" jsonb NOT NULL,
	"insights" jsonb,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ad_creatives" ADD CONSTRAINT "ad_creatives_competitor_id_competitors_id_fk" FOREIGN KEY ("competitor_id") REFERENCES "public"."competitors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ad_insights" ADD CONSTRAINT "ad_insights_competitor_id_competitors_id_fk" FOREIGN KEY ("competitor_id") REFERENCES "public"."competitors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ad_region_stats" ADD CONSTRAINT "ad_region_stats_creative_id_ad_creatives_id_fk" FOREIGN KEY ("creative_id") REFERENCES "public"."ad_creatives"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ad_variations" ADD CONSTRAINT "ad_variations_creative_id_ad_creatives_id_fk" FOREIGN KEY ("creative_id") REFERENCES "public"."ad_creatives"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ads" ADD CONSTRAINT "ads_competitor_id_competitors_id_fk" FOREIGN KEY ("competitor_id") REFERENCES "public"."competitors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analysis_tasks" ADD CONSTRAINT "analysis_tasks_competitor_id_competitors_id_fk" FOREIGN KEY ("competitor_id") REFERENCES "public"."competitors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "report_ads" ADD CONSTRAINT "report_ads_report_id_reports_id_fk" FOREIGN KEY ("report_id") REFERENCES "public"."reports"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "report_ads" ADD CONSTRAINT "report_ads_ad_id_ad_creatives_id_fk" FOREIGN KEY ("ad_id") REFERENCES "public"."ad_creatives"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_competitor_id_competitors_id_fk" FOREIGN KEY ("competitor_id") REFERENCES "public"."competitors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ad_creatives_competitor_id_idx" ON "ad_creatives" USING btree ("competitor_id");--> statement-breakpoint
CREATE INDEX "ad_creatives_platform_idx" ON "ad_creatives" USING btree ("platform");--> statement-breakpoint
CREATE INDEX "ad_creatives_status_idx" ON "ad_creatives" USING btree ("status");--> statement-breakpoint
CREATE INDEX "ad_creatives_detected_date_idx" ON "ad_creatives" USING btree ("detected_date");--> statement-breakpoint
CREATE INDEX "ad_creatives_advertiser_id_idx" ON "ad_creatives" USING btree ("advertiser_id");--> statement-breakpoint
CREATE INDEX "insights_competitor_id_idx" ON "ad_insights" USING btree ("competitor_id");--> statement-breakpoint
CREATE INDEX "insights_category_idx" ON "ad_insights" USING btree ("category");--> statement-breakpoint
CREATE INDEX "insights_period_idx" ON "ad_insights" USING btree ("period");--> statement-breakpoint
CREATE INDEX "ad_region_stats_creative_id_idx" ON "ad_region_stats" USING btree ("creative_id");--> statement-breakpoint
CREATE INDEX "ad_region_stats_region_code_idx" ON "ad_region_stats" USING btree ("region_code");--> statement-breakpoint
CREATE INDEX "ad_region_stats_snapshot_date_idx" ON "ad_region_stats" USING btree ("snapshot_date");--> statement-breakpoint
CREATE INDEX "ad_region_stats_timeseries_idx" ON "ad_region_stats" USING btree ("creative_id","region_code","snapshot_date");--> statement-breakpoint
CREATE INDEX "ad_variations_creative_id_idx" ON "ad_variations" USING btree ("creative_id");--> statement-breakpoint
CREATE INDEX "ad_variations_status_idx" ON "ad_variations" USING btree ("status");--> statement-breakpoint
CREATE INDEX "ad_variations_unique_idx" ON "ad_variations" USING btree ("creative_id","headline","description");--> statement-breakpoint
CREATE INDEX "ads_competitor_id_idx" ON "ads" USING btree ("competitor_id");--> statement-breakpoint
CREATE INDEX "ads_platform_idx" ON "ads" USING btree ("platform");--> statement-breakpoint
CREATE INDEX "ads_status_idx" ON "ads" USING btree ("status");--> statement-breakpoint
CREATE INDEX "ads_detected_date_idx" ON "ads" USING btree ("detected_date");--> statement-breakpoint
CREATE INDEX "tasks_competitor_id_idx" ON "analysis_tasks" USING btree ("competitor_id");--> statement-breakpoint
CREATE INDEX "tasks_status_idx" ON "analysis_tasks" USING btree ("status");--> statement-breakpoint
CREATE INDEX "tasks_type_idx" ON "analysis_tasks" USING btree ("type");--> statement-breakpoint
CREATE INDEX "google_advertiser_id_idx" ON "competitors" USING btree ("google_advertiser_id");--> statement-breakpoint
CREATE INDEX "status_idx" ON "competitors" USING btree ("status");--> statement-breakpoint
CREATE INDEX "report_ads_report_id_idx" ON "report_ads" USING btree ("report_id");--> statement-breakpoint
CREATE INDEX "report_ads_ad_id_idx" ON "report_ads" USING btree ("ad_id");--> statement-breakpoint
CREATE INDEX "report_ads_unique_idx" ON "report_ads" USING btree ("report_id","ad_id");--> statement-breakpoint
CREATE INDEX "reports_competitor_id_idx" ON "reports" USING btree ("competitor_id");--> statement-breakpoint
CREATE INDEX "reports_type_idx" ON "reports" USING btree ("type");--> statement-breakpoint
CREATE INDEX "reports_analysis_type_idx" ON "reports" USING btree ("analysis_type");--> statement-breakpoint
CREATE INDEX "reports_date_idx" ON "reports" USING btree ("date");