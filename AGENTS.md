# Unbundle - AI Agent Instructions

This is the shared source of truth for repository-wide AI agent guidance. `CLAUDE.md` points here; keep agent rules in this file rather than maintaining tool-specific copies.

For the product overview, repository layout, and common commands, see [README.md](README.md). For contributor setup and PR workflow, see [CONTRIBUTING.md](CONTRIBUTING.md).

## Dependency Rules (CRITICAL)

- No package may depend on an app
- `packages/domain` has ZERO internal dependencies — it is the leaf
- `packages/ui` never imports from `packages/capture` or `packages/api-client`
- `packages/native-*` packages never import from other `packages/*`
- `apps/mobile` and `apps/api` never import from each other
- Workspace deps use `workspace:*` — never pinned versions

## What Must Never Be Duplicated

| Concern | Single Source of Truth |
|---|---|
| Taxonomy labels | `packages/domain/src/taxonomy.ts` |
| Analysis result shape | `packages/domain/src/schemas/analysis.ts` |
| Session schema | `packages/domain/src/schemas/session.ts` |
| Dog profile schema | `packages/domain/src/schemas/dogProfile.ts` |
| API error codes | `packages/domain/src/errors.ts` |
| Privacy consent states | `packages/domain/src/consent.ts` |

## Product Language Rules

- NEVER say "translation" — the system estimates behavioral state
- ALWAYS use probabilistic language: "likely," "may indicate," "suggests"
- Every analysis result MUST include the disclaimer string
- Confidence below 0.4 triggers "uncertain" — never present as definitive
- NEVER make medical claims
- Suggested next steps are advisory only

## Privacy Rules

- Camera and mic are session-scoped only
- No background audio capture
- Clip upload requires explicit consent per session
- Analytics events must never contain audio/video content
- Dog profiles contain no PII beyond the dog's name

## Conventions

- Package names: `@unbundle/<name>`
- TypeScript files: camelCase for utils, PascalCase for components
- Python files: snake_case
- DB tables: snake_case, plural

## Cross-Language Schema Sync

TypeScript/Zod is the source of truth. `packages/domain` exports JSON Schema via `zod-to-json-schema`. A CI check validates that Python Pydantic models in `apps/api` conform to those schemas.
