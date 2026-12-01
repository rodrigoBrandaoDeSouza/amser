-- AlterTable
ALTER TABLE "whatsapp_connections" ADD COLUMN     "auto_reply_cooldown_hours" INTEGER NOT NULL DEFAULT 24,
ADD COLUMN     "auto_reply_enabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "auto_reply_mode" TEXT NOT NULL DEFAULT 'always',
ADD COLUMN     "auto_reply_text" TEXT;

-- CreateTable
CREATE TABLE "whatsapp_auto_replies" (
    "tenant_id" TEXT NOT NULL,
    "contact_hash" TEXT NOT NULL,
    "last_sent_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "whatsapp_auto_replies_pkey" PRIMARY KEY ("tenant_id","contact_hash")
);

-- CreateIndex
CREATE INDEX "whatsapp_auto_replies_last_sent_at_idx" ON "whatsapp_auto_replies"("last_sent_at");

-- AddForeignKey
ALTER TABLE "whatsapp_auto_replies" ADD CONSTRAINT "whatsapp_auto_replies_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
