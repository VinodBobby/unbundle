# ADR-001: Monorepo Structure and Workspace Boundaries

## Status

Accepted

## Context

Unbundle is a cross-platform mobile app (iOS + Android) with a Python backend and a Python ML pipeline. The team includes TypeScript-focused mobile engineers, a Python-focused backend engineer, and Python-focused ML engineers. We need a repo structure that:

- Enables parallel work across mobile, backend, and ML
- Shares types and schemas without duplication
- Keeps Python and TypeScript toolchains separate where needed
- Supports incremental builds and caching

## Decision

Use a pnpm workspaces + Turborepo monorepo with this layout:

- `apps/*` and `packages/*` are pnpm workspaces (TypeScript)
- `ml/` is a standalone Python project, NOT a pnpm workspace
- `apps/api/` is a Python FastAPI project included in the pnpm workspace list for directory structure consistency, but managed by pip/uv for dependencies
- `infra/` and `docs/` are plain directories

Package dependency rules:
- No package may depend on an app
- `packages/domain` is the zero-dependency leaf
- No cross-app imports

## Consequences

- Clear boundaries between TS and Python ecosystems
- Turborepo caches TS builds; Python has its own toolchain
- Dual toolchain complexity (pnpm + pip/uv) is a tradeoff we accept for clean separation
- New engineers need to understand which directories use which package manager
