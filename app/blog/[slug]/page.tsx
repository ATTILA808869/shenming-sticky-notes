import { BrandLink, Breadcrumbs } from "@/components/BrandContent";
import { BrandVisual } from "@/components/BrandVisual";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPostBySlug } from "@/lib/storefront-data";

type PostPageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post || !post.published) {
    return {
      title: "文章不存在"
    };
  }

  const description = post.excerpt || post.content.slice(0, 120);
  const url = `/blog/${post.slug}`;
  const image = post.coverUrl || "/images/brand-logo.png";

  return {
    title: post.title,
    description,
    alternates: {
      canonical: url
    },
    openGraph: {
      title: post.title,
      description,
      url,
      type: "article",
      publishedTime: post.createdAt.toISOString(),
      modifiedTime: post.updatedAt.toISOString(),
      images: [
        {
          url: image,
          alt: post.title
        }
      ]
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description,
      images: [image]
    }
  };
}

export default async function PostPage({ params }: PostPageProps) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post || !post.published) notFound();

  return (
    <main className="container brand-page">
      <div className="brand-article">
        <Breadcrumbs page={post.title} parent={{ label: "神明布告欄", href: "/blog" }} />
        <article>
          <header className="brand-page-intro">
            <time className="mb-2 block text-sm font-bold" dateTime={post.createdAt.toISOString()}>
              {post.createdAt.toLocaleDateString("zh-TW", { timeZone: "Asia/Taipei" })}
            </time>
            <h1>{post.title}</h1><p>{post.excerpt}</p>
          </header>
          {post.coverUrl && <BrandVisual src={post.coverUrl} alt={post.title} className="brand-detail-art" priority sizes="(min-width: 900px) 820px, 95vw" />}
          <div className="brand-prose whitespace-pre-line break-words">{post.content}</div>
        </article>
        <div className="mt-6"><BrandLink href="/blog" variant="secondary">返回布告欄</BrandLink></div>
      </div>
    </main>
  );
}
