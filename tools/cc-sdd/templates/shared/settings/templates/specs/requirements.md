# Requirements Document

## Introduction
<!-- Summarize the problem, intended users, and business value in 3–4 concise lines so an unfamiliar reviewer can understand the spec without relying on project knowledge. -->
{{INTRODUCTION}}

<!-- Keep Boundary Context optional when scope is clear. Use it when scope could be misread or adjacent systems/specs are involved. -->
## Boundary Context (Optional)
- **In scope**: {{IN_SCOPE_BEHAVIORS}}
- **Out of scope**: {{OUT_OF_SCOPE_BEHAVIORS}}
- **Adjacent expectations**: {{ADJACENT_SYSTEM_OR_SPEC_EXPECTATIONS}}

## Ubiquitous Language (Glossary)
<!-- Define domain nouns and actor roles using the user's terminology. If none are needed, write "None". -->
- **{{DOMAIN_TERM}}**: {{DEFINITION}}

## Global Invariants
<!-- Include only cross-cutting rules; write "None identified" if none apply. -->
- **INV-01:** The {{SYSTEM}} shall {{CROSS_CUTTING_OBLIGATION}}.

## Functional Requirements

### REQ-01: {{REQUIREMENT_AREA_1}}
**Objective:** As a {{ROLE}}, I want {{CAPABILITY}}, so that {{BENEFIT}}.

#### Acceptance Criteria
- **AC-01.1:** When [event], the [system] shall [response/action].
- **AC-01.2:** If [trigger], then the [system] shall [response/action].
- **AC-01.3:** While [precondition], the [system] shall [response/action].
- **AC-01.4:** Where [feature is included], the [system] shall [response/action].
- **AC-01.5:** The [system] shall [response/action].
- **AC-01.6:** When [event] and [condition], the [system] shall [response/action].

## Non-Functional Requirements
<!-- Include only applicable, agreed or sourced measurable constraints; otherwise write "None identified". Do not invent thresholds. -->
- **NFR-01:** The {{SYSTEM}} shall {{QUANTIFIED_USER_OR_OPERATOR_OBSERVABLE_CONSTRAINT}}.

## Assumptions & External Dependencies
<!-- Record only assumptions and dependencies that materially affect the feature. -->
- **Assumption:** {{EXPLICIT_ASSUMPTION_OR_NONE}}
- **External dependency:** {{DEPENDENCY_AND_EXPECTATION_OR_NONE}}
