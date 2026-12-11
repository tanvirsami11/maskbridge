export interface CanonicalEnvInput {
  VITE_SITE_URL?: string;
  CF_PAGES_URL?: string;
  CF_PAGES_BRANCH?: string;
  PRODUCTION_SITE_URL?: string;
}

const PRODUCTION_BRANCHES = new Set(['main', 'master']);
export const DEFAULT_PRODUCTION_SITE_URL = 'https://maskbridge.pages.dev';

export function isPreviewDeployment(env: CanonicalEnvInput): boolean {
  const branch = (env.CF_PAGES_BRANCH ?? '').trim();
  return Boolean(branch && !PRODUCTION_BRANCHES.has(branch));
}

export function resolveCanonicalSiteUrl(env: CanonicalEnvInput): string {
  const explicit = (env.VITE_SITE_URL ?? '').trim().replace(/\/+$/, '');
  if (explicit) {
    return explicit;
  }

  const branch = (env.CF_PAGES_BRANCH ?? '').trim();
  const cfPagesUrl = (env.CF_PAGES_URL ?? '').trim().replace(/\/+$/, '');

  if (cfPagesUrl) {
    if (!branch || PRODUCTION_BRANCHES.has(branch)) {
      return cfPagesUrl.replace(
        /^https:\/\/[a-z0-9-]+\.([a-z0-9-]+\.pages\.dev)$/i,
        'https://$1'
      );
    }
    return cfPagesUrl;
  }

  const prodRaw =
    env.PRODUCTION_SITE_URL !== undefined
      ? env.PRODUCTION_SITE_URL
      : DEFAULT_PRODUCTION_SITE_URL;
  const prodFallback = prodRaw.trim().replace(/\/+$/, '');
  if (!branch || PRODUCTION_BRANCHES.has(branch)) {
    return prodFallback;
  }

  return '';
}
