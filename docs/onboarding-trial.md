# Five-developer first-feature trial

Goal: find where a developer gets stuck between installation and a visible, verified app change. Real participants and results are pending. Do not count automated installer checks as developer trials.

## Trial task

Use the [first-feature guide](first-feature.md) in an existing app with a small visible change. Participants should try without live coaching first, then record where help was needed. Choose test accounts and remove secrets from shared evidence.

Record the package version, OS, coding-tool version, app platform, installation time, time to an approved plan, time to the first visible result, errors, assistance needed, and whether tests, build, and device checks actually ran. Timing is measured during the trial, not estimated from recordings.

| Trial | Intended coverage | Status | Evidence and blockers |
|---|---|---|---|
| 1 | Claude Code + Android | Pending participant | Pending |
| 2 | Codex + Flutter | Pending participant | Pending |
| 3 | Cursor + React Native | Pending participant | Pending |
| 4 | Antigravity + existing mobile app | Pending participant | Pending |
| 5 | Developer new to the toolkit + iOS or KMP | Pending participant | Pending |

Coverage is a recruitment target, not a claim of support validated by humans. Adapt it to actual volunteers and record changes.

## Report template

```text
Package/tool/OS versions:
App platform and requested feature:
Install command:
Instruction discovery succeeded? Evidence:
MCP device listing succeeded? Evidence or not requested:
Time to plan / first visible result:
Tests / build / device checks and results:
Steps requiring help:
Most confusing instruction:
Sanitized error or evidence links:
Would you use it for another feature? Why?
```

Turn repeated blockers into focused issues with reproduction steps. Fix onboarding failures before expanding the toolkit. Publish only participant-approved, sanitized evidence; do not include private app source. Success means participants can follow the guide and understand both the result and its verification limits. This is a usability trial, not evidence of guaranteed growth or star counts.
