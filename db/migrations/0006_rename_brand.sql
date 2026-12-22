-- Rename the demo brand. Only rows still holding the old defaults change.
UPDATE "store_settings" SET "store_name" = 'Ecommerce' WHERE "store_name" = 'Nord & Clay';--> statement-breakpoint
UPDATE "store_settings" SET "support_email" = 'hello@example.com' WHERE "support_email" = 'hello@nordandclay.studio';--> statement-breakpoint
UPDATE "products" SET "seo_title" = replace("seo_title", 'Nord & Clay', 'Ecommerce') WHERE "seo_title" LIKE '%Nord & Clay%';
