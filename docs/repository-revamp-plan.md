# Repository readability and structure plan

## Implementation status

The `codex/repository-revamp` integration branch merges the preserved snapshot,
current main and the M5 tip identified below. The incomplete marketing
stylesheet was restored to the matching main version; its alternative remains
in the preservation commit. The 26 numbered Go continuation files have been
renamed without changing their contents, the marketing home styles have semantic
names, and an architecture map and filename check have been added.

The theme contract now passes and the light-theme browser flow passes across
settings, tasks and board. Literal colors and locally forced dark controls were
reconciled with the shared tokens; browser verification uses a separate database.
HTTP and board command files have been split further by capability. A formatted
AST comparison found all 93 original account function bodies unchanged by its
split; the subsequent board and HTTP splits also preserved their function bodies.
The M6 desktop and mobile browser journey passes after its stale picker, action
selectors and save synchronization were updated.

The remaining numbered frontend style names have been replaced with descriptive
names; an unreferenced task-detail stylesheet was removed. A unit check now
prevents numbered style identifiers from returning.

This is not yet merge-ready. Several Go files still combine responsibilities.
Progression V2 needs a product review against its plan and migration behavior;
the passing tests alone do not establish that it is complete. Complete the full
browser and deployment checks, inspect both themes visually, and review the
integration with the team before promoting it. Recheck remote tips first.
The 2026-11-30 browser run was stopped after failures surfaced in board
scenario, board membership, task-list, and onboarding cases. Some tests still
target controls that have changed; other failures need behavioral investigation.
Do not treat the partial run as certification.

## Starting point and decisions

The preserved working tree is commit `489d725`, based on M5 commit `79aa715`. The remote M5 branch advanced to `85f825d`; remote `main` advanced independently to `6ff7d2a` (observed 2026-11-29). Neither the snapshot nor M5 is established as the latest releasable product state merely by commit date. Preserve both histories and reconcile them on a review branch based on current `main`; do not force-push or deploy the snapshot. Check current remote tips again when starting.

The snapshot combines account file moves, progression/quest V2, config edits, and an unfinished marketing stylesheet. Go tests pass, but marketing typecheck fails: `HomeRoute.tsx` imports names removed from `HomeRoute.styles.ts`. Decide whether to complete that redesign or restore the matching prior stylesheet, preserving the other version for review. Review the progression config and existing V2 plan separately before treating them as finished. M5 contains additional theme and deployment work; compare its changes with main, including the Solid/Vite migration, before integrating. Resolve behavior and generated assets deliberately and run the gates below. Keep the preservation branch until the team confirms nothing is missing.

The older `docs/refactor-plan.md` proposes moving business rules into TypeScript, while the README says Go is authoritative for durable state. Resolve that architectural disagreement explicitly before changing ownership. This plan assumes no behavior or ownership change during the readability work.

## Working rules

- One small, reviewable change per capability. Separate pure renames/moves from behavior changes; retain Git rename history where possible.
- Name files for their responsibility, never their sequence: `server.go` may contain server setup; other files should describe their handlers or middleware. Avoid `service_01.go`, `quests_02.go`, and `style1` names. Keep Go `_test.go` and platform/build suffix conventions.
- Group by cohesive domain first, then by responsibility. Start by renaming within an existing Go package; a folder creates a new package and changes visibility and imports. Extract packages only when a stable boundary and dependency direction are clear. Avoid circular dependencies and catch-all `utils` packages.
- Preserve API routes, persisted data, configuration compatibility, and server-authoritative rules unless a separately reviewed migration says otherwise. Document intentional exceptions.

## Stages

1. **Establish a trustworthy baseline.** Reconcile current main, M5 and the preserved snapshot on a separate integration branch. Record each change's purpose and disposition; repair the marketing mismatch and review V2 behavior. Run Go tests, web typechecks and builds, and relevant browser tests. Record failures and environment requirements. Identify whether checked-in `web/dist` and marketing build artifacts are required for embedding or deployment before changing them.
2. **Make a map.** Update the README's tree and developer setup against the actual repo (including the real migration location). Add a short architecture map covering entry points, request flow, domains, persistence, client and marketing apps, configuration, and generated assets. Link to current specs and label historical plans and audits with their status. Document owners or contacts where known.
3. **Rename backend files by responsibility.** Inventory declarations and call paths first. In `internal/httpapi`, map `server_01.go` through `server_08.go` to the routes and middleware they implement; reserve `server.go` for composition/lifecycle. In `internal/board`, group stack commands, task commands, decks, world/day, quests, progression and state helpers into descriptive files; split mixed files by cohesive declarations. Apply the same approach to `internal/taskmanagercompat/service_01.go` through `_03.go`, quest and gameplay config files. Finish reviewing the already-started account split for lost or duplicated behavior. Keep same-package tests close to the behavior and use descriptive test names.
4. **Evaluate package boundaries.** Draw actual dependencies and public APIs. Consider board subpackages for independent rules or value types only after identifying shared state, unexported helpers, and cycles. Keep command orchestration and transaction boundaries explicit. Move persistence or transport only where it reduces coupling; do not create directories just to shorten a file list.
5. **Clarify frontend organization.** Map client routes, features, contexts and API boundaries; make route files composition points when that improves navigation. Replace numbered CSS exports with semantic names tied to their component, and colocate styles and tests where useful. Handle the marketing redesign as a separate behavior/visual change, with responsive and accessibility review.
6. **Guard the result.** Add lightweight conventions to CONTRIBUTING: naming examples, where new code belongs, package boundaries, and how to run checks. Add an automated check for newly introduced numeric continuation filenames, with explicit exceptions for legitimate version, platform, migration, and test fixtures. Prefer review of cohesion over an arbitrary line-count limit. Update links and diagrams as files move.

## Verification and completion

For every move, run focused tests and compare behavior; at integration boundaries run `go test ./...`, web typecheck and production builds, and relevant unit and Playwright flows for authentication, tasks, boards, quests, teams, billing, and marketing. Use existing fixtures to check configuration, persistence and migration compatibility. Test deployment packaging and embedded assets where affected. Capture baseline and final results in the PR, noting pre-existing failures and manual checks.

Done means a teammate can find a handler or rule by capability, numbered continuation filenames and anonymous style names have been addressed or explicitly excepted, documented architecture matches implementation, and the agreed checks pass without unreviewed behavior changes. Land in small PRs after the integration baseline is accepted; do not couple the entire revamp to one large rewrite.
