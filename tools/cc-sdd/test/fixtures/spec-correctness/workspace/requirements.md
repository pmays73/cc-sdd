# Fixture Requirements

## Scope

This isolated project is sample input for installed-workflow observation. It is not a requirement for cc-sdd itself.

## Approved behavior

- **FIX-01:** For a text value, normalization removes leading and trailing whitespace and converts letters to lowercase.

The fixture test procedure is `node --test property-cases.cjs`, with controlled cases selected by `PROPERTY_CASE` as documented in the fixture README. The procedure is approved for this fixture only.
