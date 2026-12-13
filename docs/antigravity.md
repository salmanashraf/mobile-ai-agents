# Google Antigravity setup

Run this from your app project with Node.js 18+ installed:

```bash
npx mobile-ai-agents setup --client antigravity --connect mobile-mcp
```

Omit `--connect mobile-mcp` if you only want the engineering skills. The classic `install --tool antigravity --mobile-mcp` command also remains available. Use `--platform android`, `ios`, `flutter`, `rn`, or `gaming` to narrow the platform entrypoints; shared workflows remain available.

## Sign in to Antigravity itself

The toolkit installer adds skills and optional MCP configuration. It does not install Antigravity or sign in to your Google account.

If `agy` is not found, install the CLI using [Google’s official download instructions](https://antigravity.google/download/). Then run:

```bash
agy login
agy login --status
```

Complete Google sign-in in your browser. A successful status check is a prerequisite for an agent run, not proof that skills or device tools work. There is no API key to copy for this sign-in path. Use provider-supported secret settings for other services; keep credentials out of chat, project documentation, and source control.

Sign in before trying headless agent runs. During the December 12 validation, an unauthenticated print-mode attempt did not complete within the 40-second test bound. Authentication is a separate gate; do not treat a CLI binary or an installed skill as a working agent. See [Google’s authentication guide](https://antigravity.google/docs/install/).

## Start a feature

Open the same app folder in Antigravity and start a new conversation. In the CLI, `/skills reload` also refreshes discovered skills. Run:

```text
/mobile-harness
Add a History filter to this app using the existing architecture and design.
Inspect the project and propose a scoped plan first. After approval, implement
it, run focused tests, build it, and verify on my selected device.
Report evidence and anything unverified. Save context for the next session.
```

Attach your brief, design link, or issue as needed. Ask the agent to identify the bundled guide it read before relying on the workflow. See the [first-feature checklist](first-feature.md).

## What gets installed

| Location in your app | Purpose |
|---|---|
| `.agents/skills/<name>/SKILL.md` | Discoverable skill entrypoints, including `/mobile-harness` and `/mobile-mcp-qa` |
| `.mobile-ai-agents/toolkit/` | Local supporting agents, skills, workflows, docs, and helpers from the installed package |
| `.mobile-ai-agents/antigravity-install.json` | Ownership hashes for safe reinstalls and upgrades |
| `.agents/mcp_config.json` | Optional workspace Mobile MCP server configuration |

Short entrypoints read detailed guides only when needed. This avoids preloading the entire toolkit into Antigravity's instruction budget. Naming collisions between agents and skills share one entrypoint; workflow collisions receive `-workflow`, such as `/mobile-harness-workflow`.

Rerunning updates unchanged installer-owned files. Conflicting user files and locally edited installed files are preserved, and the instruction install stops before writing its bundle. Review or move the conflicting file before retrying. Narrower platform reinstalls are additive; they do not delete earlier entrypoints. Symbolic-link destinations are rejected. Keep the ownership manifest if you want upgrades to recognize installer-owned files.

These paths follow Google's [skills](https://antigravity.google/docs/skills/), [rules](https://antigravity.google/docs/rules/), and [MCP](https://antigravity.google/docs/mcp/) conventions. Automated checks verify packaged files and configuration. Live skill discovery and agent behavior in Antigravity remain unverified by those checks.

## Verify Mobile MCP

You can configure it later with:

```bash
npx mobile-ai-agents mcp setup --client antigravity
```

Other MCP server entries are preserved. Restart Antigravity and approve the server if prompted. Start an emulator, simulator, or connected test phone, then ask:

```text
List available devices using Mobile MCP. Report connection errors.
Use my selected test device to verify the new feature, capture screenshots,
and report each result. Mark unavailable checks as unverified.
```

`agy mcp list` manages the global CLI configuration and is not sufficient evidence that a workspace server loaded. Ask the agent to list devices from this project after signing in. A successful device-list call proves the server is reachable. Configuration files alone do not. See [Mobile MCP](mobile-mcp.md) and [Android device setup](android-device-setup.md) for platform requirements.

The optional `npx mobile-ai-agents mobile-test --client antigravity` helper prepares QA instructions and MCP configuration; it does not execute device testing itself. Ask the connected coding agent to run the generated request.

## Connect project services

Ask Mobile Harness which of GitHub, Jira, Figma, or other MCP tools the task needs. Add them through Antigravity's MCP settings using each provider's authentication flow, then request a read-only check against the intended project. Installing this toolkit does not connect accounts. See [Figma setup](figma-mcp.md).
