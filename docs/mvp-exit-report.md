# IconKit MVP Exit Report

Date: December 26, 2026

Reviewed through commit: `43fad7c3b82440399ae8744e015d0eb8787e9886`

Decision: **Conditional; do not publish a stable release yet.**

IconKit's functional MVP is complete. The core library, CLI, and browser
composer implement the approved five-preset scope, and the automated and
manual technical gates are green. Stable release approval remains blocked by
external usability evidence and by the final stable-version publication
exercise.

## Requirement Decision

| Area                        | Decision    | Evidence                                                                                                                               |
| --------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Functional scope            | Passed      | SVG/PNG and catalog inputs, composition, five presets, previews, ZIP/config export, and CLI reproduction are implemented and tested.   |
| Safety and privacy          | Passed      | Untrusted-input tests, dependency audit, local-first processing, and privacy documentation are complete.                               |
| Determinism and performance | Passed      | Repeated output checks pass; the complete-MVP median is about 200 ms against a 500 ms release blocker.                                 |
| Browser workflow            | Passed      | Four Chromium flows pass locally and in CI; prior manual validation covers supported browsers and responsive layouts.                  |
| Android consumer            | Passed      | CI installs the stable Android SDK and compiles generated resources through the minimal Gradle consumer.                               |
| Config compatibility        | Passed      | Version-1 schema/preset synchronization and migration tests protect saved configs across core, CLI, and web entry points.              |
| Adoption documentation      | Passed      | Install, CLI, UI, self-hosting, privacy, troubleshooting, preset, and release documentation are present.                               |
| First-time usability        | Open        | Three outside-developer sessions and under-five-minute results have not been recorded.                                                 |
| Stable publication          | Conditional | The alpha is reproducible, but a stable candidate has not been versioned, dry-run, published, or verified in clean registry consumers. |

## Technical Evidence

- [CI run 55](https://github.com/teemoto/iconkit/actions/runs/52023453347)
  passed quality checks, browser smoke tests, and Android consumer compilation
  at the reviewed commit.
- The quality job passed linting, type checking, 112 unit/integration tests,
  builds, package-content checks, and formatting.
- The browser job passed accessibility, sample/export/download, invalid-input
  and catalog recovery, config compatibility, and single-preset preview checks
  in a clean GitHub runner.
- The versioned config migration boundary is used by the core API, CLI, and web
  importer. Current version-1 configs remain byte-stable while older or future
  versions receive explicit compatibility diagnostics.
- The complete-MVP generation baseline remains about 200 ms against a 500 ms
  threshold; the maximum-size raster profile completes in about 8.2 seconds
  against its 12-second threshold.
- The Android job provisioned Platform 36 and Build Tools 36.0.0, generated the
  adaptive-icon resources, and passed `:app:processDebugResources`.
- The current alpha packages and GitHub prerelease were previously published
  through trusted OIDC publishing with provenance and verified in clean web and
  Android consumers. See [`releasing.md`](releasing.md).
- Current output contracts were rechecked against primary platform guidance on
  December 24. See
  [`platform-contract-review-2026-12-24.md`](platform-contract-review-2026-12-24.md).

## Release Blockers

### 1. First-time usability evidence

Run three sessions with developers who have not worked on IconKit. Each person
must download both the ZIP and configuration in under five minutes without
release-blocking assistance. Record the sessions with
[`usability-session-template.md`](usability-session-template.md).

Any critical or high finding must be fixed and retested. Medium findings need
an explicit ship-or-fix decision in this report.

### 2. Stable release candidate

After usability approval:

1. Select the stable version and update both public packages and the
   changelog.
2. Run the full local release gate and a non-publishing release workflow from
   the exact candidate commit. The workflow must pass browser and full Android
   consumer checks, not only structural validation.
3. Inspect both tarballs and confirm the CLI depends on the identical core
   version.
4. Tag the reviewed commit and publish through the protected npm environment.
5. Verify the public packages in clean CLI, core, web, and Android consumers.
   The release workflow automatically covers an exact-version core and CLI
   install plus full asset generation; web and Android consumers remain
   explicit post-publication checks.
6. Confirm npm provenance, dist-tags, the Git tag, release notes, and GitHub
   release all identify the same version and commit.

## Approval Rule

Change the decision to **Approved** only when all three usability records pass,
all release-blocking findings are closed, and every stable publication item in
[`mvp-acceptance.md`](mvp-acceptance.md) has evidence. This report does not
authorize a tag or npm publication while its decision remains conditional.
