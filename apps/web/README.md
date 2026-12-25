# @icon-kit/web

IconKit's local browser composer. It accepts SVG or PNG input, previews the
actual generated 512 px, favicon, PWA, iOS, and Android outputs, and downloads
a reproducible asset ZIP or saved configuration. The Android preview composes
the generated adaptive layers under circle, squircle, rounded, and square
launcher masks and shows the themed monochrome layer.

Users can also search 170 bundled Lucide icons, recolor them, preview the PWA
maskable safe area and extension toolbar, and reproduce the same catalog config
through the CLI.

The app has no backend and does not upload source artwork. Rendering and ZIP
creation happen in the browser through the same `@icon-kit/core` APIs used by
the CLI.

## Workflow

1. Drop an SVG or PNG, try the included sample, load a saved config, or select
   a bundled catalog icon.
2. Adjust background, gradient, padding, shape, corner radius, and catalog icon
   color. File-source colors are preserved.
3. Select the desired platform presets and review the generated 512 px,
   browser-tab, home-screen, extension-toolbar, and Android launcher previews.
4. Toggle safe-area guides when checking PWA and Android compositions. The
   guides are never included in exported files.
5. Download the asset ZIP and save its portable configuration. A saved file
   config asks for the original source when reopened in a browser; catalog
   configs recreate immediately.

The status region reports generation progress and recoverable errors. The
output details list contains every generated path. Platform adjustments such
as opaque iOS backgrounds or Android safe-area padding are reported as
diagnostics rather than applied silently.

From the repository root:

```sh
corepack pnpm dev
corepack pnpm --filter @icon-kit/web build
```

Run the automated critical-flow browser checks with:

```sh
corepack pnpm test:e2e
```

Saved configs can be loaded in the app. Because browsers cannot silently read
a path from a config, the user then chooses the matching source file. Core
verifies a saved source hash when present.

For production deployment, see the repository [self-hosting guide](../../docs/self-hosting.md)
and [privacy model](../../docs/privacy.md).
