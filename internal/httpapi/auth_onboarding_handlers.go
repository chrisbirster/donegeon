package httpapi

import (
	"donegeon/internal/account"
	apperrors "donegeon/internal/errors"
	"donegeon/internal/sessionctx"
	"log/slog"
	"net/http"
	"strings"
)

func (a *API) handleAuthOnboarding(w http.ResponseWriter, r *http.Request) {
	if a.accounts == nil {
		writeAPIError(w, apperrors.New(apperrors.CodeInternal, "account service unavailable"))
		return
	}

	var req struct {
		PersonalBoardName string   `json:"personalBoardName"`
		TeamBoardName     string   `json:"teamBoardName"`
		TeamName          string   `json:"teamName"`
		Name              string   `json:"name"`
		Emails            []string `json:"emails"`
		Plan              string   `json:"plan"`
	}
	if err := decodeJSON(r, &req); err != nil {
		writeAPIError(w, apperrors.New(apperrors.CodeValidationError, "invalid json body"))
		return
	}

	requestedPlan := strings.ToLower(strings.TrimSpace(req.Plan))
	switch requestedPlan {
	case "pro":
		requestedPlan = account.PlanProTrial
	case "free", account.PlanProTrial, account.PlanEnterprise, account.PlanPersonal:
		if requestedPlan == "free" {
			requestedPlan = account.PlanPersonal
		}
	default:
		requestedPlan = account.PlanPersonal
	}
	personalBoardName := strings.TrimSpace(req.PersonalBoardName)
	teamBoardName := strings.TrimSpace(req.TeamBoardName)
	legacyTeamName := strings.TrimSpace(req.TeamName)
	if personalBoardName == "" {
		personalBoardName = legacyTeamName
	}
	if requestedPlan != account.PlanPersonal && teamBoardName == "" {
		teamBoardName = legacyTeamName
	}

	principal := sessionctx.PrincipalFromContext(r.Context())
	session, invites, err := a.accounts.CompleteOnboarding(
		r.Context(),
		principal.UserID,
		personalBoardName,
		teamBoardName,
		strings.TrimSpace(req.Name),
		req.Emails,
		requestedPlan,
	)
	if err != nil {
		writeAPIError(w, apperrors.WithField(apperrors.New(apperrors.CodeValidationError, err.Error()), "personalBoardName"))
		return
	}

	newPrincipal := sessionctx.Principal{
		UserID: session.User.ID,
		Email:  session.User.Email,
	}
	if session.User.CurrentWorkspace != nil {
		newPrincipal.WorkspaceID = strings.TrimSpace(*session.User.CurrentWorkspace)
	}
	if sessionID, ok := a.readSessionID(r); ok {
		if err := a.accounts.UpdateAuthSessionPrincipal(r.Context(), sessionID, newPrincipal); err != nil {
			a.logError(r, "update_auth_session_failed", err)
			writeAPIError(w, apperrors.New(apperrors.CodeInternal, "failed to update auth session"))
			return
		}
	}

	resolvedTeamName := teamBoardName
	if session.Team != nil && strings.TrimSpace(session.Team.Name) != "" {
		resolvedTeamName = strings.TrimSpace(session.Team.Name)
	}
	for _, inv := range invites {
		if err := a.sendInviteEmail(r.Context(), inv.Email, resolvedTeamName, inv.InvitationCode); err != nil {
			a.logError(r, "send_invite_email_failed", err)
		}
	}

	if session.User.CurrentWorkspace != nil {
		nextPrincipal := sessionctx.Principal{
			UserID:      session.User.ID,
			Email:       session.User.Email,
			WorkspaceID: strings.TrimSpace(*session.User.CurrentWorkspace),
		}
		snapshot, snapErr := a.loadProjectSnapshot(r.Context(), nextPrincipal, true)
		if snapErr != nil {
			a.logError(r, "auth_onboarding_project_snapshot_failed", snapErr)
		} else {
			attrs := append(
				sessionLogAttrs(session),
				slog.String("requested_personal_board_name", personalBoardName),
				slog.String("requested_team_board_name", teamBoardName),
				slog.String("requested_plan", requestedPlan),
				slog.Int("invite_count", len(invites)),
			)
			attrs = append(attrs, snapshot.attrs()...)
			a.logInfo(r, "auth_onboarding_completed", attrs...)
		}
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"session":     session,
		"invitations": invites,
	})
}

func (a *API) handleAuthLogout(w http.ResponseWriter, r *http.Request) {
	if a.accounts != nil {
		if sessionID, ok := a.readSessionID(r); ok {
			_ = a.accounts.RevokeAuthSession(r.Context(), sessionID)
		}
	}
	a.clearSessionCookie(w, r)
	w.WriteHeader(http.StatusNoContent)
}
