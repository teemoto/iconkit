# Issue Triage

This guide keeps IconKit issue handling predictable for contributors and
maintainers. It applies to public bug reports and feature requests. Report
security vulnerabilities privately through [`SECURITY.md`](../SECURITY.md),
not through the issue tracker.

## First Response

For each new issue:

1. Confirm it contains enough information to understand the problem. Ask for
   the smallest reproducible command, configuration, input characteristics, or
   UI path when needed. Do not ask users to publish private artwork.
2. Reproduce bugs against the latest published prerelease or `main`, whichever
   the reporter used.
3. Apply one type label and any relevant handling labels from the taxonomy
   below.
4. Record whether the issue affects the current release, a deferred roadmap
   item, or unsupported behavior.
5. For confirmed bugs, state the severity and the next action in a maintainer
   comment.

Do not promise a release date before the change is scoped and assigned.

## Severity

| Severity | Meaning                                                                                                          | Release response                                                          |
| -------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Critical | Unsafe input handling, data loss, corrupted output, path escape, or a primary workflow that no user can complete | Block release; prioritize immediately and add a regression test           |
| High     | A supported input, preset, browser, CLI path, or clean consumer cannot complete its documented workflow          | Block release unless a safe, documented workaround is explicitly accepted |
| Medium   | Material confusion, incorrect non-critical behavior, or a significant workaround with limited scope              | Schedule and make an explicit ship-or-fix decision                        |
| Low      | Cosmetic defect, small documentation gap, or minor friction that does not affect correct output                  | Triage into normal maintenance                                            |

Security reports are assessed privately and do not receive public severity
labels until disclosure is safe.

## Label Taxonomy

Use the repository's existing labels consistently:

| Label              | Apply when                                                                                                                            |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| `bug`              | Documented or intended behavior is reproducibly incorrect                                                                             |
| `enhancement`      | The issue proposes new or expanded behavior                                                                                           |
| `documentation`    | The change is primarily explanatory content or examples                                                                               |
| `accessibility`    | The issue affects keyboard, assistive technology, contrast, motion, or another accessibility need                                     |
| `question`         | More information or usage guidance is required before classification                                                                  |
| `good first issue` | Scope and acceptance criteria are clear, risk is low, and no architectural decision is needed                                         |
| `help wanted`      | The issue is accepted and maintainer guidance is available, but outside help is requested                                             |
| `duplicate`        | An existing issue already represents the same work; link it before closing                                                            |
| `invalid`          | The report cannot be acted on because it is unsupported, irreproducible after reasonable investigation, or lacks required information |
| `wontfix`          | The request is understood but intentionally not planned; explain the product or maintenance reason                                    |

Use `bug` or `enhancement` as the primary type. Add `documentation` or
`accessibility` when those concerns are material; they need not replace the
primary type.

## Scope Decisions

Accept work when it supports deterministic, local-first generation; current
configuration, presets, CLI, or browser behavior; security; accessibility; or
adoption documentation.

For deferred features such as layered composition, batch workflows,
third-party integrations, or AI assistance, acknowledge the problem and link
the roadmap boundary. Keep the issue open only when it has approved scope and
actionable acceptance criteria. Otherwise close it with a clear explanation;
`wontfix` means "not planned under the current product direction," not that the
reported need is unimportant.

## Closing Rules

- Close fixed issues only after the change and its relevant verification land
  on the default branch. Link the commit or pull request.
- Close duplicates only after linking the canonical issue.
- Close inactive information requests when the missing evidence prevents
  action and a reasonable follow-up window has passed; invite a new report
  with the requested reproduction.
- Reopen an issue when new evidence shows the acceptance condition was not met
  or the same supported failure remains reproducible.

## Contributor Handoff

Before marking an issue `good first issue` or `help wanted`, include:

- the user-visible problem and intended result;
- affected package or application;
- files or public APIs likely involved, when known;
- tests or manual checks required for acceptance; and
- compatibility, security, or deterministic-output constraints.

Assignment reserves an issue only while work is active. Contributors should
post an update if the approach changes or they can no longer continue.
