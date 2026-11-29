package account

import (
	"context"
	"database/sql"
	"fmt"
	"github.com/google/uuid"
	"github.com/jmoiron/sqlx"
	"strings"
)

func (s *Service) CompleteOnboarding(ctx context.Context, userID string, personalBoardName string, teamBoardName string, displayName string, inviteEmails []string, plan string) (Session, []TeamInvite, error) {
	trimmedPersonalBoardName := normalizeExplicitBoardName(personalBoardName)
	trimmedTeamBoardName := normalizeExplicitBoardName(teamBoardName)
	requestedPlan := normalizeWorkspacePlan(plan)

	tx, err := s.db.BeginTxx(ctx, nil)
	if err != nil {
		return Session{}, nil, err
	}
	defer func() {
		_ = tx.Rollback()
	}()

	var user User
	if err := s.txGet(ctx, tx, &user, "account_user_get_by_id.sql", strings.TrimSpace(userID)); err != nil {
		if err == sql.ErrNoRows {
			return Session{}, nil, fmt.Errorf("user not found")
		}
		return Session{}, nil, err
	}

	now := nowRFC3339()
	displayName = strings.TrimSpace(displayName)
	if displayName != "" && displayName != user.Name {
		if _, err := s.txExec(ctx, tx, "auth_user_update_name.sql", displayName, now, user.ID); err != nil {
			return Session{}, nil, err
		}
		user.Name = displayName
		user.UpdatedAt = now
	}
	resolvedPersonalBoardName := resolvePersonalBoardName(trimmedPersonalBoardName, user.Name, user.Email)
	resolvedTeamBoardName := ""

	workspaceID := ""
	effectivePlan := requestedPlan
	hasExistingWorkspace := false
	if user.CurrentWorkspace != nil && strings.TrimSpace(*user.CurrentWorkspace) != "" {
		hasExistingWorkspace = true
		workspaceID = strings.TrimSpace(*user.CurrentWorkspace)
		existingWorkspace, err := s.workspaceByIDTx(ctx, tx, workspaceID)
		if err != nil {
			if err == sql.ErrNoRows {
				return Session{}, nil, fmt.Errorf("workspace not found")
			}
			return Session{}, nil, err
		}
		if effectivePlan == "" {
			effectivePlan = normalizeWorkspacePlan(existingWorkspace.Plan)
		}
	} else {
		workspaceID = "W_" + uuid.NewString()
		if effectivePlan == "" {
			effectivePlan = PlanPersonal
		}
	}
	if effectivePlan != PlanPersonal {
		resolvedTeamBoardName = resolveTeamBoardName(trimmedTeamBoardName, user.Name, user.Email)
	}
	resolvedWorkspaceName := resolveWorkspaceName(effectivePlan, resolvedPersonalBoardName, resolvedTeamBoardName)
	if hasExistingWorkspace {
		if requestedPlan == "" {
			if _, err := s.txExec(ctx, tx, "account_workspace_update_name.sql", resolvedWorkspaceName, now, workspaceID); err != nil {
				return Session{}, nil, err
			}
		} else {
			trialEndsAt := billingTrialEndsAt(now, effectivePlan)
			if _, err := s.txExec(ctx, tx, "account_workspace_update_name_plan.sql", resolvedWorkspaceName, effectivePlan, nullableString(trialEndsAt), now, workspaceID); err != nil {
				return Session{}, nil, err
			}
		}
	} else {
		trialEndsAt := billingTrialEndsAt(now, effectivePlan)
		if _, err := s.txExec(ctx, tx, "account_workspace_insert.sql", workspaceID, resolvedWorkspaceName, effectivePlan, nullableString(trialEndsAt), now, now); err != nil {
			return Session{}, nil, err
		}
	}

	if _, err := s.txExec(ctx, tx, "account_workspace_user_owner_upsert.sql", workspaceID, user.ID, user.Email, user.Name, now); err != nil {
		return Session{}, nil, err
	}

	normalizedInvites := inviteEmails
	if effectivePlan == PlanPersonal {
		normalizedInvites = nil
	}
	invites := make([]TeamInvite, 0, len(normalizedInvites))
	for _, email := range normalizeInviteEmails(normalizedInvites, user.Email) {
		code := uuid.NewString()
		if _, err := s.txExec(ctx, tx, "account_workspace_invitation_insert_pending.sql", code, workspaceID, email, TeamRoleEditor, now, now); err != nil {
			return Session{}, nil, err
		}
		invites = append(invites, TeamInvite{
			InvitationCode: code,
			WorkspaceID:    workspaceID,
			Email:          email,
			Role:           TeamRoleEditor,
			Status:         "pending",
			CreatedAt:      now,
			UpdatedAt:      now,
		})
	}

	if _, err := s.txExec(ctx, tx, "account_user_complete_onboarding_update.sql", workspaceID, now, user.ID); err != nil {
		return Session{}, nil, err
	}

	if err := s.ensureInboxProjectTx(ctx, tx, user.ID, workspaceID, now); err != nil {
		return Session{}, nil, err
	}
	if err := s.ensurePersonalBoardProjectTx(ctx, tx, user.ID, workspaceID, resolvedPersonalBoardName, now); err != nil {
		return Session{}, nil, err
	}
	if effectivePlan != PlanPersonal {
		if err := s.ensureTeamBoardProjectTx(ctx, tx, user.ID, workspaceID, resolvedTeamBoardName, now); err != nil {
			return Session{}, nil, err
		}
	}
	if err := tx.Commit(); err != nil {
		return Session{}, nil, err
	}

	session, err := s.GetSession(ctx, user.ID)
	if err != nil {
		return Session{}, nil, err
	}
	return session, invites, nil
}

func (s *Service) ensureDefaultProjects(ctx context.Context, userID string, workspaceID string, teamName string) error {
	now := nowRFC3339()
	boardName := defaultBoardProjectName(teamName)
	if _, err := s.exec(ctx, "account_project_upsert_by_id.sql", projectStorageID(workspaceID, "board"), boardName, 0, userID, workspaceID, now, now); err != nil {
		return err
	}
	if err := s.UpsertBoardMembership(ctx, workspaceID, defaultBoardID, userID); err != nil {
		return err
	}
	if _, err := s.exec(ctx, "account_project_upsert_by_id.sql", projectStorageID(workspaceID, "inbox"), "inbox", 1, userID, workspaceID, now, now); err != nil {
		return err
	}
	return nil
}

func (s *Service) ensureDefaultProjectsTx(ctx context.Context, tx *sqlx.Tx, userID string, workspaceID string, teamName string, now string) error {
	boardName := defaultBoardProjectName(teamName)
	if _, err := s.txExec(ctx, tx, "account_project_upsert_by_id.sql", projectStorageID(workspaceID, "board"), boardName, 0, userID, workspaceID, now, now); err != nil {
		return err
	}
	if err := s.upsertBoardMembershipTx(ctx, tx, workspaceID, defaultBoardID, userID, now); err != nil {
		return err
	}
	if _, err := s.txExec(ctx, tx, "account_project_upsert_by_id.sql", projectStorageID(workspaceID, "inbox"), "inbox", 1, userID, workspaceID, now, now); err != nil {
		return err
	}
	return nil
}

func (s *Service) ensureInboxProjectTx(ctx context.Context, tx *sqlx.Tx, userID string, workspaceID string, now string) error {
	_, err := s.txExec(ctx, tx, "account_project_upsert_by_id.sql", projectStorageID(workspaceID, "inbox"), "inbox", 1, userID, workspaceID, now, now)
	return err
}

func (s *Service) ensurePersonalBoardProjectTx(ctx context.Context, tx *sqlx.Tx, userID string, workspaceID string, boardName string, now string) error {
	if _, err := s.txExec(ctx, tx, "account_project_upsert_by_id.sql", projectStorageID(workspaceID, "board"), boardName, 0, userID, workspaceID, now, now); err != nil {
		return err
	}
	return s.upsertBoardMembershipTx(ctx, tx, workspaceID, defaultBoardID, userID, now)
}

func (s *Service) ensureTeamBoardProjectTx(ctx context.Context, tx *sqlx.Tx, userID string, workspaceID string, boardName string, now string) error {
	if _, err := s.txExec(ctx, tx, "account_project_upsert_by_id.sql", projectStorageID(workspaceID, teamBoardID), boardName, 0, userID, workspaceID, now, now); err != nil {
		return err
	}
	return s.upsertBoardMembershipsForWorkspaceTx(ctx, tx, workspaceID, teamBoardID, now)
}
