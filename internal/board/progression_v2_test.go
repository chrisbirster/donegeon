package board

import (
	"math/rand"
	"testing"
	"time"
)

func TestLoadsAndValidatesV2GameplayConfig(t *testing.T) {
	cfg, err := LoadGameplayConfig("../../donegeon_config.yml")
	if err != nil {
		t.Fatal(err)
	}
	quests, err := LoadQuestCatalog("../../docs/quests.yaml")
	if err != nil {
		t.Fatal(err)
	}
	if err := cfg.ValidateV2(quests); err != nil {
		t.Fatal(err)
	}
	if cfg.DeckByID("deck.maintenance") != nil {
		t.Fatal("deck.maintenance must not exist")
	}
	for _, deck := range cfg.Decks.List {
		for _, slot := range deck.Draws.Slots {
			for _, entry := range slot.Pool {
				if entry.CardType == "modifier" {
					if _, ok := canonicalModifierIDs[entry.ModifierType]; !ok {
						t.Fatalf("%s uses legacy modifier %q", deck.ID, entry.ModifierType)
					}
				}
			}
		}
	}
}

func TestModifierV2MigrationUsesCanonicalIDs(t *testing.T) {
	cases := map[string]string{"recurring": "recurrence", "recurring_contract": "recurrence", "next_action": "nextAction", "mod.next_action": "nextAction", "deadline_pin": "deadlinePin", "schedule_token": "scheduled"}
	for legacy, want := range cases {
		if got, ok := MigrateModifierID(legacy); !ok || got != want {
			t.Fatalf("%s: got %q %t, want %q", legacy, got, ok, want)
		}
	}
	for _, unsupported := range []string{"context_filter", "importance_seal"} {
		if _, ok := MigrateModifierID(unsupported); ok {
			t.Fatalf("unsupported modifier %s migrated", unsupported)
		}
	}
}

func TestBlueprintDiscoveryIsPersistentAndIdempotent(t *testing.T) {
	cfg := DefaultGameplayConfig()
	cfg.Normalize()
	meta := &BoardMeta{}
	at := time.Date(2026, 1, 2, 3, 4, 5, 0, time.UTC)
	if added, err := DiscoverBlueprint(meta, cfg, "blueprint.assignment", at); err != nil || !added {
		t.Fatalf("first discovery: added=%t err=%v", added, err)
	}
	if added, err := DiscoverBlueprint(meta, cfg, "blueprint.assignment", at.Add(time.Hour)); err != nil || added {
		t.Fatalf("duplicate discovery: added=%t err=%v", added, err)
	}
	if meta.Metrics["quest.discover_blueprint"] != 1 {
		t.Fatalf("discovery event count=%d", meta.Metrics["quest.discover_blueprint"])
	}
	if _, err := DiscoverBlueprint(meta, cfg, "blueprint.unknown", at); err == nil {
		t.Fatal("unknown blueprint accepted")
	}
}

func TestBlueprintSlotFiltersBeforeDeterministicFallback(t *testing.T) {
	slot := DeckSlotConfig{ID: "discovery", DiscoveryPolicy: DeckDiscoveryPolicy{RemoveDiscoveredBlueprints: true}, Pool: []DeckRNGEntry{{CardType: "blueprint", BlueprintID: "blueprint.assignment", Weight: 1}}, FallbackPool: []DeckRNGEntry{{CardType: "loot", LootID: "paper", Amount: 1, Weight: 1}}}
	discovered := map[string]DiscoveryRecord{"blueprint.assignment": {DiscoveredAt: "2026-01-01T00:00:00Z"}}
	a, err := resolveDeckSlot(slot, discovered, rand.New(rand.NewSource(42)))
	if err != nil {
		t.Fatal(err)
	}
	b, err := resolveDeckSlot(slot, discovered, rand.New(rand.NewSource(42)))
	if err != nil {
		t.Fatal(err)
	}
	if a.CardType != "loot" || a.LootID != "paper" || a.CardType != b.CardType || a.LootID != b.LootID || a.Amount != b.Amount {
		t.Fatalf("fallback not deterministic: a=%+v b=%+v", a, b)
	}
}

func TestPermanentStoryIsNotCalendarGated(t *testing.T) {
	catalog := DefaultQuestCatalog()
	if len(catalog.StoryProgression) < 10 {
		t.Fatalf("story count=%d", len(catalog.StoryProgression))
	}
	for _, quest := range catalog.StoryProgression {
		if quest.Scope != "permanent" {
			t.Fatalf("%s scope=%s", quest.ID, quest.Scope)
		}
		for _, objective := range quest.Objectives {
			if objective.TimeWindow != "" {
				t.Fatalf("%s has time window %s", quest.ID, objective.TimeWindow)
			}
		}
	}
}
