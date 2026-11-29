package board

func defaultStoryProgression() []questDefinition {
	return []questDefinition{
		{ID: "story.awakening", Order: 1, Title: "Awakening", Type: questTypeStory, Scope: "permanent", Objectives: []questObjectiveSpec{{Op: "create_task", Count: 1}, {Op: "open_deck", Ref: "deck.first_day", Count: 1}, {Op: "assign_villager", Count: 1}}, Rewards: []questRewardSpec{{Kind: "currency", Currency: "coin", Amount: 10}}, Unlocks: []questUnlockSpec{{Kind: "deck", ID: "deck.first_day"}, {Kind: "system_feature", ID: "board_view"}}},
		{ID: "story.first_win", Order: 2, Title: "First Win", Type: questTypeStory, Scope: "permanent", Prerequisites: []string{"story.awakening"}, Objectives: []questObjectiveSpec{{Op: "process_inbox_count", Count: 3}, {Op: "complete_task", Count: 3}}, Rewards: []questRewardSpec{{Kind: "blueprint", BlueprintID: "blueprint.assignment"}}, Unlocks: []questUnlockSpec{{Kind: "deck", ID: "deck.humble_beginnings"}, {Kind: "system_feature", ID: "modifier_stacking"}, {Kind: "system_feature", ID: "codex"}}},
		{ID: "story.modifiers_appear", Order: 3, Title: "Modifiers Appear", Type: questTypeStory, Scope: "permanent", Prerequisites: []string{"story.first_win"}, Objectives: []questObjectiveSpec{{Op: "apply_modifier", Ref: "nextAction", Count: 1}, {Op: "apply_modifier", Ref: "recurrence", Count: 1}}, Rewards: []questRewardSpec{{Kind: "blueprint", BlueprintID: "blueprint.next_action"}, {Kind: "blueprint", BlueprintID: "blueprint.recurrence"}, {Kind: "card", CardType: "modifier", ModifierType: "deadlinePin", CardCount: 1}}, Unlocks: []questUnlockSpec{{Kind: "deck", ID: "deck.seeking_wisdom"}, {Kind: "system_feature", ID: "due_dates"}}},
		{ID: "story.recurring_basics", Order: 4, Title: "Recurring Basics", Type: questTypeStory, Scope: "permanent", Prerequisites: []string{"story.modifiers_appear"}, Objectives: []questObjectiveSpec{{Op: "complete_recurring_occurrence", Count: 1}}, Rewards: []questRewardSpec{{Kind: "blueprint", BlueprintID: "blueprint.resources"}}, Unlocks: []questUnlockSpec{{Kind: "deck", ID: "deck.reap_sow"}, {Kind: "system_feature", ID: "resource_gathering"}}},
		{ID: "story.deadlines", Order: 5, Title: "Deadlines", Type: questTypeStory, Scope: "permanent", Prerequisites: []string{"story.recurring_basics"}, Objectives: []questObjectiveSpec{{Op: "apply_modifier", Ref: "deadlinePin", Count: 1}, {Op: "complete_task_before_deadline", Count: 1}}, Rewards: []questRewardSpec{{Kind: "blueprint", BlueprintID: "blueprint.deadlines"}}, Unlocks: []questUnlockSpec{{Kind: "deck", ID: "deck.survival"}}},
		{ID: "story.first_cleanup", Order: 6, Title: "First Cleanup", Type: questTypeStory, Scope: "permanent", Prerequisites: []string{"story.deadlines"}, Objectives: []questObjectiveSpec{{Op: "clear_zombie", Count: 1}}, Unlocks: []questUnlockSpec{{Kind: "deck", ID: "deck.armory"}}},
		{ID: "story.stamina_matters", Order: 7, Title: "Stamina Matters", Type: questTypeStory, Scope: "permanent", Prerequisites: []string{"story.first_cleanup"}, Objectives: []questObjectiveSpec{{Op: "gather_resource_cycle", Count: 1}, {Op: "eat_food", Count: 1}}},
		{ID: "story.knowledge", Order: 8, Title: "Knowledge Is Power", Type: questTypeStory, Scope: "permanent", Prerequisites: []string{"story.stamina_matters"}, Objectives: []questObjectiveSpec{{Op: "discover_blueprint", Count: 3}, {Op: "open_deck", Ref: "deck.seeking_wisdom", Count: 1}}, Rewards: []questRewardSpec{{Kind: "blueprint", BlueprintID: "blueprint.scheduled"}, {Kind: "card", CardType: "modifier", ModifierType: "scheduled", CardCount: 1}}, Unlocks: []questUnlockSpec{{Kind: "deck", ID: "deck.organization"}, {Kind: "system_feature", ID: "calendar_integration"}}},
		{ID: "story.scheduled_work", Order: 9, Title: "Scheduled Work", Type: questTypeStory, Scope: "permanent", Prerequisites: []string{"story.knowledge"}, Objectives: []questObjectiveSpec{{Op: "apply_modifier", Ref: "scheduled", Count: 1}, {Op: "calendar_event_synced", Count: 1}}, Rewards: []questRewardSpec{{Kind: "blueprint", BlueprintID: "blueprint.automation"}}, Unlocks: []questUnlockSpec{{Kind: "system_feature", ID: "automations"}}},
		{ID: "story.automation_first_rule", Order: 10, Title: "Automation: First Rule", Type: questTypeStory, Scope: "permanent", Prerequisites: []string{"story.scheduled_work"}, Objectives: []questObjectiveSpec{{Op: "run_automation", Count: 1}}, Rewards: []questRewardSpec{{Kind: "currency", Currency: "coin", Amount: 100}}, Unlocks: []questUnlockSpec{{Kind: "deck", ID: "deck.explorers"}}},
	}
}

func questPermanentlyCompleted(quests *QuestState, id string) bool {
	for _, q := range quests.Active {
		if q != nil && q.ID == id && q.Completed {
			return true
		}
	}
	for _, q := range quests.History {
		if q.ID == id && q.Completed && q.Claimed {
			return true
		}
	}
	return false
}

func storyPrerequisitesComplete(quests *QuestState, def questDefinition) bool {
	for _, id := range def.Prerequisites {
		if !questPermanentlyCompleted(quests, id) {
			return false
		}
	}
	return true
}
