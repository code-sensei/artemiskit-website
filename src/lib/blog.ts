import { getCollection, type CollectionEntry } from 'astro:content';
import { CATEGORIES, isPublished } from './blog-meta.mjs';

export type Post = CollectionEntry<'blog'>;
export type Category = keyof typeof CATEGORIES;

export const POSTS_PER_PAGE = 20;
export const categoryLabel = (slug: string) => CATEGORIES[slug as Category]?.label ?? slug;
export const postUrl = (post: Post) => `/blog/${post.id}/`;

export const formatDate = (date: Date) =>
  date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const formatShortDate = (date: Date) =>
  date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** Scheduled posts show locally and on Vercel previews, so a week's batch can be reviewed before it is due. */
const includeScheduled =
  import.meta.env.DEV || process.env.VERCEL_ENV === 'preview' || process.env.BLOG_INCLUDE_SCHEDULED === '1';

export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection('blog', ({ data }) => isPublished(data, { includeScheduled }));
  return posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

const WORDS_PER_MINUTE = 220;
export const readingMinutes = (post: Post) =>
  Math.max(1, Math.round((post.body?.split(/\s+/).length ?? 0) / WORDS_PER_MINUTE));
