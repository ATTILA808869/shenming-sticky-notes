import { z } from "zod";

export const homeCarouselPrefix = "home-carousel:";
export const maxCarouselSlides = 12;
export const carouselId = /^[a-z0-9-]{1,40}$/;

export type CarouselSlide = { id: string; src: string; alt: string; href?: string };

export const defaultCarouselSlides: CarouselSlide[] = [
  { id: "huye", src: "/images/birthday-reminder-01-huye.jpg", alt: "虎爺生日提醒" },
  { id: "hanxiangzi", src: "/images/birthday-reminder-02-hanxiangzi.jpg", alt: "八仙韓湘子生日提醒" },
  { id: "chifu", src: "/images/birthday-reminder-03-chifu.jpg", alt: "池府王爺生日提醒" },
  { id: "guangong", src: "/images/birthday-reminder-04-guangong.jpg", alt: "關公生日提醒" },
  { id: "taishanglaojun", src: "/images/birthday-reminder-05-taishanglaojun.jpg", alt: "太上老君生日提醒" },
  { id: "qiniangma", src: "/images/birthday-reminder-06-qiniangma.jpg", alt: "七娘母生日提醒" }
];

export const carouselSettings = z.object({
  order: z.number().int().min(1).max(999),
  visible: z.boolean(),
  uploaded: z.boolean(),
  removed: z.literal(true).optional()
});

export function isCarouselDestination(value: string) {
  if (value.length > 2048 || /[\\\s\u0000-\u001f\u007f]/.test(value)) return false;
  if (value.startsWith("/")) return !value.startsWith("//");
  if (!/^https?:\/\//i.test(value) || !URL.canParse(value)) return false;
  const url = new URL(value);
  return !url.username && !url.password;
}

export function parseCarouselSettings(body: string) {
  try {
    const result = carouselSettings.safeParse(JSON.parse(body));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}
