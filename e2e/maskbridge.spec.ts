import fs from 'node:fs/promises';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const SCREENSHOT_DIR = path.resolve(process.cwd(), 'test-results', 'screenshots');

test.describe('MaskBridge E2E Verification', () => {
  test('renders cleanly, passes static asset checks, enforces zero leaks, and has zero overflow across 5 viewports', async ({
    page,
    request,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const outboundUrls: string[] = [];
    const consoleMessages: string[] = [];

    page.on('console', (msg) => {
      consoleMessages.push(msg.text());
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });
    page.on('request', (req) => {
      outboundUrls.push(req.url());
    });

    // Verify required static endpoints return 200
    for (const staticPath of ['/', '/favicon.svg', '/robots.txt', '/sitemap.xml']) {
      const resp = await request.get(staticPath);
      expect(resp.status(), `Expected 200 for ${staticPath}`).toBe(200);
    }

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await expect(
      page.getByRole('heading', { name: /Mask Sensitive Data Before Pasting Into AI/i })
    ).toBeVisible();

    // Privacy modal open/close
    await page.getByRole('button', { name: /100% Local/i }).click();
    await expect(
      page.getByRole('dialog', { name: /Verify Zero-Upload Local Execution/i })
    ).toBeVisible();
    await page.getByRole('button', { name: /Got it/i }).click();

    // Dark/Light mode toggle
    await page.getByRole('button', { name: /Switch to dark mode/i }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.getByRole('button', { name: /Switch to light mode/i }).click();
    await expect(page.locator('html')).not.toHaveClass(/dark/);

    // Sample switching (HR Email -> Server Log w/ API Keys)
    await page.getByRole('button', { name: 'HR Email' }).click();
    await expect(page.getByTestId('masked-preview')).toContainText('[EMAIL_1]');
    await expect(page.getByTestId('masked-preview')).toContainText('[CUSTOM_1]');

    await page.getByRole('button', { name: 'Server Log w/ API Keys' }).click();
    await expect(page.getByTestId('masked-preview')).toContainText('[SECRET_1]');
    await expect(page.getByLabel(/Custom Keywords/i)).toHaveValue('');

    // Save 1440px desktop screenshot with populated Server Log view
    await fs.mkdir(SCREENSHOT_DIR, { recursive: true });
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'desktop-1440.png'),
      fullPage: true,
    });

    // Custom .txt upload + binary .xlsx rejection
    const textFileInput = page.getByLabel(/Upload text or log file/i);
    await textFileInput.setInputFiles({
      name: 'canary-note.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from(
        'Canary prompt for CanaryCorp contact canary-secret@maskbridge-test.example on 192.0.2.88',
        'utf-8'
      ),
    });
    await page.getByLabel(/Custom Keywords/i).fill('CanaryCorp');
    await expect(page.getByTestId('masked-preview')).toContainText('[EMAIL_1]');
    await expect(page.getByTestId('masked-preview')).toContainText('[CUSTOM_1]');
    await expect(page.getByTestId('masked-preview')).not.toContainText(
      'canary-secret@maskbridge-test.example'
    );

    // Restore round-trip
    await page.getByRole('tab', { name: /Restore/i }).click();
    await page
      .getByLabel(/Paste AI assistant response/i)
      .fill('Action item for [CUSTOM_1]: email [EMAIL_1] from [IP_1].');
    await expect(page.getByTestId('restored-preview')).toContainText(
      'canary-secret@maskbridge-test.example'
    );
    await expect(page.getByTestId('restored-preview')).toContainText('CanaryCorp');

    // CSV workflow: binary rejection + Sample CRM CSV + downloads
    await page.getByRole('tab', { name: /CSV/i }).click();
    await page.getByLabel(/Upload CSV file/i).setInputFiles({
      name: 'invalid.xlsx',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer: Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00]),
    });
    await expect(page.getByRole('alert')).toContainText(/xlsx/i);

    await page.getByRole('button', { name: /Load Sample CRM CSV/i }).click();
    await expect(page.getByText('sample_crm.csv')).toBeVisible();
    await page.getByLabel(/Rule for column email/i).selectOption('synthetic');
    await expect(page.getByText('user1@example.com')).toBeVisible();

    const [csvDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /Download Masked CSV/i }).click(),
    ]);
    const csvDownloadPath = await csvDownload.path();
    expect(csvDownloadPath).toBeTruthy();
    const downloadedCsv = await fs.readFile(csvDownloadPath!, 'utf-8');
    expect(downloadedCsv).not.toContain('claire.bennett@alpha-demo.example');
    expect(downloadedCsv).not.toContain('Claire Bennett');
    expect(downloadedCsv).not.toContain('DE89370400440532013000');
    expect(downloadedCsv).toContain('user1@example.com');

    const [jsonDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /Download Mapping Key JSON/i }).click(),
    ]);
    const jsonDownloadPath = await jsonDownload.path();
    expect(jsonDownloadPath).toBeTruthy();
    const downloadedJsonRaw = await fs.readFile(jsonDownloadPath!, 'utf-8');
    const downloadedJson = JSON.parse(downloadedJsonRaw) as {
      version: number;
      mappings: Array<{ original: string }>;
    };
    expect(downloadedJson.version).toBe(1);
    expect(downloadedJson.mappings.length).toBeGreaterThan(10);

    // Check zero horizontal overflow across 5 required viewports
    const viewports = [
      { width: 1440, height: 900 },
      { width: 1024, height: 768 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
      { width: 375, height: 812 },
    ];

    for (const vp of viewports) {
      await page.setViewportSize(vp);
      const metrics = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(
        metrics.scrollWidth,
        `Horizontal overflow detected at ${vp.width}px: scrollWidth=${metrics.scrollWidth}, innerWidth=${metrics.innerWidth}`
      ).toBeLessThanOrEqual(metrics.innerWidth);
    }

    // Save 375px mobile screenshot
    await page.setViewportSize({ width: 375, height: 812 });
    await page.getByRole('tab', { name: /Text & Code/i }).click();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'mobile-375.png'),
      fullPage: true,
    });

    // Canary leak scan: zero leaks in network URLs, console, localStorage, sessionStorage
    const storageSnapshot = await page.evaluate(() => ({
      local: JSON.stringify(localStorage),
      session: JSON.stringify(sessionStorage),
    }));
    expect(storageSnapshot.local).toBe('{}');
    expect(storageSnapshot.session).toBe('{}');

    const nonLocalRequests = outboundUrls.filter(
      (u) => !u.startsWith('http://127.0.0.1:4173') && !u.startsWith('blob:') && !u.startsWith('data:')
    );
    expect(nonLocalRequests).toEqual([]);

    const joinedLogs = [...outboundUrls, ...consoleMessages].join('\n');
    expect(joinedLogs).not.toContain('canary-secret@maskbridge-test.example');
    expect(joinedLogs).not.toContain('CanaryCorp');

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
