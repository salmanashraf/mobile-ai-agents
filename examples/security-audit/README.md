# Security Audit Loop inputs

These are deliberately unsafe Android release resource examples for source review:

- `android/src/release/AndroidManifest.xml` enables debugging and names the network policy.
- `android/src/release/res/xml/network_security_config.xml` permits cleartext traffic and uses system certificate trust.

They contain no credentials, backend, application code or APK. They are valid XML resource inputs, not a complete buildable Android app. Do not copy the unsafe settings into an app.

Expected source observations: debugging enabled in the release source (M8), and a release policy permitting cleartext (M5). A sensitive cleartext request, actual final manifest flag, storage exposure and server authorization are not proved by these files. Missing pinning alone is not an additional finding.

A corrected source example still needs merged-manifest/artifact/runtime checks and evidence for the rest of the app before a full release gate can pass. See [Security Audit Loop](../../docs/security-audit-loop.md).
