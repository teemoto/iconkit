# Manual alpha test plan

The latest completed pass and its findings are recorded in
[`manual-alpha-validation-2026-10-17.md`](manual-alpha-validation-2026-10-17.md).

## Web composer

1. Run `corepack pnpm dev` and open `http://127.0.0.1:5173`.
2. Choose an SVG and a PNG. Confirm the filename, dimensions, transparency
   status, and file size appear.
3. Change background type, colors, padding, shape, and corner radius. Confirm
   the 512 px, browser-tab, home-screen, and extension-toolbar previews update.
4. Enable the maskable safe-area guide and confirm the dashed circle overlays
   the preview without appearing in downloaded output.
5. Search the icon library, select an icon, change its color, and generate a
   ZIP. Confirm the ZIP contains `THIRD_PARTY_NOTICES.txt`. With the keyboard,
   confirm one Tab enters the icon results, arrow keys navigate, Home and End
   jump to the boundaries, Enter and Space select, and the next Tab leaves the
   results.
6. Save both file-source and catalog configs. Reload them and confirm catalog
   configs render immediately while file configs ask for their source file.
7. Use only the keyboard to reach upload, search, icon buttons, all controls,
   preset checkboxes, and download buttons. Confirm focus is always visible.
8. Test at 320 px, 768 px, and desktop widths, plus 200% browser zoom. Confirm
   there is no horizontal overflow or clipped control text.
9. Try an oversized file, malformed SVG, corrupt PNG, mismatched saved source,
   and no selected preset. Confirm each failure is explained without losing the
   current controls.
10. Select the iOS preset with a rounded shape and transparent background.
    Confirm the generated home-screen preview is square and opaque, both iOS
    adjustments are explained, and `ios/AppIcon.appiconset/Contents.json`
    references every generated PNG.
11. Select the Android preset with zero padding, a rounded shape, and a
    transparent background. Confirm the safe-area, opaque-background, and
    ignored-shape diagnostics appear. Switch through all four launcher masks,
    confirm the foreground and background layers remain aligned, and enable the
    safe-area guide. Confirm the themed preview uses the generated monochrome
    layer. Download the ZIP and confirm the Android tree contains five density
    folders, two adaptive XML files, and the Play listing icon.

## CLI

```sh
corepack pnpm start -- generate --source fixtures/svg/simple.svg --out /tmp/iconkit-manual --zip
corepack pnpm start -- generate --config /tmp/iconkit-manual/iconkit.config.json --out /tmp/iconkit-copy --zip
cmp /tmp/iconkit-manual/iconkit.zip /tmp/iconkit-copy/iconkit.zip
```

The two ZIP files should be byte-identical. Repeat generation into the first
directory to confirm collision refusal, then repeat with `--overwrite`.

Create or save a catalog config in the web app and run:

```sh
corepack pnpm start -- generate --config camera.iconkit.json --out /tmp/iconkit-camera --zip
```

Confirm generation succeeds without a source argument.

## Release checks

```sh
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test
corepack pnpm test:e2e
corepack pnpm test:android-consumer:structure
corepack pnpm build
corepack pnpm test:pack
corepack pnpm benchmark
corepack pnpm format:check
```

The structure check works without an Android toolchain. With JDK 17, Gradle
9.5, Android SDK Platform 36, and Build Tools 36.0.0 installed, run the full
consumer check:

```sh
corepack pnpm test:android-consumer
```

It generates the preset into a temporary copy of the minimal Android fixture
and runs `:app:processDebugResources`. Set `ICONKIT_GRADLE` to an absolute
Gradle executable when `gradle` is not on `PATH`.

To compile the generated resources with a standalone AAPT2 binary while
running the structure check, set `ICONKIT_AAPT2` to its absolute path. This
provides Android resource syntax validation without a JDK or complete SDK.
