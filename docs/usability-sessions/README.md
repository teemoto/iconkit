# Usability session records

Store the three anonymized MVP session records in this directory as JSON. Copy
`session-record.example.json` for each participant, use a non-identifying
`sessionId`, and keep private artwork or personal details out of the repository.

The facilitator should also use the full
[`usability-session-template.md`](../usability-session-template.md) during each
session. The JSON record captures only the release decision evidence.

Run the acceptance gate after all three records are present:

```sh
corepack pnpm run verify:usability
```

Acceptance requires exactly three unique outside-project participants. Each
must download both the ZIP and configuration without assistance in 300 seconds
or less, with no blocking failure. Critical, high, and release-blocking findings
must be fixed and retested. Medium findings require an explicit `fixed` or
`accepted` decision.
