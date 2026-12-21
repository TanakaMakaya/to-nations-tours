import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import JournalSidebar from "@/components/journalSidebar";
import JournalRichText from "@/components/JournalRichText";
import { isAdminPreview } from "@/lib/preview";
import {
  formatArticleDate,
  formatReadTime,
  getArticleBySlug,
  heroImageUrl,
} from "@/lib/journal";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);

  if (!article) return {};

  return {
    title: article.title,
    description: article.excerpt,
  };
}

export default async function ArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const article = await getArticleBySlug(slug, {
    preview: await isAdminPreview(),
  });

  if (!article) {
    notFound();
  }

  const heroUrl = heroImageUrl(article);
  const cta = article.cta;

  return (
    <main className="bg-[#e4eef7] pt-32 pb-20">
      {/* Hero Section */}
      <section className="mx-auto max-w-5xl px-6">
        <div className="mb-8">
          <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-[#2f80b9]">
            {article.category}
          </span>
        </div>

        <h1 className="font-serif text-5xl text-[#071126]">
          {article.title}
        </h1>

        <div className="mt-4 flex gap-4 text-sm text-slate-500">
          <span>{formatArticleDate(article.publishedDate)}</span>
          <span>•</span>
          <span>{formatReadTime(article.readTimeMinutes)}</span>
        </div>

        {heroUrl && (
          <div className="relative mt-10 h-125 overflow-hidden rounded-3xl">
            <Image
              src={heroUrl}
              alt={article.title}
              fill
              priority
              className="object-cover"
            />
          </div>
        )}
      </section>

      {/* Article + Sidebar */}
      <div className="mx-auto mt-16 grid max-w-7xl gap-12 px-6 lg:grid-cols-[1fr_320px]">
        <article className="min-w-0">
          <JournalRichText data={article.content} />

          {cta?.heading && (
            <div className="mt-12 rounded-3xl bg-[#071126] p-8 text-center text-white">
              <h3 className="mb-4 font-serif text-3xl">{cta.heading}</h3>

              {cta.text && (
                <p className="mb-6 text-slate-300">{cta.text}</p>
              )}

              <div className="flex flex-col justify-center gap-4 sm:flex-row">
                {cta.primaryButtonLabel && cta.primaryButtonLink && (
                  <Link
                    href={cta.primaryButtonLink}
                    className="rounded-full bg-[#2f80b9] px-6 py-3 font-semibold text-white transition hover:bg-[#25689a]"
                  >
                    {cta.primaryButtonLabel}
                  </Link>
                )}

                {cta.secondaryButtonLabel && cta.secondaryButtonLink && (
                  <Link
                    href={cta.secondaryButtonLink}
                    className="rounded-full border border-white px-6 py-3 font-semibold text-white transition hover:bg-white hover:text-[#071126]"
                  >
                    {cta.secondaryButtonLabel}
                  </Link>
                )}
              </div>
            </div>
          )}
        </article>

        <aside className="hidden lg:block">
          <JournalSidebar currentSlug={slug} />
        </aside>
      </div>
    </main>
  );
}
