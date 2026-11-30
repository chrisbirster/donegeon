package board

import (
	"context"
	"donegeon/internal/tenant"
	"fmt"
	"strings"
)

func (s *Service) cmdTaskSpawnExisting(ctx context.Context, state *State, boardID string, args map[string]any) (any, error) {
	if s.tasks == nil {
		return nil, fmt.Errorf("task service unavailable")
	}

	taskID, err := getString(args, "taskId")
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

	row, err := s.tasks.Get(ctx, taskID)
	if err != nil {
		return nil, fmt.Errorf("task not found: %s", taskID)
	}
	if matchesBoardProjectPtr(row.ProjectID, boardID) {
		if err := s.ensureTaskHasBoardLiveLabel(ctx, row.ID); err != nil {
			return nil, err
		}
		row, err = s.tasks.Get(ctx, taskID)
		if err != nil {
			return nil, fmt.Errorf("task not found: %s", taskID)
		}
	}
	if row.Checked || row.IsDeleted {
		return nil, fmt.Errorf("cannot move completed task to board")
	}
	if stackID := findTaskStackIDByTaskID(state, row.ID); stackID != "" {
		return nil, fmt.Errorf("task is already on the board")
	}
	cardData := taskCardDataFromTaskRow(row)

	modifierDefs := buildSpawnModifierDefIDs(row)
	cardIDs := make([]string, 0, len(modifierDefs)+1)
	for _, defID := range modifierDefs {
		modCard := state.CreateCard(defID, nil)
		cardIDs = append(cardIDs, modCard.ID)
	}
	card := state.CreateCard("task.instance", cardData)
	cardIDs = append(cardIDs, card.ID)
	stack := state.CreateStack(Point{X: x, Y: y}, cardIDs)
	ensurePriorityFaceCard(state, stack)
	if getBoolOr(args, "countAsCreated", false) {
		incrementQuestMetric(ensureMeta(state), "create_task", "", 1)
	}
	if row.ProjectID != nil && strings.EqualFold(tenant.ProjectSlug(*row.ProjectID), "inbox") {
		incrementQuestMetric(ensureMeta(state), "process_inbox_count", "", 1)
	}

	return map[string]any{
		"stack": stack,
		"card":  card,
	}, nil
}

type modifierCardRef struct {
	StackID string
	CardID  string
	DefID   string
}

func (s *Service) cmdTaskActivate(ctx context.Context, state *State, boardID string, args map[string]any) (any, error) {
	if s.tasks == nil {
		return nil, fmt.Errorf("task service unavailable")
	}

	taskID, err := getString(args, "taskId")
	if err != nil {
		return nil, err
	}
	preview := getBoolOr(args, "preview", false)

	row, err := s.tasks.Get(ctx, taskID)
	if err != nil {
		return nil, fmt.Errorf("task not found: %s", taskID)
	}
	if row.Checked || row.IsDeleted {
		return nil, fmt.Errorf("cannot activate completed task")
	}
	if !matchesBoardProjectPtr(row.ProjectID, boardID) {
		return nil, fmt.Errorf("task project must match board %q to activate", boardProjectIDForBoard(boardID))
	}

	meta := ensureMeta(state)
	requiredModifierCounts := modifierRequirementCounts(buildSpawnModifierDefIDs(row))
	availableModifierCards := collectConsumableModifierCards(state)
	modifierRequirementRows := make([]map[string]any, 0, len(requiredModifierCounts))

	modifierDefs := sortedModifierDefIDs(requiredModifierCounts)
	canActivate := true
	for _, defID := range modifierDefs {
		required := requiredModifierCounts[defID]
		available := len(availableModifierCards[defID])
		missing := maxInt(required-available, 0)
		if missing > 0 {
			canActivate = false
		}
		modifierRequirementRows = append(modifierRequirementRows, map[string]any{
			"defId":     defID,
			"required":  required,
			"available": available,
			"missing":   missing,
		})
	}

	requiredModifierTotal := 0
	for _, count := range requiredModifierCounts {
		requiredModifierTotal += count
	}

	costCurrency := strings.TrimSpace(s.cfg.Decks.Economy.BaseCostCurrency)
	if costCurrency == "" {
		costCurrency = "coin"
	}
	coinRequired := taskActivationCoinCost(requiredModifierTotal)
	coinAvailable := meta.Inventory[costCurrency]
	coinMissing := maxInt(coinRequired-coinAvailable, 0)
	if coinMissing > 0 {
		canActivate = false
	}

	requirements := map[string]any{
		"coin": map[string]any{
			"currency":  costCurrency,
			"required":  coinRequired,
			"available": coinAvailable,
			"missing":   coinMissing,
		},
		"modifiers": modifierRequirementRows,
	}

	if stackID := findTaskStackIDByTaskID(state, row.ID); stackID != "" {
		if err := s.ensureTaskHasBoardLiveLabel(ctx, row.ID); err != nil {
			return nil, err
		}
		return map[string]any{
			"taskId":       row.ID,
			"stackId":      stackID,
			"alreadyLive":  true,
			"activated":    false,
			"canActivate":  true,
			"requirements": requirements,
			"inventory":    copyIntMap(meta.Inventory),
		}, nil
	}

	if preview || !canActivate {
		return map[string]any{
			"taskId":       row.ID,
			"alreadyLive":  false,
			"activated":    false,
			"canActivate":  canActivate,
			"requirements": requirements,
			"inventory":    copyIntMap(meta.Inventory),
		}, nil
	}

	if len(state.Stacks) == 0 {
		if _, err := s.cmdBoardSeedDefault(state, nil); err != nil {
			return nil, err
		}
	}

	x := getIntOr(args, "x", 120+(len(state.Stacks)*37)%720)
	y := getIntOr(args, "y", 120+(len(state.Stacks)*23)%380)

	consumedModifierCards := make([]modifierCardRef, 0, requiredModifierTotal)
	for _, defID := range modifierDefs {
		refs := availableModifierCards[defID]
		need := requiredModifierCounts[defID]
		if need <= 0 {
			continue
		}
		consumedModifierCards = append(consumedModifierCards, refs[:need]...)
	}

	if coinRequired > 0 {
		meta.Inventory[costCurrency] -= coinRequired
	}

	consumedModifierCounts := map[string]int{}
	consumedModifierCardIDs := make([]string, 0, len(consumedModifierCards))
	for _, ref := range consumedModifierCards {
		detachCardFromStack(state, ref.StackID, ref.CardID)
		consumedModifierCardIDs = append(consumedModifierCardIDs, ref.CardID)
		consumedModifierCounts[ref.DefID]++
	}

	cardData := taskCardDataFromTaskRow(row)
	card := state.CreateCard("task.instance", cardData)
	cardIDs := make([]string, 0, len(consumedModifierCardIDs)+1)
	cardIDs = append(cardIDs, consumedModifierCardIDs...)
	cardIDs = append(cardIDs, card.ID)
	stack := state.CreateStack(Point{X: x, Y: y}, cardIDs)
	ensurePriorityFaceCard(state, stack)

	if err := s.ensureTaskHasBoardLiveLabel(ctx, row.ID); err != nil {
		return nil, err
	}
	incrementQuestMetric(ensureMeta(state), "process_inbox_count", "", 1)

	consumedModifierRows := make([]map[string]any, 0, len(consumedModifierCounts))
	for _, defID := range sortedModifierDefIDs(consumedModifierCounts) {
		consumedModifierRows = append(consumedModifierRows, map[string]any{
			"defId": defID,
			"count": consumedModifierCounts[defID],
		})
	}

	return map[string]any{
		"taskId":       row.ID,
		"stack":        stack,
		"card":         card,
		"alreadyLive":  false,
		"activated":    true,
		"canActivate":  true,
		"requirements": requirements,
		"consumed": map[string]any{
			"coin": map[string]any{
				"currency": costCurrency,
				"amount":   coinRequired,
			},
			"modifiers": consumedModifierRows,
		},
		"inventory": copyIntMap(meta.Inventory),
	}, nil
}
