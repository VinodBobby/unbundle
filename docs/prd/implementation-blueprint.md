# Unbundle — Implementation Blueprint

> AI-powered canine behavior interpretation app for iOS and Android.
> Session-based, audio-first, video-assisted. Structured confidence-scored outputs only.
> This is NOT a "dog translator."

---

## Table of Contents

1. [Repo Setup Plan](#1-repo-setup-plan)
2. [Package Responsibilities](#2-package-responsibilities)
3. [Initial File Tree](#3-initial-file-tree)
4. [First-Week Scaffolding Tasks](#4-first-week-scaffolding-tasks)
5. [Initial Contracts](#5-initial-contracts)
6. [MVP Backlog](#6-mvp-backlog)
7. [Guardrails](#7-guardrails)
8. [Immediate Next Actions](#8-immediate-next-actions)
9. [Appendices](#appendices)

---

## 1. Repo Setup Plan

### Root Files

```
/
├── .github/
│   ├── CODEOWNERS
│   ├── pull_request_template.md
│   └── workflows/
│       ├── ci.yml
│       └── label.yml
├── .vscode/
│   └── settings.json
├── apps/
├── packages/
├── ml/
├── infra/
├── docs/
├── .editorconfig
├── .env.example
├── .eslintrc.js
├── .gitignore
├── .npmrc
├── .nvmrc
├── .prettierrc
├── AGENTS.md
├── CONTRIBUTING.md
├── LICENSE
├── README.md
├── package.json
├── pnpm-workspace.yaml
├── tsconfig.base.json
└── turbo.json
```

### Workspace Configuration

**pnpm-workspace.yaml** defines which directories are workspaces:

```yaml
packages:
  - "apps/*"
  - "packages/*"
```

`/ml` is intentionally excluded — it's a Python ecosystem managed by `uv` (or `poetry`), not pnpm. `/infra` and `/docs` are plain directories, not packages.

### Package Manager Setup

- **pnpm 9.x** — fast, strict, disk-efficient. Lock to exact version via `packageManager` field in root `package.json` and `.npmrc`.
- **Node 24+** — use `.nvmrc` to select the current Node 24 release line.
- **.npmrc**:
  ```ini
  auto-install-peers=true
  strict-peer-dependencies=false
  shamefully-hoist=false
  ```

`shamefully-hoist=false` is critical — it enforces clean dependency boundaries so packages can't accidentally import undeclared deps.

### Turborepo Pipeline Setup

Turborepo orchestrates tasks across workspaces with caching. Key pipelines:

| Pipeline | Depends On | Outputs | Cache |
|---|---|---|---|
| `build` | `^build` | `dist/**`, `.expo/**` | yes |
| `typecheck` | `^build` | — | yes |
| `lint` | `^build` | — | yes |
| `test` | `^build` | `coverage/**` | yes |
| `dev` | `^build` | — | no (persistent) |

The `^build` dependency means a package's build runs after its dependencies' builds complete.

### Environment Strategy

Three tiers:

| Tier | File | Committed | Purpose |
|---|---|---|---|
| Shape | `.env.example` | yes | Documents every var with placeholder values |
| Local | `.env.local` | no (gitignored) | Developer overrides |
| Runtime | `.env.development`, `.env.staging`, `.env.production` | no | Deployed via CI/secrets manager |

Env vars are prefixed by scope:
- `EXPO_PUBLIC_` — client-visible mobile vars (Expo convention)
- `API_` — backend vars
- `ML_` — ML pipeline vars
- `INFRA_` — infrastructure vars

A `packages/domain/src/env.ts` file exports a Zod-validated env parser so missing vars fail fast at startup, not at first use.

### Naming Conventions

| Thing | Convention | Example |
|---|---|---|
| Packages (npm) | `@unbundle/<name>` | `@unbundle/domain` |
| Apps (npm) | `@unbundle/<name>-app` | `@unbundle/mobile-app` |
| Directories | kebab-case | `native-media` |
| TypeScript files | camelCase for utils, PascalCase for components/types | `sessionSchema.ts`, `AnalysisCard.tsx` |
| Python files | snake_case | `audio_classifier.py` |
| DB tables | snake_case, plural | `analysis_sessions` |
| API routes | kebab-case, plural nouns | `/v1/sessions`, `/v1/dog-profiles` |
| Branches | `<type>/<ticket>-<slug>` | `feat/UNB-12-session-capture` |
| Commits | conventional commits | `feat(capture): add mic permission flow` |

---

## 2. Package Responsibilities

### Apps

| App | Purpose | Owner | Runtime |
|---|---|---|---|
| `apps/mobile` | Expo RN app — capture UX, session flow, results, history | Mobile engineers | TypeScript |
| `apps/api` | FastAPI backend — auth, clip upload, orchestration, analysis | Backend engineer | Python |
| `apps/web-admin` | *Deferred.* Internal labeling/review tool. | — | — |

### Packages

| Package | Purpose | Owner | Consumers |
|---|---|---|---|
| `packages/domain` | Shared types, Zod schemas, constants, taxonomy enums | Tech lead | All TS packages |
| `packages/ui` | Shared React Native components (result cards, confidence bars, session controls) | Designer + Mobile | `apps/mobile` |
| `packages/api-client` | Generated/typed HTTP client for the backend API | Backend eng + Mobile | `apps/mobile` |
| `packages/capture` | Audio/video session orchestration logic (start/stop/segment, permission checks) | Mobile engineers | `apps/mobile` |
| `packages/inference` | Client-side inference abstraction (stub now, ONNX later) | ML engineers | `apps/mobile` |
| `packages/analytics` | Analytics event definitions + provider abstraction | Tech lead | `apps/mobile`, `apps/api` |
| `packages/native-media` | Expo native module for raw audio/video access | Mobile engineers | `packages/capture` |
| `packages/native-dog-ml` | *Deferred.* Expo native module wrapping ONNX Runtime for on-device inference | ML engineers | `packages/inference` |

### What Must Never Be Duplicated

| Concern | Single Source of Truth |
|---|---|
| Taxonomy labels (vocalization types, arousal, valence, states) | `packages/domain/src/taxonomy.ts` |
| Analysis result shape | `packages/domain/src/schemas/analysis.ts` |
| Session schema | `packages/domain/src/schemas/session.ts` |
| Dog profile schema | `packages/domain/src/schemas/dogProfile.ts` |
| API error codes | `packages/domain/src/errors.ts` |
| Privacy consent states | `packages/domain/src/consent.ts` |

The Python backend must consume these definitions. Strategy: `packages/domain` exports JSON Schema (via `zod-to-json-schema`) and a CI step validates that Python Pydantic models conform to those schemas. This is simpler and more reliable than full codegen in month one.

### Dependency Rules

```
apps/mobile  →  packages/ui, packages/capture, packages/api-client,
                packages/inference, packages/analytics, packages/domain

apps/api     →  (Python — reads JSON Schema exports from packages/domain at CI time)

packages/ui         →  packages/domain
packages/capture    →  packages/domain, packages/native-media
packages/api-client →  packages/domain
packages/inference  →  packages/domain
packages/analytics  →  packages/domain
packages/native-media → (no internal deps)
packages/native-dog-ml → (no internal deps, deferred)
```

**Hard rules:**
- No package may depend on an app.
- `packages/domain` has zero internal dependencies — it's the leaf.
- `packages/ui` never imports from `packages/capture` or `packages/api-client`.
- `packages/native-*` packages never import from other `packages/*`.

---

## 3. Initial File Tree

```
unbundle/
├── .editorconfig
├── .env.example
├── .eslintrc.js
├── .github/
│   ├── CODEOWNERS
│   ├── pull_request_template.md
│   └── workflows/
│       └── ci.yml
├── .gitignore
├── .npmrc
├── .nvmrc
├── .prettierrc
├── .vscode/
│   └── settings.json
├── AGENTS.md
├── CONTRIBUTING.md
├── LICENSE
├── README.md
├── apps/
│   ├── api/
│   │   ├── .env.example
│   │   ├── .python-version
│   │   ├── README.md
│   │   ├── alembic/
│   │   │   ├── env.py
│   │   │   └── versions/
│   │   ├── alembic.ini
│   │   ├── app/
│   │   │   ├── __init__.py
│   │   │   ├── config.py
│   │   │   ├── db.py
│   │   │   ├── main.py
│   │   │   ├── models/
│   │   │   │   ├── __init__.py
│   │   │   │   ├── dog_profile.py
│   │   │   │   ├── session.py
│   │   │   │   └── user.py
│   │   │   ├── routers/
│   │   │   │   ├── __init__.py
│   │   │   │   ├── auth.py
│   │   │   │   ├── clips.py
│   │   │   │   ├── dog_profiles.py
│   │   │   │   └── sessions.py
│   │   │   ├── schemas/
│   │   │   │   ├── __init__.py
│   │   │   │   ├── analysis.py
│   │   │   │   ├── dog_profile.py
│   │   │   │   └── session.py
│   │   │   └── services/
│   │   │       ├── __init__.py
│   │   │       ├── analysis.py
│   │   │       ├── clip_storage.py
│   │   │       └── inference_stub.py
│   │   ├── pyproject.toml
│   │   └── tests/
│   │       ├── conftest.py
│   │       └── test_sessions.py
│   └── mobile/
│       ├── app/
│       │   ├── (tabs)/
│       │   │   ├── _layout.tsx
│       │   │   ├── history.tsx
│       │   │   ├── index.tsx
│       │   │   ├── profile.tsx
│       │   │   └── session.tsx
│       │   └── _layout.tsx
│       ├── app.json
│       ├── assets/
│       ├── components/
│       │   ├── AnalysisResultCard.tsx
│       │   ├── ConfidenceBar.tsx
│       │   ├── SessionControls.tsx
│       │   └── SafetyDisclaimer.tsx
│       ├── eas.json
│       ├── hooks/
│       │   ├── useAnalysisSession.ts
│       │   └── usePermissions.ts
│       ├── package.json
│       └── tsconfig.json
├── docs/
│   ├── adr/
│   │   ├── 001-monorepo-structure.md
│   │   ├── 002-cross-language-schema-sync.md
│   │   └── 003-audio-first-capture.md
│   ├── annotation/
│   │   └── labeling-guide.md
│   ├── prd/
│   │   └── mvp.md
│   ├── privacy/
│   │   └── data-handling.md
│   └── taxonomy/
│       └── behavior-labels.md
├── infra/
│   ├── ci/
│   │   └── schema-sync-check.sh
│   └── terraform/
│       └── .gitkeep
├── ml/
│   ├── .python-version
│   ├── README.md
│   ├── datasets/
│   │   └── .gitkeep
│   ├── eval/
│   │   └── .gitkeep
│   ├── labeling/
│   │   └── .gitkeep
│   ├── model-registry/
│   │   └── .gitkeep
│   ├── pyproject.toml
│   └── training/
│       └── .gitkeep
├── package.json
├── packages/
│   ├── analytics/
│   │   ├── package.json
│   │   ├── src/
│   │   │   ├── events.ts
│   │   │   ├── index.ts
│   │   │   └── provider.ts
│   │   └── tsconfig.json
│   ├── api-client/
│   │   ├── package.json
│   │   ├── src/
│   │   │   ├── client.ts
│   │   │   ├── index.ts
│   │   │   └── endpoints/
│   │   │       ├── dogProfiles.ts
│   │   │       └── sessions.ts
│   │   └── tsconfig.json
│   ├── capture/
│   │   ├── package.json
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   ├── permissions.ts
│   │   │   └── session.ts
│   │   └── tsconfig.json
│   ├── domain/
│   │   ├── package.json
│   │   ├── src/
│   │   │   ├── consent.ts
│   │   │   ├── errors.ts
│   │   │   ├── index.ts
│   │   │   ├── schemas/
│   │   │   │   ├── analysis.ts
│   │   │   │   ├── dogProfile.ts
│   │   │   │   ├── index.ts
│   │   │   │   └── session.ts
│   │   │   └── taxonomy.ts
│   │   └── tsconfig.json
│   ├── inference/
│   │   ├── package.json
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   └── stub.ts
│   │   └── tsconfig.json
│   ├── native-media/
│   │   ├── expo-module.config.json
│   │   ├── package.json
│   │   ├── src/
│   │   │   └── index.ts
│   │   └── tsconfig.json
│   └── ui/
│       ├── package.json
│       ├── src/
│       │   ├── ConfidenceBar.tsx
│       │   ├── SafetyDisclaimer.tsx
│       │   ├── StateLabel.tsx
│       │   └── index.ts
│       └── tsconfig.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
└── turbo.json
```

---

## 4. First-Week Scaffolding Tasks

### Day 1 — Foundation (Tech Lead)

| Step | Task | Notes |
|---|---|---|
| 1 | Init pnpm, create root `package.json`, `.npmrc`, `.nvmrc`, `pnpm-workspace.yaml` | Establishes workspace boundaries |
| 2 | Create `turbo.json` with build/lint/test/typecheck/dev pipelines | Enables parallel builds |
| 3 | Create `tsconfig.base.json` with shared compiler options | All TS packages extend this |
| 4 | Add root `.eslintrc.js` and `.prettierrc` | Consistent code style from day one |
| 5 | Create `.gitignore`, `.editorconfig`, `.env.example` | Repo hygiene |
| 6 | Write `AGENTS.md` with shared agent-specific rules and links to contributor docs | AI agent onboarding doc |
| 7 | Write initial `README.md` and `CONTRIBUTING.md` | Human onboarding |

### Day 1–2 — Domain Package (Tech Lead)

| Step | Task | Notes |
|---|---|---|
| 8 | Scaffold `packages/domain` with `package.json`, `tsconfig.json` | Zero-dependency leaf package |
| 9 | Define taxonomy enums in `taxonomy.ts` | Source of truth for all labels |
| 10 | Define Zod schemas for `DogProfile`, `Session`, `AnalysisResult` | Shared contracts |
| 11 | Export JSON Schema from Zod schemas (build step) | Enables Python validation |
| 12 | Add `packages/domain` build + typecheck + test scripts | First package fully working |

### Day 2 — Parallel Package Scaffolding

| Task | Owner | Can Parallel? |
|---|---|---|
| Scaffold `packages/ui` with basic components | Mobile eng A | Yes |
| Scaffold `packages/api-client` with typed client stub | Mobile eng B | Yes |
| Scaffold `packages/capture` with session state machine | Mobile eng A | Yes (after domain) |
| Scaffold `packages/analytics` with event types + noop provider | Tech lead | Yes |
| Scaffold `packages/inference` with stub returning mock results | ML eng | Yes |

### Day 2–3 — Apps

| Task | Owner | Dependencies |
|---|---|---|
| Create `apps/mobile` via `npx create-expo-app` with Expo Router | Mobile eng B | domain, ui packages exist |
| Create `apps/api` with FastAPI skeleton, health endpoint | Backend eng | None |
| Set up Alembic for DB migrations | Backend eng | api skeleton exists |
| Create Pydantic models matching domain JSON Schema | Backend eng | domain JSON Schema exported |

### Day 3–4 — Integration

| Task | Owner | Notes |
|---|---|---|
| Wire `apps/mobile` to consume `packages/domain` and `packages/ui` | Mobile eng A | Verify workspace resolution works |
| Implement `/v1/sessions` CRUD in `apps/api` | Backend eng | First real endpoint |
| Create `packages/native-media` Expo module scaffold | Mobile eng B | Just the shell, no native code yet |
| Write CI workflow (lint + typecheck + test) | Tech lead | GitHub Actions |

### Day 4–5 — Mocks and First Flow

| Task | Owner | Notes |
|---|---|---|
| Implement mock analysis service returning synthetic results | Backend eng + ML eng | Unblocks mobile integration |
| Build session capture screen with mock data | Mobile eng A | End-to-end skeleton |
| Set up schema sync CI check | Tech lead | Validates TS↔Python alignment |
| Write first 3 ADRs | Tech lead | Architecture decisions documented |

### What to Mock (Do Now)

- Analysis/inference results → hardcoded realistic JSON matching `AnalysisResult` schema
- Clip upload → write to local filesystem, not S3
- Auth → static bearer token or no auth
- Push notifications → skip entirely
- On-device inference → `packages/inference/src/stub.ts` returns mock

### What to Defer

- `packages/native-dog-ml` — no on-device ML in MVP
- `apps/web-admin` — not needed until labeling workflow matures
- Real ML model integration — stubs are sufficient for mobile/backend development
- S3 upload — use local filesystem first
- Payment/subscription — not MVP
- Multi-dog detection — MVP is single dog
- Background audio processing — MVP is foreground sessions only

---

## 5. Initial Contracts

### Taxonomy Types

```typescript
// packages/domain/src/taxonomy.ts

export const VocalizationType = {
  Bark: "bark",
  Whine: "whine",
  Growl: "growl",
  Howl: "howl",
  Yelp: "yelp",
  Pant: "pant",
  Other: "other",
} as const;
export type VocalizationType = (typeof VocalizationType)[keyof typeof VocalizationType];

export const ArousalLevel = {
  Low: "low",
  Medium: "medium",
  High: "high",
} as const;
export type ArousalLevel = (typeof ArousalLevel)[keyof typeof ArousalLevel];

export const Valence = {
  Positive: "positive",
  Neutral: "neutral",
  Negative: "negative",
} as const;
export type Valence = (typeof Valence)[keyof typeof Valence];

export const LikelyState = {
  Alert: "alert",
  Play: "play",
  AttentionSeeking: "attention-seeking",
  Frustration: "frustration",
  Distress: "distress",
  Discomfort: "discomfort",
  Uncertain: "uncertain",
} as const;
export type LikelyState = (typeof LikelyState)[keyof typeof LikelyState];

export const InsufficientSignalFlag = {
  AudioTooQuiet: "audio-too-quiet",
  AudioTooNoisy: "audio-too-noisy",
  NoDogDetected: "no-dog-detected",
  MultipleDogs: "multiple-dogs-detected",
  SessionTooShort: "session-too-short",
  LowConfidence: "low-overall-confidence",
} as const;
export type InsufficientSignalFlag =
  (typeof InsufficientSignalFlag)[keyof typeof InsufficientSignalFlag];
```

### Core Domain Schemas

```typescript
// packages/domain/src/schemas/dogProfile.ts
import { z } from "zod";

export const DogProfileSchema = z.object({
  id: z.string().uuid(),
  ownerId: z.string().uuid(),
  name: z.string().min(1).max(100),
  breed: z.string().max(100).optional(),
  approximateAgeMonths: z.number().int().positive().optional(),
  weightKg: z.number().positive().optional(),
  knownConditions: z.array(z.string()).default([]),
  notes: z.string().max(2000).optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type DogProfile = z.infer<typeof DogProfileSchema>;

export const CreateDogProfileSchema = DogProfileSchema.omit({
  id: true,
  ownerId: true,
  createdAt: true,
  updatedAt: true,
});

export type CreateDogProfile = z.infer<typeof CreateDogProfileSchema>;
```

```typescript
// packages/domain/src/schemas/session.ts
import { z } from "zod";

export const SessionStatus = {
  Active: "active",
  Processing: "processing",
  Complete: "complete",
  Failed: "failed",
  Cancelled: "cancelled",
} as const;

export const CaptureMode = {
  AudioOnly: "audio-only",
  AudioVideo: "audio-video",
} as const;

export const SessionSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  dogProfileId: z.string().uuid(),
  status: z.nativeEnum(SessionStatus),
  captureMode: z.nativeEnum(CaptureMode),
  startedAt: z.string().datetime(),
  endedAt: z.string().datetime().nullable(),
  durationMs: z.number().int().nonnegative().nullable(),
  clipStorageKey: z.string().nullable(),
  deviceInfo: z.object({
    platform: z.enum(["ios", "android"]),
    osVersion: z.string(),
    deviceModel: z.string(),
  }),
  createdAt: z.string().datetime(),
});

export type Session = z.infer<typeof SessionSchema>;
```

```typescript
// packages/domain/src/schemas/analysis.ts
import { z } from "zod";
import {
  VocalizationType,
  ArousalLevel,
  Valence,
  LikelyState,
  InsufficientSignalFlag,
} from "../taxonomy";

export const VocalizationDetectionSchema = z.object({
  type: z.nativeEnum(VocalizationType),
  confidence: z.number().min(0).max(1),
  startOffsetMs: z.number().int().nonnegative(),
  endOffsetMs: z.number().int().nonnegative(),
});

export const BodyLanguageCueSchema = z.object({
  cue: z.string(),
  confidence: z.number().min(0).max(1),
  frameTimestampMs: z.number().int().nonnegative().optional(),
});

export const BehaviorEstimateSchema = z.object({
  likelyState: z.nativeEnum(LikelyState),
  confidence: z.number().min(0).max(1),
  arousal: z.nativeEnum(ArousalLevel),
  valence: z.nativeEnum(Valence),
});

export const AnalysisResultSchema = z.object({
  id: z.string().uuid(),
  sessionId: z.string().uuid(),
  modelVersion: z.string(),
  createdAt: z.string().datetime(),

  vocalizations: z.array(VocalizationDetectionSchema),
  bodyLanguageCues: z.array(BodyLanguageCueSchema),

  primaryEstimate: BehaviorEstimateSchema,
  alternativeEstimates: z.array(BehaviorEstimateSchema).max(3),

  overallConfidence: z.number().min(0).max(1),
  insufficientSignalFlags: z.array(z.nativeEnum(InsufficientSignalFlag)),

  evidence: z.array(z.string()).min(1),
  suggestedNextStep: z.string().nullable(),

  disclaimer: z.literal(
    "This is a behavioral estimate, not a diagnosis. It is not veterinary advice. When in doubt, consult a veterinarian or certified animal behaviorist."
  ),
});

export type AnalysisResult = z.infer<typeof AnalysisResultSchema>;
export type BehaviorEstimate = z.infer<typeof BehaviorEstimateSchema>;
export type VocalizationDetection = z.infer<typeof VocalizationDetectionSchema>;
```

### API Endpoints for MVP

| Method | Path | Purpose | Request | Response |
|---|---|---|---|---|
| `POST` | `/v1/auth/register` | Register user | `{ email, password }` | `{ token, userId }` |
| `POST` | `/v1/auth/login` | Login | `{ email, password }` | `{ token, userId }` |
| `GET` | `/v1/dog-profiles` | List user's dogs | — | `DogProfile[]` |
| `POST` | `/v1/dog-profiles` | Create dog profile | `CreateDogProfile` | `DogProfile` |
| `PATCH` | `/v1/dog-profiles/:id` | Update dog profile | `Partial<CreateDogProfile>` | `DogProfile` |
| `POST` | `/v1/sessions` | Start a session | `{ dogProfileId, captureMode }` | `Session` |
| `PATCH` | `/v1/sessions/:id` | End/update session | `{ status, endedAt }` | `Session` |
| `GET` | `/v1/sessions` | List user sessions | `?dogProfileId&limit&offset` | `Session[]` |
| `GET` | `/v1/sessions/:id` | Get session detail | — | `Session` |
| `POST` | `/v1/sessions/:id/clips` | Upload audio/video clip | multipart file | `{ clipId, storageKey }` |
| `POST` | `/v1/sessions/:id/analyze` | Trigger analysis | — | `AnalysisResult` |
| `GET` | `/v1/sessions/:id/analysis` | Get analysis result | — | `AnalysisResult` |
| `POST` | `/v1/sessions/:id/feedback` | Owner feedback on result | `{ accurate: bool, notes? }` | `{ ok }` |
| `GET` | `/v1/health` | Health check | — | `{ status, version }` |

All responses are wrapped in:

```typescript
type ApiResponse<T> = {
  data: T;
  meta?: { page?: number; total?: number };
};

type ApiError = {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
};
```

---

## 6. MVP Backlog — First 20 Engineering Tasks

### Shared / Foundation

| # | Task | Owner | Depends On | Parallel? |
|---|---|---|---|---|
| 1 | **Init monorepo** — root config, pnpm, turbo, tsconfig, linting | Tech lead | — | Kickoff |
| 2 | **Scaffold `packages/domain`** — taxonomy enums, Zod schemas, JSON Schema export | Tech lead | #1 | After #1 |
| 3 | **Write AGENTS.md** — shared agent rules, with links to README and contributor guidance | Tech lead | #1 | Yes, with #2 |
| 4 | **CI pipeline** — GitHub Actions for lint, typecheck, test on PRs | Tech lead | #1 | Yes, with #2 |

### Mobile

| # | Task | Owner | Depends On | Parallel? |
|---|---|---|---|---|
| 5 | **Create `apps/mobile`** — Expo app with Router, tab navigation skeleton | Mobile A | #1 | After #1 |
| 6 | **Scaffold `packages/ui`** — ConfidenceBar, StateLabel, SafetyDisclaimer stubs | Mobile A | #2 | After #2 |
| 7 | **Scaffold `packages/capture`** — session state machine (start/stop/recording states) | Mobile B | #2 | After #2 |
| 8 | **Permission flow** — camera + mic permission request with graceful denial handling | Mobile B | #5 | After #5 |
| 9 | **Session capture screen** — record button, timer, status indicators, stop → results | Mobile A | #5, #6, #7 | After deps |
| 10 | **Results display screen** — render `AnalysisResult` with confidence bars, evidence, disclaimer | Mobile A | #6, #2 | After deps |
| 11 | **Dog profile CRUD screens** — create/edit dog profile, wire to API client | Mobile B | #5, #12 | After deps |
| 12 | **Scaffold `packages/api-client`** — typed fetch wrapper, endpoint stubs | Mobile B | #2 | After #2 |

### Backend

| # | Task | Owner | Depends On | Parallel? |
|---|---|---|---|---|
| 13 | **Create `apps/api`** — FastAPI skeleton, health endpoint, CORS, error handling | Backend eng | — | Day 1, parallel with #1 |
| 14 | **DB setup** — Alembic, initial migration (users, dog_profiles, sessions tables) | Backend eng | #13 | After #13 |
| 15 | **Session + DogProfile CRUD endpoints** — full REST for sessions and profiles | Backend eng | #14 | After #14 |
| 16 | **Clip upload endpoint** — multipart upload → local filesystem (S3 later) | Backend eng | #14 | After #14, parallel with #15 |
| 17 | **Mock analysis endpoint** — `/sessions/:id/analyze` returns realistic fake `AnalysisResult` | Backend eng + ML eng | #15 | After #15 |

### ML Stub

| # | Task | Owner | Depends On | Parallel? |
|---|---|---|---|---|
| 18 | **Scaffold `/ml`** — Python project with pyproject.toml, directory structure, README | ML eng A | — | Day 1, parallel |
| 19 | **Mock inference service** — Python function that returns structured `AnalysisResult` from audio features | ML eng A | #2 (JSON Schema) | After #2 |
| 20 | **Scaffold `packages/inference`** — TS stub that calls API or returns mock locally | ML eng B | #2 | After #2 |

### Infra / Docs / QA (Woven In)

These are embedded in the tasks above but have explicit deliverables:

- **Infra**: CI workflow (#4), schema sync check script (part of #4)
- **Docs**: AGENTS.md (#3), first 3 ADRs (Tech lead, Day 4–5), behavior taxonomy doc (ML eng + advisor)
- **QA**: Test plan template, device matrix doc (QA eng, Day 3–4, parallel with all other work)

### Parallelism Map — Week 1

```
Day 1:  Tech lead(#1) ─── Backend(#13) ─── ML eng(#18)
                 │
Day 2:  TL(#2,#3,#4)  Mobile A(#5)  Mobile B(#5)  Backend(#14)  ML(#19)
             │              │              │              │
Day 3:  TL(#4)    Mob A(#6,#9)  Mob B(#7,#8,#12)  BE(#15,#16)  ML(#20)
                       │              │              │
Day 4:            Mob A(#9,#10)  Mob B(#11)     BE(#17)
                                                    │
Day 5:  Integration testing ── ADRs ── QA test plan
```

---

## 7. Guardrails

### Product Language Rules

1. **Never say "translation."** The system estimates behavioral state — it does not translate.
2. **Always use probabilistic language.** "Likely," "may indicate," "suggests," not "means" or "is."
3. **Every analysis result must include a disclaimer.** The literal string is hardcoded in the schema.
4. **Confidence below 0.4 must trigger an "uncertain" label.** Never present low-confidence results as definitive.
5. **Never make medical claims.** "Possible discomfort" is acceptable; "the dog is in pain" is not.
6. **Suggested next steps are always advisory.** "Consider consulting a vet" not "take to vet immediately."
7. **Insufficient signal flags are user-visible.** If audio is too noisy, tell the user — don't guess.

### Privacy and Safety Rules

1. **Camera and mic are session-scoped.** Capture starts only on explicit user action, stops when session ends.
2. **No background audio capture.** The app must not access the mic when not in an active session.
3. **Clip retention is user-controlled.** Users can delete their clips. Deletion is hard delete from storage.
4. **Clip upload requires explicit consent per session.** The app must ask before uploading.
5. **Analytics events must never contain audio/video content.** Only metadata (duration, session count, etc.).
6. **Dog profiles contain no PII beyond the dog's name.** No owner photos, no location.
7. **All API endpoints require authentication.** No anonymous access.
8. **Upload endpoints validate file type and size.** Max 60s audio, max 30s video for MVP.
9. **GDPR/CCPA deletion endpoint required before launch.** Can be deferred past scaffold, but must exist before beta.

### Repo Hygiene Rules

1. **All packages must have a `README.md`** explaining purpose, ownership, and how to develop locally.
2. **`packages/domain` changes require tech lead review.** Schema changes affect every consumer.
3. **No cross-app imports.** `apps/mobile` and `apps/api` never import from each other.
4. **Workspace dependency versions use `workspace:*`.** Not pinned versions.
5. **Python dependencies managed by `uv` (or `poetry`) in `/ml` and `apps/api`.** Not npm.
6. **`.env` files are never committed.** `.env.example` is always up to date.
7. **PR descriptions must note which packages are affected.** PR template enforces this.
8. **Conventional commits enforced** via commitlint in CI.

### Testing Minimums

| Package | Minimum | Type |
|---|---|---|
| `packages/domain` | 100% of schema exports | Unit (Zod parse/reject) |
| `packages/api-client` | Happy path per endpoint | Unit (mocked fetch) |
| `packages/capture` | State transitions | Unit |
| `apps/api` | Every endpoint, happy + error | Integration (test DB) |
| `apps/mobile` | Critical flows | E2E (Detox or Maestro, deferred to month 2) |

### Team Collaboration Rules

1. **Schema changes go through RFC.** A 1-paragraph description in a PR comment before merge.
2. **Backend and mobile coordinate via API contract first.** Agree on request/response shapes before implementing.
3. **ML team publishes model input/output contracts** before mobile/backend integrate.
4. **Weekly 30-min sync** between mobile lead, backend, and ML to catch contract drift early.
5. **Canine behavior advisor reviews** any change to taxonomy, label text, or user-facing interpretation language.
6. **Privacy review** for any new data collection, storage, or analytics event.

---

## 8. Immediate Next Actions

After reading this blueprint, do these five things:

1. **Create the monorepo skeleton.** Run the scaffolding for root configs, `packages/domain`, and the pnpm workspace. Use Claude Code with "scaffold it" to generate every file.

2. **Write `AGENTS.md`.** This is the shared instruction file for AI agents. Keep agent-specific rules here and link to `README.md` for project details and commands and `CONTRIBUTING.md` for PR workflow.

3. **Share the `packages/domain` schemas with the backend engineer.** They need the JSON Schema exports to start building Pydantic models. This is the critical path — backend and mobile both depend on it.

4. **Have each engineer clone, run `pnpm install`, and run `turbo build`.** Verify the workspace graph resolves correctly before anyone starts feature work.

5. **Write ADR-001 (monorepo structure) and ADR-002 (cross-language schema sync).** These two decisions will be questioned later; writing them down now saves hours of re-debate.

---

## Appendices

### Appendix A: Root `package.json` Scripts

```jsonc
{
  "name": "@unbundle/root",
  "private": true,
  "packageManager": "pnpm@9.15.4",
  "engines": {
    "node": ">=24.0.0"
  },
  "scripts": {
    "build": "turbo run build",
    "dev": "turbo run dev",
    "dev:mobile": "turbo run dev --filter=@unbundle/mobile-app",
    "dev:api": "cd apps/api && uvicorn app.main:app --reload",
    "lint": "turbo run lint",
    "lint:fix": "turbo run lint -- --fix",
    "typecheck": "turbo run typecheck",
    "test": "turbo run test",
    "test:api": "cd apps/api && pytest",
    "clean": "turbo run clean && rm -rf node_modules",
    "format": "prettier --write \"**/*.{ts,tsx,js,json,md}\"",
    "format:check": "prettier --check \"**/*.{ts,tsx,js,json,md}\"",
    "schema:export": "turbo run schema:export --filter=@unbundle/domain",
    "schema:check": "bash infra/ci/schema-sync-check.sh",
    "prepare": "husky"
  }
}
```

### Appendix B: `turbo.json`

```jsonc
{
  "$schema": "https://turbo.build/schema.json",
  "globalDependencies": ["tsconfig.base.json"],
  "globalEnv": ["NODE_ENV", "CI"],
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**", ".expo/**"],
      "inputs": ["src/**", "tsconfig.json", "package.json"]
    },
    "typecheck": {
      "dependsOn": ["^build"],
      "inputs": ["src/**", "tsconfig.json"]
    },
    "lint": {
      "dependsOn": ["^build"],
      "inputs": ["src/**", ".eslintrc.*"]
    },
    "test": {
      "dependsOn": ["^build"],
      "outputs": ["coverage/**"],
      "inputs": ["src/**", "tests/**", "*.test.*"]
    },
    "dev": {
      "dependsOn": ["^build"],
      "cache": false,
      "persistent": true
    },
    "clean": {
      "cache": false
    },
    "schema:export": {
      "dependsOn": ["build"],
      "outputs": ["dist/json-schema/**"]
    }
  }
}
```

### Appendix C: Workspace Layout

```yaml
# pnpm-workspace.yaml
packages:
  - "apps/*"
  - "packages/*"
```

```jsonc
// tsconfig.base.json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "lib": ["ES2022"],
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "composite": true,
    "noUncheckedIndexedAccess": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true
  },
  "exclude": ["node_modules", "dist"]
}
```

### Appendix D: First ADRs to Write

| ADR | Title | Key Decision |
|---|---|---|
| ADR-001 | Monorepo structure and workspace boundaries | pnpm workspaces + Turborepo; `/ml` outside pnpm; package dependency rules |
| ADR-002 | Cross-language schema synchronization | TypeScript/Zod as source of truth → JSON Schema export → CI validation of Python Pydantic models |
| ADR-003 | Audio-first capture architecture | Mic is primary signal; video is optional supporting evidence; no background capture |
| ADR-004 | Probabilistic output framing | Confidence-scored structured outputs only; no "translation" language; mandatory disclaimers |
| ADR-005 | Privacy-by-design for media capture | Session-scoped capture, explicit upload consent, user-controlled deletion, no PII in analytics |

### Appendix E: Package Ownership Map

| Package / App | Primary Owner | Reviewer |
|---|---|---|
| `packages/domain` | Tech lead | ML eng (taxonomy), Backend (API shapes) |
| `packages/ui` | Mobile eng A | Designer |
| `packages/api-client` | Mobile eng B | Backend eng |
| `packages/capture` | Mobile eng A | Tech lead |
| `packages/inference` | ML eng A | Tech lead |
| `packages/analytics` | Tech lead | Privacy advisor |
| `packages/native-media` | Mobile eng B | Tech lead |
| `apps/mobile` | Mobile eng A + B | Designer, QA |
| `apps/api` | Backend eng | Tech lead |
| `/ml` | ML eng A + B | Canine behavior advisor |
| `/infra` | Tech lead | Backend eng |
| `/docs` | Product lead | All |

### Appendix F: First-Month Work Split

#### Week 1: Scaffold

| Role | Focus |
|---|---|
| Tech lead | Monorepo setup, domain package, CI, AGENTS.md, ADRs |
| Mobile A | Expo app init, tab navigation, UI package stubs |
| Mobile B | Capture package, permission flow, API client scaffold |
| Backend | FastAPI skeleton, DB schema, session CRUD |
| ML eng A | `/ml` scaffold, mock inference service |
| ML eng B | `packages/inference` stub, taxonomy review with advisor |
| Designer | Screen flows, component specs for results + session |
| QA | Device matrix, test plan template, manual smoke testing |

#### Week 2: First Vertical Slice

| Role | Focus |
|---|---|
| Tech lead | Schema sync CI, code review, unblock integration issues |
| Mobile A | Session capture screen (record → stop → view results) |
| Mobile B | Dog profile screens, API client integration |
| Backend | Clip upload endpoint, mock analysis endpoint, auth stub |
| ML eng A | Audio feature extraction pipeline (Python, offline) |
| ML eng B | Labeling tool exploration, dataset structure |
| Designer | Results screen refinement, confidence visualization |
| QA | First smoke test of capture → mock result flow |

#### Week 3: Integration

| Role | Focus |
|---|---|
| Tech lead | Performance baseline, dependency audit, review backlog |
| Mobile A + B | End-to-end: capture → upload → analyze → display results |
| Backend | Real S3 upload, background job for analysis, error handling |
| ML eng A + B | First real model prototype (even if accuracy is low) |
| Designer | Error states, empty states, onboarding flow |
| QA | Regression suite, edge case testing (no mic, denied permissions) |

#### Week 4: Polish + Demo

| Role | Focus |
|---|---|
| All | Bug fixes, demo prep, first internal release |
| Tech lead | Release process, versioning strategy |
| Backend | Rate limiting, basic monitoring |
| ML | Model evaluation framework, baseline metrics |
| QA | Full device matrix test, release checklist |

### Appendix G: PR / Branch Conventions

#### Branch Naming

```
<type>/<ticket-id>-<short-slug>
```

Types: `feat`, `fix`, `chore`, `docs`, `refactor`, `test`, `infra`

Examples:
- `feat/UNB-12-session-capture-screen`
- `fix/UNB-34-mic-permission-crash`
- `chore/UNB-5-ci-pipeline`

#### Branch Strategy

- **`main`** — always deployable, protected, requires PR + 1 approval
- **`develop`** — *not used*. Trunk-based development. Feature branches merge to `main`.
- **Short-lived feature branches** — merge within 1–3 days. No long-lived branches.
- **Release tags** — `v0.1.0`, `v0.2.0`, etc. Tagged on `main`.

#### PR Rules

- PR title follows conventional commit format: `feat(capture): add session recording flow`
- PR description uses template (summary, affected packages, test plan, screenshots if UI)
- Max 400 lines changed per PR (soft limit — encourages small, reviewable PRs)
- At least 1 approval required; 2 for `packages/domain` changes
- CI must pass (lint + typecheck + test)
- Squash merge to `main` (clean linear history)

#### CODEOWNERS

```
# .github/CODEOWNERS
*                           @tech-lead
packages/domain/            @tech-lead
packages/ui/                @mobile-team
packages/capture/           @mobile-team
packages/api-client/        @mobile-team @backend-eng
packages/inference/         @ml-team
packages/analytics/         @tech-lead
packages/native-media/      @mobile-team
apps/mobile/                @mobile-team
apps/api/                   @backend-eng
ml/                         @ml-team
infra/                      @tech-lead
docs/taxonomy/              @ml-team
docs/privacy/               @tech-lead
```
