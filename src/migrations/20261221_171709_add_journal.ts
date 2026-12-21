import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_journal_status" AS ENUM('draft', 'published');
  CREATE TABLE "journal" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"excerpt" varchar NOT NULL,
  	"category" varchar NOT NULL,
  	"read_time_minutes" numeric DEFAULT 4 NOT NULL,
  	"published_date" timestamp(3) with time zone NOT NULL,
  	"hero_image_id" integer NOT NULL,
  	"content" jsonb NOT NULL,
  	"cta_heading" varchar,
  	"cta_text" varchar,
  	"cta_primary_button_label" varchar DEFAULT 'View Tours',
  	"cta_primary_button_link" varchar DEFAULT '/packages',
  	"cta_secondary_button_label" varchar DEFAULT 'Plan Your Journey',
  	"cta_secondary_button_link" varchar DEFAULT '/contact',
  	"status" "enum_journal_status" DEFAULT 'draft' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "prefix" varchar DEFAULT 'media';
  ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "_objectkey" varchar;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "journal_id" integer;
  ALTER TABLE "journal" ADD CONSTRAINT "journal_hero_image_id_media_id_fk" FOREIGN KEY ("hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE UNIQUE INDEX "journal_slug_idx" ON "journal" USING btree ("slug");
  CREATE INDEX "journal_hero_image_idx" ON "journal" USING btree ("hero_image_id");
  CREATE INDEX "journal_updated_at_idx" ON "journal" USING btree ("updated_at");
  CREATE INDEX "journal_created_at_idx" ON "journal" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_journal_fk" FOREIGN KEY ("journal_id") REFERENCES "public"."journal"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_journal_id_idx" ON "payload_locked_documents_rels" USING btree ("journal_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "journal" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "journal" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_journal_fk";
  
  DROP INDEX "payload_locked_documents_rels_journal_id_idx";
  ALTER TABLE "media" DROP COLUMN "prefix";
  ALTER TABLE "media" DROP COLUMN "_objectkey";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "journal_id";
  DROP TYPE "public"."enum_journal_status";`)
}
