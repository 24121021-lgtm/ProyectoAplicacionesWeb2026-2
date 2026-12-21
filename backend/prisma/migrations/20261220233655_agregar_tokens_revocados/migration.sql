-- CreateTable
CREATE TABLE "tokens_revocados" (
    "jti" UUID NOT NULL,
    "expira_en" TIMESTAMP(3) NOT NULL,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tokens_revocados_pkey" PRIMARY KEY ("jti")
);

-- CreateIndex
CREATE INDEX "tokens_revocados_expira_en_idx" ON "tokens_revocados"("expira_en");
