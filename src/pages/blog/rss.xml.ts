import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { categoryLabel, getPosts, postUrl } from '../../lib/blog';

export async function GET(context: APIContext) {
  const posts = await getPosts();
  return rss({
    title: 'ArtemisKit blog',
    description: 'Daily notes on testing AI for real work.',
    site: context.site!,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.pubDate,
      link: postUrl(post),
      categories: [categoryLabel(post.data.category), ...post.data.tags],
    })),
  });
}
