package httpapi

import (
	apperrors "donegeon/internal/errors"
	"donegeon/internal/sessionctx"
	"net/http"
	"strings"
)

func (a *API) handleBillingStatus(w http.ResponseWriter, r *http.Request) {
	if a.accounts == nil {
		writeAPIError(w, apperrors.New(apperrors.CodeInternal, "account service unavailable"))
		return
	}
	principal := sessionctx.PrincipalFromContext(r.Context())
	workspaceID := strings.TrimSpace(principal.WorkspaceID)
	if workspaceID == "" {
		writeAPIError(w, apperrors.WithField(apperrors.New(apperrors.CodeValidationError, "workspace is required"), "workspaceId"))
		return
	}

	team, err := a.accounts.GetWorkspace(r.Context(), workspaceID)
	if err != nil {
		writeAPIError(w, apperrors.New(apperrors.CodeValidationError, err.Error()))
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"team": team})
}
