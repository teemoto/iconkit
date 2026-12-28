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
- `layers` contains one to 16 entries in back-to-front order. Each entry has
  `version: 1` and a unique lowercase `id` of up to 32 characters. IDs start
  with a letter and may contain digits and hyphens.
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

## Composition layers

Use exactly one `icon` or legacy `mark` layer to place the configured file or
catalog icon. The canvas still controls source padding and clipping.

```json
[
  {
    "version": 1,
    "id": "ground",
    "type": "background",
    "paint": { "type": "solid", "color": "#112233" }
  },
  { "version": 1, "id": "depth", "type": "shadow", "color": "#000000" },
  { "version": 1, "id": "artwork", "type": "icon" },
  { "version": 1, "id": "dot", "type": "accent", "color": "#FFCC00" },
  {
    "version": 1,
    "id": "rim",
    "type": "border",
    "color": "#FFFFFF",
    "width": 0.025
  }
]
```

An optional first `background` layer overrides `canvas.background` with the
same paint options. Android adaptive resources place that paint in the
background image. The `accent` is an upper-right dot and the `shadow` is a
translucent ellipse below center. A `border` follows the canvas shape with a
normalized width greater than zero and at most 0.2. Maskable PWA and Android
adaptive foreground outputs inset the border for launcher masks.

Each layer can set optional properties in `presentation`.

| Property   | Range                                 | Default |
| ---------- | ------------------------------------- | ------- |
| `x`, `y`   | −1 to 1, in canvas widths and heights | 0       |
| `scale`    | 0.01 to 4                             | 1       |
| `rotation` | −360 to 360 clockwise degrees         | 0       |
| `opacity`  | 0 to 1                                | 1       |
| `visible`  | Boolean                               | true    |

Scaling and rotation use the canvas center. The offsets then move the layer
right and down for positive values. Opacity applies to the whole layer, and
hidden layers remain in the config. Later entries paint over earlier entries.
The background layer stays first, and mobile presets that require an opaque
background fill any exposed area with white. Review launcher previews after
moving, scaling, or rotating foreground layers.

Load the config in the browser to preview and export it, or pass it to
`iconkit generate --config`. In the browser, the background controls edit the
explicit background layer when present.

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
