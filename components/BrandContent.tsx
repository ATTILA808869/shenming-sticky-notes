import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { BrandVisual } from "./BrandVisual";

export function BrandLink({ href, children, variant = "primary", className = "" }: {
  href: string; children: React.ReactNode; variant?: "primary" | "secondary" | "green" | "text"; className?: string
}) {
  const style = `brand-action brand-action-${variant} ${className}`;
  if (/^https?:\/\//i.test(href)) return <a href={href} target="_blank" rel="noopener noreferrer" className={style}>
    {children}<ArrowUpRight size={15} aria-hidden="true" />
  </a>;
  const content = <>{children}<ArrowRight size={16} aria-hidden="true" /></>;
  if (href === "/paper-art" || href.startsWith("mailto:")) return <a className={style} href={href}>{content}</a>;
  return <Link className={style} href={href}>{content}</Link>;
}

export function Breadcrumbs({ page, parent }: { page: string; parent?: { label: string; href: string } }) {
  return <nav aria-label="頁面路徑" className="brand-crumb"><Link href="/">首頁</Link><span aria-hidden="true">/</span>
    {parent && <><Link href={parent.href}>{parent.label}</Link><span aria-hidden="true">/</span></>}
    <span aria-current="page">{page}</span>
  </nav>;
}

export function PageIntro({ title, subtitle, parent }: { title: string; subtitle?: string | null; parent?: { label: string; href: string } }) {
  return <>
    <Breadcrumbs page={title} parent={parent} />
    <div className="brand-page-intro"><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
  </>;
}

export function BrandSectionTitle({ title, subtitle, href, label = "查看全部" }: { title: string; subtitle?: string; href?: string; label?: string }) {
  return <div className="brand-section-heading">
    <div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
    {href && <BrandLink href={href} variant="text">{label}</BrandLink>}
  </div>;
}

export function EditorialCard({ href, title, summary, image, label, date }: {
  href: string; title: string; summary?: string | null; image?: string | null; label: string; date?: Date;
}) {
  return <Link href={href} className="brand-editorial-card">
    <BrandVisual src={image} alt={title} className="brand-card-art" sizes="(min-width: 1024px) 390px, 50vw" />
    <div className="brand-card-body">
      {date && <time dateTime={date.toISOString()}>{new Intl.DateTimeFormat("zh-TW", { timeZone: "Asia/Taipei" }).format(date)}</time>}
      <h3>{title}</h3>{summary && <p>{summary}</p>}
      <span>{label} <ArrowRight size={15} aria-hidden="true" /></span>
    </div>
  </Link>;
}
