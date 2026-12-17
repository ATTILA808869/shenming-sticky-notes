import { Github } from "lucide-react";
import { redirect } from "next/navigation";
import { adminDestination, adminSection, siteAdminConfig } from "@/lib/site-admin-auth";
import { siteAdminAuthorized } from "@/lib/site-admin";

export const metadata = { title: "官網後台登入", robots: { index: false, follow: false } };

export default async function SiteAdminLogin({ searchParams }: { searchParams: Promise<{ next?: string; status?: string }> }) {
  const { next, status } = await searchParams;
  const section = adminSection(next);
  if (await siteAdminAuthorized()) redirect(adminDestination(section));
  const configured = Boolean(siteAdminConfig());

  return (
    <main className="container py-10">
      <h1 className="text-3xl font-black">神明便利貼官網後台</h1>
      <div className="mt-6 grid max-w-md gap-3">
        {status === "failed" && <p role="alert">無法登入。請確認使用的是指定的 GitHub 管理員帳號。</p>}
        {status === "signed-out" && <p role="status">已登出。所有裝置上的後台登入都已失效。</p>}
        {configured ? <a href={"/admin/auth/github?next=" + section} className="btn-primary w-fit">
          <Github size={18} aria-hidden="true" /> 使用 GitHub 登入
        </a> : <p role="status">官網後台尚未設定 GitHub 登入。</p>}
      </div>
    </main>
  );
}
