# Architecture map

Donegeon combines task management with a board game. Durable task and board
rules live in Go; browser-side previews and interactions are not authoritative.
The earlier [refactor plan](refactor-plan.md) is historical and its proposed
transfer of rule ownership to TypeScript is not the current architecture.

## Request path

`main.go` calls `cmd/donegeon`, which reads configuration, initializes the
database and services, runs migrations, and constructs the HTTP server.
`internal/httpapi` registers routes and adapts HTTP requests to services.
`internal/account` handles identity, workspaces, membership and billing state;
`task` and `project` own productivity data; `board` owns board commands, quest
and progression rules; `quickadd` parses task input; `calendar` handles provider
connections; and `taskmanagercompat` implements compatibility actions. SQL
queries and embedded migrations are in `internal/database`. The repositories
use SQLite or Turso. Session and tenant context carry access scope through calls.

`internal/board` currently shares `State`, `Service`, and package-private helpers
across command, deck, quest and progression files. Extracting subpackages now
would require new public interfaces or cycles; first separate cohesive rules and
define their inputs and outputs. HTTP handlers depend on domain services, not the
other way around. File names describe the principal contents; files with multiple
names in their title are candidates for a future focused split.

## Browser and deployment

`web/apps/client` is the authenticated Solid application: `routes` compose pages,
`page` and `context` manage application state, `features` and `domain` hold
feature logic, and `components` render controls. `web/apps/marketing` is the
public site. Both use npm workspaces and the root `web` scripts. `infra` contains
SST infrastructure; `scripts` and `Taskfile.yml` hold operational commands.

The Go binary embeds the client assets through `web/dist/embed.go`, including
the manifest and service worker. Build and packaging changes must preserve those
files. Marketing output is deployed separately; inspect the deployment workflow
before changing tracked artifacts. Runtime settings come from environment files
and `donegeon_config.yml`; `docs/quests.yaml` describes quest configuration.

The [repository revamp plan](repository-revamp-plan.md) records the integration
history and follow-up work. `docs/specs` contains product specifications;
`docs/audits` contains time-specific audit evidence, not a current architecture
contract. See CONTRIBUTING for setup and verification commands.
