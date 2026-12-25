# MVP Usability Session

Use this template for each of the three required sessions with a developer who
has not worked on IconKit. Do not explain the interface or lead the participant
unless they become blocked; record any assistance as a finding.

After the session, copy the machine-readable
[`usability-sessions/session-record.example.json`](usability-sessions/session-record.example.json)
and record the release evidence. The stable release workflow validates exactly
three records with `corepack pnpm run verify:usability`.

## Session Context

- Date:
- Participant identifier:
- Relevant experience:
- Operating system:
- Browser:
- Starting point: existing SVG, existing PNG, or no logo
- Facilitator:

Do not record private artwork, personal information, or a real project name
without the participant's permission.

## Primary Task

Give the participant this prompt:

> Create an icon pack for a small app. Review how it will look in context,
> download the complete asset kit, and save whatever is needed to reproduce it
> later.

Start the timer when the participant first sees the loaded composer. Stop it
when both the asset ZIP and configuration have downloaded successfully.

## Timing And Outcome

- Start time:
- First successful preview:
- ZIP downloaded:
- Configuration downloaded:
- Total time to first export:
- Completed without assistance: yes / no
- Under five minutes: yes / no
- Blocking failure encountered: yes / no

## Observations

- First action taken:
- Hesitations or misunderstood labels:
- Controls or previews the participant did not notice:
- Errors encountered and recovery behavior:
- Questions asked aloud:
- Assistance provided:
- Confidence that the generated files are usable:

## Follow-Up Questions

1. What did you expect to happen before you started?
2. Was anything unclear about the generated platform presets?
3. Did the previews help you decide whether the icon was usable?
4. Would you know how to reproduce this output later?
5. What is the first thing you would change?

## Findings

| Severity | Finding | Evidence | Proposed response | Release blocker |
| -------- | ------- | -------- | ----------------- | --------------- |
|          |         |          |                   | yes / no        |

Severity guidance:

- **Critical:** prevents export, produces unsafe or incorrect output, or causes
  data loss.
- **High:** participant cannot complete the primary workflow without help.
- **Medium:** significant delay, confusion, or loss of confidence.
- **Low:** polish issue that does not materially affect completion.

## Session Decision

- Result: pass / pass with findings / fail
- Required follow-up before the next session:
- Finding owner:
- Retest needed: yes / no
