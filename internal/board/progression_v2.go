package board

import (
	"fmt"
	"sort"
	"strings"
	"time"
)

var canonicalModifierIDs = map[string]struct{}{
	"deadlinePin": {}, "recurrence": {}, "nextAction": {}, "scheduled": {},
}

var legacyModifierMigration = map[string]string{
	"recurring": "recurrence", "recurring_contract": "recurrence",
	"next_action": "nextAction", "mod.next_action": "nextAction",
	"deadline_pin": "deadlinePin", "schedule_token": "scheduled",
}

func applyDefaultV2Catalogs(c *GameplayConfig) {
	if c.SystemFeatures == nil {
		c.SystemFeatures = map[string]SystemFeatureConfig{"board_view": {DefaultUnlocked: true}, "modifier_stacking": {}, "codex": {}, "due_dates": {}, "resource_gathering": {}, "calendar_integration": {}, "automations": {}}
	}
	if c.Modifiers.Catalog == nil {
		c.Modifiers.Catalog = map[string]ModifierCatalogItem{"deadlinePin": {Label: "Deadline Pin", StackableWith: []string{"task"}}, "recurrence": {Label: "Recurrence", StackableWith: []string{"task"}}, "nextAction": {Label: "Next Action", StackableWith: []string{"task"}}, "scheduled": {Label: "Scheduled", StackableWith: []string{"task"}}}
	}
	if c.Loot.Items == nil {
		c.Loot.Items = map[string]LootCatalogItem{"coin": {Label: "Coin"}, "parts": {Label: "Parts"}, "paper": {Label: "Paper"}, "ink": {Label: "Ink"}, "gear": {Label: "Gear"}, "blueprint_shard": {Label: "Blueprint Shard", Rarity: "rare"}, "integration_core_part": {Label: "Integration Core Part", Rarity: "rare"}}
	}
	if c.Blueprints.Catalog == nil {
		c.Blueprints.Catalog = map[string]BlueprintCatalogItem{"blueprint.assignment": {Label: "Delegation"}, "blueprint.next_action": {Label: "Next Action"}, "blueprint.recurrence": {Label: "Recurring Work"}, "blueprint.deadlines": {Label: "Deadlines"}, "blueprint.resources": {Label: "Resource Gathering"}, "blueprint.scheduled": {Label: "Scheduled Work"}, "blueprint.automation": {Label: "Automation"}}
	}
	if len(c.Codex.Categories) == 0 {
		c.Codex.Categories = []string{"task", "villager", "modifier", "resource", "food", "loot", "blueprint", "zombie", "deck"}
		c.Codex.UndiscoveredDisplay = CodexUndiscoveredDisplay{Mode: "hidden_details", Label: "???"}
	}
}

func MigrateModifierID(raw string) (string, bool) {
	id := strings.TrimSpace(raw)
	if canonical, ok := legacyModifierMigration[id]; ok {
		return canonical, true
	}
	id = strings.TrimPrefix(id, "mod.")
	_, ok := canonicalModifierIDs[id]
	return id, ok
}

func canonicalModifierDefID(raw string) string {
	id, ok := MigrateModifierID(raw)
	if !ok {
		return ""
	}
	return "mod." + id
}

type DiscoveryRecord struct {
	DiscoveredAt string `json:"discoveredAt"`
}
type DiscoveryState struct {
	Cards      map[string]DiscoveryRecord `json:"cards,omitempty"`
	Blueprints map[string]DiscoveryRecord `json:"blueprints,omitempty"`
}

type CodexCategoryCount struct {
	Known    int `json:"known"`
	Possible int `json:"possible"`
}
type CodexEntry struct {
	ID         string `json:"id"`
	Category   string `json:"category"`
	Label      string `json:"label"`
	Discovered bool   `json:"discovered"`
}

func ensureDiscovery(meta *BoardMeta) *DiscoveryState {
	if meta.Discovery == nil {
		meta.Discovery = &DiscoveryState{}
	}
	if meta.Discovery.Cards == nil {
		meta.Discovery.Cards = map[string]DiscoveryRecord{}
	}
	if meta.Discovery.Blueprints == nil {
		meta.Discovery.Blueprints = map[string]DiscoveryRecord{}
	}
	return meta.Discovery
}

func DiscoverBlueprint(meta *BoardMeta, cfg GameplayConfig, id string, at time.Time) (bool, error) {
	id = strings.TrimSpace(id)
	if _, ok := cfg.Blueprints.Catalog[id]; !ok {
		return false, fmt.Errorf("unknown blueprint: %s", id)
	}
	d := ensureDiscovery(meta)
	if _, exists := d.Blueprints[id]; exists {
		return false, nil
	}
	d.Blueprints[id] = DiscoveryRecord{DiscoveredAt: at.UTC().Format(time.RFC3339)}
	incrementQuestMetric(meta, "discover_blueprint", id, 1)
	return true, nil
}

func RecordCardDiscovery(meta *BoardMeta, defID string, at time.Time) bool {
	defID = strings.TrimSpace(defID)
	if defID == "" {
		return false
	}
	d := ensureDiscovery(meta)
	if _, ok := d.Cards[defID]; ok {
		return false
	}
	d.Cards[defID] = DiscoveryRecord{DiscoveredAt: at.UTC().Format(time.RFC3339)}
	return true
}

func (c GameplayConfig) CodexCounts(meta *BoardMeta) map[string]CodexCategoryCount {
	counts := map[string]CodexCategoryCount{}
	for _, category := range c.Codex.Categories {
		counts[category] = CodexCategoryCount{}
	}
	possible := map[string]int{"modifier": len(c.Modifiers.Catalog), "resource": len(c.Resources.Nodes), "food": len(c.Food.Items), "loot": len(c.Loot.Items), "blueprint": len(c.Blueprints.Catalog), "deck": len(c.Decks.List)}
	for category, total := range possible {
		v := counts[category]
		v.Possible = total
		counts[category] = v
	}
	if meta == nil {
		return counts
	}
	d := ensureDiscovery(meta)
	for id := range d.Blueprints {
		if _, ok := c.Blueprints.Catalog[id]; ok {
			v := counts["blueprint"]
			v.Known++
			counts["blueprint"] = v
		}
	}
	for defID := range d.Cards {
		category := cardKind(defID)
		v := counts[category]
		v.Known++
		counts[category] = v
	}
	return counts
}

func (c GameplayConfig) ValidateV2(quests QuestCatalog) error {
	var problems []string
	for id := range c.Modifiers.Catalog {
		if _, ok := canonicalModifierIDs[id]; !ok {
			problems = append(problems, "non-canonical modifier "+id)
		}
	}
	validateEntry := func(where string, e DeckRNGEntry) {
		if e.Weight <= 0 {
			problems = append(problems, where+": weight must be positive")
		}
		switch e.CardType {
		case "modifier":
			id := e.ModifierType
			if id == "" {
				id = e.ModifierID
			}
			if _, ok := c.Modifiers.Catalog[id]; !ok {
				problems = append(problems, where+": unknown modifier "+id)
			}
		case "blueprint":
			if _, ok := c.Blueprints.Catalog[e.BlueprintID]; !ok {
				problems = append(problems, where+": unknown blueprint "+e.BlueprintID)
			}
		case "loot":
			if _, ok := c.Loot.Items[e.LootID]; !ok {
				problems = append(problems, where+": unknown loot "+e.LootID)
			}
		case "resource":
			if c.ResourceNodeByID(e.ResourceID) == nil {
				problems = append(problems, where+": unknown resource "+e.ResourceID)
			}
		case "food":
			found := false
			for _, item := range c.Food.Items {
				found = found || item.ID == e.FoodID
			}
			if !found {
				problems = append(problems, where+": unknown food "+e.FoodID)
			}
		case "blank", "task", "villager":
		default:
			problems = append(problems, where+": unsupported card_type "+e.CardType)
		}
	}
	questIDs := map[string]struct{}{}
	for _, q := range quests.StoryProgression {
		if _, duplicate := questIDs[q.ID]; duplicate {
			problems = append(problems, "duplicate quest "+q.ID)
		}
		questIDs[q.ID] = struct{}{}
	}
	deckIDs := map[string]struct{}{}
	for _, deck := range c.Decks.List {
		if _, duplicate := deckIDs[deck.ID]; duplicate {
			problems = append(problems, "duplicate deck "+deck.ID)
		}
		deckIDs[deck.ID] = struct{}{}
		if deck.Kind == "collector" {
			if len(deck.Draws.Slots) > 0 {
				problems = append(problems, deck.ID+": collector cannot have slots")
			}
			continue
		}
		if len(deck.Draws.Slots) == 0 {
			problems = append(problems, deck.ID+": normal deck needs slots")
		}
		for _, slot := range deck.Draws.Slots {
			if strings.TrimSpace(slot.ID) == "" || len(slot.Pool) == 0 {
				problems = append(problems, deck.ID+": empty slot")
			}
			for _, e := range slot.Pool {
				validateEntry(deck.ID+"/"+slot.ID, e)
			}
			for _, e := range slot.FallbackPool {
				validateEntry(deck.ID+"/"+slot.ID+" fallback", e)
			}
			if slot.DiscoveryPolicy.RemoveDiscoveredBlueprints && len(slot.FallbackPool) == 0 {
				problems = append(problems, deck.ID+"/"+slot.ID+": discovery slot needs fallback")
			}
		}
		validateUnlockCondition(deck.ID, deck.UnlockCondition, questIDs, &problems)
	}
	for _, q := range quests.StoryProgression {
		if q.Order <= 0 {
			problems = append(problems, q.ID+": order must be positive")
		}
		for _, objective := range q.Objectives {
			if !supportedQuestObjective(objective.Op) {
				problems = append(problems, q.ID+": unsupported objective "+objective.Op)
			}
			if objective.Count <= 0 && objective.Value <= 0 {
				problems = append(problems, q.ID+": objective count must be positive")
			}
		}
		for _, prerequisite := range q.Prerequisites {
			if _, ok := questIDs[prerequisite]; !ok || prerequisite == q.ID {
				problems = append(problems, q.ID+": invalid prerequisite "+prerequisite)
			}
		}
		for _, unlock := range q.Unlocks {
			switch unlock.Kind {
			case "deck":
				if c.DeckByID(unlock.ID) == nil {
					problems = append(problems, q.ID+": unknown deck "+unlock.ID)
				}
			case "system_feature":
				if _, ok := c.SystemFeatures[unlock.ID]; !ok {
					problems = append(problems, q.ID+": unknown feature "+unlock.ID)
				}
			default:
				problems = append(problems, q.ID+": unsupported unlock "+unlock.Kind)
			}
		}
	}
	for tableID, table := range quests.RewardTables {
		if table.Rolls <= 0 {
			problems = append(problems, tableID+": rolls must be positive")
		}
		for _, entry := range table.Entries {
			if entry.Weight <= 0 {
				problems = append(problems, tableID+": reward weight must be positive")
			}
			validateQuestReward(c, tableID, entry.Reward, &problems)
		}
	}
	if err := validateStoryAcyclic(quests.StoryProgression); err != nil {
		problems = append(problems, err.Error())
	}
	if len(problems) > 0 {
		sort.Strings(problems)
		return fmt.Errorf("invalid V2 config: %s", strings.Join(problems, "; "))
	}
	return nil
}

func supportedQuestObjective(op string) bool {
	switch normalizeQuestOp(op) {
	case "create_task", "open_deck", "assign_villager", "process_inbox_count", "complete_task", "apply_modifier", "complete_recurring_occurrence", "complete_task_before_deadline", "clear_zombie", "gather_resource_cycle", "eat_food", "spend_stamina", "discover_blueprint", "calendar_event_synced", "run_automation", "keep_zombies_below", "reduce_backlog_to":
		return true
	}
	return false
}

func validateQuestReward(c GameplayConfig, where string, reward questRewardSpec, problems *[]string) {
	switch normalizeQuestOp(reward.Kind) {
	case "currency":
		if reward.Amount <= 0 || strings.TrimSpace(reward.Currency) == "" {
			*problems = append(*problems, where+": invalid currency reward")
		}
	case "card":
		switch reward.CardType {
		case "blank", "villager":
		case "modifier":
			if _, ok := c.Modifiers.Catalog[reward.ModifierType]; !ok {
				*problems = append(*problems, where+": unknown reward modifier "+reward.ModifierType)
			}
		case "loot":
			if _, ok := c.Loot.Items[reward.LootID]; !ok {
				*problems = append(*problems, where+": unknown reward loot "+reward.LootID)
			}
		default:
			*problems = append(*problems, where+": legacy or invalid reward card "+reward.CardType)
		}
	case "blueprint":
		if _, ok := c.Blueprints.Catalog[reward.BlueprintID]; !ok {
			*problems = append(*problems, where+": unknown reward blueprint "+reward.BlueprintID)
		}
	case "roll_table", "xp", "cosmetic":
	default:
		*problems = append(*problems, where+": unsupported reward kind "+reward.Kind)
	}
}

func validateUnlockCondition(deckID string, condition map[string]any, quests map[string]struct{}, problems *[]string) {
	if all, ok := condition["all"].([]any); ok {
		if len(all) == 0 {
			*problems = append(*problems, deckID+": empty all")
		}
		for _, raw := range all {
			if child, ok := raw.(map[string]any); ok {
				validateUnlockCondition(deckID, child, quests, problems)
			}
		}
		return
	}
	t := strings.TrimSpace(asString(condition["type"]))
	switch t {
	case "always", "quest_complete", "processed_tasks_gte", "zombies_seen_gte":
	default:
		*problems = append(*problems, deckID+": unknown unlock type "+t)
	}
	if t == "quest_complete" {
		id := asString(condition["quest_id"])
		if _, ok := quests[id]; !ok {
			*problems = append(*problems, deckID+": unknown quest "+id)
		}
	}
}

func validateStoryAcyclic(quests []questDefinition) error {
	deps := map[string][]string{}
	for _, q := range quests {
		deps[q.ID] = q.Prerequisites
	}
	visiting, done := map[string]bool{}, map[string]bool{}
	var visit func(string) bool
	visit = func(id string) bool {
		if visiting[id] {
			return true
		}
		if done[id] {
			return false
		}
		visiting[id] = true
		for _, p := range deps[id] {
			if visit(p) {
				return true
			}
		}
		visiting[id] = false
		done[id] = true
		return false
	}
	for id := range deps {
		if visit(id) {
			return fmt.Errorf("story progression graph has a cycle")
		}
	}
	return nil
}
