package board

import (
	"context"
	"fmt"
	"math"
	"strings"
	"time"
)

func (s *Service) cmdDeckOpenPack(ctx context.Context, state *State, args map[string]any) (any, error) {
	packStackID, err := getString(args, "packStackId")
	if err != nil {
		return nil, err
	}

	packStack := state.GetStack(packStackID)
	if packStack == nil {
		return nil, fmt.Errorf("stack not found: %s", packStackID)
	}
	if len(packStack.Cards) == 0 {
		return nil, fmt.Errorf("stack has no cards: %s", packStackID)
	}

	packCard := topCard(state, packStack)
	if packCard == nil || !strings.HasSuffix(packCard.DefID, "_pack") {
		return nil, fmt.Errorf("stack is not a pack: %s", packStackID)
	}

	deckID := strings.TrimSpace(getStringOr(args, "deckId"))
	if packCard.Data != nil {
		if fromPack, ok := packCard.Data["deckId"].(string); ok {
			fromPack = strings.TrimSpace(fromPack)
			if deckID == "" {
				deckID = fromPack
			}
			if fromPack != "" && deckID != fromPack {
				return nil, fmt.Errorf("pack belongs to %s, not %s", fromPack, deckID)
			}
		}
	}
	if deckID == "" {
		deckID = "deck.first_day"
	}
	deckCfg, ok := s.deckConfigByID(deckID)
	if !ok {
		return nil, fmt.Errorf("deck not found in config: %s", deckID)
	}
	if deckCfg.Kind == "collector" {
		return nil, fmt.Errorf("collector deck cannot be opened as a normal pack")
	}
	if unlocked, reason := s.isDeckUnlocked(ctx, state, deckCfg); !unlocked {
		return nil, fmt.Errorf("deck is locked: %s", reason)
	}

	radius := getIntOr(args, "radius", 170)
	if radius <= 0 {
		radius = 170
	}
	count := deckCfg.DrawCount
	if count <= 0 {
		count = 3
	}
	if argCount := getIntOr(args, "count", count); argCount > 0 {
		count = argCount
	}
	seedArg, err := getIntPtr(args, "seed")
	if err != nil {
		return nil, err
	}

	meta := ensureMeta(state)
	deckOpenCount := meta.DeckOpen[deckCfg.ID]
	costCurrency := strings.TrimSpace(s.cfg.Decks.Economy.BaseCostCurrency)
	if costCurrency == "" {
		costCurrency = "coin"
	}
	deckOpenCountAtSpawn := deckOpenCount
	costCharged := 0
	baseCost := s.deckOpenCost(deckCfg, countZombieStacks(state), meta.Metrics["overrun_level"])
	freeOpenUsed := deckOpenCountAtSpawn < deckCfg.FreeOpens
	if packCard.Data != nil {
		if raw, ok := packCard.Data["deckOpenCountAtSpawn"]; ok {
			deckOpenCountAtSpawn = intFromAny(raw)
		}
		if raw, ok := packCard.Data["costCharged"]; ok {
			costCharged = intFromAny(raw)
		}
		if raw, ok := packCard.Data["baseCost"]; ok {
			if fromData := intFromAny(raw); fromData > 0 {
				baseCost = fromData
			}
		}
		if raw, ok := packCard.Data["costCurrency"]; ok {
			if fromData, ok := raw.(string); ok && strings.TrimSpace(fromData) != "" {
				costCurrency = strings.TrimSpace(fromData)
			}
		}
		if raw, ok := packCard.Data["freeOpenUsed"]; ok {
			if fromData, ok := raw.(bool); ok {
				freeOpenUsed = fromData
			}
		} else {
			freeOpenUsed = deckOpenCountAtSpawn < deckCfg.FreeOpens
		}
	}

	origin := packStack.Pos
	for _, cardID := range packStack.Cards {
		delete(state.Cards, cardID)
	}
	delete(state.Stacks, packStackID)

	rng := s.newDeckRand(state, deckCfg.ID, packStackID, seedArg)
	drawPlan := make([]weightedDeckDraw, 0, count)
	if len(deckCfg.Slots) > 0 {
		for _, slot := range deckCfg.Slots {
			drawn, err := resolveDeckSlot(slot, ensureDiscovery(meta).Blueprints, rng)
			if err != nil {
				return nil, err
			}
			drawPlan = append(drawPlan, drawn)
		}
		count = len(drawPlan)
	}
	if deckCfg.ID == "deck.first_day" && deckOpenCountAtSpawn == 0 {
		for _, starter := range s.firstDayStarterDraws() {
			if len(drawPlan) >= count {
				break
			}
			drawPlan = append(drawPlan, starter)
		}
	}
	for len(deckCfg.Slots) == 0 && len(drawPlan) < count {
		drawn, err := pickWeightedDeckEntry(deckCfg.DrawPool, rng)
		if err != nil {
			return nil, err
		}
		drawPlan = append(drawPlan, drawn)
	}

	created := make([]*Stack, 0, count)
	for i, drawn := range drawPlan {
		defID, data, err := s.mapDeckDrawToCard(drawn, rng)
		if err != nil {
			return nil, err
		}
		angle := (-math.Pi / 2) + (float64(i)/float64(count))*(math.Pi*2)
		x := origin.X + int(math.Cos(angle)*float64(radius))
		y := origin.Y + int(math.Sin(angle)*(float64(radius)*0.72))
		created = append(created, createSingleCardStack(state, defID, Point{X: x, Y: y}, data))
		RecordCardDiscovery(meta, defID, time.Now())
		if drawn.CardType == "blueprint" {
			_, _ = DiscoverBlueprint(meta, s.cfg, drawn.BlueprintID, time.Now())
		}
	}
	incrementQuestMetric(meta, "open_deck", deckCfg.ID, 1)
	return map[string]any{
		"removedStack":  packStackID,
		"createdStacks": created,
		"deck": map[string]any{
			"id":            deckCfg.ID,
			"draws":         count,
			"costCharged":   costCharged,
			"baseCost":      baseCost,
			"costCurrency":  costCurrency,
			"freeOpenUsed":  freeOpenUsed,
			"deckOpenCount": deckOpenCount,
		},
		"inventory": copyIntMap(meta.Inventory),
	}, nil
}

func (s *Service) firstDayStarterDraws() []weightedDeckDraw {
	resourceID := "tree"
	if len(s.cfg.Resources.Nodes) > 0 && strings.TrimSpace(s.cfg.Resources.Nodes[0].ID) != "" {
		resourceID = strings.TrimSpace(s.cfg.Resources.Nodes[0].ID)
	}
	foodID := "apple"
	if len(s.cfg.Food.Items) > 0 && strings.TrimSpace(s.cfg.Food.Items[0].ID) != "" {
		foodID = strings.TrimSpace(s.cfg.Food.Items[0].ID)
	}
	return []weightedDeckDraw{
		{CardType: "villager", Weight: 1},
		{CardType: "resource", ResourceID: resourceID, Weight: 1},
		{CardType: "food", FoodID: foodID, Amount: 1, Weight: 1},
		{CardType: "blank", Weight: 1},
		{CardType: "loot", LootID: "coin", Amount: 1, Weight: 1},
	}
}
