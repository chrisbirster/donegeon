# Donegeon Progression, Quest, Booster Pack, Blueprint, and Codex V2 Plan

## Purpose

This document is the implementation plan for upgrading Donegeon's progression/configuration system after comparing the current Donegeon gameplay and quest configs against the progression patterns used by Stacklands.

This is **not** a request to clone Stacklands. The goal is to preserve Donegeon's task-management mechanics while adopting the strongest progression ideas:

- permanent tutorial/story quests instead of real-calendar-week gating,
- quest-driven deck unlocks,
- slot-based booster packs rather than one giant RNG pool,
- one-time knowledge discoveries ("Blueprints"),
- a Cardopedia-style Donegeon Codex,
- deterministic and fully validated configuration references,
- daily/weekly/boss quests layered on top of permanent progression,
- tests that make these behaviors executable specifications.

The existing Donegeon domain/game tests remain authoritative. Do not rewrite working task, stack, recurrence, stamina, resource, zombie, or board behavior merely to fit this plan.

---

# 1. Codex instructions

Before editing anything:

1. Inspect the existing repository.
2. Locate the actual files that correspond to:
   - canonical gameplay config,
   - quest/story config,
   - config parser/types,
   - deck draw logic,
   - quest evaluation logic,
   - reward application,
   - persistent player/board progression state,
   - modifier/card catalogs,
   - existing tests.
3. Map the conceptual filenames in this document to the real repo paths.
4. Run the full existing test suite and record the baseline.
5. Do not delete or weaken existing tests.
6. Implement this plan incrementally.
7. Add the tests described in each phase **before or alongside** the production change.
8. Do not change a test simply because the implementation does not pass it.
9. Run the target tests after every phase.
10. Run the entire test suite before declaring the work complete.

The final implementation must be deterministic under a seeded RNG.

---

# 2. Current config problems that must be fixed

## 2.1 Real-week feature gating

Important product features are currently tied to calendar weeks. Replace those gates with **permanent story progression quests** that players complete at their own pace.

Real-world week numbers may still drive:

- seasonal flavor text,
- rotating challenges,
- boss encounters,
- optional events,
- bonus rewards.

They must **not** be the sole gate for essential product functionality.

## 2.2 Missing/orphan unlock references

The quest config references unlocks that are not represented by the current canonical gameplay config, including:

- `deck.maintenance`,
- `routine_farm`,
- system features without a central feature catalog.

Required V2 behavior:

- remove `deck.maintenance` unless a real Maintenance deck is implemented,
- remove `routine_farm` unless Donegeon intentionally adds a building system,
- define a `system_features` catalog for every feature quests can unlock,
- reject orphan references during config validation.

## 2.3 Modifier ID mismatch

Current config uses multiple IDs for overlapping concepts:

- `recurring`,
- `recurring_contract`,
- `next_action`,
- `deadline_pin`,
- `schedule_token`,
- `context_filter`,
- `importance_seal`,
- `mod.next_action`.

V2 canonical modifier IDs are:

- `deadlinePin`
- `recurrence`
- `nextAction`
- `scheduled`

### Required migration table

| Legacy ID | V2 canonical ID / action |
|---|---|
| `recurring` | `recurrence` |
| `recurring_contract` | `recurrence` |
| `next_action` | `nextAction` |
| `mod.next_action` | `nextAction` |
| `deadline_pin` | `deadlinePin` |
| `schedule_token` | `scheduled` |
| `context_filter` | remove from modifier pools; optionally reintroduce later as a Blueprint/system rule |
| `importance_seal` | remove from modifier pools; priority is task data, not a supported V2 modifier |

Do not maintain multiple permanent aliases in the final runtime model.

## 2.4 Contradictory `nextAction` uniqueness rules

Replace the conflicting duplicate/global-unique rules with:

```yaml
modifiers:
  max_per_task: 4
  allow_duplicate_types: false
```

There is no global uniqueness rule for `nextAction`.

Different tasks may each have one `nextAction`.

## 2.5 Reward schema mismatch

Normalize reward tables so they use the same card schemas as normal deck draws.

Replace reward-only concepts such as:

- `paper_card`,
- `ink_card`,
- `coin_card`,
- `blank_task`,
- `recurring_contract`,
- `deadline_pin`,
- `schedule_token`.

Examples:

```yaml
reward:
  kind: card
  card_type: loot
  loot_id: paper
  amount: 1
```

```yaml
reward:
  kind: card
  card_type: modifier
  modifier_type: recurrence
  amount: 1
```

```yaml
reward:
  kind: card
  card_type: blank
  amount: 1
```

`integration_core_part` must either be declared in a loot catalog or removed.

---

# 3. V2 architecture

Separate progression into four layers:

```text
PERMANENT STORY PROGRESSION
        │
        ▼
system/deck/blueprint unlocks
        │
        ├─────────────────────────────┐
        ▼                             ▼
DAILY / WEEKLY CHALLENGES        BOOSTER PACKS
repeat forever                   generate cards
        │                             │
        ▼                             ▼
rewards                       discoveries / resources
        │                             │
        └──────────────┬──────────────┘
                       ▼
                    CODEX
              permanent discovery state
```

1. **Permanent Story Quests**
   - completed once,
   - never reset,
   - unlock systems and decks.

2. **Daily/Weekly/Boss Quests**
   - repeatable/time-windowed,
   - reward resources/cards/currency,
   - do not gate essential product functionality.

3. **Booster Packs**
   - slot-based,
   - deterministic under seeded RNG,
   - unlock through story quests and optional secondary requirements.

4. **Blueprint/Codex Discovery**
   - permanent knowledge,
   - discovered once,
   - discovered Blueprints stop dropping,
   - Codex records discoveries.

---

# 4. Add a system feature catalog

Add a declared feature catalog:

```yaml
system_features:
  board_view:
    default_unlocked: true

  modifier_stacking:
    default_unlocked: false

  codex:
    default_unlocked: false

  due_dates:
    default_unlocked: false

  resource_gathering:
    default_unlocked: false

  calendar_integration:
    default_unlocked: false

  automations:
    default_unlocked: false
```

Every `kind: system_feature` unlock must resolve here.

---

# 5. Add a canonical modifier catalog

```yaml
modifiers:
  max_per_task: 4
  allow_duplicate_types: false

  catalog:
    deadlinePin:
      label: Deadline Pin
      stackable_with: [task]

    recurrence:
      label: Recurrence
      stackable_with: [task]

    nextAction:
      label: Next Action
      stackable_with: [task]

    scheduled:
      label: Scheduled
      stackable_with: [task]
```

Decks and rewards reference:

```yaml
card_type: modifier
modifier_type: recurrence
```

---

# 6. Add a loot catalog

```yaml
loot:
  items:
    coin:
      label: Coin
    parts:
      label: Parts
    paper:
      label: Paper
    ink:
      label: Ink
    gear:
      label: Gear
    blueprint_shard:
      label: Blueprint Shard
    integration_core_part:
      label: Integration Core Part
      rarity: rare
```

If `integration_core_part` is not intentionally used, omit it and remove its rewards.

---

# 7. Add Blueprints

Blueprints are persistent knowledge discoveries, not task modifiers.

## 7.1 Initial Blueprint catalog

```yaml
blueprints:
  catalog:
    blueprint.assignment:
      label: Delegation
      description: Assign a villager by stacking it with a task.

    blueprint.next_action:
      label: Next Action
      description: Mark the concrete next move for a task.

    blueprint.recurrence:
      label: Recurring Work
      description: Keep work alive across repeated occurrences.

    blueprint.deadlines:
      label: Deadlines
      description: Attach a Deadline Pin to time-sensitive work.

    blueprint.resources:
      label: Resource Gathering
      description: Assign villagers to resource nodes.

    blueprint.scheduled:
      label: Scheduled Work
      description: Connect a task occurrence to a calendar schedule.

    blueprint.automation:
      label: Automation
      description: Route or transform work automatically.
```

Only add Blueprints for implemented mechanics.

## 7.2 Discovery semantics

When a Blueprint is discovered:

- persist it,
- add it to Codex,
- record discovery once,
- emit `discover_blueprint` once,
- remove it from future Blueprint pack pools,
- use that slot's fallback pool when necessary.

Discovery must be idempotent.

## 7.3 Blueprint shards

Keep `blueprint_shard` as rare loot only if its purpose is explicit.

Do not make a shard itself count as Blueprint discovery.

---

# 8. Add the Donegeon Codex

Persistent state should represent discovered cards and Blueprints.

Conceptual shape:

```ts
type DiscoveryState = {
  cards: Record<string, {
    discoveredAt: string;
  }>;

  blueprints: Record<string, {
    discoveredAt: string;
  }>;
};
```

Config:

```yaml
codex:
  categories:
    - task
    - villager
    - modifier
    - resource
    - food
    - loot
    - blueprint
    - zombie
    - deck

  undiscovered_display:
    mode: hidden_details
    label: "???"
```

Codex must calculate known/possible totals by category.

---

# 9. Replace calendar-week story gating with permanent story quests

Add:

```yaml
story_progression:
  quests:
    - id: story.awakening
      order: 1
      ...
```

Every permanent story quest should contain:

```yaml
id:
order:
title:
description:
how_to_complete:
definition_of_done:
prerequisites:
objectives:
rewards:
unlocks:
```

Permanent story quests:

- never expire,
- do not use `time_window: this_week`,
- never reset,
- may be completed after prerequisites at any pace,
- apply rewards/unlocks exactly once.

---

# 10. Permanent story quest chain

## STORY 01 — Awakening

```yaml
id: story.awakening
order: 1
title: Awakening
objectives:
  - op: create_task
    count: 1
  - op: open_deck
    count: 1
    ref: deck.first_day
  - op: assign_villager
    count: 1
unlocks:
  - kind: deck
    id: deck.first_day
  - kind: system_feature
    id: board_view
rewards:
  - kind: currency
    currency: coin
    amount: 10
```

The objectives can occur across different days.

## STORY 02 — First Win

```yaml
id: story.first_win
order: 2
title: First Win
prerequisites:
  - story.awakening
objectives:
  - op: process_inbox_count
    count: 3
  - op: complete_task
    count: 3
unlocks:
  - kind: deck
    id: deck.humble_beginnings
  - kind: system_feature
    id: modifier_stacking
  - kind: system_feature
    id: codex
rewards:
  - kind: blueprint
    id: blueprint.assignment
```

## STORY 03 — Modifiers Appear

```yaml
id: story.modifiers_appear
order: 3
title: Modifiers Appear
prerequisites:
  - story.first_win
objectives:
  - op: apply_modifier
    ref: nextAction
    count: 1
  - op: apply_modifier
    ref: recurrence
    count: 1
unlocks:
  - kind: deck
    id: deck.seeking_wisdom
  - kind: system_feature
    id: due_dates
rewards:
  - kind: blueprint
    id: blueprint.next_action
  - kind: blueprint
    id: blueprint.recurrence
  - kind: card
    card_type: modifier
    modifier_type: deadlinePin
    amount: 1
```

## STORY 04 — Recurring Basics

```yaml
id: story.recurring_basics
order: 4
title: Recurring Basics
prerequisites:
  - story.modifiers_appear
objectives:
  - op: complete_recurring_occurrence
    count: 1
unlocks:
  - kind: deck
    id: deck.reap_sow
  - kind: system_feature
    id: resource_gathering
rewards:
  - kind: blueprint
    id: blueprint.resources
```

Acceptance criteria:

- occurrence counts as completed,
- next occurrence exists,
- existing Donegeon rule keeping assigned villager attached remains intact.

## STORY 05 — Deadlines

```yaml
id: story.deadlines
order: 5
title: Deadlines
prerequisites:
  - story.recurring_basics
objectives:
  - op: apply_modifier
    ref: deadlinePin
    count: 1
  - op: complete_task_before_deadline
    count: 1
unlocks:
  - kind: deck
    id: deck.survival
rewards:
  - kind: blueprint
    id: blueprint.deadlines
```

## STORY 06 — First Cleanup

```yaml
id: story.first_cleanup
order: 6
title: First Cleanup
prerequisites:
  - story.deadlines
objectives:
  - op: clear_zombie
    count: 1
unlocks:
  - kind: deck
    id: deck.armory
```

Do not force users to intentionally miss a real task deadline to produce the required zombie. The story/tutorial must provide a valid way to encounter one.

## STORY 07 — Stamina Matters

```yaml
id: story.stamina_matters
order: 7
title: Stamina Matters
prerequisites:
  - story.first_cleanup
objectives:
  - op: gather_resource_cycle
    count: 1
  - op: eat_food
    count: 1
```

Optional if already emitted naturally:

```yaml
- op: spend_stamina
  count: 1
```

## STORY 08 — Knowledge Is Power

```yaml
id: story.knowledge
order: 8
title: Knowledge Is Power
prerequisites:
  - story.stamina_matters
objectives:
  - op: discover_blueprint
    count: 3
  - op: open_deck
    ref: deck.seeking_wisdom
    count: 1
unlocks:
  - kind: deck
    id: deck.organization
  - kind: system_feature
    id: calendar_integration
rewards:
  - kind: blueprint
    id: blueprint.scheduled
  - kind: card
    card_type: modifier
    modifier_type: scheduled
    amount: 1
```

## STORY 09 — Scheduled Work

```yaml
id: story.scheduled_work
order: 9
title: Scheduled Work
prerequisites:
  - story.knowledge
objectives:
  - op: apply_modifier
    ref: scheduled
    count: 1
  - op: calendar_event_synced
    count: 1
unlocks:
  - kind: system_feature
    id: automations
rewards:
  - kind: blueprint
    id: blueprint.automation
```

## STORY 10 — Automation: First Rule

```yaml
id: story.automation_first_rule
order: 10
title: "Automation: First Rule"
prerequisites:
  - story.scheduled_work
objectives:
  - op: run_automation
    count: 1
unlocks:
  - kind: deck
    id: deck.explorers
rewards:
  - kind: currency
    currency: coin
    amount: 100
```

## STORY 11 — The Eternal Backlog

Optional final permanent progression quest:

```yaml
id: story.eternal_backlog
order: 11
title: The Eternal Backlog
prerequisites:
  - story.automation_first_rule
objectives:
  - op: complete_task
    count: 20
  - op: complete_recurring_occurrence
    count: 3
  - op: complete_task_before_deadline
    count: 3
  - op: calendar_event_synced
    count: 2
```

Reward should be prestige/cosmetic/rare loot, not basic functionality.

---

# 11. Refactor weekly story config

Rename/restructure week-based story data as seasonal content:

```yaml
seasonal:
  labels_by_week:
    ...
  weekly_challenges_by_week:
    ...
```

Week names may remain as flavor.

Move all essential unlocks out of the seasonal week config, especially:

- due dates,
- calendar integration,
- automations,
- board view,
- other permanent core systems.

Seasonal rewards may include:

- bonus currency,
- rare loot,
- cosmetics,
- temporary pack discounts,
- event decks,
- Blueprint shards.

Missing a seasonal week must never permanently block progression.

---

# 12. Daily quests

Keep:

```yaml
daily_draw_count: 2
daily_no_repeat_days: 2
```

Keep current daily concepts:

- complete one task,
- process inbox,
- assign villager,
- keep zombies low.

Daily quests:

- reset each day,
- never permanently unlock core features,
- use day-scoped objectives,
- award small reward tables,
- honor no-repeat window.

Future daily templates may include:

- apply one modifier,
- complete one recurring occurrence,
- gather one resource,
- eat one food,
- complete a task before deadline.

Only draw templates for features already unlocked.

---

# 13. Boss/seasonal quests

Keep bosses as time-based challenge content.

They may:

- require task completion,
- require backlog reduction,
- require zombie control,
- reward large tables,
- apply temporary consequences.

They must not be required for due dates, calendar integration, automations, or other core product functionality.

Temporary consequences must expire correctly.

---

# 14. Convert Booster Packs to slot-based draws

Replace:

```yaml
draws:
  count: 4
  rng_pool:
    ...
```

with:

```yaml
draws:
  slots:
    - id: slot_name
      pool:
        ...
```

One result is drawn from each slot.

## Common slot schema

```yaml
draws:
  slots:
    - id: primary
      pool:
        - card_type: blank
          weight: 60
        - card_type: modifier
          modifier_type: nextAction
          weight: 40

    - id: discovery
      discovery_policy:
        remove_discovered_blueprints: true
      pool:
        - card_type: blueprint
          blueprint_id: blueprint.recurrence
          weight: 30
        - card_type: loot
          loot_id: paper
          amount: 1
          weight: 70
      fallback_pool:
        - card_type: loot
          loot_id: paper
          amount: 1
          weight: 60
        - card_type: loot
          loot_id: coin
          amount: 1
          weight: 40
```

Rules:

- all weights > 0,
- every normal slot must resolve,
- filter Blueprints before weighted selection,
- use fallback when filtering empties a slot,
- never use unbounded reroll loops,
- seed + discovery state must produce deterministic results.

---

# 15. Deck-by-deck V2 changes

## `deck.first_day`

Keep unlocked/free onboarding identity.

Use nine slots instead of nine rolls from one pool.

First open should guarantee useful onboarding categories:

1. blank task
2. blank task
3. nextAction/recurrence
4. recurrence/deadlinePin
5. resource node
6. coin
7. parts/paper
8. utility
9. Blueprint/discovery or fallback loot

Add:

```yaml
first_open:
  deterministic: true
```

## `deck.collect`

This is a collector/drag target, not a normal random pack.

Add:

```yaml
kind: collector
```

or move it to a special board-zone config.

It must not use normal pack-opening behavior.

## `deck.humble_beginnings`

Keep cost 3.

Three slots:

1. work/task slot,
2. supported modifier slot,
3. economy/resource slot.

Unlock with:

```yaml
type: quest_complete
quest_id: story.first_win
```

Remove `always`.

## `deck.seeking_wisdom`

Keep cost 4.

Four slots:

1. Blueprint/discovery,
2. supported modifier,
3. knowledge loot (`paper`, `ink`, shard),
4. resource/blank/economy.

Remove `context_filter` and `importance_seal`.

Unlock through:

```yaml
type: quest_complete
quest_id: story.modifiers_appear
```

## `deck.reap_sow`

Keep cost 10.

Four slots:

1. resource,
2. resource/food,
3. food,
4. economy/utility.

`scheduled` must not drop before calendar integration unlock; filter or fallback.

Primary unlock:

```yaml
type: quest_complete
quest_id: story.recurring_basics
```

Optional secondary condition:

```yaml
all:
  - type: quest_complete
    quest_id: story.recurring_basics
  - type: processed_tasks_gte
    value: 6
```

## `deck.organization`

Three slots:

1. supported modifier,
2. Blueprint/knowledge,
3. knowledge loot/economy.

Remove legacy unsupported modifiers.

Unlock:

```yaml
type: quest_complete
quest_id: story.knowledge
```

## `deck.survival`

Three slots:

1. resource,
2. food,
3. food/economy/utility.

Recommended unlock:

```yaml
type: quest_complete
quest_id: story.deadlines
```

This ensures Stamina Matters has food/resources available.

## `deck.armory`

Three slots:

1. modifier/defensive utility,
2. parts/gear,
3. coin/loot.

Remove `importance_seal`.

Unlock:

```yaml
type: quest_complete
quest_id: story.first_cleanup
```

Optional `zombies_seen_gte` may be secondary only.

## `deck.explorers`

Three slots:

1. resource/exploration material,
2. rare loot/Blueprint,
3. utility/modifier/food.

Remove `context_filter`.

Unlock:

```yaml
type: quest_complete
quest_id: story.automation_first_rule
```

---

# 16. Pack unlock schema

Support:

```yaml
unlock_condition:
  type: quest_complete
  quest_id: story.first_win
```

and compound rules:

```yaml
unlock_condition:
  all:
    - type: quest_complete
      quest_id: story.recurring_basics
    - type: processed_tasks_gte
      value: 6
```

Validation rejects missing quests, unknown condition types, empty `all`, and invalid references.

---

# 17. Blueprint filtering algorithm

When drawing a slot:

1. copy the candidate pool,
2. remove already-discovered Blueprints if configured,
3. apply feature eligibility filtering,
4. if candidates remain, perform weighted draw,
5. otherwise use `fallback_pool`,
6. validate fallback is non-empty,
7. never reroll forever,
8. never return a discovered Blueprint simply because it was the only Blueprint.

---

# 18. Normalize reward tables

Use canonical schemas in daily/weekly/boss rewards.

Example daily:

```yaml
daily_small:
  rolls: 1
  entries:
    - weight: 40
      reward:
        kind: currency
        currency: coin
        amount: 10

    - weight: 20
      reward:
        kind: card
        card_type: loot
        loot_id: paper
        amount: 1

    - weight: 20
      reward:
        kind: card
        card_type: loot
        loot_id: ink
        amount: 1

    - weight: 15
      reward:
        kind: card
        card_type: loot
        loot_id: coin
        amount: 1

    - weight: 5
      reward:
        kind: card
        card_type: blank
        amount: 1
```

Weekly/boss tables must use canonical modifier IDs and valid catalog references.

Feature-locked rewards must be filtered or have explicit fallback behavior.

Never award an unusable modifier.

---

# 19. Quest event model

Standardize/support these operations:

```text
create_task
open_deck
assign_villager
process_inbox_count
complete_task
apply_modifier
complete_recurring_occurrence
complete_task_before_deadline
clear_zombie
gather_resource_cycle
eat_food
spend_stamina
discover_blueprint
calendar_event_synced
run_automation
keep_zombies_below
reduce_backlog_to
```

Domain/application actions should emit explicit quest events.

Examples:

```text
successful villager -> task stack
=> assign_villager +1
```

```text
successful recurrence modifier stack
=> apply_modifier(ref=recurrence) +1
```

```text
complete recurring occurrence
=> complete_task +1
=> complete_recurring_occurrence +1
```

Do not derive quest progress by scraping rendered UI.

---

# 20. Quest state semantics

Permanent story:

```text
locked -> active -> completed
```

Completed state, rewards, and unlocks persist forever.

Daily resets daily.

Seasonal/weekly follows its window.

Boss follows boss window.

Do not share reset logic across these scopes.

---

# 21. Unlock/reward idempotency

Unlocking a deck or feature twice must be harmless.

Completing a permanent quest twice must not duplicate:

- currency,
- cards,
- Blueprints,
- deck unlocks,
- feature unlocks.

Persist/apply completion transactionally enough that retries cannot duplicate one-time rewards.

---

# 22. Strict config validation

Validate all references and structural rules.

## References

Every referenced:

- deck,
- quest,
- system feature,
- modifier,
- resource,
- food,
- loot,
- Blueprint,
- reward table

must exist.

## IDs

Reject duplicate IDs in all catalogs.

## Deck slots

Every normal pack:

- has >= 1 slot,
- has positive weights,
- has valid references,
- remains resolvable after filtering,
- has fallback when needed.

## Quests

- prerequisites resolve,
- no self-dependency,
- no progression cycles,
- objective counts are positive,
- objective ops are supported.

## Rewards

- kind is supported,
- schema matches card type,
- feature-gated rewards have filter/fallback behavior.

---

# 23. Legacy persistence migration

If persisted user data exists, migrate:

```text
recurring            -> recurrence
recurring_contract   -> recurrence
next_action          -> nextAction
mod.next_action      -> nextAction
deadline_pin         -> deadlinePin
schedule_token       -> scheduled
```

For `context_filter` and `importance_seal`, choose one explicit policy.

Recommended if pre-production: remove them entirely.

Recommended if real persisted data exists: preserve as legacy archived cards that do not participate in V2 modifier behavior.

New state must never write legacy IDs.

---

# 24. Unit tests — config validation

Suggested file:

```text
tests/config/gameplay-config-v2.test.ts
```

Create tests for:

- `loads the V2 gameplay config`
- `all deck references resolve`
- `all quest unlock references resolve`
- `all quest prerequisites resolve`
- `story progression graph has no cycles`
- `all modifier references use canonical IDs`
- `legacy modifier IDs are rejected in V2 config`
- `all reward card references use normal card schemas`
- `reward-only legacy names are rejected`
- `every normal booster slot can resolve`
- `collector deck is not treated as a normal booster`
- `deck.maintenance orphan reference does not exist`
- `routine_farm orphan reference does not exist unless declared`
- `all system feature unlocks resolve`

Canonical modifier allowed set:

```text
deadlinePin
recurrence
nextAction
scheduled
```

---

# 25. Unit tests — permanent story progression

Suggested file:

```text
tests/game/quests/story-progression.test.ts
```

Create tests:

- `Awakening does not depend on calendar week`
- `Awakening completes after create task, First Day open, and villager assignment`
- `Awakening objectives can happen across different days`
- `story rewards apply exactly once`
- `story unlocks apply exactly once`
- `next story quest activates only after prerequisite`
- `completed story quests never reset`
- `due dates unlock through permanent story progression rather than week 5`
- `calendar integration unlocks through permanent story progression rather than week 39`
- `automations unlock through permanent story progression rather than week 43`
- `entire permanent story chain can progress without waiting for real time`
- `reload preserves completed permanent quests`

---

# 26. Unit tests — quest events

Suggested:

```text
tests/game/quests/quest-events.test.ts
```

Tests:

- successful villager assignment emits `assign_villager`,
- failed villager drop does not,
- recurrence stack emits `apply_modifier(ref=recurrence)`,
- nextAction stack emits correct event,
- deadlinePin stack emits correct event,
- scheduled stack emits correct event,
- recurring completion emits `complete_recurring_occurrence`,
- normal completion does not emit recurring event,
- on-time deadline completion emits `complete_task_before_deadline`,
- late completion does not,
- gather completion emits `gather_resource_cycle`,
- food use emits `eat_food`,
- calendar success emits `calendar_event_synced`,
- calendar failure does not,
- automation execution emits `run_automation` exactly once.

---

# 27. Unit tests — daily quests

Suggested:

```text
tests/game/quests/daily-quests.test.ts
```

Tests:

- draws exactly 2 daily quests,
- no repeat inside 2-day no-repeat window,
- daily state rotates on next day,
- daily completion does not permanently unlock core features,
- locked-feature templates are excluded,
- daily reward applies once,
- permanent story state is unaffected by daily reset.

---

# 28. Unit tests — seasonal quests

Suggested:

```text
tests/game/quests/seasonal-quests.test.ts
```

Tests:

- seasonal label can vary by calendar week,
- missing a seasonal week does not block permanent progression,
- seasonal expiry does not reset story progression,
- seasonal config cannot be the sole unlock for essential features,
- seasonal rewards apply once.

---

# 29. Unit tests — bosses

Suggested:

```text
tests/game/quests/boss-quests.test.ts
```

Tests:

- boss rewards apply once,
- boss consequences apply once,
- temporary pack cost increase expires,
- temporary tired state expires,
- temporary Blueprint suppression expires,
- boss completion is not required for due dates/calendar/automation.

Preserve all existing boss behavior tests.

---

# 30. Unit tests — deck unlocks

Suggested:

```text
tests/game/decks/deck-unlocks.test.ts
```

Tests:

- Humble Beginnings locked before `story.first_win`,
- Humble Beginnings unlocks after it,
- Seeking Wisdom unlocks after `story.modifiers_appear`,
- Reap & Sow unlocks after `story.recurring_basics`,
- Survival unlocks at configured milestone,
- Armory unlocks after `story.first_cleanup`,
- Organization unlocks after `story.knowledge`,
- Explorers unlocks after `story.automation_first_rule`,
- unlock persists after reload,
- unlock is idempotent,
- optional secondary requirements are enforced.

---

# 31. Unit tests — Booster Pack slots

Suggested:

```text
tests/game/decks/booster-slots.test.ts
```

Tests:

- one card is drawn from every slot,
- exact result count equals slot count,
- a slot cannot draw from another slot's pool,
- same seed + same state gives same pack,
- different discovery state changes Blueprint eligibility deterministically,
- weights must be positive,
- empty slot fails validation,
- first First Day opening satisfies onboarding guarantees,
- later First Day opens still use slot rules,
- collector deck cannot be opened as a normal pack.

---

# 32. Unit tests — Blueprint discovery

Suggested:

```text
tests/game/blueprints/blueprint-discovery.test.ts
```

Tests:

- discovering Blueprint stores it permanently,
- duplicate discovery is idempotent,
- discovery event fires once,
- Blueprint appears in Codex,
- undiscovered Blueprint hidden before discovery,
- discovery persists after reload,
- unknown Blueprint ID rejected,
- Blueprint shard does not count as Blueprint discovery.

---

# 33. Unit tests — Blueprint pack filtering

Suggested:

```text
tests/game/decks/blueprint-filtering.test.ts
```

Tests:

- undiscovered Blueprint is eligible,
- discovered Blueprint is removed before RNG,
- fallback pool used when all Blueprints are discovered,
- filtering never loops forever,
- fallback selection is deterministic,
- exact slot count remains after filtering,
- discovered Blueprint is never returned because it was the only Blueprint candidate.

---

# 34. Unit tests — Codex

Suggested:

```text
tests/game/codex/codex.test.ts
```

Tests:

- counts discovered cards by category,
- reports total possible by category,
- undiscovered entries return unknown/hidden details,
- discovery changes count once,
- deck discovery recorded,
- modifier discovery uses canonical IDs,
- Blueprint and Blueprint shard are distinct concepts.

---

# 35. Unit tests — reward tables

Suggested:

```text
tests/game/rewards/reward-tables-v2.test.ts
```

Tests:

- daily rewards resolve valid catalogs,
- weekly rewards resolve valid catalogs,
- boss rewards resolve valid catalogs,
- feature-locked reward is filtered,
- feature-locked reward uses fallback,
- reward draw deterministic by seed,
- one-time story reward cannot duplicate on retry,
- modifier reward creates canonical type.

---

# 36. Unit tests — legacy migration

Suggested:

```text
tests/migrations/progression-v2.test.ts
```

Tests:

- `recurring` -> `recurrence`,
- `recurring_contract` -> `recurrence`,
- `next_action` -> `nextAction`,
- `mod.next_action` -> `nextAction`,
- `deadline_pin` -> `deadlinePin`,
- `schedule_token` -> `scheduled`,
- new state never saves legacy IDs,
- unsupported legacy modifiers follow the chosen policy.

---

# 37. Existing regression tests that must continue passing

Do not break tests for:

- task creation,
- villager creation,
- modifier creation,
- resource creation,
- villager/task stacking,
- villager facing-card behavior,
- modifier/task stacking,
- modifier max count,
- duplicate modifier rejection,
- recurring task completion,
- next occurrence,
- recurring villager remaining assigned,
- stamina,
- food restore,
- resource gathering,
- zombie behavior,
- seeded RNG,
- board positions/stacks.

---

# 38. Suggested production boundaries

Follow current repository conventions. Conceptually:

```text
game/
  config/
    load
    validate
    references

  quests/
    events
    evaluate
    complete
    story
    daily
    seasonal
    bosses

  progression/
    unlocks
    state

  decks/
    unlocks
    draw-pack
    slots
    weighted-choice
    blueprint-filter

  blueprints/
    catalog
    discover

  codex/
    query

  rewards/
    resolve
    apply

  migrations/
    progression-v2
```

Do not create these exact paths if equivalent modules already exist.

---

# 39. Implementation order

## Phase 0 — Baseline
- run existing tests,
- identify real config/runtime files.

## Phase 1 — Canonical catalogs
- system features,
- modifiers,
- loot,
- Blueprints,
- Codex categories,
- config validation.

## Phase 2 — Legacy ID migration
- normalize IDs,
- normalize reward schemas,
- remove unsupported future drops.

## Phase 3 — Permanent story progression
- story state/scope,
- prerequisites,
- move essential unlocks out of week config.

## Phase 4 — Quest events
- add missing metrics/events,
- connect domain actions.

## Phase 5 — Quest-driven deck unlocks
- convert every deck,
- eliminate orphan unlocks.

## Phase 6 — Slot-based packs
- implement generic slot resolver,
- convert every normal deck.

## Phase 7 — Blueprint discovery
- persistence,
- idempotency,
- discovery events.

## Phase 8 — Codex
- queries/counts/unknown state.

## Phase 9 — Blueprint filtering
- filter before RNG,
- deterministic fallback.

## Phase 10 — Reward tables
- daily,
- weekly,
- boss canonicalization.

## Phase 11 — Daily/seasonal/boss regression
- ensure repeating systems still work independently.

## Phase 12 — Full validation
- all tests,
- config validation,
- persistence reload,
- deterministic RNG,
- production build.

---

# 40. Do not change without an explicit failing specification

Do not redesign:

- stamina reset behavior,
- villager level thresholds,
- current perk effects,
- resource charge ranges,
- gather times,
- food restore values,
- zombie spawn probability,
- zombie cleanup cost,
- board stacking rules,
- core task completion,
- recurring-task villager assignment.

V2 is primarily about:

```text
progression
quests
decks
discovery
config integrity
```

---

# 41. Definition of Done

The V2 progression/config change is complete when:

- no essential feature requires waiting for a real calendar week,
- permanent story quests exist and never reset,
- daily quests rotate independently,
- seasonal quests remain optional/repeatable,
- bosses remain independent,
- all deck unlocks reference valid progression conditions,
- `deck.maintenance` orphan is removed unless implemented,
- `routine_farm` orphan is removed unless implemented,
- all supported modifiers use canonical IDs,
- unsupported modifier IDs no longer drop,
- `nextAction` uniqueness contradiction is removed,
- every normal Booster Pack uses slots,
- First Day guarantees a usable onboarding pack,
- Blueprint catalog exists,
- Blueprint discoveries persist,
- discovered Blueprints stop dropping,
- fallback pools prevent empty discovery slots,
- Codex records discoveries,
- reward tables use canonical card schemas,
- reward-only legacy names are gone,
- strict config validation catches broken references,
- pack and reward RNG remain deterministic,
- permanent rewards/unlocks are idempotent,
- existing domain regression tests pass,
- all new V2 tests pass,
- production build succeeds.

---

# 42. Final Codex prompt

> Implement the Donegeon progression/config V2 plan in this document.  
> First inspect the repository and map the conceptual files/modules to the current implementation.  
> Run the existing test suite before making changes.  
> Implement the phases in order.  
> Add the required tests as executable specifications.  
> Do not weaken or delete existing tests.  
> Do not change Donegeon task/stack/stamina/resource behavior unless a new explicit test requires it.  
> Use canonical V2 modifier IDs only.  
> Keep all random behavior deterministic under the existing seeded RNG.  
> Run the full test suite and production build before declaring the work complete.
