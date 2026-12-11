import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import {
  DEFAULT_PRODUCTION_SITE_URL,
  isPreviewDeployment,
  resolveCanonicalSiteUrl,
} from './src/utils/canonicalUrl';

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function seoHtmlPlugin(): Plugin {
  return {
    name: 'maskbridge-seo-html',
    transformIndexHtml(html) {
      const canonical = resolveCanonicalSiteUrl({
        VITE_SITE_URL: process.env.VITE_SITE_URL,
        CF_PAGES_URL: process.env.CF_PAGES_URL,
        CF_PAGES_BRANCH: process.env.CF_PAGES_BRANCH,
        PRODUCTION_SITE_URL: process.env.PRODUCTION_SITE_URL ?? DEFAULT_PRODUCTION_SITE_URL,
      });
      const preview = isPreviewDeployment({
        CF_PAGES_BRANCH: process.env.CF_PAGES_BRANCH,
      });
      const robotsContent = preview ? 'noindex, nofollow' : 'index, follow';
      const gscToken = (process.env.VITE_GOOGLE_SITE_VERIFICATION ?? '').trim();
      const gscMeta = gscToken
        ? `<meta name="google-site-verification" content="${escapeHtmlAttr(gscToken)}" />`
        : '';

      const safeCanonical = canonical || DEFAULT_PRODUCTION_SITE_URL;

      return html
        .replace(/__CANONICAL_URL__/g, escapeHtmlAttr(safeCanonical))
        .replace(/__ROBOTS_META__/g, robotsContent)
        .replace('<!-- __GSC_META__ -->', gscMeta);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), seoHtmlPlugin()],
  worker: {
    format: 'es',
  },
});
