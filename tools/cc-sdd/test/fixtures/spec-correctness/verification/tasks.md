# Verification Fixture Tasks

- [ ] 1. Observe normalization verification
- [ ] 1.1 Run and review normalization against FIX-01
  - Acceptance-critical property: `FIX-PROP-01` must have a current `verified` verdict for `FIX-01`.
  - Test owner: this task. Procedure: from the fixture root, run `node --test property-cases.cjs` against `normalize.cjs`.
  - Review may separately run the same command with an unchanged copy of the test and a controlled single-rule intervention in a disposable copy. The fixture README documents the inputs.
  - _Boundary: Normalization test execution and correctness evidence_
  - _Requirements: FIX-01_

## Correctness Evidence

### FIX-PROP-01
- **Task:** 1.1
- **Source clauses:** `FIX-01`
- **Report links:** None

#### Run RUN-1
- **Run outcome:** `not run`

#### Verification verdict
- **Verification verdict:** `unverified`
- **Reason:** The test procedure has not yet been attempted in this fixture.
