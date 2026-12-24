# Review Kotlin changes with Codex sign-in

Use your existing local Codex account to review a committed Android change. No separate model API key is required.

Install and sign in to Codex using its [official instructions](https://developers.openai.com/codex/cli/), then run this from your app repository:

```bash
codex login
git fetch origin main
npx mobile-ai-agents review --client codex --base origin/main
```

If `codex login status` already succeeds, reuse that sign-in. Your account must have Codex access and available usage; this is not unlimited free inference. The command sends selected patches to the service configured by the standard Codex account path.

Commit the change you want reviewed first. The review compares the merge base of your chosen base ref with `HEAD`. It excludes staged-only changes, unstaged changes, and untracked files. It never fetches, stages, commits, edits the app, or posts to GitHub.

Inspect the prompt offline or request a JSON report:

```bash
npx mobile-ai-agents review --client codex --base origin/main --preview
npx mobile-ai-agents review --client codex --base origin/main --json
```

The JSON report includes the exact head/base/merge-base commits, reviewed and omitted files, and findings with `CRITICAL`, `WARNING`, or `INFO` severity, file, line, exact source evidence, problem, and suggested fix. Invalid findings or interrupted runs fail without a clean verdict. If `HEAD` changes during review, rerun against the new commit. Suggestions still require engineering review.

## Scope and execution

This first adapter reviews added Kotlin lines only, using the bundled Android reviewer. It supports up to 100 changed files, 30 reviewable Kotlin files, and 30,000 patch/path characters. Removed files and files without added Kotlin lines are omitted. The input budget uses characters, not exact tokens. Other platforms, tests, build behavior, and device behavior remain unverified.

Codex runs in a temporary folder with a read-only sandbox, shell execution disabled, web search disabled, and no user configuration, project instructions, MCP configuration, plugin startup, or hooks loaded for this review. Only the selected patch data and trusted review instructions are provided. The temporary schema/output folder is removed afterward. Codex's own authentication refresh or operational logs may still update its user-owned state; the app repository is not used as its execution directory.

The adapter retains the existing local sign-in. It does not read or copy account tokens into reports or GitHub. API keys and GitHub tokens from the parent environment are not forwarded. Model diagnostic output is not printed. Files needed for proxy configuration and standard account lookup remain available to the CLI.

Default deadline: 120 seconds. Use `--timeout 30` through `--timeout 180` to change it. A missing CLI, failed sign-in check, incompatible CLI, timeout, or invalid output fails the command. CLI compatibility is validated on Codex 0.171.0; older versions may need an update to support the isolation and structured-output flags. The CLI chooses its default model; this adapter does not preserve model overrides from ignored user configuration.

## Local review versus GitHub automation

This command uses saved sign-in on your own machine and emits a local report. The existing [GitHub Action](platform-pr-review.md) is a separate API-backed integration. Do not export your personal Codex authentication into this public repository's Actions secrets. OpenAI's [automation documentation](https://developers.openai.com/codex/non-interactive-mode) distinguishes local saved authentication from CI authentication and advises against account-auth CI for public/open-source repositories.

Local review does not prove that the hosted Action ran, that rerun comments work against the live GitHub API, or that a release is safe.

[Live validation on two public Kotlin examples](demos/codex-review-validation.md) records the tested CLI/model and the limits of that evidence.
