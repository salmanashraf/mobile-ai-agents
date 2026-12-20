# Alive: verify a real feature on Android

This walkthrough resumes an existing Kotlin Multiplatform app and checks its History filters and result counts against a real local Firebase backend. It is a verification example, separate from the README's feature-building demonstration.

[Watch the 37-second Android recording](https://github.com/salmanashraf/mobile-ai-agents/releases/download/v1.0.66/alive-android-verification.mp4) · [Download captions](https://github.com/salmanashraf/mobile-ai-agents/releases/download/v1.0.66/alive-verification.srt)

The footage shows the running app. Captions are supplied as a separate SRT file. Idle periods are cut; no phone UI, CLI transcript, or test result is generated. Firebase Emulator Suite, synthetic accounts and stubbed messaging are used. This does not establish production cloud, real notification delivery or iOS correctness.

## Start in your app folder

Install the project instructions and select your coding tool:

```bash
npx mobile-ai-agents setup
```

For an existing feature, run `/mobile-harness` in Claude Code and describe the scoped outcome:

```text
Continue this app from its saved project documents.
Review the History filters and result counts, preserve the existing stack,
and verify the behavior on my selected Android emulator.
Report failed and unverified checks separately from passes.
```

To prepare device QA:

```bash
npx mobile-ai-agents mobile-test --client claude
```

This command prepares MCP configuration and writes a test request. It does not itself run the app tests. Restart your coding tool when configuration changes, then paste:

```text
Read .mobile-ai-agents/MOBILE_TEST.md and test this app.

Use /mobile-mcp-qa for the History flow.
Use only the selected local emulator and an isolated QA package.
Test All, Check-ins and Alerts; confirm shown and total counts.
Inject a local API failure, verify the error, retry, and restart the app.
Capture screenshots and a plain-language report.
Never contact real recipients or use production accounts.
```

Use your own package, project build commands and selected device. Alive's private source and test account are not required to use the toolkit. [Device setup](../android-device-setup.md) · [Mobile MCP](../mobile-mcp.md).

## What was verified

Recorded on a Pixel 9 Pro hardware profile, Android 16/API 36, in the separate `com.sa.alive.onboarding` QA app. The existing API 37 target became unresponsive to UI commands; this recording uses the explicitly identified API 36 fallback.

| Check | Observed result |
|---|---|
| Focused mobile host tests | 22 passed, zero failures |
| Backend unit tests | 94 passed across seven files |
| Backend TypeScript build | Passed |
| Check-in receives HTTP 503 | “Check-in not confirmed”; zero server check-ins |
| Retry receives HTTP 200 | Confirmation shown; exactly one server check-in |
| History: All | Shown 1 / Total 1 |
| History: Alerts | Shown 0 / Total 1; empty state shown |
| History: Check-ins | Shown 1 / Total 1 |
| Switch local filters | History API requests stayed at one before and after |
| History receives HTTP 503 | Error and retry shown; result counts hidden |
| History retry | HTTP 200; Shown 1 / Total 1 restored |
| Fresh app process | Signed-in session and saved check-in retained |

Host tests establish logic behavior; they are not device tests. The device rows above are supported separately by native screenshots, accessibility snapshots and sanitized API events. API capture omits tokens, headers, request bodies and recipient details.

This is a resumed verification run on an existing feature. It is not a recording of Claude implementing the feature. The native Terminal recording was unavailable; the actual `mobile-test` command output was saved as a terminal transcript instead.

## Evidence and limits

The local evidence bundle includes the original device recording, screenshots, API events, before/failure/recovery server counts, test logs, assertions and SHA-256 hashes. Only sanitized documentation and app-screen media are published; private app source and APKs stay local.

Still unverified here: authenticated Antigravity execution, five independent human onboarding trials, iOS, production APIs, external notification delivery, full TalkBack coverage and dark-theme behavior. These remain follow-up work under [#134](https://github.com/salmanashraf/mobile-ai-agents/issues/134).
