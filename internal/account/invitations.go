package account

import (
	"context"
	"database/sql"
	sharedpricing "donegeon/web/shared/pricing"
	"fmt"
	"github.com/google/uuid"
	"strings"
)

func (s *Service) InviteMember(ctx context.Context, actorUserID string, workspaceID string, rawEmail string, rawRole string) (TeamInvite, error) {
	actorUserID = strings.TrimSpace(actorUserID)
	workspaceID = strings.TrimSpace(workspaceID)
	email := strings.ToLower(strings.TrimSpace(rawEmail))
	inviteRole := normalizeTeamRole(rawRole)
	if strings.TrimSpace(rawRole) == "" {
		inviteRole = TeamRoleEditor
	}
	if actorUserID == "" || workspaceID == "" {
		return TeamInvite{}, fmt.Errorf("team context is required")
	}
	if email == "" || !strings.Contains(email, "@") {
		return TeamInvite{}, fmt.Errorf("valid invite email is required")
	}
	if !isAssignableInviteRole(inviteRole) {
		return TeamInvite{}, fmt.Errorf("invite role must be one of admin, editor, reader")
	}

	role, err := s.workspaceUserRole(ctx, s.db, workspaceID, actorUserID)
	if err != nil {
		if err == sql.ErrNoRows {
			return TeamInvite{}, fmt.Errorf("not a member of this team")
		}
		return TeamInvite{}, err
	}
	if !canManageTeam(role) {
		return TeamInvite{}, fmt.Errorf("only team owners or admins can invite members")
	}
	team, err := s.workspaceByID(ctx, workspaceID)
	if err != nil {
		if err == sql.ErrNoRows {
			return TeamInvite{}, fmt.Errorf("team not found")
		}
		return TeamInvite{}, err
	}
	if err := requireTeamEntitlement(team, sharedpricing.EntitlementWorkspaceInvites, "Inviting members"); err != nil {
		return TeamInvite{}, err
	}

	var memberCount int
	if err := s.get(ctx, &memberCount, "account_workspace_member_count_by_email.sql", workspaceID, email); err != nil {
		return TeamInvite{}, err
	}
	if memberCount > 0 {
		return TeamInvite{}, fmt.Errorf("user is already a team member")
	}

	var existing TeamInvite
	if err := s.get(ctx, &existing, "account_workspace_invitation_pending_latest_by_email.sql", workspaceID, email); err == nil {
		existing.Role = normalizeTeamRole(existing.Role)
		if existing.Role == inviteRole {
			return existing, nil
		}
		now := nowRFC3339()
		if _, updateErr := s.exec(ctx, "account_workspace_invitation_update_role.sql", inviteRole, now, existing.InvitationCode); updateErr != nil {
			return TeamInvite{}, updateErr
		}
		existing.Role = inviteRole
		existing.UpdatedAt = now
		return existing, nil
	} else if err != sql.ErrNoRows {
		return TeamInvite{}, err
	}

	now := nowRFC3339()
	invite := TeamInvite{
		InvitationCode: uuid.NewString(),
		WorkspaceID:    workspaceID,
		Email:          email,
		Role:           inviteRole,
		Status:         "pending",
		CreatedAt:      now,
		UpdatedAt:      now,
	}

	if _, err := s.exec(ctx, "account_workspace_invitation_insert_pending.sql", invite.InvitationCode, invite.WorkspaceID, invite.Email, invite.Role, invite.CreatedAt, invite.UpdatedAt); err != nil {
		return TeamInvite{}, err
	}

	return invite, nil
}

func (s *Service) CancelInvitation(ctx context.Context, actorUserID string, workspaceID string, invitationCode string) error {
	actorUserID = strings.TrimSpace(actorUserID)
	workspaceID = strings.TrimSpace(workspaceID)
	invitationCode = strings.TrimSpace(invitationCode)
	if actorUserID == "" || workspaceID == "" {
		return fmt.Errorf("team context is required")
	}
	if invitationCode == "" {
		return fmt.Errorf("invitation code is required")
	}

	role, err := s.workspaceUserRole(ctx, s.db, workspaceID, actorUserID)
	if err != nil {
		if err == sql.ErrNoRows {
			return fmt.Errorf("not a member of this team")
		}
		return err
	}
	if !canManageTeam(role) {
		return fmt.Errorf("only team owners or admins can cancel invitations")
	}
	team, err := s.workspaceByID(ctx, workspaceID)
	if err != nil {
		if err == sql.ErrNoRows {
			return fmt.Errorf("team not found")
		}
		return err
	}
	if err := requireTeamEntitlement(team, sharedpricing.EntitlementWorkspaceInvites, "Invitation cancellation"); err != nil {
		return err
	}

	result, err := s.exec(ctx, "account_workspace_invitation_delete_pending_by_code_workspace.sql", invitationCode, workspaceID)
	if err != nil {
		return err
	}
	rows, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if rows == 0 {
		return fmt.Errorf("invitation not found")
	}
	return nil
}

func (s *Service) InvitationForLogin(ctx context.Context, invitationCode string) (InvitationForLogin, error) {
	invitationCode = strings.TrimSpace(invitationCode)
	if invitationCode == "" {
		return InvitationForLogin{}, fmt.Errorf("invitation code is required")
	}

	var row struct {
		InvitationCode string `db:"invitation_code"`
		Email          string `db:"email"`
		Status         string `db:"status"`
		TeamName       string `db:"team_name"`
	}
	if err := s.get(ctx, &row, "account_invitation_for_login_get.sql", invitationCode); err != nil {
		if err == sql.ErrNoRows {
			return InvitationForLogin{}, fmt.Errorf("invitation not found")
		}
		return InvitationForLogin{}, err
	}

	status := strings.ToLower(strings.TrimSpace(row.Status))
	if status != "pending" && status != "accepted" {
		return InvitationForLogin{}, fmt.Errorf("invitation is no longer valid")
	}

	return InvitationForLogin{
		InvitationCode: strings.TrimSpace(row.InvitationCode),
		Email:          strings.TrimSpace(row.Email),
		TeamName:       strings.TrimSpace(row.TeamName),
		Status:         status,
	}, nil
}

func (s *Service) AcceptInvitation(ctx context.Context, userID string, invitationCode string) (Session, error) {
	userID = strings.TrimSpace(userID)
	invitationCode = strings.TrimSpace(invitationCode)
	if userID == "" {
		return Session{}, fmt.Errorf("user is required")
	}
	if invitationCode == "" {
		return Session{}, fmt.Errorf("invitation code is required")
	}

	tx, err := s.db.BeginTxx(ctx, nil)
	if err != nil {
		return Session{}, err
	}
	defer func() {
		_ = tx.Rollback()
	}()

	var user User
	if err := s.txGet(ctx, tx, &user, "account_user_get_by_id.sql", userID); err != nil {
		if err == sql.ErrNoRows {
			return Session{}, fmt.Errorf("user not found")
		}
		return Session{}, err
	}

	var inv workspaceInvitation
	if err := s.txGet(ctx, tx, &inv, "account_workspace_invitation_get_by_code.sql", invitationCode); err != nil {
		if err == sql.ErrNoRows {
			return Session{}, fmt.Errorf("invitation not found")
		}
		return Session{}, err
	}

	if !strings.EqualFold(strings.TrimSpace(inv.Email), strings.TrimSpace(user.Email)) {
		return Session{}, fmt.Errorf("invitation email does not match your account")
	}
	status := strings.ToLower(strings.TrimSpace(inv.Status))
	if status != "pending" && status != "accepted" {
		return Session{}, fmt.Errorf("invitation is no longer valid")
	}
	team, err := s.workspaceByIDTx(ctx, tx, inv.WorkspaceID)
	if err != nil {
		if err == sql.ErrNoRows {
			return Session{}, fmt.Errorf("team not found")
		}
		return Session{}, err
	}
	if status == "pending" && !hasTeamEntitlement(team, sharedpricing.EntitlementWorkspaceInvites) {
		return Session{}, fmt.Errorf("invitation is no longer valid")
	}
	inviteRole := normalizeTeamRole(inv.Role)
	if !isAssignableInviteRole(inviteRole) {
		inviteRole = TeamRoleEditor
	}

	now := nowRFC3339()
	if _, err := s.txExec(ctx, tx, "account_workspace_user_upsert_accept_invite.sql", inv.WorkspaceID, user.ID, user.Email, user.Name, inviteRole, now); err != nil {
		return Session{}, err
	}

	if status == "pending" {
		if _, err := s.txExec(ctx, tx, "account_workspace_invitation_mark_accepted.sql", now, inv.InvitationCode); err != nil {
			return Session{}, err
		}
	}

	if _, err := s.txExec(ctx, tx, "account_user_complete_onboarding_update.sql", inv.WorkspaceID, now, user.ID); err != nil {
		return Session{}, err
	}

	if err := s.ensureInboxProjectTx(ctx, tx, user.ID, inv.WorkspaceID, now); err != nil {
		return Session{}, err
	}
	if err := s.ensureWorkspaceTeamBoardAccessTx(ctx, tx, inv.WorkspaceID, user.ID, now); err != nil {
		return Session{}, err
	}
	if err := tx.Commit(); err != nil {
		return Session{}, err
	}
	return s.GetSession(ctx, user.ID)
}

func normalizeInviteEmails(raw []string, ownerEmail string) []string {
	owner := strings.ToLower(strings.TrimSpace(ownerEmail))
	seen := make(map[string]struct{}, len(raw))
	result := make([]string, 0, len(raw))
	for _, item := range raw {
		email := strings.ToLower(strings.TrimSpace(item))
		if email == "" || !strings.Contains(email, "@") || email == owner {
			continue
		}
		if _, ok := seen[email]; ok {
			continue
		}
		seen[email] = struct{}{}
		result = append(result, email)
	}
	return result
}
