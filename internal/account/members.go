package account

import (
	"context"
	"database/sql"
	sharedpricing "donegeon/web/shared/pricing"
	"fmt"
	"strings"
)

func (s *Service) UpdateMemberRole(ctx context.Context, actorUserID string, workspaceID string, targetUserID string, role string) (TeamMember, error) {
	actorUserID = strings.TrimSpace(actorUserID)
	workspaceID = strings.TrimSpace(workspaceID)
	targetUserID = strings.TrimSpace(targetUserID)
	nextRole := normalizeTeamRole(role)

	if actorUserID == "" || workspaceID == "" {
		return TeamMember{}, fmt.Errorf("team context is required")
	}
	if targetUserID == "" {
		return TeamMember{}, fmt.Errorf("target user is required")
	}
	if !isSupportedTeamRole(nextRole) {
		return TeamMember{}, fmt.Errorf("role must be one of owner, admin, editor, reader")
	}

	actorRole, err := s.workspaceUserRole(ctx, s.db, workspaceID, actorUserID)
	if err != nil {
		if err == sql.ErrNoRows {
			return TeamMember{}, fmt.Errorf("not a member of this team")
		}
		return TeamMember{}, err
	}
	if actorRole != TeamRoleOwner {
		return TeamMember{}, fmt.Errorf("only team owners can change roles")
	}
	team, err := s.workspaceByID(ctx, workspaceID)
	if err != nil {
		if err == sql.ErrNoRows {
			return TeamMember{}, fmt.Errorf("team not found")
		}
		return TeamMember{}, err
	}
	if err := requireTeamEntitlement(team, sharedpricing.EntitlementTeamRoles, "Role changes"); err != nil {
		return TeamMember{}, err
	}

	targetMember, err := s.workspaceMemberByID(ctx, s.db, workspaceID, targetUserID)
	if err != nil {
		if err == sql.ErrNoRows {
			return TeamMember{}, fmt.Errorf("target member not found")
		}
		return TeamMember{}, err
	}

	if targetMember.Role == TeamRoleOwner && targetUserID != actorUserID {
		return TeamMember{}, fmt.Errorf("owner role cannot be reassigned in this build")
	}
	if targetUserID == actorUserID && nextRole != TeamRoleOwner {
		return TeamMember{}, fmt.Errorf("owner cannot demote themselves")
	}
	if nextRole == TeamRoleOwner && targetUserID != actorUserID {
		return TeamMember{}, fmt.Errorf("owner role transfer is not supported yet")
	}

	if _, err := s.exec(ctx, "account_workspace_user_update_role.sql", nextRole, workspaceID, targetUserID); err != nil {
		return TeamMember{}, err
	}

	return s.workspaceMemberByID(ctx, s.db, workspaceID, targetUserID)
}

func (s *Service) RemoveMember(ctx context.Context, actorUserID string, workspaceID string, targetUserID string) error {
	actorUserID = strings.TrimSpace(actorUserID)
	workspaceID = strings.TrimSpace(workspaceID)
	targetUserID = strings.TrimSpace(targetUserID)
	if actorUserID == "" || workspaceID == "" {
		return fmt.Errorf("team context is required")
	}
	if targetUserID == "" {
		return fmt.Errorf("target user is required")
	}
	if targetUserID == actorUserID {
		return fmt.Errorf("owner cannot remove themselves")
	}

	actorRole, err := s.workspaceUserRole(ctx, s.db, workspaceID, actorUserID)
	if err != nil {
		if err == sql.ErrNoRows {
			return fmt.Errorf("not a member of this team")
		}
		return err
	}
	if actorRole != TeamRoleOwner {
		return fmt.Errorf("only team owners can remove members")
	}
	team, err := s.workspaceByID(ctx, workspaceID)
	if err != nil {
		if err == sql.ErrNoRows {
			return fmt.Errorf("team not found")
		}
		return err
	}
	if err := requireTeamEntitlement(team, sharedpricing.EntitlementTeamRoles, "Member removal"); err != nil {
		return err
	}

	targetMember, err := s.workspaceMemberByID(ctx, s.db, workspaceID, targetUserID)
	if err != nil {
		if err == sql.ErrNoRows {
			return fmt.Errorf("target member not found")
		}
		return err
	}
	if targetMember.Role == TeamRoleOwner {
		return fmt.Errorf("owner cannot be removed")
	}

	now := nowRFC3339()
	tx, err := s.db.BeginTxx(ctx, nil)
	if err != nil {
		return err
	}
	defer func() {
		_ = tx.Rollback()
	}()

	result, err := s.txExec(ctx, tx, "account_workspace_user_delete.sql", workspaceID, targetUserID)
	if err != nil {
		return err
	}
	rows, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if rows == 0 {
		return fmt.Errorf("target member not found")
	}

	if _, err := s.txExec(ctx, tx, "account_user_clear_workspace_if_current.sql", workspaceID, workspaceID, workspaceID, now, targetUserID); err != nil {
		return err
	}

	if _, err := s.txExec(ctx, tx, "account_board_memberships_delete_by_workspace_user.sql", workspaceID, targetUserID); err != nil {
		return err
	}

	if _, err := s.txExec(ctx, tx, "account_auth_sessions_revoke_by_user_workspace.sql", now, now, targetUserID, workspaceID); err != nil {
		return err
	}

	if err := tx.Commit(); err != nil {
		return err
	}
	return nil
}

func normalizeTeamRole(role string) string {
	role = strings.ToLower(strings.TrimSpace(role))
	switch role {
	case TeamRoleOwner:
		return TeamRoleOwner
	case TeamRoleAdmin:
		return TeamRoleAdmin
	case TeamRoleEditor:
		return TeamRoleEditor
	case TeamRoleReader:
		return TeamRoleReader
	default:
		return TeamRoleReader
	}
}

func isSupportedTeamRole(role string) bool {
	switch strings.ToLower(strings.TrimSpace(role)) {
	case TeamRoleOwner, TeamRoleAdmin, TeamRoleEditor, TeamRoleReader:
		return true
	default:
		return false
	}
}

func canManageTeam(role string) bool {
	role = normalizeTeamRole(role)
	return role == TeamRoleOwner || role == TeamRoleAdmin
}

func canWriteTeamRole(role string) bool {
	return normalizeTeamRole(role) != TeamRoleReader
}

func isAssignableInviteRole(role string) bool {
	role = normalizeTeamRole(role)
	return role == TeamRoleAdmin || role == TeamRoleEditor || role == TeamRoleReader
}
