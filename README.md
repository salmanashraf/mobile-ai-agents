# Mobile AI Agents — AI Agent Harness for Mobile App Development

**App engineering, made easier.**

An open-source **AI agent harness** for end-to-end mobile app development: planning, implementation, code review, security review, and automated mobile testing inside your AI coding tool.

Start with a product brief, Figma design, website, or existing app. **Mobile Harness** provides agent orchestration through reusable skills and workflows, with verification evidence and saved project context.

**Android · iOS · Flutter · React Native · Kotlin Multiplatform**

[![npm version](https://img.shields.io/npm/v/mobile-ai-agents.svg?color=CB3837&label=npm)](https://www.npmjs.com/package/mobile-ai-agents)
[![npm downloads](https://img.shields.io/npm/dm/mobile-ai-agents?color=CB3837)](https://www.npmjs.com/package/mobile-ai-agents)
[![MIT license](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![GitHub Stars](https://img.shields.io/github/stars/salmanashraf/mobile-ai-agents?style=social)](https://github.com/salmanashraf/mobile-ai-agents/stargazers)
[![Supported platforms](https://img.shields.io/badge/platforms-Android%20%7C%20iOS%20%7C%20Flutter%20%7C%20RN%20%7C%20KMP%20%7C%20Unity%20%7C%20Unreal-brightgreen)](docs/core-loops.md)

## Build a feature with Mobile Harness

**Describe the change. Review the plan. See it running in your app.**

The Alive example adds **All, Check-ins, and Alerts filters** to an existing Kotlin Multiplatform app. Start with `/mobile-harness`, describe the feature, approve the scoped plan, and follow implementation through the build and device result.

https://github.com/user-attachments/assets/9ce0c7a1-31ae-4285-897a-d0c6438e3baf

*Actual CLI session replay with idle periods omitted, followed by recorded app footage. The final overview uses a captured device screenshot.*

The feature was built and checked on a Pixel 9 Pro Android emulator with Firebase test services and synthetic accounts. Android build and app desktop tests passed; the device checks covered the filters and their empty state. iOS was not tested in this demonstration.

## Set up your coding tool

You need **Node.js 18+**, your AI coding tool, and an app project. Open a terminal in the app folder and run:

```bash
npx mobile-ai-agents setup
```

Choose your coding tool and optional **GitHub, Jira, Figma, or Mobile MCP** connections. Setup installs project instructions, preserves your existing instructions, and reports sign-in, local build prerequisites, and device visibility. Follow the printed next steps to start your first feature.

For an explicit tool choice:

| Coding tool | Setup command | Start in the tool's chat |
|---|---|---|
| Claude Code | `npx mobile-ai-agents setup --client claude` | `/mobile-harness` |
| Codex | `npx mobile-ai-agents setup --client codex` | “Use Mobile Harness for this project.” |
| Cursor | `npx mobile-ai-agents setup --client cursor` | “Use Mobile Harness for this project.” |
| Google Antigravity | `npx mobile-ai-agents setup --client antigravity` | `/mobile-harness` |

For example, in a Flutter project using Cursor:

```bash
cd ~/Code/my-flutter-app
npx mobile-ai-agents setup --client cursor --connect mobile-mcp,figma
```

Restart your coding tool, authenticate selected services, and verify their access from the app project. Setup prepares configuration; it does not install SDKs or build your app. [Setup guide](docs/setup.md) · [First-feature checklist](docs/first-feature.md).

The [classic installer](docs/installation.md) remains available, including GitHub Copilot and Windsurf.

## Make your first request

In Claude Code, run `/mobile-harness`, then describe the feature:

```text
Add All, Check-ins, and Alerts filters to this app's History screen.
Keep the existing framework, architecture, and design system.
Show a helpful empty state when a filter has no results.

Inspect the app and propose a scoped plan first. After approval, implement
it, add focused tests, build the app, and show it on my selected emulator.
Report what passed and what remains unverified. Save the context.
```

In Codex or Cursor, start the same request with **“Use Mobile Harness for this project.”** In Antigravity, start a new conversation and run `/mobile-harness`. [Antigravity setup](docs/antigravity.md).

Attach a product brief, Figma link, or GitHub/Jira issue when it provides the requirements. Ask the workflow to check which project services are available and help connect the ones you need.

For a new app, replace the feature request with your app idea and target platforms. Mobile Harness starts by clarifying requirements and choosing the stack.

## Use your mobile platform

The workflow adapts to the project you open. Setup detects the app platform and includes shared workflows. Use `--platform` to override the selection.

| App platform | Build and device setup | Example request after setup |
|---|---|---|
| Android | Android Studio, Android SDK, and an emulator or connected phone | “Implement this Kotlin feature, run the project tests, and verify it on my Android emulator.” |
| iOS | A Mac with Xcode and a simulator or connected iPhone | “Implement this SwiftUI screen, run the project tests, and verify it in the iOS simulator.” |
| Flutter | Flutter SDK and the tooling for each target OS | “Build this Flutter flow and verify it on my selected Android or iOS device.” |
| React Native | The project's Node dependencies and its Expo or native build setup | “Fix this React Native flow, run the project checks, and verify it on my selected device.” |
| Kotlin Multiplatform | The project's JDK/Gradle setup, Android tooling, and Xcode on Mac for iOS | “Implement this shared KMP feature and verify each configured target. Report which targets were tested.” |

### Device testing setup

Device testing supports feature delivery. The main walkthrough focuses on building the feature; the separate QA guide covers `/mobile-mcp-qa`, the test request, device checks, screenshots, and reports.

[Watch the separate CLI QA walkthrough](https://github.com/salmanashraf/mobile-ai-agents/wiki/Mobile-MCP-QA) · [Mobile MCP setup](docs/mobile-mcp.md) · [Android emulator setup](docs/android-device-setup.md) · [Connect Figma](docs/figma-mcp.md)

<a id="how-it-works"></a>

## Agent orchestration: from idea to verified app

**Plan → Build → Review → Verify → Prepare delivery → Save context**

Clarify requirements, break work into tasks, implement in your existing stack, review code and security, and verify the result. Keep decisions, evidence, and next steps so the next session can continue.

Connect the services your project needs—such as GitHub, Jira, Figma, and device tools—during setup. Your coding tool, platform SDKs, and connected tools perform the work; this toolkit supplies the agents, skills, and workflows.

## What will you build next?

| Your starting point | Your next outcome |
|---|---|
| An idea or product brief | A scoped plan and the first implemented app flow |
| A Figma design | Screens integrated into your app's architecture |
| A working website | Mobile API integration checked against the website's behavior |
| An existing app | A feature, bug fix, or crash investigation with verification |
| A release candidate | Code, security, UI, and device checks with a delivery report |

## Mobile testing and QA: know what was verified

Each run should make the result clear: **what changed, what was checked, what passed, and what still needs attention.**

For a server-backed feature, that means checking the app, its requests, and the saved result. Device checks need a connected device or emulator and suitable tools. Reports distinguish completed checks from anything unverified.

[Device QA setup](docs/android-device-setup.md) · [Website API discovery](docs/website-api-discovery.md) · [Save and resume context](docs/build-context.md)

## Documentation

[Get started](docs/getting-started.md) · [Installation](docs/installation.md) · [Engineering workflows](docs/core-loops.md) · [Wiki](https://github.com/salmanashraf/mobile-ai-agents/wiki)

Explore individual [agents](agents/), [skills](skills/), and [workflows](workflows/) when you need a focused task.

[Android PR review in GitHub Actions](docs/platform-pr-review.md) — review Kotlin patches and keep one evidence-linked report updated.

[Review locally with Codex sign-in](docs/codex-review.md): `npx mobile-ai-agents review --client codex --base origin/main`. No separate API key required.

[Verify tests and builds](docs/verify.md): `npx mobile-ai-agents verify --client codex`. Save actual check results, logs, next actions, and a device QA follow-up in one run.

[Security Audit Loop](docs/security-audit-loop.md) — review release risks, verify fixes, and retain a scoped security report before publishing.

## Help improve mobile engineering

Share a reproducible problem, improve a workflow, or contribute a tested example. [Contributing guide](CONTRIBUTING.md).

[MIT licensed](LICENSE).
