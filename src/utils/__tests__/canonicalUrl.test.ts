import { describe, expect, it } from 'vitest';
import { isPreviewDeployment, resolveCanonicalSiteUrl } from '../canonicalUrl';

describe('resolveCanonicalSiteUrl', () => {
  it('strips preview deployment hash on main and master branches', () => {
    expect(
      resolveCanonicalSiteUrl({
        CF_PAGES_URL: 'https://abc123def.maskbridge.pages.dev',
        CF_PAGES_BRANCH: 'main',
      })
    ).toBe('https://maskbridge.danubeledger.com');

    expect(
      resolveCanonicalSiteUrl({
        CF_PAGES_URL: 'https://9988aabb.maskbridge.pages.dev/',
        CF_PAGES_BRANCH: 'master',
      })
    ).toBe('https://maskbridge.danubeledger.com');
  });

  it('preserves preview URL on non-production branches and flags preview deployment', () => {
    const env = {
      CF_PAGES_URL: 'https://feat-csv.maskbridge.pages.dev',
      CF_PAGES_BRANCH: 'feat-csv',
    };
    expect(resolveCanonicalSiteUrl(env)).toBe('https://feat-csv.maskbridge.pages.dev');
    expect(isPreviewDeployment(env)).toBe(true);
    expect(isPreviewDeployment({ CF_PAGES_BRANCH: 'main' })).toBe(false);
  });

  it('prioritizes explicit VITE_SITE_URL and falls back cleanly', () => {
    expect(
      resolveCanonicalSiteUrl({
        VITE_SITE_URL: 'https://maskbridge.example.com/',
        CF_PAGES_URL: 'https://abc.maskbridge.pages.dev',
        CF_PAGES_BRANCH: 'main',
      })
    ).toBe('https://maskbridge.example.com');

    expect(
      resolveCanonicalSiteUrl({
        CF_PAGES_BRANCH: 'preview-pr',
        PRODUCTION_SITE_URL: 'https://maskbridge.danubeledger.com',
      })
    ).toBe('');
  });
});
