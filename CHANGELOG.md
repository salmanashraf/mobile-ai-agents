# Changelog

All notable changes to **Mobile Dev Skill Agents** are documented here.

Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).  
Versions follow [Semantic Versioning](https://semver.org/).

---

## [Unreleased]

### Added

- `mobile-flight-recorder` workflow for end-of-session handoffs, including `MOBILE_AGENCY_CONTEXT.md` schema, MRECALL/Mobile Memory integration, tool-agnostic resume prompt, docs, and wiki guidance.
- `device-proof-report` workflow announcement and wiki guidance so users know how to turn Mobile MCP screenshots, actions, assertions, logs, and accessibility notes into `DEVICE_QA_REPORT.md`.
- Performance Loop guide for startup, ANR, memory leaks, frame drops, battery, network, app size, slow screens, and regression monitoring, including a deterministic `PERFORMANCE_AUDIT_REPORT.md` format.

### Changed

- Prerelease package versions now publish to the npm `prerelease` dist-tag instead of `latest`.

## [1.0.71] — 2026-12-29

### Added

- Security Audit Loop workflow and report template, with OWASP 2024 mappings, scoped evidence gates and release-hardening guidance; corrected blanket pinning and quick-scan recommendations.

## [1.0.70] — 2026-12-28

### Added

- Local `verify --client codex` runner with test/build discovery, execution evidence, per-run reports, optional device QA handoff and saved-sign-in Codex guidance.

## [1.0.69] — 2026-12-24

### Added

- Local `review --client codex --base REF` command using saved Codex sign-in, bounded Kotlin patches, structured findings and source-line validation without a separate API key.

## [1.0.68] — 2026-12-22

### Added

- Reusable Android PR review GitHub Action with bounded model requests, validated added-line evidence, an updatable PR report, fork handling, and a pinned consumer workflow.

## [1.0.67] — 2026-12-21

### Added

- Alive Android verification guide with simple setup and testing commands, an inline GitHub video, sanitized results, and explicit test coverage limits.

## [1.0.66] — 2026-12-16

### Fixed

- Setup and Android doctor keep timed-out checks unverified and suggest retrying instead of diagnosing broken tools, missing devices, or sign-out. Interrupted sign-in checks retain unknown account status and never print raw provider output.

## [1.0.65] — 2026-12-14

### Added

- Website footer links to Salman Ashraf’s personal website and Softrivo.

## [1.0.64] — 2026-12-14

### Fixed

- Preserve the first-feature request’s line breaks in the website and clipboard after HTML formatting.

## [1.0.63] — 2026-12-14

### Changed

- Rebuilt the documentation homepage around the existing Alive feature-build walkthrough, replacing the outdated QA-first demo and stale catalog counts.
- Added four-tool setup guidance, copyable feature requests, a compact engineering flow, accessible navigation, and formatted documentation links. The README badges and feature video are unchanged.

## [1.0.62] — 2026-12-13

### Added

- `setup` wizard for Claude Code, Codex, Cursor, and Antigravity with explicit/unattended selection, project-scoped skills/rules, optional MCP definitions, saved next steps, and read-only JSON checks (#136).
- Local sign-in status and platform prerequisite checks that keep model access, MCP authentication, device visibility, and runtime verification separate.

### Changed

- Recommended README onboarding now uses the guided setup command; the classic installer remains compatible.
- Shared managed installation planning preserves user instructions, edited guides, custom server settings, and user-owned Codex project TOML.

## [1.0.61] — 2026-12-12

### Changed

- Memory subcommand `--help` and `-h` now return help without creating or modifying a memory store.
- Antigravity install output and first-feature guides distinguish toolkit installation from coding-tool installation and Google sign-in (#134).
- Added a scoped Alive Android feature validation report with device screenshots, API failure/recovery evidence, and explicit pending Antigravity and human-trial checks.

## [1.0.60] — 2026-12-11

### Added

- Native Google Antigravity skill installation with local supporting guides, ownership checks, and safe reinstalls (#132).
- Optional `install --mobile-mcp` setup for supported clients, including Antigravity workspace configuration and QA request preparation.
- Four-tool packaged-install checks, a first-feature guide, and a five-developer usability trial kit with actual trials pending.

## [1.0.40] — 2026-10-21

### Added

- Offline `network contract` export from capture JSON or HAR into versioned JSON/Markdown mobile handoff artifacts, with explicit observed/documented/inferred provenance and coverage gaps (#84).
- Optional local OpenAPI 3.0/3.1 JSON cross-checks, contract JSON Schema, and request/touchpoint traceability validation.
- Fixture, CLI, redaction, schema and real-browser capture-to-contract verification; exports never imply mobile implementation or verified app parity.

## [1.0.39] — 2026-10-18

### Added

- Optional Playwright-backed `network capture` command for website API discovery, with request/response shapes grouped by interaction, sanitized JSON/Markdown reports, bounded flows, origin/method restrictions, an owned demo, and real-browser regression coverage (#80).
- Cross-platform `web-network-to-mobile` skill for browser API evidence, mobile implementation handoff, and separate network/UI parity verification.

### Fixed

- Include `web-network-to-mobile` in every relevant CLI platform bundle and the shell installer, with isolated install checks.

## [1.0.37] — 2026-10-05

### Added

- Mobile Harness enterprise execution contract with policy initialization/validation commands, risk-based gates, run identity, scoped change budgets, ownership, rollback requirements, expiring exceptions, SHA-256 evidence manifests, machine-readable result schemas, CI guidance, and regression tests.

### Changed

- Mobile Harness now produces evidence-linked human and machine-readable results and includes a complete rough-idea-to-device-verified example.

## [1.0.36] — 2026-10-01

### Added

- `doctor --platform android` with readable and JSON checks for the Android SDK, `adb`, connected devices, emulator AVDs, Mobile MCP settings, and project configuration.
- Idempotent `mcp setup --client <claude|cursor|windsurf|codex>` commands that preserve existing client settings.
- Android device QA project configuration commands, schema, template, tests, and setup guide for the `/mobile-mcp-qa` skill.

### Changed

- CLI command routing now uses testable command modules while preserving existing commands.

## [1.0.35] — 2026-09-23

### Changed

- Mobile Harness now includes a `BEGINNER_GUIDED` mode with stack recommendations, beginner-readable planning artifacts, a deterministic eight-stage development loop, plain-language checkpoints, and explicit human stop gates.

## [1.0.34] — 2026-09-18

### Changed

- Expanded `/accessibility-audit` with semantic role-based color-token migration, computed WCAG AA checks across every supported theme and state, invisible-text detection, role-collision reporting, and a dark-mode reskin regression example.

---

## [1.0.0] — 2026-05-29

### First public release

#### Agents (16)

**Android**
- `android-crash-analyzer` — 9-section crash report for Android logs, ANR traces, Firebase Crashlytics, and LeakCanary output
- `code-reviewer` — Kotlin/Compose code review across Clean Architecture, coroutines, DI, and testability
- `compose-screen-builder` — generates a complete Compose screen (ViewModel + StateFlow + Material 3 + Navigation) from a plain-English description
- `compose-ui-reviewer` — Compose-specific review: recomposition scope, `remember`/`derivedStateOf`, `LazyColumn` keys, side effects

**iOS**
- `crash-analyzer` — 9-section crash report for symbolicated iOS `.crash` files (EXC_BAD_ACCESS, force-unwrap, watchdog)
- `swift-reviewer` — Swift/SwiftUI review across ARC, `@MainActor`, async/await, force-unwrap, testability

**Flutter**
- `widget-generator` — generates production Dart widgets from plain-English descriptions
- `bloc-feature-builder` — generates a complete Clean Architecture feature layer: Cubit/BLoC, Repository, Dio, Equatable, test stubs

**React Native**
- `performance-optimizer` — ranks re-render bottlenecks, FlatList issues, and bridge overhead with corrected TypeScript

**Unity**
- `shader-generator` — generates complete `.shader` files (URP / HDRP / Built-in) from visual descriptions

**Unreal Engine**
- `blueprint-advisor` — Blueprint logic analysis with Tick audit, C++ migration candidates, and generated C++ code

**Cross-Platform**
- `accessibility-auditor` — WCAG 2.2 audit across Compose, SwiftUI, Flutter, and React Native
- `ci-cd-generator` — GitHub Actions / Bitrise / Fastlane configs with signing, caching, and secrets reference
- `release-notes-generator` — converts `git log` output into App Store copy, developer changelog, and QA regression notes
- `security-scanner` — OWASP Mobile Top 10 audit with exploitation scenarios and concrete fixes
- `store-listing-writer` — ASO-optimized App Store and Play Store listings with keyword density analysis

#### Skills (14)

- `skills/android/code-review.md` — coroutines, Clean Architecture, Compose
- `skills/ios/swift-review.md` — ARC, retain cycles, `[weak self]`, force-unwrap
- `skills/ios/swiftui-state.md` — `@State`/`@StateObject`/`@ObservedObject` selection
- `skills/ios/networking.md` — URLSession, async/await, HTTP status, certificate pinning
- `skills/ios/unit-testing.md` — Swift Testing vs XCTest, async tests, mocking
- `skills/ios/performance.md` — main thread, Core Data N+1, image decoding
- `skills/ios/data-persistence.md` — UserDefaults vs Keychain vs Core Data vs SwiftData
- `skills/flutter/widget-gen.md` — null-safety, const, theming, accessibility
- `skills/react-native/performance.md` — `useCallback`, `useMemo`, FlatList, animation thread
- `skills/react-native/bridge-audit.md` — bridge calls, synchronous native, JSI migration
- `skills/unity/shader-review.md` — mobile shader budget, half precision, pipeline correctness
- `skills/shared/crash-analysis.md` — crash triage across Android and iOS
- `skills/shared/accessibility-audit.md` — WCAG 2.2 mobile checklist
- `skills/shared/security-scan.md` — OWASP Mobile Top 10 checklist

#### Prompts (22)

Android (5), iOS (4), Flutter (4), React Native (4), Game Dev (5).  
See [`prompts/`](prompts/) for the full list.

#### Tool Integrations

- `.cursorrules` — Cursor AI auto-loads agent index and platform rules
- `CLAUDE.md` — Claude Code auto-loads on repo open
- `.github/copilot-instructions.md` — GitHub Copilot loads via `@workspace`
- `docs/chatgpt-integration.md` — Custom GPT system prompt + Assistants API guide
- `docs/cursor-integration.md` — Cursor Chat and Composer workflows
- `docs/vscode-copilot-integration.md` — Copilot Chat and Copilot Edits guide

#### Documentation

- `docs/wiki.md` — comprehensive reference (agent routing, tool guides, platform tips, FAQ)
- `docs/getting-started.md` — first-time user guide
- `docs/agent-guide.md` — agent anatomy and output format reference
- `docs/releases/release-v1.0.0.md` — full release notes with metrics

---

## Future

### Planned for v1.1.0

- `agents/android/apk-size-analyzer/` — APK/AAB size reduction analysis
- `agents/flutter/state-advisor/` — state management approach advisor
- `agents/cross-platform/feature-reviewer/` — multi-file Clean Architecture review
- `skills/unreal/blueprint-review.md` — Blueprint analysis skill module
- `docs/windsurf-integration.md` — Windsurf IDE integration guide

---

[1.0.0]: https://github.com/salmanashraf/mobile-dev-skills/releases/tag/v1.0.0
