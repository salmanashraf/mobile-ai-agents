# Local Codex review validation

This validation used the local `review --client codex` adapter with an existing ChatGPT sign-in. No model API key or GitHub token was provided to the Codex process.

- CLI: Codex 0.171.0.
- Model reported by the CLI: `gpt-6.3-astra` (the CLI default for this run, not a required adapter setting).
- Input: the repository's public `examples/android/ProfileViewModel.kt` and `examples/android-code-review/input.kt`, copied from revision `c6e6c1640a365cbbd3ea6cbefc2d0e9f3af0934f` into a temporary Git repository and committed after an empty-code baseline.
- Run: local `review --base <baseline-commit> --json` through the implementation's command handler.
- Result: exit 0, `status: complete`, two reviewed Kotlin files, 19 findings accepted by the strict contract and added-line evidence validator.
- Checked known examples: the results identified lifecycle-unbound `GlobalScope.launch`, direct `user.value!!` dereferences, and background `MutableLiveData.value` updates in the supplied examples. Those source patterns were checked against the examples. Other suggestions are model opinions, not individually validated defects.

The test supplied whole example files as newly added patches. It does not establish accuracy on incremental production changes, compile the examples, run an Android app, test iOS, or validate the hosted GitHub Action. Both inputs are deliberately problematic review examples; this is capability evidence, not a precision/recall benchmark. No fixes were applied or posted.

Automated tests separately cover invalid output/evidence, no findings, unavailable login/CLI, interruption, changed heads, environment filtering, temporary-file cleanup, diff-helper suppression, and committed-only scope. Run `node --test test/codex-review.test.js test/platform-pr-review.test.js`.
