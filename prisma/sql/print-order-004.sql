-- 名片線上下單：訂單與客人上傳的原始圖檔。只新增資料表，不改動既有資料。
CREATE TABLE IF NOT EXISTS "PrintOrder" (
  "id" VARCHAR(36) PRIMARY KEY,
  "orderNo" VARCHAR(20) NOT NULL UNIQUE,
  "token" VARCHAR(40) NOT NULL UNIQUE,
  "status" VARCHAR(20) NOT NULL DEFAULT 'AWAITING_PAYMENT',
  "materialCode" VARCHAR(10) NOT NULL,
  "materialName" VARCHAR(40) NOT NULL,
  "sides" INTEGER NOT NULL,
  "quantity" INTEGER NOT NULL,
  "price" INTEGER NOT NULL,
  "shippingMethod" VARCHAR(10) NOT NULL,
  "shippingFee" INTEGER NOT NULL,
  "total" INTEGER NOT NULL,
  "name" VARCHAR(60) NOT NULL,
  "phone" VARCHAR(30) NOT NULL,
  "address" VARCHAR(200),
  "invoiceTitle" VARCHAR(100),
  "taxId" VARCHAR(8),
  "note" VARCHAR(500),
  "last5" VARCHAR(5),
  "reportedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "PrintOrder_createdAt_idx" ON "PrintOrder" ("createdAt");

CREATE TABLE IF NOT EXISTS "PrintFile" (
  "id" VARCHAR(36) PRIMARY KEY,
  "orderId" VARCHAR(36) CONSTRAINT "PrintFile_orderId_fkey" REFERENCES "PrintOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "side" VARCHAR(5) NOT NULL,
  "fileName" VARCHAR(200) NOT NULL,
  "mime" VARCHAR(32) NOT NULL,
  "bytes" BYTEA NOT NULL,
  "width" INTEGER NOT NULL,
  "height" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "PrintFile_orderId_idx" ON "PrintFile" ("orderId");
