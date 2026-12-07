import { cache } from "react";
import { brand } from "@/lib/brand-config";
import { prisma } from "@/lib/prisma";

export const shopLinkKey = "settings:shopee-url";

export function parseShopLink(value: string) {
  const href = value.trim();
  if (href.length > 2048 || !/^https:\/\//i.test(href) || /[\s\\\u0000-\u001f\u007f]/u.test(href)) return null;
  try {
    const parsed = new URL(href);
    return parsed.protocol === "https:" && !parsed.username && !parsed.password ? parsed.href : null;
  } catch {
    return null;
  }
}

export const getShopLink = cache(async () => {
  const setting = await prisma.siteContent.findUnique({ where: { key: shopLinkKey }, select: { body: true } }).catch(() => null);
  return (setting && parseShopLink(setting.body)) || brand.shopee;
});
