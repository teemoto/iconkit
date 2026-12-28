import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { beforeAll, describe, expect, it } from 'vitest';
import { unzipSync } from 'fflate';
import {
  CURRENT_CONFIG_VERSION,
  decodePng,
  generateBundle,
  initializePngDecoder,
  initializeSvgRasterizer,
  inspectPng,
  listPresets,
  migrateConfig,
  renderAsset,
  serializeConfig,
  validateConfig,
  type IconKitConfig,
  type LegacyIconKitConfigV1,
} from '../../src/index.js';
const require = createRequire(import.meta.url);
const base: IconKitConfig = {
  version: 2,
  source: { kind: 'file', path: 'logo.svg', format: 'svg' },
  canvas: {
    padding: 0.12,
    background: { type: 'transparent' },
    shape: { type: 'square' },
  },
  layers: [{ version: 1, id: 'mark', type: 'mark' }],
  targets: [
    'web-favicon',
    'pwa',
    'ios-app-icon',
    'android-app-icon',
    'chrome-extension',
  ],
};
const legacyBase: LegacyIconKitConfigV1 = {
  version: 1,
  source: base.source,
  canvas: base.canvas,
  targets: base.targets,
};
const svg = new TextEncoder().encode(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 10" fill="#ff0000"><rect width="20" height="10"/></svg>',
);
beforeAll(async () => {
  await initializeSvgRasterizer(
    Uint8Array.from(
      readFileSync(require.resolve('@resvg/resvg-wasm/index_bg.wasm')),
    ).buffer,
  );
  await initializePngDecoder(
    Uint8Array.from(
      readFileSync(
        require.resolve('@jsquash/png/codec/pkg/squoosh_png_bg.wasm'),
      ),
    ).buffer,
  );
});
describe('config validation', () => {
  it.each([
    null,
    [],
    {},
    { ...base, version: 3 },
    { ...base, layers: [] },
    ...[
      { scale: 0 },
      { x: 2 },
      { opacity: NaN },
      { visible: 'false' },
      { zIndex: 2 },
    ].map((presentation) => ({
      ...base,
      layers: [{ ...base.layers[0], presentation }],
    })),
    { ...base, layers: [{ version: 2, id: 'mark', type: 'mark' }] },
    { ...base, targets: ['pwa', 'pwa'] },
    { ...base, extra: true },
    { ...base, source: { ...base.source, path: '../logo.svg' } },
    { ...base, canvas: { ...base.canvas, padding: NaN } },
    {
      ...base,
      canvas: { ...base.canvas, background: { type: 'solid', color: 'red' } },
    },
  ])('rejects invalid input without throwing: %j', (input) => {
    expect(validateConfig(input).valid).toBe(false);
  });
  it('clones valid config without mutation', () => {
    const result = validateConfig(base);
    expect(result.value).toEqual(base);
    expect(result.value).not.toBe(base);
  });
  it('keeps current configs byte-stable at the migration boundary', () => {
    const result = migrateConfig(base);
    expect(result.valid).toBe(true);
    expect(result.diagnostics).toEqual([]);
    expect(result.value).not.toBe(base);
    expect(serializeConfig(result.value!)).toEqual(serializeConfig(base));
  });
  it('migrates version 1 to an identity mark layer', () => {
    const result = migrateConfig(legacyBase);
    expect(result.valid).toBe(true);
    expect(result.value).toEqual(base);
    expect(result.diagnostics).toEqual([
      expect.objectContaining({
        code: 'CONFIG_MIGRATED',
        details: { sourceVersion: 1, currentVersion: 2 },
      }),
    ]);
  });
  it.each([
    [0, 'CONFIG_MIGRATION_UNAVAILABLE'],
    [3, 'CONFIG_VERSION_NEWER'],
  ])('rejects config version %i with %s', (version, code) => {
    const result = migrateConfig({ ...base, version });
    expect(result.valid).toBe(false);
    expect(result.diagnostics).toEqual([
      expect.objectContaining({
        code,
        path: ['version'],
        details: { receivedVersion: version, currentVersion: 2 },
      }),
    ]);
  });
  it('keeps version-1 single-mark rendering pixel-identical after migration', async () => {
    const [before, after] = await Promise.all([
      renderAsset({
        config: legacyBase,
        source: { format: 'svg', bytes: svg },
        width: 128,
        height: 128,
      }),
      renderAsset({
        config: base,
        source: { format: 'svg', bytes: svg },
        width: 128,
        height: 128,
      }),
    ]);
    expect(before.valid).toBe(true);
    expect(before.value?.bytes).toEqual(after.value?.bytes);
  });
  it('keeps config and preset contracts explicitly versioned', () => {
    const schema = JSON.parse(
      readFileSync(
        new URL(
          '../../../../schemas/iconkit.config.schema.json',
          import.meta.url,
        ),
        'utf8',
      ),
    );
    expect(schema.properties.version.const).toBe(CURRENT_CONFIG_VERSION);
    expect(listPresets().map(({ id, version }) => [id, version])).toEqual([
      ['web-favicon', 1],
      ['pwa', 1],
      ['ios-app-icon', 1],
      ['chrome-extension', 1],
      ['android-app-icon', 1],
    ]);
  });
});
describe('complete bundle generation', () => {
  it('applies transforms, opacity, visibility, and back-to-front order', async () => {
    const icon = {
      version: 1,
      type: 'icon',
      id: 'artwork',
      presentation: { x: 0.2, scale: 0.5, rotation: 90, opacity: 0.5 },
    } as const;
    const accent = {
      version: 1,
      type: 'accent',
      id: 'dot',
      color: '#0000FF',
    } as const;
    const render = async (layers: IconKitConfig['layers']) => {
      const result = await renderAsset({
        config: { ...base, layers },
        source: { format: 'svg', bytes: svg },
        width: 100,
        height: 100,
      });
      expect(result.valid, JSON.stringify(result.diagnostics)).toBe(true);
      const { pixels } = (await decodePng(result.value!.bytes)).value!;
      return (x: number, y: number) =>
        Array.from(pixels.slice((y * 100 + x) * 4, (y * 100 + x) * 4 + 4));
    };
    const transformed = await render([
      icon,
      { ...accent, presentation: { visible: false } },
    ]);
    expect(transformed(50, 50)[3]).toBe(0);
    expect(transformed(70, 65)).toEqual([255, 0, 0, 128]);
    expect(transformed(70, 75)[3]).toBe(0);
    expect(transformed(81, 50)[3]).toBe(0);
    expect((await render([icon, accent]))(68, 35)).toEqual([0, 0, 255, 255]);
    expect((await render([accent, icon]))(68, 35)[0]).toBeGreaterThan(0);
  });

  it('fills exposed mobile background pixels with white', async () => {
    const config: IconKitConfig = {
      ...base,
      targets: ['android-app-icon', 'ios-app-icon'],
      layers: [
        {
          version: 1,
          type: 'background',
          id: 'ground',
          paint: { type: 'solid', color: '#0000FF' },
          presentation: { scale: 0.5 },
        },
        {
          version: 1,
          type: 'icon',
          id: 'artwork',
          presentation: { visible: false },
        },
      ],
    };
    const request = { config, source: { format: 'svg', bytes: svg } } as const;
    const standard = await renderAsset({ ...request, width: 32, height: 32 });
    expect((await decodePng(standard.value!.bytes)).value!.pixels[3]).toBe(0);
    const bundle = await generateBundle(request);
    expect(bundle.valid, JSON.stringify(bundle.diagnostics)).toBe(true);
    const monochrome = bundle.value!.files.find((file) =>
      file.path.endsWith('mipmap-mdpi/ic_launcher_monochrome.png'),
    );
    const monochromePixels = (await decodePng(monochrome!.bytes)).value!.pixels;
    expect(
      monochromePixels.some((value, index) => index % 4 === 3 && value !== 0),
    ).toBe(false);
    for (const suffix of [
      'mipmap-mdpi/ic_launcher_background.png',
      'AppIcon-180.png',
    ]) {
      const file = bundle.value!.files.find((item) =>
        item.path.endsWith(suffix),
      );
      const { pixels, width, height } = (await decodePng(file!.bytes)).value!;
      const center =
        (Math.floor(height / 2) * width + Math.floor(width / 2)) * 4;
      expect(Array.from(pixels.slice(0, 4))).toEqual([255, 255, 255, 255]);
      expect(Array.from(pixels.slice(center, center + 4))).toEqual([
        0, 0, 255, 255,
      ]);
    }
  });

  it('paints each layer in order and separates the Android background', async () => {
    const config: IconKitConfig = {
      ...base,
      layers: [
        {
          version: 1,
          type: 'background',
          id: 'ground',
          paint: { type: 'solid', color: '#FFFFFF' },
        },
        { version: 1, type: 'shadow', id: 'depth', color: '#000000' },
        { version: 1, type: 'icon', id: 'artwork' },
        { version: 1, type: 'accent', id: 'dot', color: '#0000FF' },
        {
          version: 1,
          type: 'border',
          id: 'rim',
          color: '#00FF00',
          width: 0.05,
        },
      ],
    };
    const request = { config, source: { format: 'svg', bytes: svg } } as const;
    const rendered = await renderAsset({ ...request, width: 100, height: 100 });
    expect(rendered.valid, JSON.stringify(rendered.diagnostics)).toBe(true);
    const pixels = (await decodePng(rendered.value!.bytes)).value!.pixels;
    const pixel = (x: number, y: number) =>
      Array.from(pixels.slice((y * 100 + x) * 4, (y * 100 + x) * 4 + 4));
    expect(pixel(10, 10)).toEqual([255, 255, 255, 255]);
    expect(pixel(50, 50)).toEqual([255, 0, 0, 255]);
    expect(pixel(68, 32)).toEqual([0, 0, 255, 255]);
    expect(pixel(50, 72)[0]).toBeLessThan(255);
    expect(pixel(2, 50)).toEqual([0, 255, 0, 255]);

    const bundle = await generateBundle(request);
    expect(bundle.valid, JSON.stringify(bundle.diagnostics)).toBe(true);
    const files = bundle.value!.files;
    const androidBackground = files.find((file) =>
      file.path.endsWith('mipmap-mdpi/ic_launcher_background.png'),
    );
    const androidForeground = files.find((file) =>
      file.path.endsWith('mipmap-mdpi/ic_launcher_foreground.png'),
    );
    expect(
      Array.from(
        (await decodePng(androidBackground!.bytes)).value!.pixels.slice(0, 4),
      ),
    ).toEqual([255, 255, 255, 255]);
    expect((await decodePng(androidForeground!.bytes)).value!.pixels[3]).toBe(
      0,
    );
    expect(files.find((file) => file.path === 'iconkit.svg')).toBeDefined();
    const saved = JSON.parse(
      new TextDecoder().decode(bundle.value!.config.bytes),
    );
    expect(saved.layers).toEqual(config.layers);
    expect(
      (await generateBundle({ ...request, config: saved })).value?.files,
    ).toEqual(files);
  });

  it('rejects duplicate artwork, duplicate IDs, and misplaced backgrounds', () => {
    const mark = base.layers[0]!;
    const background = {
      version: 1,
      type: 'background',
      id: 'ground',
      paint: { type: 'transparent' },
    };
    const accent = { version: 1, type: 'accent', id: 'mark', color: '#0000FF' };
    for (const layers of [
      [mark, mark],
      [mark, background],
      [mark, accent],
    ])
      expect(validateConfig({ ...base, layers }).valid).toBe(false);
  });

  it.each(['svg', 'png'] as const)(
    'renders all presets and reproduces portable %s bundles',
    async (format) => {
      const bytes =
        format === 'svg'
          ? svg
          : Buffer.from(
              readFileSync(
                new URL(
                  '../../../../fixtures/png/opaque-1x1.png.base64',
                  import.meta.url,
                ),
                'utf8',
              ).trim(),
              'base64',
            );
      const config: IconKitConfig = {
        ...base,
        source: { kind: 'file', path: `logo.${format}`, format },
      };
      const result = await generateBundle({
        config,
        source: { format, bytes },
        includeZip: true,
      });
      expect(result.valid, JSON.stringify(result.diagnostics)).toBe(true);
      const bundle = result.value!;
      expect(bundle.files.filter((file) => file.presetId)).toHaveLength(55);
      for (const file of bundle.files.filter(
        (file) => file.format === 'png' && file.presetId,
      )) {
        expect(inspectPng(file.bytes).value).toMatchObject(file.dimensions[0]!);
        expect((await decodePng(file.bytes)).valid).toBe(true);
      }
      const archived = unzipSync(bundle.zip!);
      for (const file of bundle.files)
        expect(archived[file.path]).toEqual(Uint8Array.from(file.bytes));
      const saved = JSON.parse(
        new TextDecoder().decode(bundle.config.bytes),
      ) as IconKitConfig;
      const again = await generateBundle({
        config: saved,
        source: { format, bytes: archived[`source/input.${format}`]! },
        includeZip: true,
      });
      expect(again.value?.zip).toEqual(bundle.zip);
      expect(bundle.files.some((file) => file.path === 'iconkit.svg')).toBe(
        format === 'svg',
      );
    },
  );
  it('preserves root SVG fill, contain fit, and transparency', async () => {
    const result = await renderAsset({
      config: base,
      source: { format: 'svg', bytes: svg },
      width: 32,
      height: 32,
    });
    const image = (await decodePng(result.value!.bytes)).value!;
    expect(
      Array.from(
        image.pixels.slice((16 * 32 + 16) * 4, (16 * 32 + 16) * 4 + 4),
      ),
    ).toEqual([255, 0, 0, 255]);
    expect(image.pixels[3]).toBe(0);
  });
  it('preserves PNG pixels through raster composition', async () => {
    const first = await renderAsset({
      config: { ...base, canvas: { ...base.canvas, padding: 0 } },
      source: { format: 'svg', bytes: svg },
      width: 32,
      height: 32,
    });
    const rasterConfig: IconKitConfig = {
      ...base,
      source: { kind: 'file', path: 'logo.png', format: 'png' },
    };
    const result = await renderAsset({
      config: rasterConfig,
      source: { format: 'png', bytes: first.value!.bytes },
      width: 64,
      height: 64,
    });
    const image = (await decodePng(result.value!.bytes)).value!;
    expect(
      Array.from(
        image.pixels.slice((32 * 64 + 32) * 4, (32 * 64 + 32) * 4 + 4),
      ),
    ).toEqual([255, 0, 0, 255]);
    expect(image.pixels[3]).toBe(0);
  });
  it('normalizes valid PNG encodings before raster composition', async () => {
    const bytes = Buffer.from(
      readFileSync(
        new URL(
          '../../../../fixtures/png/opaque-1x1.png.base64',
          import.meta.url,
        ),
        'utf8',
      ).trim(),
      'base64',
    );
    const config: IconKitConfig = {
      ...base,
      source: { kind: 'file', path: 'logo.png', format: 'png' },
      canvas: { ...base.canvas, padding: 0 },
    };
    const result = await renderAsset({
      config,
      source: { format: 'png', bytes },
      width: 32,
      height: 32,
    });
    const image = (await decodePng(result.value!.bytes)).value!;
    expect(Array.from(image.pixels.slice(0, 4))).toEqual([255, 0, 0, 255]);
    expect(Array.from(image.pixels.slice(-4))).toEqual([255, 0, 0, 255]);
  });
  it('rejects malicious sources and changed source hashes', async () => {
    const malicious = new TextEncoder().encode(
      '<svg viewBox="0 0 1 1"><script>alert(1)</script></svg>',
    );
    expect(
      (
        await generateBundle({
          config: base,
          source: { format: 'svg', bytes: malicious },
        })
      ).valid,
    ).toBe(false);
    expect(
      (
        await generateBundle({
          config: {
            ...base,
            source: {
              kind: 'file',
              path: 'logo.svg',
              format: 'svg',
              sha256: '0'.repeat(64),
            },
          },
          source: { format: 'svg', bytes: svg },
        })
      ).diagnostics[0]?.code,
    ).toBe('INPUT_HASH_MISMATCH');
  });

  it('generates a reproducible catalog bundle without source bytes', async () => {
    const config: IconKitConfig = {
      ...base,
      source: {
        kind: 'catalog-icon',
        catalog: 'lucide',
        catalogVersion: '1.50.0',
        id: 'lucide:camera',
      },
      canvas: { ...base.canvas, iconColor: '#2563EB' },
    };
    const first = await generateBundle({ config, includeZip: true });
    const second = await generateBundle({ config, includeZip: true });
    expect(first.valid, JSON.stringify(first.diagnostics)).toBe(true);
    expect(first.value?.zip).toEqual(second.value?.zip);
    expect(first.value?.files.map((file) => file.path)).toContain(
      'THIRD_PARTY_NOTICES.txt',
    );
    expect(
      first.value?.files.some((file) => file.path.startsWith('source/')),
    ).toBe(false);
  });
});
