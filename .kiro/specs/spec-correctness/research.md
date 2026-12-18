# Research & Design Decisions: Spec Correctness

The initial release is scoped to OpenCode Skills. The multiprofile comparisons below are historical research; see `requirements.md` and `design.md` for the current scope.

## Summary

- **Feature**: `spec-correctness`
- **Discovery scope**: Light discovery for an extension of the existing Skills Mode workflow.
- **Key findings**: The repository already has phase-specific approval and evidence checks, a reusable manifest artifact type, and profile-level installation tests. The change needs a shared instruction resource and explicit phase handoffs, not a new execution layer.
- **Context**: The worktree has no `.kiro/steering/` files. Discovery used the repository's `AGENTS.md`, product README, package manifest, current Skills Mode templates, compatibility inventory, and installer tests. No new dependency or external service is proposed.

## Research Log

### Lifecycle and review interfaces

- **Context**: Find where to write and check evidence without replacing existing approvals or expanding worker responsibilities.
- **Sources**: Phase and review `SKILL.md` files, worker prompt templates, and stock manifests under `tools/cc-sdd/templates` for all eight supported profiles; cross-checked the OpenCode quick and batch repair paths. The design lists the common hooks and the host differences that affect validation.
- **Findings**: All eight have the planned hooks and matching implementer and reviewer prompts. `kiro-impl` owns task state and commit and already calls completion verification in autonomous and manual modes. Antigravity and Devin have dedicated fallback/routing instructions; Claude Code uses `Agent` and its manual mode covers main-context execution. Codex has its own invocation syntax. Cursor, Gemini CLI, and Copilot share the audited core skill text with OpenCode, but host tools and configuration differ. Quick and batch use the phase skills and can repair artifacts afterwards without repeating all original phase checks. Task requirements annotations are IDs only; the task template already provides a separate optional-test marker.
- **Verified template outputs**: All eight `kiro-impl` templates support `--review off`. `kiro-verify-completion` reports `VERIFIED`, `NOT_VERIFIED`, or `MANUAL_VERIFY_REQUIRED`; `kiro-validate-impl` reports `GO`, `NO-GO`, or `MANUAL_VERIFY_REQUIRED`.
- **Implications**: Extend existing lifecycle hooks and evidence fields. Put review records in a separate section of the existing task artifact, outside checkbox parsing. Host-specific review modes remain host-specific; no mode waives required correctness evidence.

### Resource distribution and compatibility

- **Context**: Deliver one resource across eight profiles without modifying deprecated installations.
- **Sources**: `tools/cc-sdd/src/plan/fileOperations.ts`, `tools/cc-sdd/src/plan/sharedRules.ts`, `tools/cc-sdd/src/agents/registry.ts`, stock `tools/cc-sdd/templates/manifests/*.json`, and `tools/cc-sdd/test/realManifestOpencodeSkills.test.ts`. Supported integrations and host caveats come from the [compatibility inventory](../../../docs/guides/agent-compatibility.md#execution-surfaces).
- **Findings**: Stock manifests already render directories into configurable spec paths. `shared-rules` copies basename-addressed resources into each consuming skill and some tests explicitly expect no skill-local rule directory for implementation or validation. Legacy manifests also copy the shared settings tree; altering that tree would share new content with excluded installs. Codex and Antigravity can install into the same skill root and must use distinct fixture workspaces. Existing Antigravity notes record installed-skill probes, including a resumed batch run; Devin notes report unauthenticated skill discovery. No supported profile has recorded runtime evidence for this feature.
- **Implications**: Use one resource outside the common settings tree and add a directory artifact only to supported manifests. Producer and consumer paths use the same rendered `KIRO_DIR` from `tools/cc-sdd/src/template/context.ts` and `renderer.ts`. Report a missing or unreadable rule at the resolved path without searching other locations. Stock-install tests establish delivery; runtime scenarios establish host behavior.

### Coverage, identity, and conformance evidence

- **Context**: Resolve the three design questions carried forward from requirements review.
- **Sources**: Approved `requirements.md` (`AC-02.2`, `AC-06.4`, `AC-06.14`, `INV-04`, and `AC-08.2`–`AC-08.6`), the task-local and feature-level verification protocols above, and package commands in `tools/cc-sdd/package.json`.
- **Findings**: Completion reads existing text artifacts and final validation checks fresh evidence. A runner's exit code does not establish coverage or sensitivity, and a Git revision alone omits dirty or generated inputs. All applicable criteria on any claimed integration need runtime evidence; the requirements do not require a separate execution per criterion.
- **Implications**: Record coverage by rule and input category. Use revision or file identities for evaluated contents. Scope integration evidence to the surface and review route that produced it.

## Architecture Pattern Evaluation

| Option | Strength | Limitation | Decision |
|---|---|---|---|
| Replicate instructions in each skill and profile | No new installed resource path | Verdict and evidence rules can drift | Reject |
| Use skill-local `shared-rules` | Existing mechanism, no manifest artifact edits | Repeated installed copies, existing absence assertions affected, potential resource delivery to legacy installs | Reject for this cross-phase resource |
| Install one shared resource only in supported manifests | One authoritative resource per installation, no installer code change | Eight small manifest updates and explicit per-phase load points | Adopt |
| Add a verifier and a machine-owned evidence store | More enforcement is automatable | Adds runtime and persistence scope; project-specific runners and oracles still need review | Reject |

## Design Decisions

### Decision: Extend existing artifacts, without a new runner

- **Context**: Approved requirements specify guidance and traceability using the project's existing test facilities.
- **Alternatives**: Separate evidence files, a new runtime format, or the existing design/task artifacts and handoff fields.
- **Selected approach**: Use existing artifacts and add named correctness sections with precise Markdown records. Reuse approval, test runner, and reviewer pathways.
- **Rationale and trade-off**: Stable Markdown headings and labeled fields let the controller, reviewer, and final validator consume the same evidence with no new parser or service. The existing controller stays the sole writer in a worktree and records the verdict last. Report links keep accumulated history legible; partial records do not supply a verdict.
- **Follow-up**: Exercise interrupted sessions and missing report links. Number attempts per property; seed duplicate IDs to test merge recovery without separate worktrees. Use fixed English record keys and spec-language values. Review complete drafts and check that required evidence can be produced before the task closes.

### Decision: Represent coverage and evidence identity explicitly

- **Context**: A passing result must identify what behavior was exercised and the exact implementation, test, and requirements evaluated.
- **Alternatives**: Runner summary or commit alone versus per-rule coverage entries and revision/content identity.
- **Selected approach**: Use the existing workspace. For qualified local POSIX files, combine hashes and file-change metadata. For local NTFS, use read handles without write/delete sharing on the evaluated files. Keep enforced snapshots or consumed-byte identity as alternatives when in-place evidence is insufficient (`AC-06.14`).
- **Rationale and trade-off**: POSIX identifies an inode by device plus inode and gives timestamps at filesystem resolution; writable shared mappings can delay timestamp updates. On local NTFS with Node 26.13.1 (libuv 1.52.1), 81 of 100 rapid write-and-restore attempts returned the same content, size, file ID, and `ctimeNs`. In each attempt, write `modified` and then restore `original` to the same file between two `statSync(path, { bigint: true })` calls. A separate PowerShell probe held the file with `.NET FileShare.Read`: a Node child could read it and write a sibling file, but could not write the held input. The PowerShell probe also observed denied renames of the input and its containing directory. These are local filesystem observations; validation on installed agent surfaces is still pending.
- **POSIX probe**: On Ubuntu under WSL2 (kernel `6.18.58.1-microsoft-standard-WSL2`, Node `22.22.1`, libuv `1.51.0`), take a fresh `statSync(path, { bigint: true })` baseline on each attempt, overwrite `original` with `modified`, read it back, restore `original`, and compare `ctimeNs`. The restored SHA-256, size, device, and inode matched the baseline in all attempts.

  | Mount | Misses in 100 rapid attempts | Misses in 100 attempts with a 20 ms wait after baseline |
  |---|---:|---:|
  | WSL2 ext4 home filesystem | 0 | 0 |
  | Linux overlayfs over ext4, mounted in a private WSL2 user and mount namespace | 0 | 0 |
  | WSL2 `/mnt/c` (9p backed by NTFS) | 1 | 0 |

  A separate WSL2 ext4 path probe detected a symlink component. Swapping an ordinary parent directory changed the input inode while the replacement was in place; restoring the directory left the endpoint record unchanged. macOS APFS was not tested because no macOS host was available. These samples are specific to the mounts tested. Waiting past the baseline tick and requiring at least 10 successful canary attempts reduces the chance of accepting a mount with intermittent misses; it does not establish a universal miss rate.

- **Follow-up**: Check unchanged inputs, write-and-restore and path replacement, and writable scratch output on the actual host surface. A runtime canary qualifies the method on each volume; unsupported combinations fall back. The local NTFS background-holder probe passed with inline PowerShell under the existing execution policy: the child read the input and wrote a sibling output, writes to held files returned sharing violations, and a pre-existing writer caused failure before `READY` with earlier handles released. Contrast unknown assertion reach with confirmed reach and unknown coverage.

### Decision: Separate release validation from integration conformance

- **Context**: A package can install correctly while a host fails to run the workflow or falls back to a different review route. `INV-07` applies even when no conformance claim is made.
- **Selected approach**: Apply `AC-08.3` with delivery checks on all eight profiles and the complete host scenario set planned on OpenCode. Codex is optional additional evidence from a separate installation. Maintainer claims still cite runtime observations from their own integration and surface for every applicable criterion (`AC-08.2`).
- **Rationale and trade-off**: Release validation and each integration claim use the existing maintainer report; installed project verification does not depend on it. Insufficient required release evidence yields `MANUAL_VERIFY_REQUIRED` when no concrete failure is known. A known failure on any supported integration yields `NO-GO` even if evidence is incomplete. Record an integration as not validated when claim evidence is insufficient and no failure is known (`AC-08.4`–`AC-08.6`).
- **Design update**: Applied the design review gate to map the approved release criteria to the existing distribution checks, host procedure, and report. This alignment adds no implementation component, dependency, or runtime evidence.
- **Follow-up**: Report missing host evidence explicitly. Compare inline and independent paths without treating one as proof of the other's isolation. Name the Node fixture outside Vitest's test-file conventions; invoke it explicitly in the host probe.

## Risks & Mitigations

- **Profile leakage**: Keep the resource outside shared settings and test excluded stock manifests.
- **False verification from partial runs**: Separate outcome, coverage, and verdict; test skipped, empty, timed-out, and contradictory runs.
- **Test or approval drift**: Require a current evidence context and re-check required evidence before the existing completion gate, including after retries or after another task changes the evaluated contents.

## References

- [Skill Reference](../../../docs/guides/skill-reference.md) — task, review, and validation entry points.
- [Agent compatibility](../../../docs/guides/agent-compatibility.md) — supported profiles and limits of current execution evidence.
- [Design review gate](../../../tools/cc-sdd/templates/shared/settings/rules/design-review-gate.md) — boundary, traceability, and executability checks.
- [POSIX file identity and timestamp resolution](https://pubs.opengroup.org/onlinepubs/9799919799/basedefs/sys_stat.h.html) and [timestamp updates for writable mappings](https://pubs.opengroup.org/onlinepubs/9799919799/functions/mmap.html).
- [Win32 file sharing modes](https://learn.microsoft.com/en-us/windows/win32/api/fileapi/nf-fileapi-createfilew) — read sharing and conflicts with write and delete access.
