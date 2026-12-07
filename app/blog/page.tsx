import type { Metadata } from "next";
import { EditorialCard, PageIntro } from "@/components/BrandContent";
import { getPosts } from "@/lib/storefront-data";

export const metadata: Metadata = {
  title: "神明布告欄",
  description: "神明便利貼神明布告欄，分享神明小知識與公告。",
  alternates: { canonical: "/blog" }
};

export default async function BlogPage() {
  const posts = await getPosts();
  return <main className="container brand-page">
    <PageIntro title="神明布告欄" subtitle="神明小知識與品牌消息。" />
    {posts.length ? <div className="brand-grid">{posts.map(post => <EditorialCard
      key={post.id} href={`/blog/${post.slug}`} title={post.title} summary={post.excerpt} image={post.coverUrl}
      label="閱讀文章" date={post.createdAt} />)}</div> : <p className="brand-empty">目前尚無文章布告。</p>}
  </main>;
}
