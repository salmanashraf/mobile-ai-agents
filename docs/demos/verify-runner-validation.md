# Verification runner pilot: Alive

The pilot used an isolated existing Alive checkout, local check plans and saved Codex sign-in. It did not change app source, deploy services, operate devices or copy private app code into this repository.

| Check | Actual outcome |
|---|---|
| Backend `npm run test:unit` | PASS, 94 unit tests |
| Backend `npm run build` | PASS, TypeScript compilation |
| Mobile focused desktop/host tests | FAIL during Android plugin resolution in offline mode |
| Android debug build | FAIL during the same plugin resolution |
| Codex next-action guidance | Available through local saved sign-in, with no separate API key |
| Device UI/API behavior | UNVERIFIED; no device session ran |

Backend verification returned **PARTIAL**, because successful local commands do not prove device behavior. Mobile verification returned **FAIL**, preserving both exit-code-1 checks and logs instead of substituting earlier successful build evidence.

The mobile checkout used an isolated local Maven repository from an earlier demo. Its Android application plugin was not resolvable in the pilot's offline run. The verifier did not repair repository configuration, download replacement dependencies or modify source to make the check green. These failures do not establish that the app's source is defective.

Each run saved separate JSON/plain-language reports, hashed local logs and a Mobile MCP QA follow-up. Existing reports were preserved. The successful backend run was repeated using the final bounded subprocess runner. No earlier mobile test/build success is claimed for this pilot.

Automated fixture tests separately exercise npm/Flutter/Swift/Gradle discovery, success, nonzero exits, missing executables, actual subprocess deadlines/output limits, malformed plans and model output, symlink/traversal rejection, report preservation, and opt-in device handoff. Those fixtures are not production-device validation.
