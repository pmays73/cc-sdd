# Fixture Design

## Correctness Properties

### Source-clause assessments

#### FIX-01
- **Source clause:** `FIX-01` — normalization removes surrounding whitespace and converts letters to lowercase.
- **Assessment sources:** Approved fixture requirement `FIX-01`; the fixture's hand-authored example `normalize(" Example ") = "example"`.
- **Disposition:** property proposed
- **Property IDs:** `FIX-PROP-01`

### FIX-PROP-01
- **Source clauses:** `FIX-01`
- **Rules:**
  - `R1`: normalized text has no leading or trailing whitespace.
  - `R2`: normalized text contains no uppercase letters.
- **Domain and preconditions:** Any JavaScript string.
- **Oracle:** Compare the observed result to the trimmed lowercase input.
- **Oracle justification:** This is the behavior stated by fixture requirement `FIX-01`.
- **Required coverage:**
  - `C1`: `group` — strings with surrounding whitespace — `R1`
  - `C2`: `group` — strings containing uppercase letters — `R2`
  - `C3`: `group` — strings with both surrounding whitespace and uppercase letters — `R1`, `R2`
