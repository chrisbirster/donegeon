package board

import (
	"context"
	"fmt"
	"strings"
)

func (s *Service) cmdTaskAddModifier(ctx context.Context, state *State, args map[string]any) (any, error) {
	stackID, err := getString(args, "taskStackId")
	if err != nil {
		return nil, err
	}
	modifierDefID, err := getString(args, "modifierDefId")
	if err != nil {
		return nil, err
	}
	modifierDefID = normalizeModifierDefID(modifierDefID)
	if !strings.HasPrefix(modifierDefID, "mod.") {
		return nil, fmt.Errorf("modifierDefId must be a modifier def id")
	}

	stack := state.GetStack(stackID)
	if stack == nil {
		return nil, fmt.Errorf("stack not found: %s", stackID)
	}
	if !stackHasKind(state, stack, "task") {
		return nil, fmt.Errorf("stack does not include a task: %s", stackID)
	}
	if s.validator != nil {
		if err := s.validator.ValidateModifierAdd(state, stackID, modifierDefID); err != nil {
			return nil, err
		}
	}
	modCard := state.CreateCard(modifierDefID, nil)
	stack.Cards = append(stack.Cards, modCard.ID)
	ensurePriorityFaceCard(state, stack)

	if strings.EqualFold(modifierDefID, "mod.next_action") {
		taskCard := firstCardByKind(state, stack, "task")
		if taskCard != nil {
			if err := s.ensureTaskHasNextActionLabel(ctx, cardTaskID(taskCard)); err != nil {
				return nil, err
			}
		}
	}
	incrementQuestMetric(ensureMeta(state), "attach_modifier", modifierDefID, 1)
	if canonical, ok := MigrateModifierID(modifierDefID); ok {
		incrementQuestMetric(ensureMeta(state), "apply_modifier", canonical, 1)
	}

	return map[string]any{
		"stack":    stack,
		"modifier": modCard,
	}, nil
}

func (s *Service) cmdTaskAssignVillager(state *State, args map[string]any) (any, error) {
	taskStackID, err := getString(args, "taskStackId")
	if err != nil {
		return nil, err
	}
	villagerStackID, err := getString(args, "villagerStackId")
	if err != nil {
		return nil, err
	}
	targetStackID := strings.TrimSpace(getStringOr(args, "targetStackId"))
	if targetStackID != "" && targetStackID != taskStackID && targetStackID != villagerStackID {
		return nil, fmt.Errorf("targetStackId must match task or villager stack")
	}

	taskStack := state.GetStack(taskStackID)
	if taskStack == nil {
		return nil, fmt.Errorf("task stack not found: %s", taskStackID)
	}
	if !stackHasKind(state, taskStack, "task") {
		return nil, fmt.Errorf("stack is not a task stack: %s", taskStackID)
	}

	villagerStack := state.GetStack(villagerStackID)
	if villagerStack == nil {
		return nil, fmt.Errorf("villager stack not found: %s", villagerStackID)
	}
	if !stackHasKind(state, villagerStack, "villager") {
		return nil, fmt.Errorf("stack is not a villager stack: %s", villagerStackID)
	}

	if targetStackID == villagerStackID {
		taskStack.Pos = villagerStack.Pos
	}
	assignedVillagerID := firstVillagerIDFromStack(state, villagerStack)
	if strings.TrimSpace(assignedVillagerID) == "" {
		assignedVillagerID = strings.TrimSpace(villagerStackID)
	}
	if err := state.MergeStacks(taskStackID, villagerStackID); err != nil {
		return nil, err
	}
	ensurePriorityFaceCard(state, taskStack)

	_ = ensureVillager(ensureMeta(state), assignedVillagerID)
	for _, cardID := range taskStack.Cards {
		card := state.GetCard(cardID)
		if card == nil || cardKind(card.DefID) != "task" {
			continue
		}
		if card.Data == nil {
			card.Data = map[string]any{}
		}
		card.Data["assignedVillagerId"] = assignedVillagerID
	}
	incrementQuestMetric(ensureMeta(state), "assign_villager", "", 1)

	return map[string]any{
		"stack":              taskStack,
		"removedVillager":    villagerStackID,
		"assignedVillagerId": assignedVillagerID,
	}, nil
}
