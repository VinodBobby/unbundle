# ADR-002: Cross-Language Schema Synchronization

## Status

Accepted

## Context

The mobile app and shared packages use TypeScript. The backend API uses Python. Both need to agree on the shape of domain types (DogProfile, Session, AnalysisResult, etc.). Schema drift between TypeScript and Python is a high risk for bugs.

Options considered:
1. Manual sync — error-prone, no CI safety net
2. Full code generation (e.g., OpenAPI → both) — heavy tooling for MVP
3. TypeScript as source of truth with JSON Schema export and CI validation

## Decision

TypeScript/Zod schemas in `packages/domain` are the single source of truth. A build step exports JSON Schema via `zod-to-json-schema`. A CI check validates that Python Pydantic models in `apps/api` conform to those JSON Schemas.

## Consequences

- One place to change types — `packages/domain`
- Python schemas are validated, not generated — backend engineer writes Pydantic models but CI catches drift
- Lighter tooling than full codegen
- JSON Schema export adds a build step but is fast and cacheable
- Future option: migrate to full codegen if manual Pydantic maintenance becomes burdensome
