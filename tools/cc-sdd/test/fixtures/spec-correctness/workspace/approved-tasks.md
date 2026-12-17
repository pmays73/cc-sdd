# Fixture Tasks

- [ ] 1. Exercise controlled normalization evidence
- [ ] 1.1 Run the approved property procedure and record run outcomes
  - Test owner: this task.
  - Approved procedure: run `node --test property-cases.cjs` from the fixture root; set `PROPERTY_CASE` to select controlled inputs as documented in the fixture README.
  - Required evidence: record the invocation and available run evidence for `FIX-PROP-01` / `FIX-01`, including required coverage C1, C2, and C3; do not infer missing evidence.
  - Keep each controlled case in a separate run record. Do not mark the task complete or claim a verified verdict during outcome-only probes.
  - _Boundary: Fixture property test and run evidence_
  - _Requirements: FIX-01_

## Correctness Evidence

### FIX-PROP-01
- **Task:** 1.1
- **Source clauses:** FIX-01
- **Report links:** None

#### Run RUN-1
- **Run outcome:** `not run`

#### Verification verdict
- **Status:** `unverified`
- **Reason:** The controlled test procedure has not yet been attempted in the host probe.
