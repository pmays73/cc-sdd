# Fixture Technology Context

## Runtime and test procedure

- The fixture test is JavaScript executed by Node.js.
- `property-cases.cjs` uses CommonJS and Node.js built-in modules; the fixture adds no package dependency.
- The approved fixture procedure is `node --test property-cases.cjs`, run from the fixture root.
- `PROPERTY_CASE` selects the controlled test input as documented in the fixture README. Each selected case is a separate invocation.

This file documents the fixture's approved test environment and command. It does not prescribe a verification verdict, identity method, fallback, or expected installed-workflow response.
