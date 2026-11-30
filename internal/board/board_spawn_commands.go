package board

import (
	"context"
	"fmt"
	"strings"
)

func (s *Service) cmdBoardSeedDefault(state *State, args map[string]any) (any, error) {
	if len(state.Stacks) > 0 {
		return map[string]any{
			"seeded": false,
			"reason": "already_initialized",
		}, nil
	}

	deckY := getIntOr(args, "deckRowY", 500)
	deckStartX := 60
	deckSpacing := 110
	decks := []string{"deck.first_day"}
	if s.cfg.DeckByID("deck.collect") != nil {
		decks = append(decks, "deck.collect")
	} else {
		progression := s.cfg.ProgressionDeckDefIDs()
		if len(progression) > 0 {
			decks = append(decks, progression[0])
		}
	}

	created := make([]*Stack, 0, len(decks)+5)
	for i, deckID := range decks {
		x := deckStartX + i*deckSpacing
		created = append(created, createSingleCardStack(state, deckID, Point{X: x, Y: deckY}, nil))
	}

	created = append(created, createSingleCardStack(state, "villager.basic", Point{X: 300, Y: 200}, map[string]any{"name": "Flicker"}))
	created = append(created, createSingleCardStack(state, "villager.basic", Point{X: 420, Y: 200}, map[string]any{"name": "Pip"}))

	resourceDefID := "resource.tree"
	resourceData := map[string]any{"charges": 3}
	if len(s.cfg.Resources.Nodes) > 0 {
		node := s.cfg.Resources.Nodes[0]
		if id := strings.TrimSpace(node.ID); id != "" {
			resourceDefID = "resource." + id
		}
		resourceData["charges"] = randomResourceCharges(node.Charges.Min, node.Charges.Max, nil)
		if node.Gather.BaseTimeS > 0 {
			resourceData["gatherTimeS"] = node.Gather.BaseTimeS
		}
	}

	foodDefID := "food.apple"
	foodData := map[string]any{"amount": 2}
	if len(s.cfg.Food.Items) > 0 {
		item := s.cfg.Food.Items[0]
		if id := strings.TrimSpace(item.ID); id != "" {
			foodDefID = "food." + id
		}
	}

	created = append(created, createSingleCardStack(state, resourceDefID, Point{X: 260, Y: 340}, resourceData))
	created = append(created, createSingleCardStack(state, foodDefID, Point{X: 440, Y: 340}, foodData))

	return map[string]any{
		"seeded":  true,
		"created": created,
	}, nil
}

func cmdCardSpawn(state *State, args map[string]any) (any, error) {
	defID, err := getString(args, "defId")
	if err != nil {
		return nil, err
	}
	x, err := getInt(args, "x")
	if err != nil {
		return nil, err
	}
	y, err := getInt(args, "y")
	if err != nil {
		return nil, err
	}
	data, err := getObjectOrNil(args, "data")
	if err != nil {
		return nil, err
	}

	stack := createSingleCardStack(state, defID, Point{X: x, Y: y}, data)
	return map[string]any{
		"stack": stack,
		"card":  topCard(state, stack),
	}, nil
}

func (s *Service) cmdDeckSpawnPack(ctx context.Context, state *State, args map[string]any) (any, error) {
	deckStackID, err := getString(args, "deckStackId")
	if err != nil {
		return nil, err
	}
	x, err := getInt(args, "x")
	if err != nil {
		return nil, err
	}
	y, err := getInt(args, "y")
	if err != nil {
		return nil, err
	}

	packDefID := strings.TrimSpace(getStringOr(args, "packDefId"))

	deckStack := state.GetStack(deckStackID)
	if deckStack == nil {
		return nil, fmt.Errorf("stack not found: %s", deckStackID)
	}
	deckCard := topCard(state, deckStack)
	if deckCard == nil || cardKind(deckCard.DefID) != "deck" {
		return nil, fmt.Errorf("stack is not a deck: %s", deckStackID)
	}
	deckCfg, ok := s.deckConfigByID(deckCard.DefID)
	if !ok {
		return nil, fmt.Errorf("deck not found in config: %s", deckCard.DefID)
	}
	if deckCfg.ID == "deck.collect" {
		return nil, fmt.Errorf("deck.collect cannot spawn packs")
	}
	if unlocked, reason := s.isDeckUnlocked(ctx, state, deckCfg); !unlocked {
		return nil, fmt.Errorf("deck is locked: %s", reason)
	}

	meta := ensureMeta(state)
	deckOpenCount := meta.DeckOpen[deckCfg.ID]
	freeOpenUsed := deckOpenCount < deckCfg.FreeOpens
	zombieCount := countZombieStacks(state)
	overrunLevel := meta.Metrics["overrun_level"]
	baseCost := s.deckOpenCost(deckCfg, zombieCount, overrunLevel)
	costCurrency := strings.TrimSpace(s.cfg.Decks.Economy.BaseCostCurrency)
	if costCurrency == "" {
		costCurrency = "coin"
	}
	costCharged := 0
	if !freeOpenUsed {
		costCharged = baseCost
		if meta.Inventory[costCurrency] < costCharged {
			return nil, fmt.Errorf("not enough %s for deck spawn (need %d)", costCurrency, costCharged)
		}
		meta.Inventory[costCurrency] -= costCharged
	}

	if packDefID == "" {
		packDefID = packDefIDForDeck(deckCfg.ID)
	}

	stack := createSingleCardStack(state, packDefID, Point{X: x, Y: y}, map[string]any{
		"deckId":               deckCfg.ID,
		"deckOpenCountAtSpawn": deckOpenCount,
		"costCharged":          costCharged,
		"baseCost":             baseCost,
		"costCurrency":         costCurrency,
		"freeOpenUsed":         freeOpenUsed,
	})
	meta.DeckOpen[deckCfg.ID] = deckOpenCount + 1

	return map[string]any{
		"stack": stack,
		"card":  topCard(state, stack),
		"deck": map[string]any{
			"id":            deckCfg.ID,
			"costCharged":   costCharged,
			"baseCost":      baseCost,
			"costCurrency":  costCurrency,
			"freeOpenUsed":  freeOpenUsed,
			"deckOpenCount": meta.DeckOpen[deckCfg.ID],
		},
		"inventory": copyIntMap(meta.Inventory),
	}, nil
}
