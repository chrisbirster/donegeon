package board

import (
	"math"
)

func cmdStackRemove(state *State, args map[string]any) (any, error) {
	stackID, err := getString(args, "stackId")
	if err != nil {
		return nil, err
	}

	removedCards, err := state.RemoveStackAndCards(stackID)
	if err != nil {
		return nil, err
	}

	return map[string]any{
		"removedStack": stackID,
		"removedCards": removedCards,
	}, nil
}

func snapBoardCoordinate(value int) int {
	return int(math.Round(float64(value-boardGridOriginOffset)/float64(boardGridSpacing)))*boardGridSpacing + boardGridOriginOffset
}

func snapBoardPoint(pos Point) Point {
	return Point{
		X: snapBoardCoordinate(pos.X),
		Y: snapBoardCoordinate(pos.Y),
	}
}
