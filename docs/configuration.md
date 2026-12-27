# IconKit configuration reference

IconKit configuration is portable design data. Filesystem output paths and
overwrite policy are CLI concerns and are deliberately excluded.

```json
{
  "$schema": "https://iconkit.dev/schemas/iconkit.config.schema.json",
  "version": 2,
  "source": {
    "kind": "file",
    "path": "source/input.svg",
    "format": "svg"
  },
  "canvas": {
    "padding": 0.12,
    "background": { "type": "transparent" },
    "shape": { "type": "square" }
  },
  "layers": [{ "version": 1, "id": "mark", "type": "mark" }],
  "targets": [
    "web-favicon",
    "pwa",
    "ios-app-icon",
    "android-app-icon",
    "chrome-extension"
  ],
  "vectorOutput": "when-vector-safe"
}
```

## Fields

- `version` must be `2` for newly saved configs. Version 1 remains accepted at
  the migration boundary.
- `source.path` is a non-empty, safe relative path. Supported formats are
  `svg` and `png`. A 64-character `sha256` may be included to detect source
  drift.
- `canvas.padding` is a normalized inset from `0` through `0.4`.
- `canvas.background` is `transparent`, `solid` with a `#RRGGBB` color, or
  `linear-gradient` with `from`, `to`, and an integer angle from 0 through 359.
- `canvas.shape` is `square`, `circle`, or `rounded-square` with a normalized
  `cornerRadius` from `0` through `0.5`.
- `layers` currently contains exactly one version-1 identity `mark` layer. It
  makes layer ordering explicit without changing single-mark rendering; later
  layer capabilities will evolve through versioned contracts.
- `targets` contains one or more distinct supported preset IDs.
- `vectorOutput` is `when-vector-safe` or `never`. SVG source can add
  `iconkit.svg`; PNG remains raster-only.

Catalog configs use the pinned offline Lucide subset:

```json
{
  "kind": "catalog-icon",
  "catalog": "lucide",
  "catalogVersion": "1.50.0",
  "id": "lucide:camera"
}
```

Catalog IDs are available through `listCatalogIcons()` and in the web search
picker. A catalog config needs no separate source file. Generated bundles carry
the applicable third-party notice.

The JSON Schema is at
[`schemas/iconkit.config.schema.json`](../schemas/iconkit.config.schema.json).

## Compatibility and migration

Config version 2 is current. The CLI, web importer, and generation APIs pass
saved JSON through the core `migrateConfig()` boundary before generation.
Version-1 input is deterministically upgraded with the identity mark layer;
its rendered pixels remain identical. Current version-2 input is strictly
validated and its canonical serialization is not changed. A config from a
newer IconKit release is rejected with
`CONFIG_VERSION_NEWER`; an older version without a registered sequential
migration is rejected with `CONFIG_MIGRATION_UNAVAILABLE`.

Before a future schema version becomes current, it must include a deterministic
migrator from the immediately preceding version, preservation tests for
unchanged behavior, and updated schema and configuration documentation. Preset
output changes follow the same rule: breaking filename, dimension, format, or
semantic changes require a new preset version rather than silently changing a
existing preset contract.
