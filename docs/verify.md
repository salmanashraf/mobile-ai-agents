# Verify your app with one command

Run this in your app project after implementation and review:

```bash
npx mobile-ai-agents verify --client codex
```

The runner inspects the project, runs discovered test/build checks, and saves a JSON result, a readable `VERIFICATION_REPORT.md`, check logs and a device QA request in a new `.mobile-ai-agents/verification/run-*` directory. Existing runs are preserved. Your local Codex sign-in supplies optional next-action guidance; no API key is required. Failed or unavailable Codex guidance does not erase command evidence.

Inspect the plan without running commands, starting Codex or writing files:

```bash
npx mobile-ai-agents verify --preview
```

The command executes your project's code through its check tools. Use your own trusted checkout. Existing scripts, build plugins and tool configuration can run arbitrary code; the runner does not sandbox those project commands. It does not invoke repair, dependency installers, deployment or release commands itself. Build tools may perform their normal dependency resolution or cache updates. It does not change the app's source deliberately, but project scripts can have side effects. Inspect unfamiliar scripts before running them.

## What is discovered

| Project marker | Checks |
|---|---|
| `package.json` | Existing `test` and `build` npm scripts; missing scripts stay unverified |
| `pubspec.yaml` | `flutter test --no-pub` and `flutter build apk --debug --no-pub`; Android target only |
| `gradlew` | First run `tasks --all`; select an unambiguous unit/desktop/JVM test task and `assembleDebug` task from actual output |
| `Package.swift` | `swift test` and `swift build`; this is package verification, not iOS device QA |
| Other or ambiguous projects | Report missing checks; supply a project plan |

Marker priority is Flutter, Gradle, JavaScript, then Swift. Run from the intended app/package folder; monorepo-wide verification is not inferred. Xcode projects require an explicit scheme/check plan. npm `build` may only compile JavaScript; its success does not prove a native app build. Gradle `desktopTest` is a host test, not Android device testing. No toolchain or dependencies are installed by this command.

Custom variants and established commands can be supplied using `--plan verify-plan.json`:

```json
{
  "version": 1,
  "checks": [
    {"id": "mobile-tests", "kind": "test", "command": "./gradlew", "args": [":app:desktopTest", "--console=plain", "--no-daemon"]},
    {"id": "mobile-build", "kind": "build", "command": "./gradlew", "args": [":app:assembleDebug", "--console=plain", "--no-daemon"]}
  ]
}
```

Use your project's actual task names. Each check has `id`, `kind` (`test` or `build`), `command`, `args`, and optional project-relative `cwd`. At most 12 checks are accepted. Supported tools are npm, Node, Flutter, Dart, Swift, xcodebuild and the local Gradle wrapper. Arguments are passed without a shell; inline Node eval and direct install/deploy/publish/archive/release operations are rejected. This validation does not prove the safety of the called scripts. Do not put credentials in plan arguments: command arguments are recorded locally.

## Read the evidence

Each check records its command/arguments, directory, timestamps, exit code, failure/timeout status, and a local log with SHA-256. Default deadline is 300 seconds per check; use `--timeout 30` through `--timeout 600` to change it. Output is limited to 4 MB per command. A missing tool, interruption, timeout or output-limit error cannot pass. The remaining checks still run when a check returns failure.

The runner terminates the check process group on POSIX when a deadline/output limit is reached, and uses `taskkill` for the process tree on Windows. Independently detached services started by project scripts may need their own cleanup. Validation in this change was on macOS; Windows process cleanup has not been validated live.

Overall `FAIL` means a check failed or timed out; `BLOCKED` means no test/build checks ran. `PARTIAL` means local command evidence exists and device behavior is still unverified. This version never issues an overall release-ready PASS. Exit code is 1 for FAIL/BLOCKED and 0 for PARTIAL; do not treat exit 0 as full verification. `--json` emits the result object on stdout.

Codex sees check IDs, kinds, executable names, exit statuses and generic failure reasons. Raw logs, source, command arguments and environment credentials are not sent for guidance. Its recommendations are advisory; it cannot overwrite deterministic results. It runs in a separate read-only temporary folder with shell/config/MCP/plugins/hooks disabled, using saved local sign-in. CLI compatibility follows the [Codex review adapter](codex-review.md). Guidance has a 90-second deadline. Raw model diagnostics are not printed.

The reports and logs stay local. Log redaction is best-effort and incomplete; inspect them before sharing. Add `.mobile-ai-agents/verification/` to your app's ignore rules if you do not want generated evidence in source control. The runner does not change ignore rules automatically.

## Continue on a device

From an interactive terminal, append `--device`:

```bash
npx mobile-ai-agents verify --client codex --device
```

After local checks and report saving, this opens Codex in the app folder with the generated Mobile MCP QA request. Existing Codex project instructions, sign-in, permissions and connected tools apply to that interactive session. Confirm the intended owned emulator/simulator and feature flow. The request asks for actual UI/API evidence and a separate `DEVICE_QA_REPORT.md`; unavailable tools or assertions must stay unverified. It does not install or configure MCP automatically.

The runner's JSON continues to mark device QA `UNVERIFIED`: opening Codex, ending its session, or creating a report file is not independently validated device evidence. Review the device report and captured evidence separately. The command does not perform source fixes or publishing. See [Mobile MCP setup](mobile-mcp.md) and [QA workflow](../workflows/mobile-mcp-qa.md).

Use `--out relative/directory` to choose a different in-project output parent. Plan files, check directories and output paths reject traversal and symbolic links. Verification is local execution evidence, not a security boundary against a malicious project or an active filesystem attacker.

See the [Alive pilot results](demos/verify-runner-validation.md) for actual successes, failures and unverified checks.
