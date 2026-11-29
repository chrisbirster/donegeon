package account

import (
	"context"
	"database/sql"
	"donegeon/internal/tenant"
	sharedpricing "donegeon/web/shared/pricing"
	"fmt"
	"github.com/jmoiron/sqlx"
	"strings"
)

func (s *Service) ensureWorkspaceTeamBoardAccessTx(ctx context.Context, tx *sqlx.Tx, workspaceID string, userID string, now string) error {
	projectIDs, err := s.teamBoardProjectIDsTx(ctx, tx, workspaceID)
	if err != nil {
		return err
	}
	for _, projectID := range projectIDs {
		boardID := normalizeBoardID(tenant.ProjectSlug(projectID))
		if err := s.upsertBoardMembershipTx(ctx, tx, workspaceID, boardID, userID, now); err != nil {
			return err
		}
	}
	return nil
}

func (s *Service) teamBoardProjectIDsTx(ctx context.Context, tx *sqlx.Tx, workspaceID string) ([]string, error) {
	rows := []string{}
	if err := s.txSelectRows(ctx, tx, &rows, "account_team_board_project_ids_list.sql", workspaceID); err != nil {
		return nil, err
	}
	return rows, nil
}

func (s *Service) upsertBoardMembershipTx(ctx context.Context, tx *sqlx.Tx, workspaceID string, boardID string, userID string, now string) error {
	workspaceID = strings.TrimSpace(workspaceID)
	userID = strings.TrimSpace(userID)
	boardID = normalizeBoardID(boardID)
	now = strings.TrimSpace(now)
	if now == "" {
		now = nowRFC3339()
	}
	if workspaceID == "" || userID == "" || boardID == "" {
		return fmt.Errorf("board membership context is required")
	}
	_, err := s.txExec(ctx, tx, "account_board_membership_upsert.sql", boardID, workspaceID, userID, now, now)
	return err
}

func (s *Service) upsertBoardMembershipsForWorkspaceTx(ctx context.Context, tx *sqlx.Tx, workspaceID string, boardID string, now string) error {
	workspaceID = strings.TrimSpace(workspaceID)
	boardID = normalizeBoardID(boardID)
	if now == "" {
		now = nowRFC3339()
	}
	if workspaceID == "" || boardID == "" {
		return fmt.Errorf("board membership context is required")
	}
	_, err := s.txExec(ctx, tx, "account_board_membership_upsert_from_workspace_users.sql", boardID, now, now, workspaceID)
	return err
}

func (s *Service) UpsertBoardMembership(ctx context.Context, workspaceID string, boardID string, userID string) error {
	workspaceID = strings.TrimSpace(workspaceID)
	userID = strings.TrimSpace(userID)
	boardID = normalizeBoardID(boardID)
	if workspaceID == "" || userID == "" || boardID == "" {
		return fmt.Errorf("board membership context is required")
	}

	now := nowRFC3339()
	_, err := s.exec(ctx, "account_board_membership_upsert.sql", boardID, workspaceID, userID, now, now)
	return err
}

func (s *Service) UpsertBoardMembershipsForWorkspace(ctx context.Context, workspaceID string, boardID string) error {
	workspaceID = strings.TrimSpace(workspaceID)
	boardID = normalizeBoardID(boardID)
	if workspaceID == "" || boardID == "" {
		return fmt.Errorf("board membership context is required")
	}

	now := nowRFC3339()
	_, err := s.exec(ctx, "account_board_membership_upsert_from_workspace_users.sql", boardID, now, now, workspaceID)
	return err
}

func (s *Service) ListBoardMembers(ctx context.Context, actorUserID string, workspaceID string, boardID string) ([]TeamMember, error) {
	actorUserID = strings.TrimSpace(actorUserID)
	workspaceID = strings.TrimSpace(workspaceID)
	boardID = normalizeBoardID(boardID)
	if actorUserID == "" || workspaceID == "" || boardID == "" {
		return nil, fmt.Errorf("board membership context is required")
	}

	if _, err := s.workspaceUserRole(ctx, s.db, workspaceID, actorUserID); err != nil {
		if err == sql.ErrNoRows {
			return nil, fmt.Errorf("not a member of this team")
		}
		return nil, err
	}

	allowed, err := s.HasBoardAccess(ctx, actorUserID, workspaceID, boardID)
	if err != nil {
		return nil, err
	}
	if !allowed {
		return nil, fmt.Errorf("no access to this board")
	}

	members := []TeamMember{}
	if err := s.selectRows(ctx, &members, "account_board_members_list.sql", workspaceID, boardID); err != nil {
		return nil, err
	}
	for i := range members {
		members[i].Role = normalizeTeamRole(members[i].Role)
	}
	return members, nil
}

func (s *Service) AddBoardMember(ctx context.Context, actorUserID string, workspaceID string, boardID string, targetUserID string) (TeamMember, error) {
	actorUserID = strings.TrimSpace(actorUserID)
	workspaceID = strings.TrimSpace(workspaceID)
	boardID = normalizeBoardID(boardID)
	targetUserID = strings.TrimSpace(targetUserID)
	if actorUserID == "" || workspaceID == "" || boardID == "" {
		return TeamMember{}, fmt.Errorf("board membership context is required")
	}
	if targetUserID == "" {
		return TeamMember{}, fmt.Errorf("target user is required")
	}

	actorRole, err := s.workspaceUserRole(ctx, s.db, workspaceID, actorUserID)
	if err != nil {
		if err == sql.ErrNoRows {
			return TeamMember{}, fmt.Errorf("not a member of this team")
		}
		return TeamMember{}, err
	}
	if !canManageTeam(actorRole) {
		return TeamMember{}, fmt.Errorf("only team owners or admins can manage board members")
	}
	team, err := s.workspaceByID(ctx, workspaceID)
	if err != nil {
		if err == sql.ErrNoRows {
			return TeamMember{}, fmt.Errorf("team not found")
		}
		return TeamMember{}, err
	}
	if err := requireTeamEntitlement(team, sharedpricing.EntitlementBoardMemberManagement, "Board member management"); err != nil {
		return TeamMember{}, err
	}

	allowed, err := s.HasBoardAccess(ctx, actorUserID, workspaceID, boardID)
	if err != nil {
		return TeamMember{}, err
	}
	if !allowed {
		return TeamMember{}, fmt.Errorf("no access to this board")
	}

	targetMember, err := s.workspaceMemberByID(ctx, s.db, workspaceID, targetUserID)
	if err != nil {
		if err == sql.ErrNoRows {
			return TeamMember{}, fmt.Errorf("target member not found")
		}
		return TeamMember{}, err
	}

	if err := s.UpsertBoardMembership(ctx, workspaceID, boardID, targetUserID); err != nil {
		return TeamMember{}, err
	}
	return targetMember, nil
}

func (s *Service) RemoveBoardMember(ctx context.Context, actorUserID string, workspaceID string, boardID string, targetUserID string) error {
	actorUserID = strings.TrimSpace(actorUserID)
	workspaceID = strings.TrimSpace(workspaceID)
	boardID = normalizeBoardID(boardID)
	targetUserID = strings.TrimSpace(targetUserID)
	if actorUserID == "" || workspaceID == "" || boardID == "" {
		return fmt.Errorf("board membership context is required")
	}
	if targetUserID == "" {
		return fmt.Errorf("target user is required")
	}
	if targetUserID == actorUserID {
		return fmt.Errorf("cannot remove yourself from this board")
	}

	actorRole, err := s.workspaceUserRole(ctx, s.db, workspaceID, actorUserID)
	if err != nil {
		if err == sql.ErrNoRows {
			return fmt.Errorf("not a member of this team")
		}
		return err
	}
	if !canManageTeam(actorRole) {
		return fmt.Errorf("only team owners or admins can manage board members")
	}
	team, err := s.workspaceByID(ctx, workspaceID)
	if err != nil {
		if err == sql.ErrNoRows {
			return fmt.Errorf("team not found")
		}
		return err
	}
	if err := requireTeamEntitlement(team, sharedpricing.EntitlementBoardMemberManagement, "Board member management"); err != nil {
		return err
	}

	allowed, err := s.HasBoardAccess(ctx, actorUserID, workspaceID, boardID)
	if err != nil {
		return err
	}
	if !allowed {
		return fmt.Errorf("no access to this board")
	}

	if _, err := s.workspaceMemberByID(ctx, s.db, workspaceID, targetUserID); err != nil {
		if err == sql.ErrNoRows {
			return fmt.Errorf("target member not found")
		}
		return err
	}

	result, err := s.exec(ctx, "account_board_membership_delete_one.sql", workspaceID, boardID, targetUserID)
	if err != nil {
		return err
	}
	rows, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if rows == 0 {
		return fmt.Errorf("board member not found")
	}
	return nil
}

func (s *Service) HasBoardAccess(ctx context.Context, userID string, workspaceID string, boardID string) (bool, error) {
	userID = strings.TrimSpace(userID)
	workspaceID = strings.TrimSpace(workspaceID)
	boardID = normalizeBoardID(boardID)
	if userID == "" || workspaceID == "" || boardID == "" {
		return false, fmt.Errorf("board access context is required")
	}

	var count int
	if err := s.get(ctx, &count, "account_board_access_count.sql", boardID, workspaceID, userID); err != nil {
		return false, err
	}
	return count > 0, nil
}

func (s *Service) CanWriteBoard(ctx context.Context, userID string, workspaceID string, boardID string) (bool, error) {
	allowed, err := s.HasBoardAccess(ctx, userID, workspaceID, boardID)
	if err != nil || !allowed {
		return false, err
	}

	role, err := s.workspaceUserRole(ctx, s.db, strings.TrimSpace(workspaceID), strings.TrimSpace(userID))
	if err != nil {
		if err == sql.ErrNoRows {
			return false, nil
		}
		return false, err
	}
	return canWriteTeamRole(role), nil
}

func (s *Service) CanWriteWorkspace(ctx context.Context, userID string, workspaceID string) (bool, error) {
	userID = strings.TrimSpace(userID)
	workspaceID = strings.TrimSpace(workspaceID)
	if userID == "" || workspaceID == "" {
		return false, fmt.Errorf("workspace access context is required")
	}

	role, err := s.workspaceUserRole(ctx, s.db, workspaceID, userID)
	if err != nil {
		if err == sql.ErrNoRows {
			return false, nil
		}
		return false, err
	}
	return canWriteTeamRole(role), nil
}

func (s *Service) DeleteBoardMembershipsForBoard(ctx context.Context, workspaceID string, boardID string) error {
	workspaceID = strings.TrimSpace(workspaceID)
	boardID = normalizeBoardID(boardID)
	if workspaceID == "" || boardID == "" {
		return fmt.Errorf("board membership context is required")
	}
	_, err := s.exec(ctx, "account_board_memberships_delete_for_board.sql", workspaceID, boardID)
	return err
}
