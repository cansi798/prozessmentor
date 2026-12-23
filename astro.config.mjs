import { readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import { alsMarkdown } from './src/data/markdown.mjs';

const site = process.env.SITE_URL ?? 'http://localhost:4321';
const base = (process.env.BASE_PATH ?? '').replace(/\/$/, '');

/** Legt neben jede Inhaltsseite eine Textfassung (index.md), auf die der Seitenkopf verweist. */
const textfassung = {
  name: 'textfassung',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const wurzel = fileURLToPath(dir);
      for (const f of await readdir(wurzel, { recursive: true })) {
        if (!f.endsWith('index.html')) continue;
        const html = await readFile(wurzel + f, 'utf8');
        const ziel = html.match(/type="text\/markdown" href="([^"]+)index\.md"/)?.[1];
        if (ziel) await writeFile(wurzel + f.replace(/html$/, 'md'), alsMarkdown(html, ziel));
      }
    },
  },
};

/** Interne Links stehen im Quelltext ab „/“. Liegt die Website in einem Unterordner (GitHub Pages), wird er hier ergänzt. */
const unterordner = {
  name: 'unterordner',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      if (!base) return;
      const wurzel = fileURLToPath(dir);
      for (const f of await readdir(wurzel, { recursive: true })) {
        if (!f.endsWith('.html')) continue;
        const html = await readFile(wurzel + f, 'utf8');
        await writeFile(wurzel + f, html.replace(/\b(href|src)="\/(?!\/)([^"]*)"/g, (alles, attr, pfad) =>
          `/${pfad}`.startsWith(`${base}/`) ? alles : `${attr}="${base}/${pfad}"`));
      }
    },
  },
};

export default defineConfig({
  site,
  base: base || '/',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  security: {
    csp: { directives: ["default-src 'self'", "img-src 'self' data: blob:", "font-src 'self' data:", "connect-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'"] },
  },
  integrations: [unterordner, textfassung],
});
