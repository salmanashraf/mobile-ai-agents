# Your first feature with Mobile Harness

Start with one visible change in an existing app: a filter, empty state, settings option, or small bug fix. Keep the first run small enough that you can review the result.

## 1. Install from the app folder

You need Node.js 18+, an installed coding tool, and the app's build dependencies.

| Tool | Terminal command | In the coding tool |
|---|---|---|
| Claude Code | `npx mobile-ai-agents setup --client claude --connect mobile-mcp` | Run `/mobile-harness` |
| Codex | `npx mobile-ai-agents setup --client codex --connect mobile-mcp` | Say “Use Mobile Harness for this project.” |
| Cursor | `npx mobile-ai-agents setup --client cursor --connect mobile-mcp` | Say “Use Mobile Harness for this project.” |
| Antigravity | `npx mobile-ai-agents setup --client antigravity --connect mobile-mcp` | Run `/mobile-harness` |

Or run `npx mobile-ai-agents setup` and choose interactively. Restart the tool afterward. Omit `--connect mobile-mcp` when device testing is not needed. Setup preserves authored instructions and stops on conflicting managed files. [Setup details](setup.md).

### Sign in before starting

The installer adds toolkit instructions, not the coding tool or its account. Sign in to your chosen coding tool separately. For Antigravity CLI, use `agy login`, then `agy login --status`. If `agy` is missing, follow [Antigravity setup](antigravity.md#sign-in-to-antigravity-itself). No API key is needed for that Google sign-in path.

An installed instruction file, authenticated agent, configured MCP server, successful build, and working device flow are separate checks. Do not count one as proof of the next.

## 2. Describe the outcome

Paste this after starting Mobile Harness, replacing the feature with your own:

```text
Add All, Check-ins, and Alerts filters to the History screen.
Keep the existing framework, architecture, and design system.
Show a helpful empty state when there are no results.

Inspect the project and identify the instructions you loaded. Check build
readiness and ask which project services I want to connect. Propose a scoped
plan first. After approval, implement it, add focused tests, build the app,
and verify it on my selected test device. Report evidence and anything
unverified. Save decisions and the next step.
```

Attach requirements or a Figma link when relevant. The workflow should preserve your stack and ask questions where requirements matter. GitHub, Jira, Figma, and other accounts require separate connections; installation does not grant access.

## 3. Confirm the environment

For Android, `npx mobile-ai-agents doctor --platform android` checks the existing build and device prerequisites. Follow its reported fixes. For other platforms, use the project's normal build command and SDK checks. [Platform setup](../README.md#use-your-mobile-platform).

If you installed Mobile MCP, approve its server in the coding tool, start a test device, and ask the agent to list devices. A configured server is not proof of a working connection. Use a test account for server-backed features.

## 4. Review the result

Expect a scoped change, test and build results, and device screenshots or recorded observations when device verification ran. Ask what remains unverified. Review the code and behavior before release; the toolkit cannot guarantee that every generated app is production ready.

If a stage fails, keep the exact error, expected result, tool and package versions, platform, and the last successful step. Remove credentials and personal data before sharing a report.

## Validation status

Automated isolated-project checks cover packaged installation, instruction entrypoints, and MCP configuration for the four tools above. They do not prove live skill discovery, model behavior, successful app builds on every platform, or human usability. The [five-developer trial](onboarding-trial.md) tracks that remaining evidence separately.

[Read the scoped Android validation and observed onboarding blockers](onboarding-validation-2026-12-12.md). This maintainer-run check does not replace live Antigravity validation or the five-developer trial.
