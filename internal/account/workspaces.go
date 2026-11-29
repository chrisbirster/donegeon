package account

import (
	"context"
	"database/sql"
	sharedpricing "donegeon/web/shared/pricing"
	"fmt"
	"github.com/jmoiron/sqlx"
	"strings"
)

func (s *Service) GetTeamSettings(ctx context.Context, actorUserID string, workspaceID string) (TeamSettings, error) {
	actorUserID = strings.TrimSpace(actorUserID)
	workspaceID = strings.TrimSpace(workspaceID)
	if actorUserID == "" || workspaceID == "" {
		return TeamSettings{}, fmt.Errorf("team context is required")
	}

	role, err := s.workspaceUserRole(ctx, s.db, workspaceID, actorUserID)
	if err != nil {
		if err == sql.ErrNoRows {
			return TeamSettings{}, fmt.Errorf("not a member of this team")
		}
		return TeamSettings{}, err
	}

	team, err := s.workspaceByID(ctx, workspaceID)
	if err != nil {
		if err == sql.ErrNoRows {
			return TeamSettings{}, fmt.Errorf("team not found")
		}
		return TeamSettings{}, err
	}

	members := []TeamMember{}
	if err := s.selectRows(ctx, &members, "account_team_members_list.sql", workspaceID); err != nil {
		return TeamSettings{}, err
	}
	for i := range members {
		members[i].Role = normalizeTeamRole(members[i].Role)
	}

	invitations := []TeamInvite{}
	if err := s.selectRows(ctx, &invitations, "account_workspace_invitations_pending_list.sql", workspaceID); err != nil {
		return TeamSettings{}, err
	}
	for i := range invitations {
		invitations[i].Role = normalizeTeamRole(invitations[i].Role)
	}

	return TeamSettings{
		Team:            team,
		Members:         members,
		Invitations:     invitations,
		CurrentUserID:   actorUserID,
		CurrentUserRole: role,
		CanManage:       canManageTeam(role),
	}, nil
}

func (s *Service) UpdateTeamName(ctx context.Context, actorUserID string, workspaceID string, teamName string) (Team, error) {
	actorUserID = strings.TrimSpace(actorUserID)
	workspaceID = strings.TrimSpace(workspaceID)
	teamName = strings.TrimSpace(teamName)
	if actorUserID == "" || workspaceID == "" {
		return Team{}, fmt.Errorf("team context is required")
	}
	if teamName == "" {
		return Team{}, fmt.Errorf("team name is required")
	}

	role, err := s.workspaceUserRole(ctx, s.db, workspaceID, actorUserID)
	if err != nil {
		if err == sql.ErrNoRows {
			return Team{}, fmt.Errorf("not a member of this team")
		}
		return Team{}, err
	}
	if !canManageTeam(role) {
		return Team{}, fmt.Errorf("only team owners or admins can update team settings")
	}
	team, err := s.workspaceByID(ctx, workspaceID)
	if err != nil {
		if err == sql.ErrNoRows {
			return Team{}, fmt.Errorf("team not found")
		}
		return Team{}, err
	}
	if err := requireTeamEntitlement(team, sharedpricing.EntitlementTeamAdmin, "Team profile changes"); err != nil {
		return Team{}, err
	}

	now := nowRFC3339()
	tx, err := s.db.BeginTxx(ctx, nil)
	if err != nil {
		return Team{}, err
	}
	defer func() {
		_ = tx.Rollback()
	}()

	if _, err := s.txExec(ctx, tx, "account_workspace_update_name.sql", teamName, now, workspaceID); err != nil {
		return Team{}, err
	}

	if err := s.ensureInboxProjectTx(ctx, tx, actorUserID, workspaceID, now); err != nil {
		return Team{}, err
	}
	if team.Plan == PlanPersonal {
		if err := s.ensurePersonalBoardProjectTx(ctx, tx, actorUserID, workspaceID, teamName, now); err != nil {
			return Team{}, err
		}
	} else {
		if err := s.ensureTeamBoardProjectTx(ctx, tx, actorUserID, workspaceID, teamName, now); err != nil {
			return Team{}, err
		}
	}

	if err := tx.Commit(); err != nil {
		return Team{}, err
	}

	return s.workspaceByID(ctx, workspaceID)
}

func (s *Service) GetWorkspace(ctx context.Context, id string) (Team, error) {
	return s.workspaceByID(ctx, id)
}

func (s *Service) workspaceByID(ctx context.Context, id string) (Team, error) {
	var row Team
	err := s.get(ctx, &row, "account_workspace_get_by_id.sql", id)
	applyWorkspacePricing(&row)
	return row, err
}

func (s *Service) workspaceByIDTx(ctx context.Context, tx *sqlx.Tx, id string) (Team, error) {
	var row Team
	err := s.txGet(ctx, tx, &row, "account_workspace_get_by_id.sql", id)
	applyWorkspacePricing(&row)
	return row, err
}

func (s *Service) workspaceUserRole(ctx context.Context, db sqlx.QueryerContext, workspaceID string, userID string) (string, error) {
	var role string
	err := s.getQueryer(ctx, db, &role, "account_workspace_user_role.sql", workspaceID, userID)
	if err != nil {
		return "", err
	}
	return normalizeTeamRole(role), nil
}

func (s *Service) workspaceMemberByID(ctx context.Context, db sqlx.QueryerContext, workspaceID string, userID string) (TeamMember, error) {
	var member TeamMember
	err := s.getQueryer(ctx, db, &member, "account_workspace_member_get_by_id.sql", workspaceID, userID)
	if err != nil {
		return TeamMember{}, err
	}
	member.Role = normalizeTeamRole(member.Role)
	return member, nil
}
