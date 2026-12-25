// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

// Fully static output: every page is a plain .html file that IIS (SmarterASP.NET) can serve.
export default defineConfig({
  site: 'https://globelivecams.com',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  compressHTML: true,
  // Every internal link is fetched when the visitor hovers, focuses or touches it, so the next page opens at once.
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  vite: { plugins: [tailwindcss()] },
});
