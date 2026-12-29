# Security Audit Loop

Use the existing security tools as one evidence-backed gate:

**Scope → Collect → Scan → Audit → Fix with approval → Verify → Report → Gate → Save context**

In your app project, install the toolkit for your coding tool:

```bash
npx mobile-ai-agents setup --client codex
```

Then ask Codex:

```text
Use the Security Audit Loop for this project's intended release.
Identify the scope, sensitive data, build variants and missing evidence first.
Use the existing security scanner and security-audit skill.
Propose fixes before changing source. Record file/line evidence, exposure
prerequisites, fixes and actual verification outcomes.
Save SECURITY_AUDIT_REPORT.md. Keep unverified controls UNKNOWN.
Do not deploy or submit to stores.
```

Claude Code users can load `/security-audit-loop` after setup. This is a workflow installed into your coding tool, not a new `security` CLI command or automated runtime assessment. Use [the workflow](../workflows/security-audit-loop.md) or the [portable report template](../templates/security-audit-report.md) directly when working from the repository.

## Which existing tools to use

| Tool | Role in the loop |
|---|---|
| SENTINEL / `security-scanner` | Scoped source/config findings with evidence |
| `/security-scan` | Quick inline checks; limited coverage |
| `/security-audit` | App-wide control review and missing evidence |
| `/clean-code-audit` | Architecture boundaries affecting security |
| `/mobile-mcp-qa` / Device Proof | Actual device observations and evidence |
| `/prd-verification` | Trace controls to accepted requirements |
| Mobile Harness / APPFORGE | Coordinate the gate and retain context |

`verify --client codex` supplies actual local test/build results; it does not certify security or turn a missing device/backend check into PASS. Enterprise policy still governs protected gates and exception handling.

## Evidence and release hardening

Review source for the exact baseline/current commit and inspect the final intended release variant. For Android, include the merged manifest, debug flags, exported components, backup/data extraction behavior, network policy, dependency locks, signing configuration and final artifact evidence. Signing evidence must not contain private keys or passwords.

For iOS, include the intended configuration's entitlements and ATS policy, Keychain groups, privacy declarations and artifact/runtime evidence. Flutter, React Native and KMP need evidence for their actual native targets as well as shared code. An Android result does not pass iOS.

Auth/session tests should cover logout, expiry and revocation using synthetic accounts. Server authorization requires backend evidence; hiding controls in the client is insufficient. Capture only approved test-service traffic. Record deep-link/WebView validation, permissions, privacy-sensitive logging, SDK provenance and actual store declarations. Required unavailable checks remain UNKNOWN.

Keep source observations, inferred exposure, tests and runtime results separate. Do not claim app-private files are accessible to ordinary unrelated apps, that a source flag proves a shipped binary's flag, or that absent pinning alone demonstrates an interception vulnerability. [Android's transport guidance](https://developer.android.com/privacy-and-security/security-ssl) cautions against blanket pinning prescriptions; project-specific decisions need operational context.

## OWASP version and severities

Use the **2024** Mobile Top 10 mapping; older reports used different IDs. The mappings are documented by [OWASP](https://devguide.owasp.org/en/07-training-education/06-mobile-top-ten/):

| ID | 2024 category |
|---|---|
| M1 | Improper Credential Usage |
| M2 | Inadequate Supply Chain Security |
| M3 | Insecure Authentication/Authorization |
| M4 | Insufficient Input/Output Validation |
| M5 | Insecure Communication |
| M6 | Inadequate Privacy Controls |
| M7 | Insufficient Binary Protections |
| M8 | Security Misconfiguration |
| M9 | Insecure Data Storage |
| M10 | Insufficient Cryptography |

Use repository severities **CRITICAL**, **WARNING**, **INFO**, plus a separate confidence and finding state. Do not mechanically equate an OWASP category with severity. A pattern match or missing file alone does not establish exploitability. Secret-looking public identifiers and synthetic test values need classification before being called privileged credentials. If a real secret is exposed, report its location and category, not its value; coordinate revocation/rotation with its owner.

## Gate decision

- **FAIL:** an unresolved confirmed release blocker or failing policy control.
- **BLOCKED:** required evidence, target coverage or sign-off is unavailable.
- **PASS:** scoped blockers resolved, required controls verified or justified not applicable, and policy-required sign-off recorded.

Risk acceptance has an owner, scope, expiry and follow-up. It does not rewrite UNKNOWN as PASS or bypass a protected gate. Severity and release-blocking policy must be explicit; do not silently discard warnings. New code/build changes invalidate affected earlier evidence. The audit's PASS is a scoped assessment, not permission to publish or an assurance that all vulnerabilities are absent.

The two [release XML examples](../examples/security-audit/README.md) are deliberately unsafe teaching inputs. Their [validation record](demos/security-audit-validation.md) distinguishes source review from unperformed runtime checks.
