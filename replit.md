# Mizan | ميزان

An English/Arabic Emirati wedding planner with a connected profile quiz, wedding checklist, budgets, fictional vendor discovery, digital invitations and guest RSVPs.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm --filter @workspace/mizan run dev` — frontend (use the managed workflow for PORT and BASE_PATH)
- For local dev, the frontend proxies `/api` to `API_SERVER_PORT` (defaults to 5000). If macOS AirPlay occupies that port, run the API on 5100 and set `API_SERVER_PORT=5100` for Vite.
- `pnpm --filter @workspace/scripts run test:mizan-chat` — exercise the live Mizan chat endpoint (requires an AI API key and a running API server)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Optional AI env: `OPENAI_API_KEY` enables Mizan AI; `OPENAI_BASE_URL` selects an OpenAI-compatible provider; `MIZAN_AI_MODEL` defaults to `gpt-4o-mini`. Replit AI Integrations are also supported through `AI_INTEGRATIONS_OPENAI_API_KEY` and `AI_INTEGRATIONS_OPENAI_BASE_URL`. Without a key, chat uses the deterministic local fallback.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/mizan/src/` — frontend, local demo persistence and bilingual UI.
- `artifacts/api-server/src/lib/mizan.ts` — deterministic illustrative financial analysis.
- `artifacts/api-server/src/routes/invitations.ts` — invitation ownership, public invitation reads and RSVP/guest API.
- `lib/db/src/schema/` — persistent invitations/events and guest records.
- `lib/api-spec/openapi.yaml` — API contract; regenerate clients after edits.
- `attached_assets/Pasted--MIZAN-Build-the-Core-Wedding-Planning-MVP-I-want-you-t_1793790184838.txt` — current product brief (supersedes original broader brief).

## Architecture decisions

- Preserve existing browser-local planning state during migration; invitations and guest RSVPs use PostgreSQL so a public guest response reaches the couple's browser.
- No account signup is required for this demo. An unguessable HttpOnly browser cookie scopes invitation ownership; only its hash is stored. Clearing cookies loses this browser's editing access. Public invitation UUIDs permit viewing and submitting an RSVP, never listing other guests.
- A per-response UUID permits a guest to update their own RSVP without duplicates. It is not included in private guest-list responses.
- No paid APIs are required for the demo: Mizan AI uses an optional server-side OpenAI-compatible API and falls back to local deterministic policy logic when no key is configured or the provider is unavailable. The legacy `/mizan/assistant` endpoint remains available.

## Product

See `.agents/memory/core-mvp-scope.md` for the current scope and exclusions. Profile/settings are subordinate controls, not extra major navigation modules.

## User preferences

- All financial figures, vendors, ratings, support benefits, eligibility and deadlines must be clearly fictional SAMPLE/ILLUSTRATIVE data. Never imply real UAE government support, real vendor booking, or real payment capability.
- Mahr is distinct from vendor expenses. Do not assign financial responsibilities based on bride/groom gender.

## Gotchas

- Preserve the OpenAPI title `Api`; run codegen after contract changes.
- Use existing managed artifact workflows, not root `pnpm dev` or replacement services.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
