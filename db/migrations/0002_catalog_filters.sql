CREATE TABLE "stock_notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"variant_id" uuid NOT NULL,
	"email" text NOT NULL,
	"user_id" text,
	"notified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "collections" ADD COLUMN "image_url" text;--> statement-breakpoint
ALTER TABLE "collections" ADD COLUMN "image_alt" text;--> statement-breakpoint
ALTER TABLE "collections" ADD COLUMN "image_blur_data_url" text;--> statement-breakpoint
-- Backfill existing rows, then require the value for new ones.
ALTER TABLE "products" ADD COLUMN "material" text NOT NULL DEFAULT 'Stoneware';--> statement-breakpoint
ALTER TABLE "products" ALTER COLUMN "material" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "stock_notifications" ADD CONSTRAINT "stock_notifications_variant_id_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."variants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_notifications" ADD CONSTRAINT "stock_notifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "stock_notifications_variant_id_email_index" ON "stock_notifications" USING btree ("variant_id","email");--> statement-breakpoint
CREATE INDEX "products_material_index" ON "products" USING btree ("material");