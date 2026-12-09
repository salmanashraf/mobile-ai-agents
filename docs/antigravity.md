# Google Antigravity: manual setup

Use Mobile Harness in Antigravity by attaching its workflow from a local copy of this toolkit. There is currently no `--tool antigravity` installer or `--client antigravity` MCP setup flag. This guide is a manual configuration path; it has not been validated in a live Antigravity session.

## Load Mobile Harness

1. Clone the toolkit into a separate folder from your app:

   ```bash
   git clone https://github.com/salmanashraf/mobile-ai-agents.git ~/mobile-ai-agents
   ```

2. Open your **app project** in Antigravity. Attach `~/mobile-ai-agents/workflows/mobile-harness.md` to the conversation using its file attachment control. If a path outside the workspace is inaccessible, add the toolkit folder to your workspace or attach the file through the editor.
3. Send this request, replacing the goal with your own:

   ```text
   Use the attached Mobile Harness workflow for my app project.
   The toolkit is at ~/mobile-ai-agents; resolve its referenced agents,
   skills, and workflows from that folder. Keep changes in my app project.

   Goal: Implement daily check-ins using my product brief and Figma design.
   First inspect the app, check the build environment, and ask which services
   I want to connect. Plan, implement, review, and verify the work.
   Report evidence and anything unverified. Save decisions and next steps.
   ```

4. Before implementation, ask Antigravity to identify the workflow file it read and confirm that it can open the referenced toolkit files. Resolve access errors before continuing.

For a persistent reminder, add a workspace rule through **Customizations → Rules** that points to your local toolkit and asks the agent to read Mobile Harness when requested. Keep the rule short; attach or read the full workflow on demand. Antigravity supports workspace `AGENTS.md`, `GEMINI.md`, and modular rules. See [Google's rules documentation](https://antigravity.google/docs/rules/).

## Connect device testing

In Antigravity IDE, open **… → MCP Servers → Manage MCP Servers → View raw config**. Merge this server into the existing `mcpServers` object, preserving other entries:

```json
{
  "mcpServers": {
    "mobile-mcp": {
      "command": "npx",
      "args": ["-y", "@mobilenext/mobile-mcp@latest"]
    }
  }
}
```

For Antigravity App, use **Customizations → Installed → MCP Servers → Add MCP Server**. Follow [Google's MCP setup instructions](https://antigravity.google/docs/mcp/) for your installed surface.

Start your emulator, simulator, or connected test device. Then ask:

```text
List the available devices using Mobile MCP.
Report the device names and any connection errors before running QA.
Use my selected device to verify the check-in flow, capture screenshots,
and report each result. Do not mark an unavailable check as passed.
```

Seeing a configured server is only the setup step. A successful device-list call confirms that the device tools are reachable. See [Mobile MCP](mobile-mcp.md) for platform prerequisites and [Android setup](android-device-setup.md) for emulator troubleshooting.

## Connect project services

Add GitHub, Jira, or Figma through Antigravity's MCP settings using each provider's supported server and authentication flow. Ask Mobile Harness which connections the task needs before granting access. Installing this toolkit does not connect accounts.

For design work, follow [Figma setup and verification](figma-mcp.md). For every service, request a read-only check against the intended project or file before starting work that depends on it. Report unavailable tools or access failures explicitly.
