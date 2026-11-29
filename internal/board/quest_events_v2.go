package board

import (
	"fmt"
	"strings"
)

var externallyRecordableQuestEvents = map[string]struct{}{"calendar_event_synced": {}, "run_automation": {}}

func cmdQuestRecordEvent(state *State, args map[string]any) (any, error) {
	op := normalizeQuestOp(getStringOr(args, "op"))
	if _, ok := externallyRecordableQuestEvents[op]; !ok {
		return nil, fmt.Errorf("quest event cannot be recorded externally: %s", op)
	}
	if success, exists := args["success"]; exists {
		if value, ok := success.(bool); ok && !value {
			return map[string]any{"recorded": false, "op": op}, nil
		}
	}
	ref := strings.TrimSpace(getStringOr(args, "ref"))
	incrementQuestMetric(ensureMeta(state), op, ref, 1)
	return map[string]any{"recorded": true, "op": op, "ref": ref}, nil
}
