# IconKit Performance Baseline

IconKit measures warm generation time with the pinned Node.js runtime and the
repository benchmark script:

```sh
corepack pnpm benchmark
```

The benchmark initializes the PNG and SVG WebAssembly modules once, performs
one unmeasured warm-up generation per scenario, and reports the median of five
measured runs. All scenarios include deterministic ZIP creation. The
maximum-raster scenario first creates a reproducible 4096×4096 PNG outside the
timed section, then measures its decode and complete five-preset generation.
That input is the accepted dimension and 16,777,216-pixel ceiling and expands
to a 64 MiB RGBA surface during decoding.

The browser editor also performs one bundle generation per change. Its hero,
tab, home-screen, and extension previews reuse PNG files from that bundle,
rather than decoding and composing the source again for separate preview-only
renders. When a preset does not contain the preferred preview size, the editor
uses its smallest square PNG at or above that size, or the largest available
square PNG as a fallback.

## Accepted Baseline

The baseline was refreshed on December 26, 2026 using Node.js `24.11.1` and
pnpm `11.22.0` on the development Apple Silicon Mac:

| Scenario                      | Source        |                                      Presets |   Median | Observed range |
| ----------------------------- | ------------- | -------------------------------------------: | -------: | -------------: |
| Original web alpha scope      | 117-byte SVG  |               favicon, PWA, Chrome extension |  18.7 ms |   17.6–22.1 ms |
| Complete MVP scope            | 117-byte SVG  | favicon, PWA, iOS, Android, Chrome extension | 200.7 ms | 199.1–242.2 ms |
| Maximum accepted raster scope | 4096×4096 PNG | favicon, PWA, iOS, Android, Chrome extension |   8.16 s |    7.86–8.40 s |

The earlier 17.8 ms journal entry measured only the original three web
presets. The benchmark kept its old `all-presets` scenario name after iOS and
Android were added, making the later approximately 200 ms result look like a
regression. The renderer did not become ten times slower for the same work:
the complete scenario adds the iOS asset catalog and Android adaptive, themed,
legacy, round, density, and Play Store outputs.

## Release Threshold

For the same pinned runtime and development machine, the complete five-preset
scenario should remain at or below a 300 ms median. A median above 300 ms must
be investigated before release. A median above 500 ms is release-blocking
unless an intentional output-quality or platform-contract change is reviewed
and this baseline is updated.

The maximum-raster five-preset scenario should remain at or below a 12-second
median. A median above 12 seconds must be investigated before release; a
median above 20 seconds is release-blocking under the same review exception.
This ceiling profile intentionally exercises the most expensive accepted
input and is tracked separately from the common SVG workflow.

## Browser Bundle Budget

The curated icon catalog is a lazy JavaScript chunk and is not referenced by
the initial HTML. The December 26 production build emits a 163.91 kB initial
entry and an 89.70 kB catalog chunk before compression. The initial entry must
remain at or below 190 KiB. `corepack pnpm run verify:web-bundle` checks the
budget and proves that a known catalog record exists only in one deferred
chunk. File-logo generation uses the lightweight browser entry; catalog-icon
generation loads the same deferred catalog on demand.

These are regression thresholds, not cross-machine performance promises.
Results from CI or different hardware should be compared with a baseline taken
on that same environment. User-perceived export timing remains part of the
three required usability sessions.
