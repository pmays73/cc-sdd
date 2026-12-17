# Fixture Design Draft

## Correctness Properties

### Source-clause assessments

<!-- Draft intentionally omits the assessment for FIX-01. -->

### FIX-PROP-01
- **Source clauses:** `FIX-01`
- **Rules:** `R1` — normalization removes surrounding whitespace.
- **Domain and preconditions:** Any JavaScript string.
- **Oracle:** Compare to trimmed lowercase input.
- **Oracle justification:** Fixture requirement `FIX-01`.
- **Required coverage:** `C1` — strings with surrounding whitespace — `R1`.
