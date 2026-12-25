# Platform Contract Review — December 24, 2026

This review compares IconKit preset version 1 with current primary platform
documentation. It is release evidence for the stable MVP; it does not expand
the MVP into framework integration or layered icon authoring.

## Result

All five preset contracts remain valid for the stable MVP. No blocking output
change is required. Apple now emphasizes single-size 1024px and layered Icon
Composer workflows, but explicitly continues to support nonlayered bitmap
asset catalogs and the all-sizes option emitted by IconKit.

Two non-blocking improvements remain candidates for later preset versions:
Apple appearance variants and a warning when a maskable PWA uses transparency.

## Website Favicon

**Status:** Pass.

The current HTML Standard supports `rel="icon"`, PNG and ICO resources, and
raw-pixel `sizes` declarations. Its examples include 16px PNG plus 32px and
48px ICO resources. The standard also retains the conventional root
`/favicon.ico` fallback. IconKit's 16, 32, and 48px PNGs and multi-image ICO
remain compatible.

Apple's Safari web-application documentation continues to recognize
`apple-touch-icon.png` and a 180×180 iPhone Retina web-clip icon. IconKit's
180px output remains a useful web convenience asset and is correctly distinct
from the native iOS app preset.

Sources:

- [WHATWG HTML `icon` link type](https://html.spec.whatwg.org/dev/links.html#link-type-icon)
- [Apple Safari web-clip configuration](https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/ConfiguringWebApplications/ConfiguringWebApplications.html)

## Progressive Web App

**Status:** Pass with a non-blocking transparency note.

Current Chromium guidance still calls for 192×192 and 512×512 icons. The Web
Application Manifest specification still defines the maskable safe zone as a
centered circle with a radius of 40% of the icon size. IconKit emits both sizes
and recomposes dedicated maskable files to keep important artwork inside that
circle.

The specification permits transparency but notes that the user agent may
composite transparent pixels onto a solid color of its choice. IconKit's
transparent-background maskable output is valid, but a future preset version
should consider a diagnostic that encourages an explicit background.

Sources:

- [Chromium web app manifest guidance](https://web.dev/articles/add-manifest)
- [W3C Web Application Manifest safe zone](https://www.w3.org/TR/appmanifest/#icon-masks)

## Chrome Extension

**Status:** Pass.

Chrome's current Manifest documentation recommends PNG and shows 16, 32, 48,
and 128px icons. It identifies 48px for the extensions management page and
128px for installation and the Chrome Web Store. IconKit emits that exact set
and supplies a manifest-ready path mapping without inventing app-specific
manifest fields.

Source:

- [Chrome extension manifest icons](https://developer.chrome.com/docs/extensions/reference/manifest/icons)

## iOS And iPadOS

**Status:** Pass with modernization opportunities.

Apple currently allows two icon formats: nonlayered bitmap imagery and layered
Icon Composer files. Xcode's asset catalog supports both a single 1024×1024
image that generates smaller variations and an all-sizes option for customized
variants. IconKit emits the supported all-sizes `AppIcon.appiconset`, including
the 1024px App Store image, on a square opaque canvas without a precomposed
system mask.

Apple's current design direction adds default, dark, clear, and tinted
appearances and encourages Icon Composer for layered Liquid Glass effects.
Those are not required for a valid nonlayered default bitmap icon and are
outside the single-mark MVP. They should be considered in the advanced
composition roadmap rather than silently added to preset version 1.

Sources:

- [Apple: Configuring an app icon using an asset catalog](https://developer.apple.com/documentation/xcode/configuring-your-app-icon)
- [Apple Human Interface Guidelines: App icons](https://developer.apple.com/design/human-interface-guidelines/app-icons)
- [Apple: Preparing an app for distribution](https://developer.apple.com/documentation/xcode/preparing-your-app-for-distribution)

## Android And Google Play

**Status:** Pass.

Android's current adaptive-icon guidance still requires 108×108dp foreground
and background layers, keeps core artwork within the centered 66×66dp safe
zone, reserves the outer 18dp on every side for masking and effects, and
supports a monochrome layer for themed icons. It continues to place adaptive
XML in `mipmap-anydpi-v26` and recommends density-specific legacy launcher
resources for older devices. IconKit follows those dimensions and emits
standard, round, foreground, background, monochrome, and adaptive XML assets.

Google Play still requires a full-square 512×512, 32-bit sRGB PNG no larger
than 1024KB, without a precomposed mask or outer shadow. IconKit enforces those
properties and validates the generated resource tree in an Android consumer.

Sources:

- [Android adaptive icons](https://developer.android.com/develop/ui/compose/system/icon_design_adaptive)
- [Android Studio app icon generation](https://developer.android.com/studio/write/create-app-icons)
- [Google Play icon design specifications](https://developer.android.com/distribute/google-play/resources/icon-design-specifications)

## Versioning Decision

Preset version 1 remains unchanged because this review found no incompatible
platform requirement. A future output change that adds or removes files,
changes composition, or adopts a different Apple icon format must increment
the affected preset version and add reproduction tests or a documented config
migration where necessary.
