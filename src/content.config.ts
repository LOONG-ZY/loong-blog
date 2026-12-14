import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    category: z.string(),
    tags: z.array(z.string()).default([]),
    spell: z.string().optional(),
    glyph: z.string().optional(),
    note: z.string().optional(),
    pinned: z.boolean().default(false),
    // 封面：壁纸 id（desk/forest/sakura/sea/cyber）或完整图片路径；不填按分类自动选
    cover: z.string().optional(),
  }),
});

export const collections = { posts };
