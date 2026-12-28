/** Lightweight browser entry. The curated icon catalog is a separate lazy entry. */
export type {
  CompatibleIconKitConfig,
  CompositionLayer,
  Diagnostic,
  GeneratedFile,
  IconKitConfig,
  LayerPresentation,
  LegacyIconKitConfigV1,
  PresetId,
  SourceFormat,
} from './index.js';
export { validateConfig } from './config.js';
export { migrateConfig } from './config-migration.js';
export { initializePngDecoder, inspectPng } from './png.js';
export { inspectSvg } from './svg.js';
export { initializeSvgRasterizer } from './png-renderer.js';
export { LUCIDE_CATALOG_VERSION } from './catalog-metadata.js';
export {
  generateBundle,
  hashBytes,
  listPresets,
  serializeConfig,
} from './generate.js';
export type { GeneratedBundle } from './generate.js';
