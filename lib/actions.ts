"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/format";
import { homeCarouselPrefix } from "@/lib/home-carousel";
import { paperArtPrefix } from "@/lib/paper-art";
import { requireSiteAdmin } from "@/lib/site-admin";
import { parseShopLink, shopLinkKey } from "@/lib/shop-link";

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "").trim();
const int = (formData: FormData, key: string) => Number.parseInt(text(formData, key) || "0", 10);
const maybeInt = (formData: FormData, key: string) => {
  const value = text(formData, key);
  return value ? Number.parseInt(value, 10) : null;
};

type SlugTable = "category" | "post";
const slugTaken = (table: SlugTable, slug: string, id: string) => table === "category"
  ? prisma.category.findFirst({ where: { slug, NOT: { id } }, select: { id: true } })
  : prisma.post.findFirst({ where: { slug, NOT: { id } }, select: { id: true } });

/** Picks the address the admin asked for, or the next free one (name-2, name-3 …) when another item already uses it. */
async function freeSlug(table: SlugTable, wanted: string, fallback: string, id: string) {
  const base = slugify(wanted) || slugify(fallback) || `${table}-${Date.now().toString(36)}`;
  for (let n = 1; n < 50; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    if (!await slugTaken(table, slug, id)) return { slug, changed: n > 1 };
  }
  return { slug: `${base}-${Date.now().toString(36)}`, changed: true };
}

const isUniqueClash = (error: unknown) => typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
const adminReturn = (section: string, status: string, id?: string, slug?: string) =>
  `/admin?${new URLSearchParams({ [section]: status, ...(id && { item: id }), ...(slug && { slug }) })}#${id ? `${section}-${id}` : section === "category" ? "categories-admin" : "posts-admin"}`;

export async function updateSiteContent(formData: FormData) {
  await requireSiteAdmin();
  const key = text(formData, "key");
  if (key === shopLinkKey || key.startsWith(paperArtPrefix) || key.startsWith(homeCarouselPrefix)) throw new Error("Invalid site content key");
  try {
  await prisma.siteContent.upsert({
    where: { key },
    update: {
      title: text(formData, "title"),
      subtitle: text(formData, "subtitle"),
      body: text(formData, "body"),
      imageUrl: text(formData, "imageUrl")
    },
    create: {
      key,
      title: text(formData, "title"),
      subtitle: text(formData, "subtitle"),
      body: text(formData, "body"),
      imageUrl: text(formData, "imageUrl")
    }
  });
  } catch {
    redirect(`/admin?${new URLSearchParams({ content: "save-error", item: key })}#content-${key}`);
  }
  revalidatePath("/");
  revalidatePath("/about");
  revalidatePath("/contact");
  revalidatePath("/admin");
  redirect(`/admin?${new URLSearchParams({ content: "saved", item: key })}#content-${key}`);
}

export async function saveShopLink(formData: FormData) {
  await requireSiteAdmin();
  const value = formData.get("shopUrl");
  const href = typeof value === "string" && parseShopLink(value);
  if (!href) redirect("/admin?shop=invalid#shop-settings");
  try {
    await prisma.siteContent.upsert({
      where: { key: shopLinkKey },
      create: { key: shopLinkKey, title: "蝦皮賣場連結", body: href },
      update: { body: href }
    });
  } catch {
    redirect("/admin?shop=error#shop-settings");
  }
  revalidatePath("/", "layout");
  revalidatePath("/paper-art");
  redirect("/admin?shop=saved#shop-settings");
}

export async function saveCategory(formData: FormData) {
  await requireSiteAdmin();
  const id = text(formData, "id");
  const name = text(formData, "name");
  if (!name) redirect(adminReturn("category", "missing-name", id || undefined));
  let saved: { id: string; slug: string; changed: boolean };
  try {
    const { slug, changed } = await freeSlug("category", text(formData, "slug"), name, id);
    const data = {
      name,
      slug,
      description: text(formData, "description"),
      content: text(formData, "content"),
      imageUrl: text(formData, "imageUrl"),
      purchaseUrl: text(formData, "purchaseUrl")
    };
    const row = id ? await prisma.category.update({ where: { id }, data, select: { id: true } })
      : await prisma.category.create({ data, select: { id: true } });
    saved = { id: row.id, slug, changed };
  } catch (error) {
    redirect(adminReturn("category", isUniqueClash(error) ? "duplicate" : "save-error", id || undefined));
  }
  revalidatePath("/", "layout");
  redirect(adminReturn("category", saved.changed ? "renamed" : "saved", saved.id, saved.slug));
}

export async function deleteCategory(formData: FormData) {
  await requireSiteAdmin();
  const id = text(formData, "id");
  if (!id) redirect("/admin?category=missing#categories-admin");
  let status: string;
  try {
    // The database would otherwise cascade this deletion to products and their order items.
    const result = await prisma.category.deleteMany({ where: { id, products: { none: {} } } });
    status = result.count ? "deleted" : (await prisma.category.findUnique({ where: { id }, select: { id: true } })) ? "in-use" : "missing";
  } catch {
    redirect("/admin?category=error#categories-admin");
  }
  revalidatePath("/", "layout");
  redirect(`/admin?category=${status}#categories-admin`);
}

export async function savePost(formData: FormData) {
  await requireSiteAdmin();
  const id = text(formData, "id");
  const title = text(formData, "title");
  if (!title) redirect(adminReturn("post", "missing-name", id || undefined));
  let saved: { id: string; slug: string; changed: boolean };
  try {
    const { slug, changed } = await freeSlug("post", text(formData, "slug"), title, id);
    const data = {
      title,
      slug,
      excerpt: text(formData, "excerpt"),
      content: text(formData, "content"),
      coverUrl: text(formData, "coverUrl"),
      published: formData.get("published") === "on"
    };
    const row = id ? await prisma.post.update({ where: { id }, data, select: { id: true } })
      : await prisma.post.create({ data, select: { id: true } });
    saved = { id: row.id, slug, changed };
  } catch (error) {
    redirect(adminReturn("post", isUniqueClash(error) ? "duplicate" : "save-error", id || undefined));
  }
  revalidatePath("/");
  revalidatePath("/blog");
  revalidatePath("/blog/[slug]", "page");
  revalidatePath("/admin");
  redirect(adminReturn("post", saved.changed ? "renamed" : "saved", saved.id, saved.slug));
}

export async function deletePost(formData: FormData) {
  await requireSiteAdmin();
  const id = text(formData, "id");
  if (!id) redirect("/admin?post=missing#posts-admin");
  let removed = false;
  try {
    removed = (await prisma.post.deleteMany({ where: { id } })).count === 1;
  } catch {
    redirect("/admin?post=error#posts-admin");
  }
  revalidatePath("/");
  revalidatePath("/blog");
  revalidatePath("/blog/[slug]", "page");
  revalidatePath("/admin");
  redirect(`/admin?post=${removed ? "deleted" : "missing"}#posts-admin`);
}

export async function saveProduct(formData: FormData) {
  await requireSiteAdmin();
  const id = text(formData, "id");
  const name = text(formData, "name");
  const data = {
    name,
    slug: text(formData, "slug") || slugify(name),
    description: text(formData, "description"),
    price: int(formData, "price"),
    salePrice: maybeInt(formData, "salePrice"),
    soldCount: int(formData, "soldCount"),
    rating: Number.parseFloat(text(formData, "rating") || "5"),
    tags: text(formData, "tags"),
    images: text(formData, "images"),
    specs: text(formData, "specs"),
    categoryId: text(formData, "categoryId")
  };
  if (id) await prisma.product.update({ where: { id }, data });
  else await prisma.product.create({ data });
  revalidatePath("/", "layout");
}

export async function deleteProduct(formData: FormData) {
  await requireSiteAdmin();
  await prisma.product.delete({ where: { id: text(formData, "id") } });
  revalidatePath("/", "layout");
}

export async function updateOrderStatus(formData: FormData) {
  await requireSiteAdmin();
  await prisma.order.update({
    where: { id: text(formData, "id") },
    data: { status: text(formData, "status") }
  });
  revalidatePath("/admin");
}

const checkoutSchema = z.object({
  customer: z.string().min(1),
  email: z.string().email(),
  phone: z.string().min(6),
  address: z.string().min(5),
  note: z.string().optional(),
  items: z
    .string()
    .transform((value) => JSON.parse(value) as Array<{ id: string; name: string; price: number; quantity: number; spec?: string }>)
});

export async function createOrder(formData: FormData) {
  const payload = checkoutSchema.parse({
    customer: text(formData, "customer"),
    email: text(formData, "email"),
    phone: text(formData, "phone"),
    address: text(formData, "address"),
    note: text(formData, "note"),
    items: text(formData, "items")
  });
  const subtotal = payload.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shippingFee = subtotal >= 999 ? 0 : 60;
  await prisma.order
    .create({
      data: {
        customer: payload.customer,
        email: payload.email,
        phone: payload.phone,
        address: payload.address,
        note: payload.note,
        subtotal,
        shippingFee,
        total: subtotal + shippingFee,
        items: {
          create: payload.items.map((item) => ({
            productId: item.id,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
            spec: item.spec
          }))
        }
      }
    })
    .catch(() => null);
  revalidatePath("/admin");
  redirect("/checkout/success");
}
