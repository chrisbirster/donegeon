package account

import (
	"context"
	"database/sql"
	sharedpricing "donegeon/web/shared/pricing"
	"fmt"
	"github.com/jmoiron/sqlx"
	"strings"
	"time"
)

func (s *Service) BillingWorkspace(ctx context.Context, actorUserID string, workspaceID string) (Team, error) {
	actorUserID = strings.TrimSpace(actorUserID)
	workspaceID = strings.TrimSpace(workspaceID)
	if actorUserID == "" || workspaceID == "" {
		return Team{}, fmt.Errorf("team context is required")
	}

	role, err := s.workspaceUserRole(ctx, s.db, workspaceID, actorUserID)
	if err != nil {
		if err == sql.ErrNoRows {
			return Team{}, fmt.Errorf("not a member of this team")
		}
		return Team{}, err
	}
	if !canManageTeam(role) {
		return Team{}, fmt.Errorf("only team owners or admins can manage billing")
	}

	team, err := s.workspaceByID(ctx, workspaceID)
	if err != nil {
		if err == sql.ErrNoRows {
			return Team{}, fmt.Errorf("team not found")
		}
		return Team{}, err
	}
	return team, nil
}

func (s *Service) WorkspaceSeatCount(ctx context.Context, workspaceID string) (int, error) {
	workspaceID = strings.TrimSpace(workspaceID)
	if workspaceID == "" {
		return 0, fmt.Errorf("workspace id is required")
	}

	var count int
	if err := s.get(ctx, &count, "account_workspace_user_count.sql", workspaceID); err != nil {
		return 0, err
	}
	if count < 1 {
		count = 1
	}
	return count, nil
}

func (s *Service) BeginProTrial(ctx context.Context, workspaceID string) (Team, error) {
	workspaceID = strings.TrimSpace(workspaceID)
	if workspaceID == "" {
		return Team{}, fmt.Errorf("workspace id is required")
	}

	team, err := s.workspaceByID(ctx, workspaceID)
	if err != nil {
		if err == sql.ErrNoRows {
			return Team{}, fmt.Errorf("team not found")
		}
		return Team{}, err
	}
	switch team.BillingState {
	case "trial":
		return team, nil
	case "paid":
		return Team{}, fmt.Errorf("workspace is already on paid Pro")
	case "sales":
		return Team{}, fmt.Errorf("workspace is already on Enterprise")
	}

	now := time.Now().UTC()
	nowRFC3339 := now.Format(time.RFC3339)
	trialEndsAt := now.Add(14 * 24 * time.Hour).Format(time.RFC3339)
	result, err := s.exec(ctx, "account_workspace_begin_pro_trial.sql", PlanProTrial, trialEndsAt, nowRFC3339, workspaceID)
	if err != nil {
		return Team{}, err
	}
	rows, err := result.RowsAffected()
	if err != nil {
		return Team{}, err
	}
	if rows == 0 {
		return Team{}, fmt.Errorf("team not found")
	}
	return s.workspaceByID(ctx, workspaceID)
}

func (s *Service) EndProTrial(ctx context.Context, actorUserID string, workspaceID string) (Team, error) {
	team, err := s.BillingWorkspace(ctx, actorUserID, workspaceID)
	if err != nil {
		return Team{}, err
	}
	if team.BillingState != "trial" {
		return Team{}, fmt.Errorf("workspace is not on an active Pro trial")
	}

	tx, err := s.db.BeginTxx(ctx, nil)
	if err != nil {
		return Team{}, err
	}
	defer func() {
		_ = tx.Rollback()
	}()

	now := nowRFC3339()
	result, err := s.txExec(ctx, tx, "account_workspace_downgrade_by_id.sql", PlanPersonal, now, strings.TrimSpace(workspaceID))
	if err != nil {
		return Team{}, err
	}
	rows, err := result.RowsAffected()
	if err != nil {
		return Team{}, err
	}
	if rows == 0 {
		return Team{}, fmt.Errorf("team not found")
	}

	if _, err := s.txExec(ctx, tx, "account_workspace_invitations_delete_pending_by_workspace.sql", team.ID); err != nil {
		return Team{}, err
	}

	if err := tx.Commit(); err != nil {
		return Team{}, err
	}
	return s.workspaceByID(ctx, workspaceID)
}

func (s *Service) ActivateProFromStripe(ctx context.Context, workspaceID string, customerID string, subscriptionID string, priceID string, billingEmail string) (Team, error) {
	workspaceID = strings.TrimSpace(workspaceID)
	if workspaceID == "" {
		return Team{}, fmt.Errorf("workspace id is required")
	}

	now := nowRFC3339()
	result, err := s.exec(
		ctx,
		"account_workspace_activate_pro_from_stripe.sql",
		PlanPro,
		strings.TrimSpace(customerID),
		strings.TrimSpace(subscriptionID),
		strings.TrimSpace(priceID),
		strings.TrimSpace(billingEmail),
		strings.TrimSpace(billingEmail),
		now,
		workspaceID,
	)
	if err != nil {
		return Team{}, err
	}
	rows, err := result.RowsAffected()
	if err != nil {
		return Team{}, err
	}
	if rows == 0 {
		return Team{}, fmt.Errorf("team not found")
	}
	return s.workspaceByID(ctx, workspaceID)
}

func (s *Service) DowngradePersonalByStripeSubscription(ctx context.Context, subscriptionID string) error {
	subscriptionID = strings.TrimSpace(subscriptionID)
	if subscriptionID == "" {
		return fmt.Errorf("subscription id is required")
	}

	tx, err := s.db.BeginTxx(ctx, nil)
	if err != nil {
		return err
	}
	defer func() {
		_ = tx.Rollback()
	}()

	team, err := s.workspaceBySubscriptionIDTx(ctx, tx, subscriptionID)
	if err != nil {
		if err == sql.ErrNoRows {
			return fmt.Errorf("subscription not found")
		}
		return err
	}

	now := nowRFC3339()
	result, err := s.txExec(ctx, tx, "account_workspace_downgrade_by_subscription.sql", PlanPersonal, now, subscriptionID)
	if err != nil {
		return err
	}
	rows, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if rows == 0 {
		return fmt.Errorf("subscription not found")
	}

	if _, err := s.txExec(ctx, tx, "account_workspace_invitations_delete_pending_by_workspace.sql", team.ID); err != nil {
		return err
	}

	return tx.Commit()
}

func (s *Service) workspaceBySubscriptionIDTx(ctx context.Context, tx *sqlx.Tx, subscriptionID string) (Team, error) {
	var row Team
	err := s.txGet(ctx, tx, &row, "account_workspace_get_by_subscription_id.sql", subscriptionID)
	applyWorkspacePricing(&row)
	return row, err
}

func normalizeWorkspacePlan(raw string) string {
	value := strings.ToLower(strings.TrimSpace(raw))
	switch value {
	case "free", PlanPersonal:
		return PlanPersonal
	case PlanProTrial:
		return PlanProTrial
	case PlanPro:
		return PlanPro
	case PlanEnterprise:
		return PlanEnterprise
	default:
		return ""
	}
}

func applyWorkspacePricing(team *Team) {
	if team == nil {
		return
	}
	profile := sharedpricing.LookupWorkspacePlan(team.Plan)
	team.Plan = profile.WorkspacePlan
	team.PlanFamily = profile.PlanFamily
	team.BillingState = profile.BillingState
	team.Entitlements = profile.Entitlements
}

func hasTeamEntitlement(team Team, entitlement string) bool {
	return sharedpricing.HasEntitlement(team.Entitlements, entitlement)
}

func requireTeamEntitlement(team Team, entitlement string, action string) error {
	if hasTeamEntitlement(team, entitlement) {
		return nil
	}
	return fmt.Errorf("%s", teamEntitlementError(team, action))
}

func teamEntitlementError(team Team, action string) string {
	label := sharedpricing.LookupWorkspacePlan(team.Plan).DisplayLabel
	if label == "" {
		label = "current plan"
	}
	if label == "Free" {
		return fmt.Sprintf("%s is unavailable on Free. Upgrade this workspace to Pro to continue.", action)
	}
	return fmt.Sprintf("%s is unavailable on the current plan.", action)
}

func nullableString(raw string) any {
	value := strings.TrimSpace(raw)
	if value == "" {
		return nil
	}
	return value
}

func billingTrialEndsAt(nowRFC3339 string, plan string) string {
	if normalizeWorkspacePlan(plan) != PlanProTrial {
		return ""
	}
	parsed, err := time.Parse(time.RFC3339Nano, nowRFC3339)
	if err != nil {
		parsed, err = time.Parse(time.RFC3339, nowRFC3339)
		if err != nil {
			parsed = time.Now().UTC()
		}
	}
	return parsed.Add(14 * 24 * time.Hour).UTC().Format(time.RFC3339)
}
