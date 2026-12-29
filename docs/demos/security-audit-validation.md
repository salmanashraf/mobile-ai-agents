# Security Audit Loop prompt validation

The revised Security Scanner prompt was exercised through saved-sign-in Codex CLI 0.171.0. The CLI reported `gpt-6.3-astra` for both runs. Each run used one actual public XML file from this repository as its supplied source, with file/line numbering and explicit source-only build context. No API key was provided.

| Input | Actual source-review outcome |
|---|---|
| `examples/security-audit/android/src/release/AndroidManifest.xml` | FINDINGS: two warnings; M8 debugging declaration and M5 transport configuration; line 4/5 evidence |
| `examples/security-audit/android/src/release/res/xml/network_security_config.xml` | FINDINGS: one M5 warning; line 3 permits cleartext |

Manual review checked that the source excerpts and OWASP categories match the files, that absent pinning was not invented as a vulnerability, and that missing merged-manifest, binary, endpoints, backend and runtime evidence remained unknown. The manifest-only report correctly noted that the referenced network policy was unavailable in that particular run; source declarations alone do not establish effective release behavior.

Both runs completed successfully using the revised deterministic section format. Severity was conservative: source configuration risks were warnings because actual shipped exposure was unverified. Project release policy can still block such a warning; severity and gate decision are separate fields.

These deliberately unsafe XML examples are not a compiled app, vulnerability benchmark, penetration test, or assurance of comprehensive scanner accuracy. No app source was fixed, no backend/device was contacted, and no full release PASS was issued. The complete loop/template's evidence, sign-off and risk-decision fields are workflow instructions; the model tests were scoped scanner runs, not an executed end-to-end production audit.

Installer integration tests verify that the full portable workflow and canonical report reach platform-specific Codex installs. Missing scanner coverage in the gaming install was detected and corrected by adding the existing cross-platform scanner to that bundle. The shell installer list and CLI workflow registry both include the new workflow.
