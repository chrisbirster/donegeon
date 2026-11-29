package account

import ()

type User struct {
	ID               string  `db:"id" json:"id"`
	Email            string  `db:"email" json:"email"`
	Name             string  `db:"name" json:"name"`
	ShowOnboarding   bool    `db:"show_onboarding" json:"showOnboarding"`
	CurrentWorkspace *string `db:"current_workspace_id" json:"currentWorkspaceId,omitempty"`
	CreatedAt        string  `db:"created_at" json:"createdAt"`
	UpdatedAt        string  `db:"updated_at" json:"updatedAt"`
}

type Team struct {
	ID                   string   `db:"id" json:"id"`
	Name                 string   `db:"name" json:"name"`
	Plan                 string   `db:"plan" json:"plan"`
	PlanFamily           string   `db:"-" json:"planFamily"`
	BillingState         string   `db:"-" json:"billingState"`
	Entitlements         []string `db:"-" json:"entitlements"`
	TrialEndsAt          *string  `db:"trial_ends_at" json:"trialEndsAt,omitempty"`
	StripeCustomerID     *string  `db:"stripe_customer_id" json:"stripeCustomerId,omitempty"`
	StripeSubscriptionID *string  `db:"stripe_subscription_id" json:"stripeSubscriptionId,omitempty"`
	IsArchived           bool     `db:"is_archived" json:"isArchived"`
	CreatedAt            string   `db:"created_at" json:"createdAt"`
	UpdatedAt            string   `db:"updated_at" json:"updatedAt"`
}

type TeamInvite struct {
	InvitationCode string `db:"invitation_code" json:"invitationCode"`
	WorkspaceID    string `db:"workspace_id" json:"workspaceId"`
	Email          string `db:"email" json:"email"`
	Role           string `db:"role" json:"role"`
	Status         string `db:"status" json:"status"`
	CreatedAt      string `db:"created_at" json:"createdAt"`
	UpdatedAt      string `db:"updated_at" json:"updatedAt"`
}

type TeamMember struct {
	WorkspaceID string `db:"workspace_id" json:"workspaceId"`
	UserID      string `db:"user_id" json:"userId"`
	Email       string `db:"email" json:"email"`
	Name        string `db:"name" json:"name"`
	Role        string `db:"role" json:"role"`
	CreatedAt   string `db:"created_at" json:"createdAt"`
}

type workspaceInvitation struct {
	InvitationCode string `db:"invitation_code"`
	WorkspaceID    string `db:"workspace_id"`
	Email          string `db:"email"`
	Role           string `db:"role"`
	Status         string `db:"status"`
}

type TeamSettings struct {
	Team            Team         `json:"team"`
	Members         []TeamMember `json:"members"`
	Invitations     []TeamInvite `json:"invitations"`
	CurrentUserID   string       `json:"currentUserId"`
	CurrentUserRole string       `json:"currentUserRole"`
	CanManage       bool         `json:"canManage"`
}

type Session struct {
	User User  `json:"user"`
	Team *Team `json:"team,omitempty"`
}

type InvitationForLogin struct {
	InvitationCode string `json:"invitationCode"`
	Email          string `json:"email"`
	TeamName       string `json:"teamName"`
	Status         string `json:"status"`
}

type WaitlistSignup struct {
	ID            string `db:"id" json:"id"`
	Name          string `db:"name" json:"name"`
	Email         string `db:"email" json:"email"`
	Source        string `db:"source" json:"source"`
	RequestedPlan string `db:"requested_plan" json:"requestedPlan"`
	CreatedAt     string `db:"created_at" json:"createdAt"`
	UpdatedAt     string `db:"updated_at" json:"updatedAt"`
}

const (
	TeamRoleOwner  = "owner"
	TeamRoleAdmin  = "admin"
	TeamRoleEditor = "editor"
	TeamRoleReader = "reader"
	defaultBoardID = "default"
	teamBoardID    = "board-team"
	PlanPersonal   = "personal"
	PlanProTrial   = "pro_trial"
	PlanPro        = "pro"
	PlanEnterprise = "enterprise"
)
