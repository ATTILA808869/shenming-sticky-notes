-- 客人選的圖檔尺寸（INCLUDED＝已含出血 92×56 mm，TRIM＝只有成品 90×54 mm）與收件人 Email。只新增欄位。
ALTER TABLE "PrintFile" ADD COLUMN IF NOT EXISTS "bleed" VARCHAR(10);
ALTER TABLE "PrintOrder" ADD COLUMN IF NOT EXISTS "email" VARCHAR(120);
