import { defineCollection, z } from "astro:content";
import { docsSchema } from "@astrojs/starlight/schema";
import { glob } from "astro/loaders";
import { CATEGORIES } from "./lib/blog-meta.mjs";

// Starlight docs collection (required when extending)
const docs = defineCollection({ schema: docsSchema() });

const categories = Object.keys(CATEGORIES) as [keyof typeof CATEGORIES, ...(keyof typeof CATEGORIES)[]];

const blog = defineCollection({
  loader: glob({
    pattern: "*.mdx",
    base: "./src/content/blog",
  }),
  schema: z
    .object({
      title: z.string(),
      description: z.string(),
      pubDate: z.coerce.date(),
      updatedDate: z.coerce.date().optional(),
      category: z.enum(categories),
      tags: z.array(z.string()).default([]),
      draft: z.boolean().default(false),
      /** When the reported event happened, shown on news posts. */
      incidentDate: z.coerce.date().optional(),
      /** Where the facts come from. Shown beside the article. */
      sources: z
        .array(z.object({ title: z.string(), publisher: z.string(), url: z.string().url() }))
        .default([]),
      /** The matching YouTube Short, added once it is uploaded. */
      video: z
        .object({ youtubeId: z.string().regex(/^[\w-]{11}$/), title: z.string() })
        .optional(),
    })
    .refine((post) => post.draft || post.category !== "news" || post.sources.length > 0, {
      message: "A news post needs at least one source before it can be published.",
      path: ["sources"],
    }),
});

export const collections = { docs, blog };
