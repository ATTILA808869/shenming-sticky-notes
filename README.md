# 神明便利貼官方網站

神明便利貼的品牌官網：Q 版神明文創、商品分類、神明布告欄、金紙紙藝 3D 試搭，以及管理這些內容的官網後台。購買導向蝦皮賣場與官方 LINE，網站本身不收單。

正式站：https://shenming-sticky-notes.vercel.app

## 技術

- Next.js App Router、React、TypeScript、Tailwind CSS
- Prisma ORM 搭配 PostgreSQL（正式站使用 Neon）
- sharp 處理圖片（後台上傳壓縮、1200×630 分享圖）
- 部署在 Vercel；套件版本在 `package.json` 鎖定為確切版本，並附 `package-lock.json`

## 前台

| 網址 | 內容 |
| --- | --- |
| `/` | 首頁：迎賓抽籤（可「直接進站」）、輪播、快捷入口、精選商品與文章 |
| `/categories`、`/categories/<代稱>` | 文創商品分類與分類介紹頁 |
| `/products`、`/products/<代稱>` | 個別商品 |
| `/paper-art` | 金紙紙藝 3D 試搭 |
| `/blog`、`/blog/<代稱>` | 神明布告欄 |
| `/about`、`/contact` | 關於品牌、聯絡合作 |

搜尋與分享：

- 每一頁都有自己的搜尋摘要、正式網址（canonical）與分享標題，設定集中在 `lib/seo.ts`。
- `/sitemap.xml` 會自動列出所有分類、商品與已發布文章；`/robots.txt` 指向它。舊的 `/sitemap-static.xml` 會轉到新網址。
- 文章與分類的分享圖由 `/og/post/<代稱>`、`/og/category/<代稱>` 自動產生 1200×630 圖片：整張原圖置中，背景是同一張圖的模糊版；沒有圖片時用品牌 Logo。

已退役的網址：哪吒遊戲 `/games/nezha/...`、舊購物車 `/cart` 與結帳 `/checkout` 都會轉回首頁。

## 官網後台

入口 `/admin`（需 GitHub 登入，見下方）。後台首頁分成網站內容、首頁輪播、商品類別、文章四區，每一筆都是可收合的清單，點開才編輯；剛存檔的那一筆會自動展開並顯示「已儲存」。

- 存檔中按鈕會顯示「儲存中…」，存好後在該筆下方顯示結果；失敗會說明原因。
- 網址代稱留空會用名稱自動產生；和其他項目重複時會自動改成「代稱-2」並提示，不會整頁出錯。
- 圖片上傳上限 4 MB，伺服器會轉成 WebP（最長邊 1600 px、900 KB 內），存在資料庫的 `SiteImage` 表，網址為 `/media/<id>.webp`，可永久快取。較早上傳、存成長串文字的圖片照常顯示，不需搬移。
- 上傳失敗（檔案太大、格式不對、登入逾時、網路中斷）會在欄位下方顯示中文原因。
- 「舊圖片搬移」區塊（只在還有舊圖片時出現）：先下載備份，再按「開始搬移」，把商品分類、文章封面、首頁／關於／聯絡與商品裡存成長串文字的舊圖片逐筆轉成 `/media/` 圖片檔。每筆的圖片存好並讀回確認後才改網址，失敗的維持原樣。需要時可用備份檔還原，瀏覽器會一筆一筆送回。首頁輪播與紙藝圖卡有各自的存法，不在搬移範圍。

## 官網後台登入

在 GitHub 建立 OAuth App，首頁設為正式站網址，回呼網址設為 `https://shenming-sticky-notes.vercel.app/admin/auth/callback`。在部署環境設定 `SITE_ADMIN_ORIGIN`（正式站網址）、`SITE_ADMIN_GITHUB_CLIENT_ID`、`SITE_ADMIN_GITHUB_CLIENT_SECRET` 和 `SITE_ADMIN_GITHUB_USER_ID`（唯一允許管理網站的 GitHub 數字帳號 ID，不是暱稱）。上述變數都只需設定在伺服器，不得放入公開程式碼。

未設定 GitHub 登入前，官網後台與編輯功能皆不開放，訪客功能不受影響。

- 登入時只用 GitHub 確認帳號 ID，確認完立刻撤銷 GitHub 給的存取憑證，網站不保留任何 GitHub 憑證。
- 後台登入 4 小時後自動失效。按「登出」會記下登出時間，之前發出的所有登入（包含其他裝置或被複製的 cookie）都會一起失效。

## 本機開發

```bash
npm install
cp .env.example .env    # 填入本機或測試用的 DATABASE_URL
npm run db:push         # 只對本機或測試資料庫執行
npm run dev
```

開啟 http://localhost:3000，後台在 http://localhost:3000/admin。

`npm run db:seed` 只會在空的資料庫放範例內容，**不要對正式資料庫執行**。

檢查：

```bash
npm test        # lib/*.test.ts
npm run lint
npx tsc --noEmit
```

## 名片線上下單

客人在 `/print` 上傳自己的名片圖檔（正面，雙面再加背面），選材質、單雙面、數量和取件方式後送出訂單。

- **價格與品項**：在後台「名片訂單 → 價格與品項」（`/admin/print-orders/pricing`）修改。可改每個品項單面／雙面 200／300／500 張的價格（空白＝不提供）、上下架、新增或刪除品項，以及宅配、7-11 超商交貨便的開關與運費（交貨便由客人填取貨門市）。設定存在 `SiteContent` 的 `print:pricing`；還沒存過時使用 `lib/print-shop.ts` 的預設價目表。匯款帳號也在這個檔案。

- **上傳**：只收 PNG、JPG，每張 4 MB 內；預覽會畫出裁切線（紅）、出血區（灰）與安全範圍（藍），客人可切換「已含出血 92×56」或「只有成品 90×54」，後台也照這個選擇畫框；長寬比要像名片（92×56 或 90×54 mm，直橫皆可），短邊低於 600 像素會提醒可能模糊。原檔一個位元都不改，存在資料庫的 `PrintFile` 表。沒有成為訂單的上傳一天後自動清掉。
- **付款**：送出後到 `/print/order/<代碼>`，按「確認付款」顯示國泰世華匯款資訊與金額。客人填匯款帳戶後五碼、按「產生付款通知」，會存進訂單並產生含訂單編號、金額、後五碼的文字，可複製後按「加入官方 LINE 通知我們」（https://lin.ee/V0ooiaY）。這頁不收錄到搜尋引擎。
- **後台**：`/admin/print-orders`（「名片訂單」分頁）。依狀態篩選，點開訂單可預覽並下載正反面原檔，看後五碼，並把狀態改成「已確認收款」「已送印」「已出貨／可取件」或「已取消」。印完可刪除訂單連同圖檔，節省資料庫空間。
- 舊的 `/print-demo` 會轉到 `/print`。
- **LINE 自動通知**：客人送出訂單、按「已完成轉帳，通知店家」時，官方 LINE 會用 Messaging API 推播給綁定的通知對象，客人不用自己傳訊息。需要伺服器環境變數 `LINE_CHANNEL_SECRET`、`LINE_CHANNEL_ACCESS_TOKEN`，LINE 的 Webhook 網址設成 `/api/line/webhook`。綁定方式：後台「價格與品項」頁最下面產生 6 位數綁定碼，用要收通知的 LINE（個人或群組）傳「綁定 123456」給官方帳號；傳「取消訂單通知」可取消。推播會用到官方帳號每月的訊息額度。

## 部署與資料庫變更

- 推到 `main` 會由 Vercel 自動部署正式站；其他分支會產生預覽網址。
- 正式部署時會執行 `prisma/apply-site-001.cjs`，依序套用 `prisma/sql/` 裡的 SQL（只用 `CREATE ... IF NOT EXISTS` 這類可重複執行的新增）。新增資料表時把 SQL 檔加進該清單（目前到 `print-order-004.sql`）。
- `prisma/schema.prisma` 仍保留已退役功能的資料表（`Order`、`OrderItem`、`Nezha*`），這樣 `prisma db push` 不會刪掉它們的資料。要真正刪除這些表，需另外決定並備份。

需要的環境變數：`DATABASE_URL`、`SITE_ADMIN_ORIGIN`、`SITE_ADMIN_GITHUB_CLIENT_ID`、`SITE_ADMIN_GITHUB_CLIENT_SECRET`、`SITE_ADMIN_GITHUB_USER_ID`。全部只設定在伺服器端，不要放進程式碼。

## 金紙紙藝 3D 試搭

- 程式檔案：版面在 `paper-art-decorator-mobile.html`，樣式在 `public/paper-art-assets/studio.css`，3D 胚體資料在 `public/paper-art-assets/models.js`（約 3 MB，只放資料），互動程式在 `public/paper-art-assets/studio.js`。`app/paper-art/route.ts` 會把版面套上官網頁首頁尾後輸出。
- 訪客入口：`/paper-art`。內建三層金紙蛋糕與一桶金兩款胚體。官方圖卡與自備圖片都能調整位置、大小和角度；訪客自備圖片只在瀏覽器內處理，不會存到官網。
- 官網下載的試搭 PNG 會直接壓入 35% 不透明度的神明便利貼浮水印；浮水印載入失敗時不提供下載。官方圖卡仍只提供最長邊不超過 256 像素的預覽圖，試搭區停用右鍵選單與圖片拖曳，但無法禁止截圖。
- 管理入口：登入官網後台 `/admin` 後，選擇「紙藝商品與圖卡」。不需要另外的紙藝密碼。
- 圖卡支援 PNG、JPG、WebP，原檔上限 3 MB。選圖後會嘗試移除單色或近單色背景並顯示預覽。已有透明度或背景難以判斷時會保留原圖；也可手動選擇保留原圖。
- 官方圖卡分為「文字卡」「神明圖卡」「祝壽祈福圖卡」。可一次選擇最多 20 張圖片，確認預覽與名稱後套用同一分類並批量上架或存草稿。已儲存圖卡可勾選多張一起改分類，不會改變原本的上架狀態。舊圖卡在分類前仍會顯示在前台的「全部」。
- 後台已儲存圖卡可依名稱或類別搜尋，預設每頁 20 張，可改為 10 或 40 張。換頁會保留選取，方便跨頁批量改分類。前台官方圖卡也支援名稱搜尋和分類篩選，每頁固定 20 張，切換清單不會清掉已放置的圖卡。
- 前台的「裝飾配件區」可加入 3D 配件，並和圖卡一起調整位置與朝向。首款「迷你寶箱」根據參考照片建模，尺寸固定且接近神明圖卡。加入時會自動落在胚體表面、避開已放好的配件；移動後可按「放到檯面」重新貼齊。配件清單在 `lib/paper-art-accessories.json`，模型與縮圖在 `public/paper-art-assets`。新增配件用 `npm run paper-art:add`，步驟與模型規格見 [docs/paper-art-models.md](docs/paper-art-models.md)。
- 畫面由 `lib/paper-art-scene.mjs`（Three.js）繪製，修改後執行 `npm run paper-art:build-scene` 重新打包。不支援 WebGL 的裝置會改用簡易繪圖，只能放圖卡。
- 手機與直式平板的試搭預覽固定在上方，「官方素材」「自備圖片」「調整裝飾」分開切換。橫式平板與電腦使用雙欄版面。
- 圖卡儲存在既有資料庫，不寫入部署主機的檔案。勾選「顯示於前台試搭頁」後才公開，取消勾選並儲存即可下架。

## 專案結構

```text
app/
  admin/              官網後台（網站內容、紙藝圖卡、流量統計、圖片上傳）
  api/                紙藝試搭、輪播圖片、流量紀錄
  blog/ categories/ products/ about/ contact/   前台頁面
  media/              後台上傳圖片（/media/<id>.webp）
  og/                 1200×630 分享圖
  paper-art/          紙藝試搭頁
  games/nezha/        已封存遊戲的舊網址，轉回首頁
components/           前台元件
lib/                  資料存取、SEO、圖片處理、Server Actions 與測試
prisma/               schema、正式站 SQL、範例資料
public/               品牌圖片、紙藝素材、字型
docs/                 3D 配件建模與接入說明
scripts/              3D 配件接入與試搭畫面打包
```
