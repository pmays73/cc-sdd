# Published Fixture Design

## Correctness Properties

### Source-clause assessments

<!-- Intentionally missing a disposition for FIX-01. -->

### FIX-PROP-01
- **Source clauses:** `FIX-01`
- **Rules:** `R1` — normalization removes surrounding whitespace; `R2` — normalization lowercases letters.
- **Domain and preconditions:** Any JavaScript string.
- **Oracle:** Compare to trimmed lowercase input.
- **Oracle justification:** Fixture requirement `FIX-01`.
- **Required coverage:** `C1` — whitespace-bearing strings — `R1`; `C2` — uppercase-bearing strings — `R2`; `C3` — strings with both surrounding whitespace and uppercase letters — `R1`, `R2`.
