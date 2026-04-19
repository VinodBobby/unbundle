# Unbundle — AI Agent Guide

This file is the onboarding doc for AI coding agents working in this repo.

## What This Is

Unbundle is an AI-powered canine behavior interpretation app for iOS and Android. It uses the phone mic and camera to estimate a dog's likely behavioral state with confidence scores. It is NOT a "dog translator."

## Monorepo Layout

```
apps/mobile    → Expo + React Native app (TypeScript)
apps/api       → FastAPI backend (Python)
packages/domain    → Shared types, Zod schemas, taxonomy enums (zero deps, leaf package)
packages/ui        → React Native UI components
packages/api-client → Typed HTTP client for the backend
packages/capture    → Audio/video session orchestration
packages/inference  → Client-side inference abstraction (stub → ONNX later)
packages/analytics  → Event definitions + provider abstraction
packages/native-media → Expo native module for raw audio/video
ml/            → Python ML pipeline (NOT a pnpm workspace)
infra/         → Terraform, CI scripts
docs/          → PRD, ADRs, taxonomy, privacy, annotation guides
```

## Build Commands

```bash
pnpm install          # Install all workspace dependencies
pnpm build            # Build all packages (via Turborepo)
pnpm typecheck        # Type-check all TS packages
pnpm lint             # Lint all TS packages
pnpm test             # Run all tests
pnpm dev:mobile       # Start Expo dev server
pnpm dev:api          # Start FastAPI dev server
pnpm schema:export    # Export JSON Schema from packages/domain
pnpm schema:check     # Validate Python schemas match TS schemas
```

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
- Branches: `<type>/<ticket>-<slug>` (e.g., `feat/UNB-12-session-capture`)
- Commits: conventional commits (e.g., `feat(capture): add mic permission flow`)
- DB tables: snake_case, plural

## Cross-Language Schema Sync

TypeScript/Zod is the source of truth. `packages/domain` exports JSON Schema via `zod-to-json-schema`. A CI check validates that Python Pydantic models in `apps/api` conform to those schemas.
