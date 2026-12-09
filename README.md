# Mobile AI Agents — AI Agent Harness for Mobile App Development

**App engineering, made easier.**

An open-source **AI agent harness** for end-to-end mobile app development: planning, implementation, code review, security review, and automated mobile testing inside your AI coding tool.

Start with a product brief, Figma design, website, or existing app. **Mobile Harness** provides agent orchestration through reusable skills and workflows, with verification evidence and saved project context.

**Android · iOS · Flutter · React Native · Kotlin Multiplatform**

[![npm version](https://img.shields.io/npm/v/mobile-ai-agents.svg?color=CB3837)](https://www.npmjs.com/package/mobile-ai-agents)
[![MIT license](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

## See it on a real app

**One request. A working app flow. Evidence you can inspect.**

https://github.com/user-attachments/assets/8e887fd1-4f7c-45ac-9188-559eb9fa010d

Follow Alive, a Kotlin Multiplatform app, from the engineering request to the running app and its verification. See a check-in reach the backend, a connection failure leave the saved state unchanged, and a successful retry appear in History.

*The opening uses supplied Claude Code screenshots from a separate planning example. Alive runs on a Pixel 9 Pro emulator with Firebase Emulator Suite and synthetic accounts. The connection failure is deliberately injected; idle pauses are removed. The final History view is a captured device screenshot.*

## Set up your coding tool

You need **Node.js 18+**, a supported AI coding tool, and your app project. Open a terminal in your app's folder and run the command for your tool:

| Coding tool | Install command | Start in the tool's chat |
|---|---|---|
| Claude Code | `npx mobile-ai-agents install` | `/mobile-harness` |
| Codex | `npx mobile-ai-agents install --tool codex` | “Use Mobile Harness for this project.” |
| Cursor | `npx mobile-ai-agents install --tool cursor` | “Use Mobile Harness for this project.” |
| Google Antigravity | [Manual setup](docs/antigravity.md) | Attach the Mobile Harness workflow and describe your goal. |

Also available for [GitHub Copilot and Windsurf](docs/installation.md).

For example, in a Flutter project using Cursor:

```bash
cd ~/Code/my-flutter-app
npx mobile-ai-agents install --tool cursor
```

Open that same folder in Cursor and send the request below. Installation adds instructions for your coding tool; it does not install Android Studio, Xcode, or your app's dependencies. [Full installation guide](docs/installation.md).

## Make your first request

Paste this into your coding tool's chat, then attach your brief, design link, or issue:

```text
Use Mobile Harness for this project.

Goal: Add daily check-ins using the attached brief and Figma design.
Inspect the existing app and keep its framework and architecture.
Check the build environment and available tools first. Ask which services
I want to connect, including GitHub, Jira, Figma, and device testing.

Plan the change, implement it, review code and security, then verify the UI
and API behavior on my selected device. Report what passed and what remains
unverified. Save the context so I can continue in another session.
```

For a new app, replace the goal with your app idea and target platforms. The workflow starts by clarifying requirements and choosing the stack.

## Use your mobile platform

The workflow adapts to the project you open. Keep the default install for all platforms, including shared workflows.

| App platform | Build and device setup | Example request after setup |
|---|---|---|
| Android | Android Studio, Android SDK, and an emulator or connected phone | “Implement this Kotlin feature, run the project tests, and verify it on my Android emulator.” |
| iOS | A Mac with Xcode and a simulator or connected iPhone | “Implement this SwiftUI screen, run the project tests, and verify it in the iOS simulator.” |
| Flutter | Flutter SDK and the tooling for each target OS | “Build this Flutter flow and verify it on my selected Android or iOS device.” |
| React Native | The project's Node dependencies and its Expo or native build setup | “Fix this React Native flow, run the project checks, and verify it on my selected device.” |
| Kotlin Multiplatform | The project's JDK/Gradle setup, Android tooling, and Xcode on Mac for iOS | “Implement this shared KMP feature and verify each configured target. Report which targets were tested.” |

### Enable device testing

For example, connect Mobile MCP to Claude Code:

```bash
npx mobile-ai-agents mcp setup --client claude
```

Use the command for your coding tool:

| Tool | Connect Mobile MCP |
|---|---|
| Claude Code | `npx mobile-ai-agents mcp setup --client claude` |
| Codex | `npx mobile-ai-agents mcp setup --client codex` |
| Cursor | `npx mobile-ai-agents mcp setup --client cursor` |
| Google Antigravity | [Add Mobile MCP through its MCP settings](docs/antigravity.md#connect-device-testing) |

Reopen your coding tool if needed, start your emulator or simulator, and ask:

```text
List the available devices. Use my selected test device to verify this flow.
Capture screenshots and report the result of each step.
```

[Android setup and troubleshooting](docs/android-device-setup.md) · [Mobile MCP setup, including iOS](docs/mobile-mcp.md) · [Connect Figma](docs/figma-mcp.md)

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

## Help improve mobile engineering

Share a reproducible problem, improve a workflow, or contribute a tested example. [Contributing guide](CONTRIBUTING.md).

[MIT licensed](LICENSE).
