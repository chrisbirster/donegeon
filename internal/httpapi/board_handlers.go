package httpapi

import (
	"donegeon/internal/board"
	apperrors "donegeon/internal/errors"
	"donegeon/internal/sessionctx"
	"errors"
	"net/http"
	"strings"
)

func (a *API) handleGetBoardState(w http.ResponseWriter, r *http.Request) {
	if a.boards == nil {
		writeAPIError(w, apperrors.New(apperrors.CodeInternal, "board service unavailable"))
		return
	}

	boardID, err := a.requireBoardAccess(r.Context(), boardIDFromRequest(r), false)
	if err != nil {
		writeAPIError(w, err)
		return
	}

	state, err := a.boards.GetState(r.Context(), boardID)
	if err != nil {
		a.logError(r, "get_board_state_failed", err)
		writeAPIError(w, err)
		return
	}

	writeJSON(w, http.StatusOK, state)
}

func (a *API) handleBoardCommand(w http.ResponseWriter, r *http.Request) {
	if err := requireWriteScope(r.Context()); err != nil {
		writeAPIError(w, err)
		return
	}
	if a.boards == nil {
		writeAPIError(w, apperrors.New(apperrors.CodeInternal, "board service unavailable"))
		return
	}

	var req board.CommandRequest
	if err := decodeJSON(r, &req); err != nil {
		writeAPIError(w, apperrors.New(apperrors.CodeValidationError, "invalid json body"))
		return
	}

	boardID, err := a.requireBoardAccess(r.Context(), boardIDFromRequest(r), true)
	if err != nil {
		writeAPIError(w, err)
		return
	}

	result, err := a.boards.Command(r.Context(), boardID, req)
	if err != nil {
		a.logError(r, "board_command_failed", err)
		var conflict *board.VersionConflictError
		if errors.As(err, &conflict) {
			writeJSON(w, http.StatusConflict, map[string]any{
				"ok":         false,
				"newVersion": conflict.ServerVersion,
				"error":      conflict.Error(),
			})
			return
		}
		a.logError(r, "board_command_failed", err)
		writeAPIError(w, err)
		return
	}

	writeJSON(w, http.StatusOK, result)
}

func (a *API) handleListBoardMembers(w http.ResponseWriter, r *http.Request) {
	if a.accounts == nil {
		writeAPIError(w, apperrors.New(apperrors.CodeInternal, "account service unavailable"))
		return
	}

	boardID, err := a.requireBoardAccess(r.Context(), boardIDFromRequest(r), false)
	if err != nil {
		writeAPIError(w, err)
		return
	}

	principal := sessionctx.PrincipalFromContext(r.Context())
	members, err := a.accounts.ListBoardMembers(r.Context(), principal.UserID, principal.WorkspaceID, boardID)
	if err != nil {
		writeAPIError(w, asBoardMemberAppError(err, "board"))
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{"members": members})
}

func (a *API) handleCreateBoardMember(w http.ResponseWriter, r *http.Request) {
	if err := requireWriteScope(r.Context()); err != nil {
		writeAPIError(w, err)
		return
	}
	if a.accounts == nil {
		writeAPIError(w, apperrors.New(apperrors.CodeInternal, "account service unavailable"))
		return
	}

	var req struct {
		UserID string `json:"userId"`
	}
	if err := decodeJSON(r, &req); err != nil {
		writeAPIError(w, apperrors.New(apperrors.CodeValidationError, "invalid json body"))
		return
	}

	boardID, err := a.requireBoardAccess(r.Context(), boardIDFromRequest(r), true)
	if err != nil {
		writeAPIError(w, err)
		return
	}

	principal := sessionctx.PrincipalFromContext(r.Context())
	member, err := a.accounts.AddBoardMember(
		r.Context(),
		principal.UserID,
		principal.WorkspaceID,
		boardID,
		strings.TrimSpace(req.UserID),
	)
	if err != nil {
		writeAPIError(w, asBoardMemberAppError(err, "userId"))
		return
	}

	writeJSON(w, http.StatusCreated, map[string]any{"member": member})
}

func (a *API) handleDeleteBoardMember(w http.ResponseWriter, r *http.Request) {
	if err := requireWriteScope(r.Context()); err != nil {
		writeAPIError(w, err)
		return
	}
	if a.accounts == nil {
		writeAPIError(w, apperrors.New(apperrors.CodeInternal, "account service unavailable"))
		return
	}

	targetUserID := strings.TrimSpace(r.PathValue("userId"))
	if targetUserID == "" {
		writeAPIError(w, apperrors.WithField(apperrors.New(apperrors.CodeValidationError, "user id is required"), "userId"))
		return
	}

	boardID, err := a.requireBoardAccess(r.Context(), boardIDFromRequest(r), true)
	if err != nil {
		writeAPIError(w, err)
		return
	}

	principal := sessionctx.PrincipalFromContext(r.Context())
	if err := a.accounts.RemoveBoardMember(r.Context(), principal.UserID, principal.WorkspaceID, boardID, targetUserID); err != nil {
		writeAPIError(w, asBoardMemberAppError(err, "userId"))
		return
	}

	w.WriteHeader(http.StatusNoContent)
}
