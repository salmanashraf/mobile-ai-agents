# Android pull-request review in GitHub Actions

Use the reusable action to review changed Kotlin patches and maintain one PR report with CRITICAL, WARNING, and INFO findings linked to source lines. It starts with the existing Android Code Reviewer; other platform adapters are not implemented.

**Using Codex sign-in without an API key?** Run the [local Codex review command](codex-review.md). It produces a local report using your saved sign-in; it does not authenticate the hosted Action.

## Set up

Copy [the consumer workflow](examples/platform-pr-review.yml) into your app repository's `.github/workflows/mobile-review.yml`. The example pins a full implementation commit SHA. Review that revision before adoption; update the pin deliberately when upgrading. Do not point it at the PR head or a contributor's fork.

In your repository's Actions secrets, add `OPENAI_API_KEY`. In Actions variables, set `MOBILE_REVIEW_MODEL` to a model you have access to that supports OpenAI Chat Completions with strict JSON-schema output. There is no default model or bundled inference service. API usage can incur provider charges; request and output limits bound each run, not your account's aggregate spend. Set provider-side spending controls separately.

The workflow runs on same-repository PRs. It does not check out, install, build, or execute the app or its PR code. The trusted action reads patches through GitHub's REST API and sends selected Kotlin filenames and patches to OpenAI. Only enable it for repositories whose code may be sent to that provider. Avoid adding secrets to source; this action is not a secret-removal service.

## Adapter and limits

- Runtime: Node.js available on GitHub-hosted Ubuntu runners; no npm dependencies. Self-hosted runners need Node.js 18+.
- Provider: fixed `https://api.openai.com/v1/chat/completions`; GitHub requests go only to `https://api.github.com`. Redirects are rejected. GitHub Enterprise endpoints and custom model providers are not supported.
- Prompt: the System Prompt section of `agents/android/code-reviewer/agent.md` from the trusted action revision, with the adapter's JSON output contract. PR text is untrusted input. No model tools or shell adapter are supplied.
- At most 100 PR files, 30 reviewable Kotlin files, and 30,000 patch/path characters by default. `max-diff-chars` can be 1,000–60,000. Over-budget reviews fail instead of silently truncating input.
- `timeout-seconds`: 10–120, default 60 for the model request. GitHub requests have 15-second deadlines; the example job has a five-minute overall deadline.
- `max-output-tokens`: 256–4,000, default 2,000 completion tokens. Input has a character budget, not an exact tokenizer-based token count. Provider context/output limits still apply.
- At most 20 findings. Missing or detectably truncated patches are listed as unreviewed. Removed files, unchanged lines, other languages, and full-app behavior are outside scope.

## Findings contract

```json
{
  "findings": [
    {
      "file": "app/ProfileViewModel.kt",
      "line": 4,
      "severity": "CRITICAL",
      "evidence": "    GlobalScope.launch { save() }",
      "problem": "Work can outlive the ViewModel lifecycle.",
      "fix": "Use the existing lifecycle-owned scope."
    }
  ]
}
```

Each finding must point to an actual added line in a supplied file. Evidence must match that line after trimming whitespace. Unsupported fields, severities, duplicate findings, invalid locations, malformed JSON, refusals, and truncated completions invalidate the review. Evidence matching checks location, not the correctness of the model's reasoning: engineers still review suggestions.

The action returns a small status object in logs and posts a report. `complete` means the bounded patch review completed, not that the app is safe to release. `partial` lists unreviewed Kotlin files. `failed` gives no clean verdict and fails the step. Model/provider response bodies and credentials are not logged. An empty findings array means no supported findings in the supplied patches; it is not a passing build, test result, or approval.

## Report updates and trust boundary

The report marker is `mobile-ai-agents:android-pr-review:v1`. Reruns update the existing `github-actions[bot]` comment instead of adding a new one. Use the supplied concurrency group to serialize runs. Reports are scoped to a head SHA; if it changes before publication, the result is discarded. The next synchronize run reviews the new head. Avoid multiple workflows with different concurrency groups running this action on the same PR.

The report is a standard PR conversation comment with source links, not individual inline review comments. `pull-requests: write` permits that update; `contents: read` allows changed-file access. No repository content-write permission is requested. A custom PAT/App token using a different bot identity is not supported for report deduplication.

Fork PRs and Dependabot PRs skip before model calls or writes. The consumer workflow also skips them before passing secrets to the action. Do not change it to `pull_request_target` to obtain credentials: the runner rejects that event. Maintainers can review fork contributions manually; this version supplies no privileged fork-review path.

Prompt instructions cannot eliminate all model mistakes. The execution boundary is narrower: patches are read as data, the model has no tools, outputs are validated, and model text is rendered as literal text in the report. The action never treats a suggested fix as a command to execute.

## Validation

Run `node --test test/platform-pr-review.test.js`. Tests use mocked GitHub and model responses for normal findings, no findings, request failure/timeout, malformed/truncated output, evidence validation, rerun updates, fork handling, changed heads, and input budgets. They do not establish live model accuracy or a successful hosted GitHub Actions run. No existing reviewer prompt was changed in this implementation.

References: [GitHub token permissions](https://docs.github.com/en/actions/tutorials/authenticate-with-github_token), [OpenAI Chat Completions reference](https://developers.openai.com/api/reference/resources/chat).
