package account

import (
	"context"
	"donegeon/internal/sessionctx"
	"github.com/jmoiron/sqlx"
	"time"
)

type Service struct {
	db      *sqlx.DB
	queries map[string]string
}

func NewService(db *sqlx.DB, queries map[string]string) *Service {
	svc := &Service{
		db:      db,
		queries: queries,
	}
	_ = svc.EnsureDefaults(context.Background())
	return svc
}

func (s *Service) EnsureDefaults(ctx context.Context) error {
	now := nowRFC3339()
	if _, err := s.exec(ctx, "account_workspace_default_upsert.sql", sessionctx.DefaultWorkspaceID, "Default Workspace", now, now); err != nil {
		return err
	}

	if _, err := s.exec(ctx, "account_user_default_upsert.sql", sessionctx.DefaultUserID, "owner@example.com", "Owner", sessionctx.DefaultWorkspaceID, now, now); err != nil {
		return err
	}

	if _, err := s.exec(ctx, "account_workspace_user_owner_upsert.sql", sessionctx.DefaultWorkspaceID, sessionctx.DefaultUserID, "owner@example.com", "Owner", now); err != nil {
		return err
	}

	return s.ensureDefaultProjects(ctx, sessionctx.DefaultUserID, sessionctx.DefaultWorkspaceID, "Default Workspace")
}

func nowRFC3339() string {
	return time.Now().UTC().Format(time.RFC3339)
}
