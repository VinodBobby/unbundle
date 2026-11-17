# Unbundle

AI-powered canine behavior interpretation for iOS and Android.

Unbundle uses your phone's microphone and camera to estimate what your dog likely wants or feels — with confidence scores, supporting evidence, and suggested next steps. This is behavioral estimation, not translation.

## Quick Start

```bash
# Prerequisites: Node 24+, pnpm 9+
pnpm install
pnpm build
pnpm dev:mobile   # Start mobile app
pnpm dev:api      # Start backend (requires Python 3.12+)
```

## Monorepo Structure

| Directory | Purpose | Language |
|---|---|---|
| `apps/mobile` | Expo + React Native app | TypeScript |
| `apps/api` | FastAPI backend | Python |
| `packages/domain` | Shared types, schemas, taxonomy | TypeScript |
| `packages/ui` | Shared UI components | TypeScript |
| `packages/api-client` | Typed API client | TypeScript |
| `packages/capture` | Session orchestration | TypeScript |
| `packages/inference` | Inference abstraction | TypeScript |
| `packages/analytics` | Analytics events | TypeScript |
| `packages/native-media` | Expo native module | TypeScript |
| `ml/` | ML training pipeline | Python |
| `infra/` | Terraform, CI | HCL, Bash |
| `docs/` | PRD, ADRs, taxonomy | Markdown |

## Commands

| Command | Description |
|---|---|
| `pnpm build` | Build all packages |
| `pnpm typecheck` | Type-check TypeScript |
| `pnpm lint` | Lint all packages |
| `pnpm test` | Run all tests |
| `pnpm dev:mobile` | Start Expo dev server |
| `pnpm dev:api` | Start FastAPI dev server |
| `pnpm schema:export` | Export JSON Schema from domain |
| `pnpm schema:check` | Validate Python schemas against TypeScript schemas |

## Documentation

- [Implementation Blueprint](docs/prd/implementation-blueprint.md)
- [Contributing](CONTRIBUTING.md)
- [AI Agent Instructions](AGENTS.md)
