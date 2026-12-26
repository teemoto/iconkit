# IconKit MVP Acceptance

This document is the source of truth for closing the functional alpha and
approving a stable MVP release. It maps the MVP requirements to evidence and
keeps release blockers separate from later roadmap work.

## Status Definitions

- **Passed:** implementation and acceptance evidence are complete.
- **Conditional:** implementation is complete, but release evidence or
  documentation is incomplete.
- **Open:** the requirement has not met its acceptance condition.
- **Deferred:** explicitly outside the MVP.

## Functional Requirements

| Requirement                                              | Status | Evidence                                                       |
| -------------------------------------------------------- | ------ | -------------------------------------------------------------- |
| SVG and PNG input with actionable validation             | Passed | Core ingestion tests and manual invalid-input browser pass     |
| Existing-logo composition controls                       | Passed | Web composer and cross-browser manual pass                     |
| Offline icon composer with color and canvas controls     | Passed | Curated Lucide catalog, catalog tests, and keyboard validation |
| Favicon, PWA, iOS, Android, and Chrome extension presets | Passed | Preset integration tests and generated-file manifests          |
| Browser-tab, home-screen, and extension previews         | Passed | Actual generated raster previews in the web composer           |
| ZIP, config JSON, and CLI directory export               | Passed | Core bundle tests, CLI tests, and package smoke test           |
| Config reproduces identical output through the CLI       | Passed | Automated tests and byte-identical end-to-end ZIP check        |
| Local-first processing and no default upload             | Passed | Browser-only implementation and documented privacy behavior    |

## Quality And Adoption Requirements

| Requirement                               | Status      | Remaining acceptance                                                              |
| ----------------------------------------- | ----------- | --------------------------------------------------------------------------------- |
| New user exports in under five minutes    | Open        | Run three outside-developer sessions and record timings                           |
| Supported-browser and responsive behavior | Passed      | Cross-browser manual pass plus automated Chromium critical-flow smoke tests       |
| Accessibility and keyboard operation      | Passed      | Labels, live status, keyboard catalog flow, focus states, and zero Axe violations |
| Deterministic generation                  | Passed      | Repeated output hashes and byte-identical ZIP reproduction                        |
| Versioned configuration compatibility     | Passed      | Schema/preset synchronization and migration-boundary tests protect saved configs  |
| Safe untrusted input handling             | Passed      | SVG allowlist, PNG limits, path checks, dependency audit                          |
| Performance baseline                      | Passed      | Separate three-preset and complete-MVP baselines have an approved threshold       |
| Open-source adoption documentation        | Passed      | npm install, CLI, UI, self-hosting, privacy, and troubleshooting are documented   |
| Current platform output contracts         | Passed      | December 24 review confirms all five version-1 contracts remain valid             |
| Reproducible public release               | Conditional | Alpha release passed; stable tag and clean-consumer verification remain           |

## Required Stable-Release Evidence

- [ ] Three usability-session records with participant context, completion
      result, time to first export, and observed friction.
      Use [`usability-session-template.md`](usability-session-template.md) for
      a consistent, minimally led protocol. The stable release workflow checks
      the three machine-readable records with `verify:usability`.
- [x] Four automated browser smoke flows pass locally and in GitHub Actions
      [CI run 55](https://github.com/teemoto/iconkit/actions/runs/52023453347)
      at commit `43fad7c`.
- [x] Performance baseline and allowed regression threshold are documented.
- [x] Current platform-contract review is dated and cites primary sources.
- [x] npm installation, CLI quickstart, web UI, self-hosting, privacy, and
      troubleshooting documentation are complete. CI verifies that the public
      guides remain present, non-empty, discoverable from the README, and free
      of broken local links.
- [x] Config schema, preset versions, and the migration boundary are
      synchronized and covered by automated compatibility tests.
- [ ] Full local and CI quality gates pass from the stable release candidate.
      Current `main` passes; repeat the gates after selecting the candidate.
- [ ] Core and CLI package contents and matching dependency versions pass for
      the stable candidate. Current alpha package smoke tests pass.
- [ ] Stable packages install from the public registry in clean consumers.
- [x] The release workflow binds reviewed tarballs to the selected commit,
      version, npm dist-tag, byte sizes, and SHA-256 hashes before publication.
- [x] Generated web and Android consumer artifacts pass their integration
      checks in GitHub Actions
      [CI run 55](https://github.com/teemoto/iconkit/actions/runs/52023453347).
- [ ] Release notes, provenance, Git tag, npm dist-tags, and GitHub release agree.
      Run `corepack pnpm run verify:release -- <version>` after publication to
      verify the public registry, tag, provenance, and GitHub release evidence.

## Release Blockers

A finding blocks the stable release when it causes data loss, unsafe input
handling, incorrect platform assets, non-reproducible output, inability to
complete the primary workflow, or failure of the supported quality gate.

Usability and documentation findings block release when a new consumer cannot
discover installation, generate an asset pack, reproduce it from configuration,
or understand how local source data is handled.

## Deferred Roadmap

The following remain outside MVP acceptance: multi-layer composition, advanced
small-size optimization, framework helpers, batch generation, generated drift
checking, collaboration, text/wordmarks, third-party design integrations, and
AI-assisted creation.
