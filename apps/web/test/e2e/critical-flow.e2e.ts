import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { resolve } from 'node:path';

const expectNoAccessibilityViolations = async (
  page: import('@playwright/test').Page,
) => {
  const results = await new AxeBuilder({ page }).analyze();
  expect(
    results.violations.map(({ id, impact, nodes }) => ({
      id,
      impact,
      targets: nodes.map((node) => node.target),
    })),
  ).toEqual([]);
};

test('has no detectable accessibility violations before or after generation', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('#status')).toHaveText(
    'Choose a source or try the sample to begin.',
  );
  await expectNoAccessibilityViolations(page);

  await page.getByRole('button', { name: 'Try the sample' }).click();
  await expect(page.locator('#status')).toHaveText('Your asset kit is ready.');
  await expectNoAccessibilityViolations(page);
});

test('creates, previews, and downloads a reproducible asset kit', async ({
  page,
}) => {
  await page.goto('/');

  await expect(page.locator('#status')).toHaveText(
    'Choose a source or try the sample to begin.',
  );
  await page.getByRole('button', { name: 'Try the sample' }).click();

  await expect(page.locator('#status')).toHaveText('Your asset kit is ready.');
  await expect(page.locator('#source-meta')).toContainText(
    'iconkit-sample.svg · 100×100 · vector',
  );
  await expect(page.locator('#file-count')).toHaveText('59 files');
  await expect(page.locator('#hero-image')).toBeVisible();
  await expect(page.locator('#tab-image')).toBeVisible();
  await expect(page.locator('#home-image')).toBeVisible();
  await expect(page.locator('#extension-image')).toBeVisible();
  await expect(page.locator('#android-preview')).toBeVisible();

  await page.locator('#safe-guide').check();
  await expect(page.locator('#safe-area-guide')).toBeVisible();
  await expect(page.locator('#android-safe-guide')).toBeVisible();

  const configDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save configuration' }).click();
  const config = await configDownload;
  expect(config.suggestedFilename()).toBe('iconkit.config.json');
  const configStream = await config.createReadStream();
  const configChunks: Buffer[] = [];
  for await (const chunk of configStream) configChunks.push(Buffer.from(chunk));
  const savedConfig = JSON.parse(Buffer.concat(configChunks).toString('utf8'));
  expect(savedConfig.targets).toEqual([
    'web-favicon',
    'pwa',
    'ios-app-icon',
    'chrome-extension',
    'android-app-icon',
  ]);

  const zipDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download asset kit' }).click();
  const zip = await zipDownload;
  expect(zip.suggestedFilename()).toBe('iconkit.zip');
  const zipStream = await zip.createReadStream();
  const signature = Buffer.alloc(4);
  await new Promise<void>((resolveSignature, reject) => {
    zipStream.once('data', (chunk: Buffer) => {
      Buffer.from(chunk).copy(signature, 0, 0, 4);
      zipStream.destroy();
      resolveSignature();
    });
    zipStream.once('error', reject);
  });
  expect(signature.toString('hex')).toBe('504b0304');
});

test('imports a layered catalog config and saves its rendered configuration', async ({
  page,
}) => {
  await page.goto('/');
  const layers = [
    {
      version: 1,
      type: 'background',
      id: 'ground',
      paint: { type: 'solid', color: '#112233' },
    },
    { version: 1, type: 'shadow', id: 'depth', color: '#000000' },
    {
      version: 1,
      type: 'icon',
      id: 'artwork',
      presentation: {
        x: 0.08,
        y: -0.03,
        scale: 0.8,
        rotation: 18,
        opacity: 0.9,
      },
    },
    { version: 1, type: 'accent', id: 'dot', color: '#ffcc00' },
    { version: 1, type: 'border', id: 'rim', color: '#ffffff', width: 0.025 },
  ];
  const config = {
    version: 2,
    source: {
      kind: 'catalog-icon',
      catalog: 'lucide',
      catalogVersion: '1.50.0',
      id: 'lucide:camera',
    },
    canvas: {
      padding: 0.125,
      background: { type: 'transparent' },
      shape: { type: 'square' },
    },
    layers,
    targets: ['web-favicon'],
    vectorOutput: 'never',
  };
  await page.locator('#import-config').setInputFiles({
    name: 'layers.iconkit.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(config)),
  });
  await expect(page.locator('#status')).toHaveText('Your asset kit is ready.');
  await expect(page.locator('#hero-image')).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save configuration' }).click();
  const stream = await (await download).createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  expect(JSON.parse(Buffer.concat(chunks).toString('utf8'))).toEqual(config);
});

test('keeps invalid input recoverable and supports the no-logo flow', async ({
  page,
}) => {
  await page.goto('/');

  await page.locator('#import-config').setInputFiles({
    name: 'newer.iconkit.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        version: 3,
        source: { kind: 'file', path: 'logo.svg', format: 'svg' },
        canvas: {
          padding: 0.12,
          background: { type: 'transparent' },
          shape: { type: 'square' },
        },
        targets: ['web-favicon'],
      }),
    ),
  });
  await expect(page.locator('#status')).toHaveText(
    'Config version 3 is newer than the supported version 2.',
  );
  await expect(page.locator('#status')).toHaveClass(/error/);

  await page
    .locator('#source')
    .setInputFiles(resolve('fixtures/svg/malformed.svg'));
  await expect(page.locator('#status')).toHaveText(
    'The SVG is not well-formed XML.',
  );
  await expect(page.locator('#status')).toHaveClass(/error/);

  await page.locator('#catalog-search').fill('camera');
  await page.getByRole('option', { name: 'Camera', exact: true }).click();
  await expect(page.locator('#status')).toHaveText('Your asset kit is ready.');
  await expect(page.locator('#source-meta')).toContainText(
    'Camera · Lucide 1.50.0',
  );
  await expect(page.locator('#icon-color-field')).toBeVisible();

  await page.getByRole('button', { name: 'Clear' }).click();
  await expect(page.locator('#status')).toHaveText(
    'Choose a source or try the sample to begin.',
  );
});

test('reuses selected preset outputs for every preview', async ({ page }) => {
  await page.goto('/');

  for (const preset of [
    'web-favicon',
    'pwa',
    'android-app-icon',
    'chrome-extension',
  ]) {
    await page.locator(`#presets input[value="${preset}"]`).uncheck();
  }
  await page.getByRole('button', { name: 'Try the sample' }).click();

  await expect(page.locator('#status')).toHaveText('Your asset kit is ready.');
  await expect(page.locator('#file-count')).toHaveText('18 files');
  await expect(page.locator('#hero-image')).toBeVisible();
  await expect(page.locator('#tab-image')).toBeVisible();
  await expect(page.locator('#home-image')).toBeVisible();
  await expect(page.locator('#extension-image')).toBeVisible();
  await expect(page.locator('#android-preview')).toBeHidden();
});
