import { LogOut } from "lucide-react";
import Link from "next/link";
import type { AdminSection } from "@/lib/site-admin-auth";
import { logoutSiteAdmin } from "./logout";

export function AdminHeader({ section }: { section: AdminSection }) {
  return (
    <header className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-black">神明便利貼官網後台</h1>
        <form action={logoutSiteAdmin}><button className="btn-secondary"><LogOut size={16} aria-hidden="true" /> 登出</button></form>
      </div>
      <nav className="flex flex-wrap gap-2 border-b border-orange-100 pb-3" aria-label="官網管理">
        <Link href="/admin" className={section === "site" ? "btn-primary" : "btn-secondary"} aria-current={section === "site" ? "page" : undefined}>網站內容</Link>
        <Link href="/admin/print-orders" className={section === "print-orders" ? "btn-primary" : "btn-secondary"} aria-current={section === "print-orders" ? "page" : undefined}>名片訂單</Link>
        <Link href="/admin/paper-art" className={section === "paper-art" ? "btn-primary" : "btn-secondary"} aria-current={section === "paper-art" ? "page" : undefined}>紙藝商品與圖卡</Link>
        <Link href="/admin/traffic" className={section === "traffic" ? "btn-primary" : "btn-secondary"} aria-current={section === "traffic" ? "page" : undefined}>流量統計</Link>
      </nav>
    </header>
  );
}
