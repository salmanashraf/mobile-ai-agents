# Check and resume an existing app

From your app folder, inspect which saved documents Mobile Harness can use:

```bash
npx mobile-ai-agents build --status
```

This lists filenames only. It does not start an AI client, read document contents,
change configuration, or assert that work is complete. `canResume` means a
non-empty task or memory file is available, not that a build or test passed.
An empty project returns `canResume: false` with a successful status inspection.

For machine-readable output:

```bash
npx mobile-ai-agents build --status --json
```

Common root and `docs/` planning files are discovered automatically. A project
with a different naming convention can select an existing handoff document:

```bash
npx mobile-ai-agents build --status --context "planning/Next steps.md"
npx mobile-ai-agents build --resume --context "planning/Next steps.md" --client codex
```

The selected file must be non-empty and resolve inside the current app folder.
Directories, missing files, and links to files outside the project are rejected.
Nothing is overwritten. The resumed AI conversation reads and reconciles the
context with source code; the local status check does not do that review.

Use `--resume --preview --context PATH` to inspect the handoff without launching
the client. The handoff includes filenames rather than their contents; when an
AI client subsequently reads those files, its configured provider handles the
content. Saved release notes or approvals do not authorize a new publication.

`--status` cannot be combined with a new app idea, build inputs, `--resume`,
`--preview`, `--check`, or `--mobile-mcp`. Use separate invocations for inspection
and execution. `--context` is supported only by `--status` and `--resume`.
