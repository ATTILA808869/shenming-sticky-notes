import { deleteCategory, deletePost, saveCategory, savePost, saveShopLink, updateSiteContent } from "@/lib/actions";
import { ChevronRight, ExternalLink, Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ImageField } from "@/components/ImageField";
import { demoCategories, demoContents, demoPosts } from "@/lib/demo-data";
import { paperArtPrefix } from "@/lib/paper-art";
import { homeCarouselPrefix } from "@/lib/home-carousel";
import { getCarouselEntries } from "@/lib/home-carousel-data";
import { requireSiteAdmin } from "@/lib/site-admin";
import { getShopLink, shopLinkKey } from "@/lib/shop-link";
import { AdminHeader } from "./AdminHeader";
import { HomeCarouselAdmin } from "./HomeCarouselAdmin";
import { LegacyImagesAdmin } from "./LegacyImagesAdmin";
import { legacyImageSummary } from "@/lib/legacy-images";
import { ConfirmDeleteButton } from "./ConfirmDeleteButton";
import { SaveButton } from "./SaveButton";
import { SaveNotice } from "./SaveNotice";

export const metadata = { robots: { index: false, follow: false } };

function Field({ name, label, defaultValue = "", type = "text" }: { name: string; label: string; defaultValue?: string | number | null; type?: string }) {
  return (
    <label className="grid gap-2 text-sm font-semibold">
      {label}
      <input className="input" name={name} type={type} defaultValue={defaultValue ?? ""} />
    </label>
  );
}

function TextArea({ name, label, defaultValue = "" }: { name: string; label: string; defaultValue?: string | null }) {
  return (
    <label className="grid gap-2 text-sm font-semibold">
      {label}
      <textarea className="input min-h-28" name={name} defaultValue={defaultValue ?? ""} />
    </label>
  );
}

/** One collapsible row of the admin list; opens itself when it is the item just saved. */
function Row({ id, open, title, meta, children }: { id?: string; open?: boolean; title: string; meta?: React.ReactNode; children: React.ReactNode }) {
  return (
    <details id={id} open={open} className="admin-row group scroll-mt-36 rounded-lg border border-orange-100 bg-white">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 px-4 py-2 [&::-webkit-details-marker]:hidden">
        <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-temple-red transition-transform group-open:rotate-90" />
        <span className="min-w-0 flex-1 break-words font-bold">{title}</span>
        {meta && <span className="shrink-0 text-xs text-neutral-600">{meta}</span>}
      </summary>
      <div className="border-t border-orange-100 p-4">{children}</div>
    </details>
  );
}

const contentLabels: Record<string, string> = { home: "首頁文字", about: "關於品牌", contact: "聯絡合作" };

const categoryMessages: Record<string, string> = {
  deleted: "已刪除商品類別。",
  "in-use": "這個類別仍有商品，不能直接刪除，以免連帶移除商品與訂單紀錄。",
  missing: "找不到這個商品類別。", error: "無法刪除商品類別，請再試一次。"
};
const postMessages: Record<string, string> = {
  deleted: "已刪除文章。", missing: "找不到這篇文章。", error: "無法刪除文章，請再試一次。"
};
const saveMessages: Record<string, string> = {
  saved: "已儲存，前台已同步更新。",
  duplicate: "網址代稱和其他項目重複，請換一個再儲存。",
  "missing-name": "請先填寫名稱再儲存。",
  "save-error": "儲存失敗，內容尚未更新，請稍後再試。"
};
const okStatus = (status?: string) => status === "saved" || status === "renamed";
function saveMessage(status: string, slug?: string) {
  if (status === "renamed") return `已儲存。你填的網址代稱已被其他項目使用，已自動改成「${slug ?? ""}」。`;
  return saveMessages[status];
}
function Notice({ status, slug }: { status?: string; slug?: string }) {
  const message = status && (status === "renamed" || Object.hasOwn(saveMessages, status)) ? saveMessage(status, slug) : null;
  return message ? <SaveNotice key={status + (slug ?? "")} message={message} ok={okStatus(status)} /> : null;
}
const shopMessages: Record<string, string> = {
  saved: "已更新蝦皮賣場連結。",
  invalid: "請輸入有效的 HTTPS 網址。",
  error: "連結未儲存，請稍後再試。"
};

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ carousel?: string; category?: string; post?: string; shop?: string; content?: string; item?: string; slug?: string; legacy?: string; moved?: string; failed?: string; remaining?: string; restored?: string; total?: string }> }) {
  await requireSiteAdmin();
  const [{ carousel, category: categoryStatus, post: postStatus, shop: shopStatus, content: contentStatus, item, slug: savedSlug, ...legacyStatus }, contents, categories, posts, slides, shopUrl, legacySummary] = await Promise.all([
    searchParams,
    prisma.siteContent.findMany({ where: { key: { not: shopLinkKey }, NOT: [paperArtPrefix, homeCarouselPrefix, "site-admin:"].map(prefix => ({ key: { startsWith: prefix } })) },
      orderBy: { key: "asc" } }).catch(() => Object.values(demoContents)),
    prisma.category.findMany({ orderBy: { createdAt: "asc" } }).catch(() => demoCategories),
    prisma.post.findMany({ orderBy: { updatedAt: "desc" } }).catch(() => demoPosts),
    getCarouselEntries(true).catch(() => null),
    getShopLink(),
    legacyImageSummary().catch(() => null)
  ]);

  return (
    <main className="container py-10">
      <div className="mb-6"><AdminHeader section="site" /></div>
      <nav aria-label="後台區塊" className="-mx-1 mb-6 flex gap-2 overflow-x-auto px-1 py-1 text-sm font-semibold">
        {[["#site-content-admin", "網站內容"], ["#home-carousel", `首頁輪播${slides ? `（${slides.length}）` : ""}`],
          ["#categories-admin", `商品類別（${categories.length}）`], ["#posts-admin", `文章（${posts.length}）`],
          ...(legacySummary?.fields || legacyStatus.legacy ? [["#legacy-images", `舊圖片搬移（${legacySummary?.fields ?? "?"}）`]] : [])].map(([href, label]) =>
          <a key={href} href={href} className="shrink-0 rounded-full border border-orange-200 bg-white px-3 py-1.5 hover:border-temple-red">{label}</a>)}
      </nav>

      <div className="grid gap-8">
        <section id="site-content-admin" className="temple-card scroll-mt-36 p-6">
          <h2 className="text-2xl font-black">網站內容</h2>
          <form id="shop-settings" action={saveShopLink} className="mt-5 grid scroll-mt-36 gap-3 rounded-lg border border-orange-100 p-4">
            <label className="grid min-w-0 max-w-2xl gap-2 text-sm font-semibold">
              蝦皮賣場網址
              <input key={shopUrl} name="shopUrl" type="url" inputMode="url" className="input"
                required maxLength={2048} defaultValue={shopUrl} />
            </label>
            <div className="flex flex-wrap gap-2">
              <button className="btn-primary">儲存賣場連結</button>
              <a className="btn-secondary" href={shopUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink size={15} aria-hidden="true" />開啟目前賣場
              </a>
            </div>
            {shopStatus && Object.hasOwn(shopMessages, shopStatus) && <p role={shopStatus === "saved" ? "status" : "alert"}
              className={shopStatus === "saved" ? "text-sm text-emerald-800" : "text-sm text-red-700"}>{shopMessages[shopStatus]}</p>}
          </form>
          <div className="mt-5 grid gap-2">
            {contents.map((content) => (
              <Row key={content.id} id={`content-${content.key}`} open={item === content.key} title={contentLabels[content.key] ?? content.key} meta={content.title}>
              <form action={updateSiteContent} className="grid gap-3 md:grid-cols-2">
                <input type="hidden" name="key" value={content.key} />
                <Field name="title" label="標題" defaultValue={content.title} />
                <Field name="subtitle" label="副標" defaultValue={content.subtitle} />
                <TextArea name="body" label="內容" defaultValue={content.body} />
                <ImageField name="imageUrl" label="圖片" defaultValue={content.imageUrl} />
                {item === content.key && <div className="md:col-span-2"><Notice status={contentStatus} /></div>}
                <SaveButton>儲存內容</SaveButton>
              </form>
              </Row>
            ))}
          </div>
        </section>

        <HomeCarouselAdmin entries={slides} status={carousel} />

        <section id="categories-admin" className="temple-card scroll-mt-36 p-6">
          <h2 className="text-2xl font-black">商品類別管理</h2>
          {categoryStatus && Object.hasOwn(categoryMessages, categoryStatus) && <p role="status" className="mt-2 text-sm">{categoryMessages[categoryStatus]}</p>}
          {!item && <div className="mt-2"><Notice status={categoryStatus} slug={savedSlug} /></div>}
          <p className="mt-2 text-sm leading-6 text-neutral-600">商品列表顯示類別名稱、正方形圖片與簡短介紹；詳細內容與購買連結顯示在類別頁。</p>
          <div className="mt-5 grid gap-2">
          <Row title="新增類別" meta={<Plus size={16} aria-label="新增" />}>
          <form action={saveCategory} className="grid gap-3 md:grid-cols-2">
            <Field name="name" label="類別名稱" />
            <Field name="slug" label="網址代稱" />
            <Field name="purchaseUrl" label="連結網址" />
            <ImageField name="imageUrl" label="正方形圖片" />
            <TextArea name="description" label="類別簡短介紹" />
            <TextArea name="content" label="商品內容介紹" />
            <SaveButton>新增類別</SaveButton>
          </form>
          </Row>
            {categories.map((category) => (
              <Row key={category.id} id={`category-${category.id}`} open={item === category.id} title={category.name} meta={`/categories/${category.slug}`}>
              <form action={saveCategory} className="grid gap-3 lg:grid-cols-3">
                <input type="hidden" name="id" value={category.id} />
                <Field name="name" label="名稱" defaultValue={category.name} />
                <Field name="slug" label="網址代稱" defaultValue={category.slug} />
                <Field name="purchaseUrl" label="連結網址" defaultValue={category.purchaseUrl} />
                <ImageField name="imageUrl" label="正方形圖片" defaultValue={category.imageUrl} />
                <TextArea name="description" label="簡短介紹" defaultValue={category.description} />
                <TextArea name="content" label="商品內容介紹" defaultValue={category.content} />
                <div className="flex flex-wrap items-end gap-2">
                  <SaveButton className="btn-primary" />
                  <ConfirmDeleteButton action={deleteCategory} name={category.name} />
                </div>
                {item === category.id && <div className="lg:col-span-3"><Notice status={categoryStatus} slug={savedSlug} /></div>}
              </form>
              </Row>
            ))}
          </div>
        </section>

        <section id="posts-admin" className="temple-card scroll-mt-36 p-6">
          <h2 className="text-2xl font-black">文章布告管理</h2>
          {postStatus && Object.hasOwn(postMessages, postStatus) && <p role="status" className="mt-2 text-sm">{postMessages[postStatus]}</p>}
          {!item && <div className="mt-2"><Notice status={postStatus} slug={savedSlug} /></div>}
          <div className="mt-5 grid gap-2">
          <Row title="新增文章" meta={<Plus size={16} aria-label="新增" />}>
          <form action={savePost} className="grid gap-3 md:grid-cols-2">
            <Field name="title" label="文章標題" />
            <Field name="slug" label="網址代稱" />
            <Field name="excerpt" label="摘要" />
            <ImageField name="coverUrl" label="封面圖片" />
            <TextArea name="content" label="內文" />
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="published" defaultChecked /> 發布</label>
            <SaveButton>新增文章</SaveButton>
          </form>
          </Row>
            {posts.map((post) => (
              <Row key={post.id} id={`post-${post.id}`} open={item === post.id} title={post.title}
                meta={`${post.published ? "已發布" : "草稿"} · ${post.updatedAt.toLocaleDateString("zh-TW", { timeZone: "Asia/Taipei" })}`}>
              <form action={savePost} className="grid gap-3 lg:grid-cols-3">
                <input type="hidden" name="id" value={post.id} />
                <Field name="title" label="標題" defaultValue={post.title} />
                <Field name="slug" label="網址代稱" defaultValue={post.slug} />
                <Field name="excerpt" label="摘要" defaultValue={post.excerpt} />
                <ImageField name="coverUrl" label="封面" defaultValue={post.coverUrl} />
                <TextArea name="content" label="內文" defaultValue={post.content} />
                <div className="flex flex-wrap items-end gap-2">
                  <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="published" defaultChecked={post.published} /> 發布</label>
                  <SaveButton className="btn-primary" />
                  <ConfirmDeleteButton action={deletePost} name={post.title} />
                </div>
                {item === post.id && <div className="lg:col-span-3"><Notice status={postStatus} slug={savedSlug} /></div>}
              </form>
              </Row>
            ))}
          </div>
        </section>
        {(legacySummary?.fields || legacyStatus.legacy) ? <LegacyImagesAdmin summary={legacySummary} status={legacyStatus} /> : null}
      </div>
    </main>
  );
}
