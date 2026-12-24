import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';
const wissen = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/wissen' }),
  schema: z.object({
    titel: z.string(), beschreibung: z.string(), branche: z.string(), datum: z.coerce.date(), kernaussage: z.string(),
    morgen: z.array(z.string()).length(3), fragen: z.array(z.object({ frage: z.string(), antwort: z.string() })), quellen: z.array(z.object({ apa: z.string(), url: z.url() })),
  }),
});
export const collections = { wissen };
