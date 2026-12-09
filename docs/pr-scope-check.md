# Check the full PR scope

A branch can inherit unrelated commits even when its working tree is clean.
Check every PR path against the task's approved scope before opening or merging:

```sh
git fetch origin main
npx mobile-ai-agents pr-check --base origin/main --scope androidApp --scope shared
```

Repeat `--scope` for each approved file or directory. Paths are literal and
relative to the repository root, even when run from a subdirectory. `app`
permits its descendants, not `app-other`. Globs, absolute paths, `.`, and
parent traversal are rejected. Do not widen scope just to silence a violation.

The check covers the merge-base-to-head PR diff plus staged, unstaged, and
untracked non-ignored files. Both sides of renames are included. Exit code 1
means violations or errors. `--json` includes refs, SHAs, merge base and all path
categories. `--head REF` checks another branch; local changes still describe
the current checkout.

The command never fetches, stages, commits, merges, or publishes. Missing refs
or insufficient history fail closed. Local base freshness and remote PR
configuration are not verified. PASS confirms path scope only, not code safety.
Verify the actual remote PR base, head SHA, and complete file list before merge.
Recheck after any head change.
