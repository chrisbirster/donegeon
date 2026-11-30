package httpapi

import (
	apperrors "donegeon/internal/errors"
	"errors"
	"io"
	"net/http"
	"net/url"
	"strings"
)

func (a *API) handleListCalendarConnections(w http.ResponseWriter, r *http.Request) {
	if a.calendars == nil {
		writeAPIError(w, apperrors.New(apperrors.CodeInternal, "calendar service unavailable"))
		return
	}
	items, err := a.calendars.ListConnections(r.Context())
	if err != nil {
		a.logError(r, "list_calendar_connections_failed", err)
		writeAPIError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": items})
}

func (a *API) handleCreateCalendarConnect(w http.ResponseWriter, r *http.Request) {
	if a.calendars == nil {
		writeAPIError(w, apperrors.New(apperrors.CodeInternal, "calendar service unavailable"))
		return
	}
	provider := strings.TrimSpace(r.PathValue("provider"))
	if provider == "" {
		writeAPIError(w, apperrors.WithField(apperrors.New(apperrors.CodeValidationError, "calendar provider is required"), "provider"))
		return
	}
	authURL, err := a.calendars.BeginConnect(r.Context(), provider)
	if err != nil {
		a.logError(r, "begin_calendar_connect_failed", err)
		writeAPIError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"provider": strings.ToLower(provider),
		"authUrl":  authURL,
	})
}

func (a *API) handleCalendarConnectCallback(w http.ResponseWriter, r *http.Request) {
	if a.calendars == nil {
		writeAPIError(w, apperrors.New(apperrors.CodeInternal, "calendar service unavailable"))
		return
	}
	provider := strings.TrimSpace(r.PathValue("provider"))
	state := strings.TrimSpace(r.URL.Query().Get("state"))
	code := strings.TrimSpace(r.URL.Query().Get("code"))
	redirectBase := strings.TrimRight(a.cfg.AppBaseURL, "/") + "/profile"
	if provider == "" || state == "" || code == "" {
		http.Redirect(w, r, redirectBase+"?calendar=error&message="+url.QueryEscape("Calendar connect callback is missing required values"), http.StatusFound)
		return
	}
	if _, err := a.calendars.CompleteConnect(r.Context(), provider, state, code); err != nil {
		a.logError(r, "complete_calendar_connect_failed", err)
		http.Redirect(w, r, redirectBase+"?calendar=error&message="+url.QueryEscape(err.Error()), http.StatusFound)
		return
	}
	http.Redirect(w, r, redirectBase+"?calendar=connected&provider="+url.QueryEscape(strings.ToLower(provider)), http.StatusFound)
}

func (a *API) handleDeleteCalendarConnection(w http.ResponseWriter, r *http.Request) {
	if a.calendars == nil {
		writeAPIError(w, apperrors.New(apperrors.CodeInternal, "calendar service unavailable"))
		return
	}
	id := strings.TrimSpace(r.PathValue("id"))
	if id == "" {
		writeAPIError(w, apperrors.WithField(apperrors.New(apperrors.CodeValidationError, "connection id is required"), "connectionId"))
		return
	}
	if err := a.calendars.DeleteConnection(r.Context(), id); err != nil {
		a.logError(r, "delete_calendar_connection_failed", err)
		writeAPIError(w, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (a *API) handleSyncCalendars(w http.ResponseWriter, r *http.Request) {
	if a.calendars == nil {
		writeAPIError(w, apperrors.New(apperrors.CodeInternal, "calendar service unavailable"))
		return
	}
	var req struct {
		ConnectionID string `json:"connectionId"`
	}
	if err := decodeJSON(r, &req); err != nil && !errors.Is(err, io.EOF) && !strings.Contains(strings.ToLower(err.Error()), "empty body") {
		writeAPIError(w, apperrors.New(apperrors.CodeValidationError, "invalid json body"))
		return
	}

	result, err := a.calendars.SyncConnections(r.Context(), strings.TrimSpace(req.ConnectionID))
	if err != nil {
		a.logError(r, "sync_calendar_failed", err)
		writeAPIError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, result)
}
