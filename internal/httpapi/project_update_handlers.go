package httpapi

import (
	apperrors "donegeon/internal/errors"
	"donegeon/internal/project"
	"donegeon/internal/sessionctx"
	"net/http"
	"strings"
)

func (a *API) handlePatchProject(w http.ResponseWriter, r *http.Request) {
	if err := requireWriteScope(r.Context()); err != nil {
		writeAPIError(w, err)
		return
	}

	id := strings.TrimSpace(r.PathValue("id"))
	if id == "" {
		writeAPIError(w, apperrors.WithField(apperrors.New(apperrors.CodeValidationError, "project id is required"), "projectId"))
		return
	}
	if boardID, isBoardProject, boardErr := boardIDFromProjectID(id); boardErr != nil {
		writeAPIError(w, apperrors.WithField(apperrors.New(apperrors.CodeValidationError, boardErr.Error()), "projectId"))
		return
	} else if isBoardProject {
		if _, err := a.requireBoardAccess(r.Context(), boardID, true); err != nil {
			writeAPIError(w, err)
			return
		}
	}

	var req struct {
		Name       *string `json:"name"`
		IsFavorite *bool   `json:"isFavorite"`
	}
	if err := decodeJSON(r, &req); err != nil {
		writeAPIError(w, apperrors.New(apperrors.CodeValidationError, "invalid json body"))
		return
	}

	updated, err := a.projects.Upsert(r.Context(), id, project.UpsertInput{
		Name:       cleanPtr(req.Name),
		IsFavorite: req.IsFavorite,
	})
	if err != nil {
		a.logError(r, "upsert_project_failed", err)
		writeAPIError(w, err)
		return
	}

	writeJSON(w, http.StatusOK, updated)
}

func (a *API) handleDeleteProject(w http.ResponseWriter, r *http.Request) {
	if err := requireWriteScope(r.Context()); err != nil {
		writeAPIError(w, err)
		return
	}

	id := strings.TrimSpace(r.PathValue("id"))
	if id == "" {
		writeAPIError(w, apperrors.WithField(apperrors.New(apperrors.CodeValidationError, "project id is required"), "projectId"))
		return
	}
	boardID, isBoardProject, boardErr := boardIDFromProjectID(id)
	if boardErr != nil {
		writeAPIError(w, apperrors.WithField(apperrors.New(apperrors.CodeValidationError, boardErr.Error()), "projectId"))
		return
	}
	if isBoardProject {
		if _, err := a.requireBoardAccess(r.Context(), boardID, true); err != nil {
			writeAPIError(w, err)
			return
		}
	}

	if err := a.projects.Delete(r.Context(), id); err != nil {
		a.logError(r, "delete_project_failed", err)
		writeAPIError(w, err)
		return
	}
	if isBoardProject && a.accounts != nil {
		principal := sessionctx.PrincipalFromContext(r.Context())
		if err := a.accounts.DeleteBoardMembershipsForBoard(r.Context(), principal.WorkspaceID, boardID); err != nil {
			a.logError(r, "delete_project_board_membership_cleanup_failed", err)
		}
	}

	w.WriteHeader(http.StatusNoContent)
}
