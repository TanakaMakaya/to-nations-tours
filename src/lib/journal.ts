import config from "@payload-config";
import { getPayload } from "payload";
import type { Journal, Media } from "@/payload-types";

export type JournalArticle = Journal;

/** Published articles, newest first. Pass `excludeSlug` to omit one (related articles). */
export async function getPublishedArticles(options?: {
  limit?: number;
  excludeSlug?: string;
}): Promise<Journal[]> {
  const payload = await getPayload({ config });

  const { docs } = await payload.find({
    collection: "journal",
    depth: 1,
    limit: options?.limit ?? 100,
    pagination: false,
    sort: ["-publishedDate", "-createdAt"],
    where: {
      and: [
        { status: { equals: "published" } },
        ...(options?.excludeSlug
          ? [{ slug: { not_equals: options.excludeSlug } }]
          : []),
      ],
    },
  });

  return options?.limit ? docs.slice(0, options.limit) : docs;
}

/** Pass `preview: true` (signed-in editors) to include drafts. */
export async function getArticleBySlug(
  slug: string,
  options?: { preview?: boolean },
): Promise<Journal | null> {
  const payload = await getPayload({ config });

  const { docs } = await payload.find({
    collection: "journal",
    depth: 2,
    limit: 1,
    where: {
      and: [
        { slug: { equals: slug } },
        ...(options?.preview ? [] : [{ status: { equals: "published" as const } }]),
      ],
    },
  });

  return docs[0] ?? null;
}

export function heroImageUrl(article: Journal): string | null {
  const image = article.heroImage as Media | number | null | undefined;
  return image && typeof image === "object" ? (image.url ?? null) : null;
}

export function formatArticleDate(date: string): string {
  return new Date(date).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatReadTime(minutes: number): string {
  return `${minutes} min read`;
}
