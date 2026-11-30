package board

import (
	"context"
	"fmt"
	"strings"
	"time"
)

func (s *Service) cmdTaskCompleteStack(ctx context.Context, state *State, args map[string]any) (any, error) {
	stackID, err := getString(args, "stackId")
	if err != nil {
		return nil, err
	}

	stack := state.GetStack(stackID)
	if stack == nil {
		return nil, fmt.Errorf("stack not found: %s", stackID)
	}
	if len(stack.Cards) == 0 {
		return nil, fmt.Errorf("stack has no cards: %s", stackID)
	}

	meta := ensureMeta(state)
	villagerID := firstVillagerIDFromStack(state, stack)
	hasVillager := villagerID != ""

	taskIDs := make([]string, 0, 1)
	seenTaskIDs := map[string]struct{}{}
	removedCards := make([]string, 0, len(stack.Cards))
	survivorCards := make([]string, 0, len(stack.Cards))
	completedTaskCards := make([]*Card, 0, len(stack.Cards))
	completedTaskCardCount := 0
	recurringCompleted := 0
	onTimeCompleted := 0
	basePos := stack.Pos
	offset := 18

	for _, cardID := range stack.Cards {
		card := state.GetCard(cardID)
		if card == nil {
			continue
		}
		if isTaskCard(card) {
			if taskCardIsRecurring(state, stack, card) {
				recurringCompleted++
			}
			if taskCardCompletedBeforeDeadline(card, time.Now()) {
				onTimeCompleted++
			}
			completedTaskCardCount++
			completedTaskCards = append(completedTaskCards, card)
			removedCards = append(removedCards, cardID)
			if taskID := cardTaskID(card); taskID != "" {
				if _, exists := seenTaskIDs[taskID]; !exists {
					seenTaskIDs[taskID] = struct{}{}
					taskIDs = append(taskIDs, taskID)
				}
			}
			delete(state.Cards, cardID)
			continue
		}
		if modifierSingleUseOnTaskComplete(card.DefID) {
			removedCards = append(removedCards, cardID)
			delete(state.Cards, cardID)
			continue
		}
		survivorCards = append(survivorCards, cardID)
	}

	if len(removedCards) == 0 {
		return nil, fmt.Errorf("stack has no task card: %s", stackID)
	}

	delete(state.Stacks, stackID)

	createdStacks := make([]*Stack, 0, len(survivorCards))
	for i, cardID := range survivorCards {
		pos := Point{
			X: basePos.X + i*offset,
			Y: basePos.Y + i*offset,
		}
		createdStacks = append(createdStacks, state.CreateStack(pos, []string{cardID}))
	}

	completedTaskIDs := make([]string, 0, len(taskIDs))
	if s.tasks != nil {
		for _, taskID := range taskIDs {
			if err := s.tasks.Close(ctx, taskID); err != nil {
				return nil, err
			}
			completedTaskIDs = append(completedTaskIDs, taskID)
		}
	}

	completedCount := len(completedTaskIDs)
	if completedCount < completedTaskCardCount {
		completedCount = completedTaskCardCount
	}
	meta.Metrics["tasks_completed"] += completedCount
	incrementQuestMetric(meta, "complete_task", "", completedCount)
	incrementQuestMetric(meta, "complete_recurring_occurrence", "", recurringCompleted)
	incrementQuestMetric(meta, "complete_task_before_deadline", "", onTimeCompleted)

	var progressBefore *VillagerProgress
	if hasVillager {
		progressBefore = ensureVillager(meta, villagerID)
	}

	var rewardPatch map[string]any
	if rewards := s.taskCompletionRewards(progressBefore, completedTaskCards, stack.ID, basePos); len(rewards) > 0 {
		rewardStacks := s.spawnResolvedRewards(state, rewards, Point{
			X: basePos.X + len(createdStacks)*offset + 28,
			Y: basePos.Y + len(createdStacks)*offset + 12,
		})
		createdStacks = append(createdStacks, rewardStacks...)
		rewardPatch = rewardPatchFromResolvedRewards(rewards, rewardStacks, "spawned")
	}

	xpGained := 0
	villagerProgressPatch := map[string]any{
		"id":       villagerID,
		"xp":       0,
		"level":    1,
		"perks":    []string{},
		"xpGained": 0,
		"newPerks": []string{},
	}
	if hasVillager {
		xpGained = s.taskCompletionXP(progressBefore, completedTaskCards)
		progress, newPerks := s.awardVillagerXP(meta, villagerID, xpGained)
		villagerProgressPatch["xp"] = progress.XP
		villagerProgressPatch["level"] = progress.Level
		villagerProgressPatch["perks"] = append([]string{}, progress.Perks...)
		villagerProgressPatch["maxStamina"] = s.villagerMaxStamina(progress)
		nextLevel, nextLevelXP, xpToNext := s.nextLevelProgress(progress)
		villagerProgressPatch["nextLevel"] = nextLevel
		villagerProgressPatch["nextLevelXP"] = nextLevelXP
		villagerProgressPatch["xpToNextLevel"] = xpToNext
		villagerProgressPatch["xpGained"] = xpGained
		villagerProgressPatch["newPerks"] = newPerks
	}

	return map[string]any{
		"removedStack":      stackID,
		"removedCards":      removedCards,
		"createdStacks":     createdStacks,
		"completedTaskIds":  completedTaskIDs,
		"reward":            rewardPatch,
		"completionByStack": hasVillager,
		"villagerProgress":  villagerProgressPatch,
	}, nil
}

func taskCardIsRecurring(state *State, stack *Stack, taskCard *Card) bool {
	if taskCard != nil && taskCard.Data != nil {
		for _, key := range []string{"recurrence", "recurrenceRule", "rrule"} {
			if strings.TrimSpace(asString(taskCard.Data[key])) != "" {
				return true
			}
		}
	}
	if state != nil && stack != nil {
		for _, id := range stack.Cards {
			card := state.GetCard(id)
			if card == nil {
				continue
			}
			canonical, ok := MigrateModifierID(card.DefID)
			if ok && canonical == "recurrence" {
				return true
			}
		}
	}
	return false
}

func taskCardCompletedBeforeDeadline(card *Card, now time.Time) bool {
	if card == nil || card.Data == nil {
		return false
	}
	for _, key := range []string{"dueDeadline", "dueDate", "deadline"} {
		raw := strings.TrimSpace(asString(card.Data[key]))
		if raw == "" {
			continue
		}
		for _, layout := range []string{time.RFC3339, "2006-01-02"} {
			due, err := time.Parse(layout, raw)
			if err != nil {
				continue
			}
			if layout == "2006-01-02" {
				due = due.Add(24*time.Hour - time.Nanosecond)
			}
			return !now.After(due)
		}
	}
	return false
}

func (s *Service) cmdTaskCompleteByTaskID(ctx context.Context, state *State, args map[string]any) (any, error) {
	taskID, err := getString(args, "taskId")
	if err != nil {
		return nil, err
	}
	taskID = strings.TrimSpace(taskID)
	if taskID == "" {
		return nil, fmt.Errorf("taskId is required")
	}

	for _, stack := range state.Stacks {
		if stack == nil {
			continue
		}
		for _, cardID := range stack.Cards {
			card := state.GetCard(cardID)
			if card == nil || !isTaskCard(card) {
				continue
			}
			if cardTaskID(card) == taskID {
				return s.cmdTaskCompleteStack(ctx, state, map[string]any{
					"stackId": stack.ID,
				})
			}
		}
	}

	if s.tasks != nil {
		if err := s.tasks.Close(ctx, taskID); err != nil {
			return nil, err
		}
	}
	meta := ensureMeta(state)
	meta.Metrics["tasks_completed"]++
	incrementQuestMetric(meta, "complete_task", "", 1)

	var rewardPatch map[string]any
	if rewards := s.taskCompletionInventoryRewards(1); len(rewards) > 0 {
		for _, reward := range rewards {
			if reward.Kind != "loot" {
				continue
			}
			meta.Inventory[reward.ID] += reward.Amount
		}
		rewardPatch = rewardPatchFromResolvedRewards(rewards, nil, "inventory")
	}

	return map[string]any{
		"completedTaskId": taskID,
		"mode":            "repo_only",
		"reward":          rewardPatch,
	}, nil
}
