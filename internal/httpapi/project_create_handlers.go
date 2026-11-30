package httpapi

import (
	apperrors "donegeon/internal/errors"
	"donegeon/internal/project"
	"donegeon/internal/sessionctx"
	"donegeon/internal/tenant"
	"log/slog"
	"net/http"
	"strings"
)

func (a *API) handleListProjects(w http.ResponseWriter, r *http.Request) {
	includeArchived := parseBoolOrDefault(r.URL.Query().Get("includeArchived"), false)

	result, err := a.projects.List(r.Context(), project.ListParams{
		IncludeArchived: includeArchived,
	})
	if err != nil {
		a.logError(r, "list_projects_failed", err)
		writeAPIError(w, err)
		return
	}

	a.logDebug(r, "projects_listed", summarizeProjects(result).attrs()...)

	writeJSON(w, http.StatusOK, map[string]any{
		"items": result,
	})
}

func (a *API) handleCreateProject(w http.ResponseWriter, r *http.Request) {
	if err := requireWriteScope(r.Context()); err != nil {
		writeAPIError(w, err)
		return
	}

	var req struct {
		ID         *string `json:"id"`
		Name       *string `json:"name"`
		IsFavorite *bool   `json:"isFavorite"`
	}
	if err := decodeJSON(r, &req); err != nil {
		writeAPIError(w, apperrors.New(apperrors.CodeValidationError, "invalid json body"))
		return
	}

	name := ""
	if req.Name != nil {
		name = strings.TrimSpace(*req.Name)
	}
	if name == "" {
		writeAPIError(w, apperrors.WithField(apperrors.New(apperrors.CodeValidationError, "project name is required"), "name"))
		return
	}

	projectID := ""
	if req.ID != nil {
		projectID = strings.TrimSpace(*req.ID)
	}
	if projectID == "" {
		projectID = projectIDFromName(name)
	}
	if projectID == "" {
		writeAPIError(w, apperrors.WithField(apperrors.New(apperrors.CodeValidationError, "project id is required"), "projectId"))
		return
	}
	boardID, isBoardProject, boardErr := boardIDFromProjectID(projectID)
	if boardErr != nil {
		writeAPIError(w, apperrors.WithField(apperrors.New(apperrors.CodeValidationError, boardErr.Error()), "projectId"))
		return
	}
	if isBoardProject && a.accounts != nil {
		principal := sessionctx.PrincipalFromContext(r.Context())
		if err := a.accounts.UpsertBoardMembership(r.Context(), principal.WorkspaceID, boardID, principal.UserID); err != nil {
			a.logError(r, "create_project_board_membership_failed", err)
			writeAPIError(w, apperrors.New(apperrors.CodeInternal, "failed to grant board access"))
			return
		}
	}

	created, err := a.projects.Upsert(r.Context(), projectID, project.UpsertInput{
		Name:       cleanPtr(&name),
		IsFavorite: req.IsFavorite,
	})
	if err != nil {
		a.logError(r, "create_project_failed", err)
		writeAPIError(w, err)
		return
	}

	a.logInfo(r, "project_created",
		slog.String("project_id", created.ID),
		slog.String("project_name", created.Name),
		slog.Bool("is_inbox_project", created.IsInboxProject),
		slog.Bool("is_team_board", created.IsTeamBoard),
		slog.Bool("is_board_project", tenant.IsBoardProject(created.ID)),
	)

	writeJSON(w, http.StatusCreated, created)
}
