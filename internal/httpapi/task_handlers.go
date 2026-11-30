package httpapi

import (
	apperrors "donegeon/internal/errors"
	"donegeon/internal/task"
	"net/http"
	"strings"
)

func (a *API) handleGetTask(w http.ResponseWriter, r *http.Request) {
	id := strings.TrimSpace(r.PathValue("id"))
	if id == "" {
		writeAPIError(w, apperrors.WithField(apperrors.New(apperrors.CodeValidationError, "task id is required"), "taskId"))
		return
	}

	ctx := task.WithTimezone(r.Context(), strings.TrimSpace(r.Header.Get("X-Timezone")))
	item, err := a.tasks.Get(ctx, id)
	if err != nil {
		a.logError(r, "get_task_failed", err)
		writeAPIError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, item)
}

func (a *API) handleCreateTask(w http.ResponseWriter, r *http.Request) {
	if err := requireWriteScope(r.Context()); err != nil {
		writeAPIError(w, err)
		return
	}

	var req struct {
		Content       string   `json:"content"`
		Description   string   `json:"description"`
		ProjectID     *string  `json:"projectId"`
		SectionID     *string  `json:"sectionId"`
		SortOrder     *int64   `json:"sortOrder"`
		Recurrence    *string  `json:"recurrenceRule"`
		Priority      int      `json:"priority"`
		DueText       *string  `json:"dueText"`
		DueDeadline   *string  `json:"dueDeadline"`
		ReminderAt    *string  `json:"reminderAt"`
		ScheduleInput *string  `json:"scheduleInput"`
		Labels        []string `json:"labels"`
	}
	if err := decodeJSON(r, &req); err != nil {
		writeAPIError(w, apperrors.New(apperrors.CodeValidationError, "invalid json body"))
		return
	}

	ctx := task.WithTimezone(r.Context(), strings.TrimSpace(r.Header.Get("X-Timezone")))
	created, err := a.tasks.Create(ctx, task.CreateInput{
		Content:       strings.TrimSpace(req.Content),
		Description:   strings.TrimSpace(req.Description),
		ProjectID:     cleanPtr(req.ProjectID),
		SectionID:     cleanPtr(req.SectionID),
		SortOrder:     ptrInt64Value(req.SortOrder),
		Recurrence:    cleanPtr(req.Recurrence),
		Priority:      req.Priority,
		DueText:       cleanPtr(req.DueText),
		DueDeadline:   cleanPtr(req.DueDeadline),
		ReminderAt:    cleanPtr(req.ReminderAt),
		ScheduleInput: cleanPtr(req.ScheduleInput),
		Labels:        cleanStringSlice(req.Labels),
	})
	if err != nil {
		a.logError(r, "create_task_failed", err)
		writeAPIError(w, err)
		return
	}
	writeJSON(w, http.StatusCreated, created)
}

func (a *API) handlePatchTask(w http.ResponseWriter, r *http.Request) {
	if err := requireWriteScope(r.Context()); err != nil {
		writeAPIError(w, err)
		return
	}

	id := strings.TrimSpace(r.PathValue("id"))
	if id == "" {
		writeAPIError(w, apperrors.WithField(apperrors.New(apperrors.CodeValidationError, "task id is required"), "taskId"))
		return
	}

	var req struct {
		Content       *string  `json:"content"`
		Description   *string  `json:"description"`
		ProjectID     *string  `json:"projectId"`
		SectionID     *string  `json:"sectionId"`
		SortOrder     *int64   `json:"sortOrder"`
		Recurrence    *string  `json:"recurrenceRule"`
		Priority      *int     `json:"priority"`
		DueText       *string  `json:"dueText"`
		DueDeadline   *string  `json:"dueDeadline"`
		ReminderAt    *string  `json:"reminderAt"`
		ScheduleInput *string  `json:"scheduleInput"`
		Labels        []string `json:"labels"`
	}
	if err := decodeJSON(r, &req); err != nil {
		writeAPIError(w, apperrors.New(apperrors.CodeValidationError, "invalid json body"))
		return
	}

	ctx := task.WithTimezone(r.Context(), strings.TrimSpace(r.Header.Get("X-Timezone")))
	input := task.UpdateInput{
		Content:            cleanPtr(req.Content),
		Description:        cleanPtr(req.Description),
		ProjectID:          cleanPtr(req.ProjectID),
		SectionID:          cleanPtr(req.SectionID),
		SortOrder:          req.SortOrder,
		Recurrence:         cleanPtr(req.Recurrence),
		ClearRecurrence:    req.Recurrence != nil && strings.TrimSpace(*req.Recurrence) == "",
		Priority:           req.Priority,
		DueText:            cleanPtr(req.DueText),
		ClearDueText:       req.DueText != nil && strings.TrimSpace(*req.DueText) == "",
		DueDeadline:        cleanPtr(req.DueDeadline),
		ClearDueDeadline:   req.DueDeadline != nil && strings.TrimSpace(*req.DueDeadline) == "",
		ReminderAt:         cleanPtr(req.ReminderAt),
		ClearReminderAt:    req.ReminderAt != nil && strings.TrimSpace(*req.ReminderAt) == "",
		ScheduleInput:      cleanPtr(req.ScheduleInput),
		ClearScheduleInput: req.ScheduleInput != nil && strings.TrimSpace(*req.ScheduleInput) == "",
	}
	if req.Labels != nil {
		labels := cleanStringSlice(req.Labels)
		input.Labels = &labels
	}

	updated, err := a.tasks.Update(ctx, id, input)
	if err != nil {
		a.logError(r, "update_task_failed", err)
		writeAPIError(w, err)
		return
	}

	writeJSON(w, http.StatusOK, updated)
}

func (a *API) handleCloseTask(w http.ResponseWriter, r *http.Request) {
	if err := requireWriteScope(r.Context()); err != nil {
		writeAPIError(w, err)
		return
	}

	id := strings.TrimSpace(r.PathValue("id"))
	if id == "" {
		writeAPIError(w, apperrors.WithField(apperrors.New(apperrors.CodeValidationError, "task id is required"), "taskId"))
		return
	}

	ctx := task.WithTimezone(r.Context(), strings.TrimSpace(r.Header.Get("X-Timezone")))
	if err := a.tasks.Close(ctx, id); err != nil {
		a.logError(r, "close_task_failed", err)
		writeAPIError(w, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (a *API) handleReopenTask(w http.ResponseWriter, r *http.Request) {
	if err := requireWriteScope(r.Context()); err != nil {
		writeAPIError(w, err)
		return
	}

	id := strings.TrimSpace(r.PathValue("id"))
	if id == "" {
		writeAPIError(w, apperrors.WithField(apperrors.New(apperrors.CodeValidationError, "task id is required"), "taskId"))
		return
	}

	if err := a.tasks.Reopen(r.Context(), id); err != nil {
		a.logError(r, "reopen_task_failed", err)
		writeAPIError(w, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (a *API) handleDeleteTask(w http.ResponseWriter, r *http.Request) {
	if err := requireWriteScope(r.Context()); err != nil {
		writeAPIError(w, err)
		return
	}

	id := strings.TrimSpace(r.PathValue("id"))
	if id == "" {
		writeAPIError(w, apperrors.WithField(apperrors.New(apperrors.CodeValidationError, "task id is required"), "taskId"))
		return
	}

	if err := a.tasks.Delete(r.Context(), id); err != nil {
		a.logError(r, "delete_task_failed", err)
		writeAPIError(w, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
