CREATE TYPE "public"."notification_kind" AS ENUM('confirmation', 'rescheduled', 'cancelled', 'reminder');--> statement-breakpoint
CREATE TABLE "notification" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking_id" uuid NOT NULL,
	"kind" "notification_kind" NOT NULL,
	"send_at" timestamp with time zone NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"last_error" text,
	"sent_at" timestamp with time zone,
	"skipped_at" timestamp with time zone,
	"failed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "notification" ADD CONSTRAINT "notification_booking_id_booking_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."booking"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "notification_due_index" ON "notification" USING btree ("send_at") WHERE "notification"."sent_at" is null and "notification"."skipped_at" is null and "notification"."failed_at" is null;--> statement-breakpoint
CREATE INDEX "notification_booking_id_index" ON "notification" USING btree ("booking_id");