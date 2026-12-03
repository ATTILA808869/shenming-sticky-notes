# 神明便利貼

「神明便利貼」是一個使用 Next.js、TypeScript、Tailwind CSS、Prisma CMS 與資料庫建立的品牌形象 + 購物網站初版。風格以可愛 Q 版神明、台灣民間信仰、文創感與乾淨喜氣色系為主。

## 技術

- Next.js App Router
- TypeScript
- Tailwind CSS
- Prisma ORM
- SQLite 本機資料庫
- 後台 CMS
- 可部署到 Vercel

## 功能

### 前台

- 首頁
- 關於我們
- 網誌／部落格文章列表
- 單篇文章頁
- 商品分類頁
- 商品列表頁
- 商品詳細頁
- 購物車
- 結帳頁
- 聯絡我們

### 商品

- 商品大分類
- 蝦皮式商品卡資訊：商品圖片、名稱、原價、折扣價、銷量、評價星等、標籤
- 商品詳細頁：多張圖片、商品介紹、規格選項、數量選擇、加入購物車、立即購買

### 購物車與訂單

- 加入購物車
- 修改數量
- 刪除商品
- 小計與總金額
- 結帳建立訂單

### 後台 CMS

進入 `/admin` 可管理：

- 首頁內容
- 關於我們文字
- 聯絡我們文字
- 新增／編輯／刪除部落格文章
- 新增／編輯／刪除商品
- 商品分類管理
- 商品圖片上傳或填寫圖片網址
- 查看訂單
- 修改訂單狀態

## 安裝

```bash
npm install
```

## 建立資料庫與範例資料

```bash
npm run db:push
npm run db:seed
```

## 啟動開發網站

```bash
npm run dev
```

開啟：

```text
http://localhost:3000
```

後台：

```text
http://localhost:3000/admin
```

## 建置

```bash
npm run build
npm run start
```

## 部署到 Vercel

1. 將專案推到 GitHub。
2. 在 Vercel 新增專案並選擇這個 repository。
3. 設定環境變數：

```text
DATABASE_URL=你的正式資料庫連線字串
NEXT_PUBLIC_SITE_URL=https://你的網域
```

4. 正式部署建議使用 Vercel Postgres、Neon、Supabase 或 PlanetScale 類型的雲端資料庫。
5. 若改用 PostgreSQL，請把 `prisma/schema.prisma` 的 datasource provider 從 `sqlite` 改為 `postgresql`，並執行 Prisma migration。

## 圖片上傳說明

官網後台會將上傳圖片編碼成資料網址，與內容一起儲存在資料庫。若要獨立儲存大量圖片，可改接：

- Vercel Blob
- Cloudinary
- AWS S3
- Supabase Storage

商品圖片也可以直接貼外部圖片網址，多張圖片用逗號分隔。

## 官網後台登入

在 GitHub 建立 OAuth App，首頁設為正式站網址，回呼網址設為 `https://shenming-sticky-notes.vercel.app/admin/auth/callback`。在部署環境設定 `SITE_ADMIN_ORIGIN`（正式站網址）、`SITE_ADMIN_GITHUB_CLIENT_ID`、`SITE_ADMIN_GITHUB_CLIENT_SECRET` 和 `SITE_ADMIN_GITHUB_USER_ID`（唯一允許管理網站的 GitHub 數字帳號 ID，不是暱稱）。上述變數都只需設定在伺服器，不得放入公開程式碼。

未設定 GitHub 登入前，官網後台與編輯功能皆不開放。訪客功能及遊戲 GM 後台登入不受影響。

## 金紙紙藝 3D 試搭

- 訪客入口：`/paper-art`。內建三層金紙蛋糕與一桶金兩款胚體。官方圖卡與自備圖片都能調整位置、大小和角度；訪客自備圖片只在瀏覽器內處理，不會存到官網。
- 官網下載的試搭 PNG 會直接壓入 35% 不透明度的神明便利貼浮水印；浮水印載入失敗時不提供下載。官方圖卡仍只提供最長邊不超過 256 像素的預覽圖，試搭區停用右鍵選單與圖片拖曳，但無法禁止截圖。
- 管理入口：登入官網後台 `/admin` 後，選擇「紙藝商品與圖卡」。不需要紙藝專用密碼或遊戲 GM 帳號。
- 圖卡支援 PNG、JPG、WebP，原檔上限 3 MB。選圖後會嘗試移除單色或近單色背景並顯示預覽。已有透明度或背景難以判斷時會保留原圖；也可手動選擇保留原圖。
- 官方圖卡分為「文字卡」「神明圖卡」「祝壽祈福圖卡」。可一次選擇最多 20 張圖片，確認預覽與名稱後套用同一分類並批量上架或存草稿。已儲存圖卡可勾選多張一起改分類，不會改變原本的上架狀態。舊圖卡在分類前仍會顯示在前台的「全部」。
- 後台已儲存圖卡可依名稱或類別搜尋，預設每頁 20 張，可改為 10 或 40 張。換頁會保留選取，方便跨頁批量改分類。前台官方圖卡也支援名稱搜尋和分類篩選，每頁固定 20 張，切換清單不會清掉已放置的圖卡。
- 前台的「裝飾配件區」可加入 3D 配件，並和圖卡一起調整位置與朝向。首款「迷你寶箱」根據參考照片建模，尺寸固定且接近神明圖卡。配件清單在 `lib/paper-art-accessories.ts`，模型與縮圖在 `public/paper-art-assets`。安裝專案相依套件後，可執行 `pnpm paper-art:build-chest` 重建寶箱素材。
- 手機與直式平板的試搭預覽固定在上方，「官方素材」「自備圖片」「調整裝飾」分開切換。橫式平板與電腦使用雙欄版面。
- 圖卡儲存在既有資料庫，不寫入部署主機的檔案。勾選「顯示於前台試搭頁」後才公開，取消勾選並儲存即可下架。

## 專案結構

```text
app/
  admin/                 後台 CMS
  admin/upload/          官網後台圖片上傳 API
  blog/                  網誌列表與單篇文章
  cart/                  購物車
  categories/            商品分類
  checkout/              結帳流程
  products/              商品列表與商品詳細
components/              前後台共用元件
lib/                     Prisma、格式化工具、Server Actions
prisma/                  資料庫 schema 與 seed
public/uploads/          本機圖片上傳目錄
```
