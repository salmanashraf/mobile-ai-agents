# First-feature validation — December 12, 2026

This is a maintainer-run validation of one Android feature in Alive, an existing Kotlin Multiplatform / Compose app. It is **not** a five-developer usability trial or a completed Antigravity agent run.

## What ran

Installed npm package **mobile-ai-agents 1.0.60** in an isolated app checkout. Used Mobile Harness planning, a scoped implementation, host tests, Android build, code review, Mobile MCP device checks, and saved context. The implementation and verification were performed in the existing Codex desktop session. The coding-tool model identity was not exposed by the test; no separate fresh Codex CLI launch is claimed.

The feature adds a small **Shown / Total** count beneath History's existing filters. It preserves the app's architecture and uses localized string resources. The new copy was checked in English only. Private app source and credentials are not included in this repository.

| Check | Observed result |
|---|---|
| Released-package installation | Antigravity native entrypoints, bundled guides, and workspace MCP config created; Codex instructions installed |
| Host tests | 209 passed, 0 failures, 0 errors, 0 skipped, including extended History filter assertions |
| Android build | Debug APK built successfully; SHA-256 `4301895f2ef1299c8a21f6c72067bb73e005683f5a90b8fde23c195b55e6b268` |
| Device | Local Pixel 9 Pro emulator, Android 17, 1280 × 2856 portrait |
| QA app identity | `com.sa.alive.onboarding`; original installed app preserved |
| Backend | Local Firebase Auth, Firestore, and Functions for `demo-alive`; synthetic account and stubbed message providers |
| Device tools | Mobile MCP tools connected in the existing Codex session, independently of the generated Antigravity config |

Installation command, from the app folder:

```bash
npx mobile-ai-agents@1.0.60 install --tool antigravity --mobile-mcp
```

Codex instructions were installed separately with `install --tool codex`. No account access was granted by either installer.

## Device results

| Scenario | Result | Evidence |
|---|---|---|
| Successful empty History | PASS: `Shown: 0 · Total: 0` and the normal empty state | Device hierarchy and local screenshot |
| Perform a check-in | PASS: native check-in succeeded through the local API; History showed `1 / 1` | API success trace and device hierarchy |
| Alerts with no matches | PASS: `0 / 1`, stable total, helpful empty state | Device hierarchy and local screenshot |
| Check-ins filter | PASS: `1 / 1` | Device hierarchy |
| Filter switching | PASS: observed History request count stayed **2 before / 2 after** the Alerts → Check-ins → All sequence | Local sanitized API trace |
| Mixed History | PASS: All `2 / 2`, Alerts `1 / 2` | Screenshots below and device hierarchy |
| Open alert and go back | PASS: returned to Alerts with `1 / 2` | Device hierarchy |
| Landscape count visibility | PASS: `2 / 2` visible at 2856 × 1280 | Local screenshot and device hierarchy |
| Injected History HTTP 503 | PASS: error and retry action visible; count absent | Proxy trace and screenshot below |
| Remove fault and retry | PASS: HTTP 200 and `2 / 2` restored | Local API trace, screenshot, and device hierarchy |

The mixed History setup used a deliberately seeded, resolved incident in the local emulator. This proves list/count behavior; it does not prove production incident creation or notifications. The HTTP 503 was injected by a task-owned local proxy, not a production outage.

| All loaded history | Alerts filter | Controlled API failure |
|---|---|---|
| ![All filter showing two of two entries](assets/onboarding-2026-12-12/history-mixed.png) | ![Alerts showing one of two entries](assets/onboarding-2026-12-12/history-alerts.png) | ![History failure with retry and no misleading count](assets/onboarding-2026-12-12/history-error.png) |

## Onboarding blockers and fixes

**Toolkit installation and coding-tool sign-in were easy to confuse.** Antigravity CLI was absent initially. Installed the official CLI in an isolated task folder, verified version **1.5.29**, and checked `agy login --status`, which exited 1. The installer and setup guides now explain installation versus Google sign-in and show `agy login` and `agy login --status`. No API key is required for this sign-in path.

An unauthenticated print-mode plan attempt was stopped after the 40-second external test bound. Live skill expansion, agent behavior, and workspace MCP connection in Antigravity remain **UNVERIFIED** until the owner signs in. `agy mcp list` returned no global servers even though the workspace config existed; this is not evidence that the workspace config is invalid. Use an agent device-list call from the project to verify actual access.

**The existing app had a different signing key.** Android rejected the first install with `INSTALL_FAILED_UPDATE_INCOMPATIBLE`. A debug-only alternate QA package ID allowed testing without uninstalling or clearing the original app. When you encounter this, use the intended signing key or a separate owner-approved QA package identity; do not remove existing data just to make installation succeed.

**Memory capture help created files.** `memory capture --help` previously initialized an empty store and then returned an error. The PR scope check caught those unexpected local files. Subcommand help now exits successfully before touching the store; regression tests cover fresh projects and existing memory. The test-created files were moved out of the repository, rather than added to the PR scope.

## Limits and next action

- Antigravity authenticated agent execution and device-tool discovery remain pending owner sign-in. Its generated files alone are not a live-client pass.
- Five real developer trials remain pending in the [trial checklist](onboarding-trial.md).
- iOS, other app frameworks, production APIs, real notifications, full accessibility, dark mode, and non-English copy were not verified by this run.
- The loading-state count guard was source-reviewed but no transient loading screenshot was captured.
- Rotation recreated the filter selection as All. Count visibility passed; persistent selection across configuration changes is not claimed.
- This is a focused feature check, not a full app security audit, performance qualification, or production release approval.

Next: complete `agy login`, confirm `agy login --status` succeeds, open this app project in Antigravity, invoke `/mobile-harness`, and ask it to identify the loaded guide and list devices. Then run a separate scoped feature task and record that client's own evidence. See [first-feature guide](first-feature.md) and [Antigravity setup](antigravity.md).

Screenshots are sanitized test data. Raw local evidence, hashes, and private app changes remain in the owner's isolated workspace; the APK hash identifies the tested build, not a public downloadable binary.
