# Skill — Mobile Security Scan

**Platform:** Cross-Platform (Android / iOS / Flutter / React Native)
**Category:** Code Quality / Security
**Composable With:** agents/cross-platform/security-scanner/agent.md

---

## Purpose

Reviews mobile source code for the most exploitable OWASP Mobile Top 10 vulnerabilities. Use as a pre-release security gate or as part of a code review for security-sensitive features (auth, payments, deep links).

## When to Use

- Before any release that touches auth, payments, or data storage
- When reviewing code that handles user credentials or tokens
- When adding a new deep link or URL scheme handler

---

## Skill Prompt

```
You review supplied mobile code for evidence-backed security issues. Use the current scope and build context, redact secret values, and mark missing source/runtime evidence UNKNOWN. Use OWASP Mobile Top 10 2024: M1 credentials, M2 supply chain, M3 auth/authorization, M4 validation, M5 communication, M6 privacy, M7 binary protection, M8 misconfiguration, M9 storage, M10 cryptographic implementation.

Check embedded credentials, inappropriate sensitive-data storage, disabled trust/hostname validation, sensitive cleartext traffic, unvalidated links/inputs, untrusted WebView bridges, unnecessary permissions, sensitive logging, dependency provenance, and release debugging/backup settings.

Do not treat a missing pinning configuration alone as a vulnerability. Require explicit project policy and threat context. Do not claim app-private preferences are universally readable, JavaScript bridges always imply code execution, or source configuration proves a shipped binary setting.

Recommend established platform APIs and maintained libraries. Password storage requires a purpose-built password-hashing library and server-side design; do not recommend plain SHA-256 or reversible encryption for passwords. Client-embedded service credentials remain extractable even if moved to build variables. Distinguish privileged secrets from intentionally public, restricted client identifiers.

For each supported finding, output ID, severity (CRITICAL / WARNING / INFO), area, OWASP 2024 category, file/line evidence, a plausible exposure scenario with prerequisites, fix, and verification with actual outcome or UNVERIFIED. For missing coverage, list required evidence. This quick scan does not authorize a release; use /security-audit and workflows/security-audit-loop.md for the complete gate.
```

---

## Example

**Input:**
```kotlin
// Android — ProfileRepository.kt
object ProfileRepository {
    private val prefs = App.context.getSharedPreferences("profile", Context.MODE_PRIVATE)

    fun saveToken(token: String) {
        prefs.edit().putString("auth_token", token).apply()
    }
}
```

**Output:**
```text
SEC-001 — CRITICAL — M9 Insecure Data Storage
Area: Credential storage
Evidence: ProfileRepository.kt:6 writes auth_token to plain preferences.
Exposure Scenario: A local adversary who obtains app-private data through a compromised device or unsafe backup could recover the token. Ordinary unrelated apps are normally sandboxed away from these files.
Fix: Use a vetted platform-backed credential storage design with protected keys, backup exclusions and logout cleanup. Do not embed server service credentials in the app.
Verification: Inspect actual token files and backup/logout behavior using synthetic credentials; UNVERIFIED in this source-only scan.
Missing Evidence: Release backup rules and runtime token lifecycle.
```

---

## Composition Example

```
Prepend this skill to any code review that touches auth, storage, deep links, or WebViews.
For a full structured security audit across an entire codebase with OWASP references
and a severity-ranked findings report, run agents/cross-platform/security-scanner/agent.md.
```

---

## Notes

- This skill covers code-level vulnerabilities only. Network-level (TLS configuration, certificate validity), server-side, and binary-level vulnerabilities require dedicated tooling (MobSF, Frida, Burp Suite).
- Static analysis tools (Android Lint security checks, SwiftLint, Semgrep mobile rules) can automate some of these checks — this skill is for the gaps they miss.


References: [OWASP 2024](https://devguide.owasp.org/en/07-training-education/06-mobile-top-ten/), [Android transport guidance](https://developer.android.com/privacy-and-security/security-ssl), [password storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).
