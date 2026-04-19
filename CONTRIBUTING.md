# Contributing to Unbundle

## Getting Started

```bash
# Prerequisites: Node 20+, pnpm 9+, Python 3.12+
git clone <repo-url>
cd unbundle
pnpm install
pnpm build
```

## Development

```bash
pnpm dev:mobile    # Expo dev server
pnpm dev:api       # FastAPI dev server (requires Python venv in apps/api)
```

## Before Submitting a PR

1. Run `pnpm typecheck` — must pass
2. Run `pnpm lint` — must pass
3. Run `pnpm test` — must pass
4. PR title must follow conventional commit format: `feat(scope): description`
5. PR description must note which packages are affected

## Branch Naming

```
<type>/<ticket-id>-<short-slug>
```

Types: `feat`, `fix`, `chore`, `docs`, `refactor`, `test`, `infra`

## Key Rules

- `packages/domain` changes require tech lead review (affects all consumers)
- Schema changes need a 1-paragraph RFC in the PR description
- No cross-app imports (`apps/mobile` and `apps/api` are isolated)
- Use `workspace:*` for internal dependencies
- Never commit `.env` files

## Package Ownership

See `.github/CODEOWNERS` for review assignments.

## Code Style

- TypeScript: ESLint + Prettier (configs in repo root)
- Python: Ruff (configured in `pyproject.toml`)
- EditorConfig enforces basics (indentation, line endings)
