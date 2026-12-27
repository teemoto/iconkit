import { readFile } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';
import { generateBundle, renderAsset } from '../packages/core/dist/index.js';
import { initializeNode } from '../packages/core/node.js';

await initializeNode();
const svgBytes = new Uint8Array(
  await readFile(new URL('../fixtures/svg/simple.svg', import.meta.url)),
);
const baseConfig = {
  version: 2,
  source: { kind: 'file', path: 'simple.svg', format: 'svg' },
  layers: [{ version: 1, id: 'mark', type: 'mark' }],
  canvas: {
    padding: 0.12,
    background: { type: 'transparent' },
    shape: { type: 'square' },
  },
};

const allTargets = [
  'web-favicon',
  'pwa',
  'ios-app-icon',
  'android-app-icon',
  'chrome-extension',
];

async function benchmark(scenario, source, targets) {
  const config = {
    ...baseConfig,
    source: { kind: 'file', path: source.path, format: source.format },
    targets,
  };
  await generateBundle({
    config,
    source,
    includeZip: true,
  });
  const samples = [];
  for (let index = 0; index < 5; index += 1) {
    const start = performance.now();
    const result = await generateBundle({
      config,
      source,
      includeZip: true,
    });
    if (!result.valid) throw new Error('Benchmark generation failed.');
    samples.push(performance.now() - start);
  }
  samples.sort((left, right) => left - right);
  return {
    scenario,
    targets: targets.length,
    runs: samples.length,
    sourceFormat: source.format,
    sourceBytes: source.bytes.byteLength,
    medianMs: Math.round(samples[Math.floor(samples.length / 2)] * 10) / 10,
    minMs: Math.round(samples[0] * 10) / 10,
    maxMs: Math.round(samples.at(-1) * 10) / 10,
  };
}

const svgSource = {
  path: 'simple.svg',
  format: 'svg',
  bytes: svgBytes,
};
const maximumRaster = await renderAsset({
  config: { ...baseConfig, targets: allTargets },
  source: svgSource,
  width: 4096,
  height: 4096,
});
if (!maximumRaster.value)
  throw new Error(
    'Could not prepare the maximum-size raster benchmark source.',
  );
const pngSource = {
  path: 'maximum-4096.png',
  format: 'png',
  bytes: maximumRaster.value.bytes,
};

const results = [];
results.push(
  await benchmark('original-web-presets-svg-with-zip', svgSource, [
    'web-favicon',
    'pwa',
    'chrome-extension',
  ]),
);
results.push(
  await benchmark('all-five-presets-svg-with-zip', svgSource, allTargets),
);
results.push(
  await benchmark(
    'maximum-raster-all-five-presets-with-zip',
    pngSource,
    allTargets,
  ),
);
console.log(JSON.stringify({ results }));
