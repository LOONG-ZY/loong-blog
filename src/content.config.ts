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
    draft: z.boolean().default(false),
    // 封面：壁纸 id（milkyway/aurora/mistwood/sakura/azure/snowpeak/citynight/cloudsea）或完整图片路径；不填按分类自动选
    cover: z.string().optional(),
  }),
});

// 短札：第二内容类型，一条一个 Markdown 文件（借鉴 Astro Cactus 的 notes）
const notes = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/notes' }),
  schema: z.object({
    date: z.coerce.date(),
    mood: z.string().optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts, notes };
