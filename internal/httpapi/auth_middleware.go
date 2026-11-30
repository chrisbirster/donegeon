package httpapi

import (
	"context"
	apperrors "donegeon/internal/errors"
	"donegeon/internal/sessionctx"
	"net/http"
	"strings"
)

func (a *API) authMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		logState := requestLogStateFromContext(r.Context())

		if !strings.HasPrefix(r.URL.Path, "/api") || r.URL.Path == "/api/health" {
			next.ServeHTTP(w, r)
			return
		}

		if r.URL.Path == "/api/auth/login" ||
			r.URL.Path == "/api/auth/login/request" ||
			r.URL.Path == "/api/auth/login/verify" ||
			r.URL.Path == "/api/auth/invitation" ||
			r.URL.Path == "/api/auth/logout" ||
			r.URL.Path == "/api/public/config" ||
			r.URL.Path == "/api/public/waitlist" ||
			r.URL.Path == "/api/billing/webhook" {
			scope := ScopeWrite
			if !isWriteRequest(r.Method) {
				scope = ScopeRead
			}
			if logState != nil {
				logState.Scope = scope
				logState.AuthSource = "public"
			}
			ctx := context.WithValue(r.Context(), ctxKeyScope, scope)
			ctx = sessionctx.WithPrincipal(ctx, sessionctx.PrincipalFromContext(ctx))
			next.ServeHTTP(w, r.WithContext(ctx))
			return
		}

		if principal, ok, extended := a.readSessionPrincipal(r); ok {
			if logState != nil {
				logState.Principal = principal
				logState.Authenticated = true
				logState.AuthSource = "session"
				logState.HasSessionCookie = true
				logState.SessionExtended = extended
			}
			if extended {
				if sessionID, sidOk := a.readSessionID(r); sidOk {
					_ = a.writeSessionCookie(w, r, sessionID)
				}
			}
			scope := ScopeRead
			if isWriteRequest(r.Method) {
				if strings.HasPrefix(r.URL.Path, "/api/auth/") || a.accounts == nil {
					scope = ScopeWrite
				} else {
					canWrite, err := a.accounts.CanWriteWorkspace(r.Context(), principal.UserID, principal.WorkspaceID)
					if err != nil {
						a.logError(r, "workspace_write_access_check_failed", err)
						writeAPIError(w, apperrors.New(apperrors.CodeInternal, "failed to evaluate workspace permissions"))
						return
					}
					if canWrite {
						scope = ScopeWrite
					}
				}
			}
			if logState != nil {
				logState.Scope = scope
			}
			ctx := context.WithValue(r.Context(), ctxKeyScope, scope)
			ctx = sessionctx.WithPrincipal(ctx, principal)
			next.ServeHTTP(w, r.WithContext(ctx))
			return
		}

		if !a.cfg.RequireAuth {
			scope := ScopeRead
			if isWriteRequest(r.Method) {
				scope = ScopeWrite
			}
			if logState != nil {
				logState.Scope = scope
				logState.AuthSource = "auth_disabled"
				logState.Principal = sessionctx.PrincipalFromContext(r.Context())
			}
			ctx := context.WithValue(r.Context(), ctxKeyScope, scope)
			ctx = sessionctx.WithPrincipal(ctx, sessionctx.PrincipalFromContext(ctx))
			next.ServeHTTP(w, r.WithContext(ctx))
			return
		}

		token, ok := bearerToken(r.Header.Get("Authorization"))
		if !ok {
			if logState != nil {
				logState.Scope = inferredScopeFromMethod(r.Method)
				logState.AuthSource = "missing"
				logState.AuthFailureReason = "missing_or_invalid_authorization_header"
			}
			writeAPIError(w, apperrors.New(apperrors.CodeUnauthorized, "missing or invalid authorization header"))
			return
		}

		scope := ScopeRead
		switch token {
		case a.cfg.WriteToken:
			scope = ScopeWrite
		case a.cfg.ReadOnlyToken:
			scope = ScopeRead
		default:
			if logState != nil {
				logState.Scope = inferredScopeFromMethod(r.Method)
				logState.AuthSource = "bearer"
				logState.AuthFailureReason = "invalid_api_token"
			}
			writeAPIError(w, apperrors.New(apperrors.CodeUnauthorized, "invalid api token"))
			return
		}

		if logState != nil {
			logState.Scope = scope
			logState.Authenticated = true
			logState.AuthSource = "bearer"
			logState.Principal = sessionctx.PrincipalFromContext(r.Context())
		}
		ctx := context.WithValue(r.Context(), ctxKeyScope, scope)
		ctx = sessionctx.WithPrincipal(ctx, sessionctx.PrincipalFromContext(ctx))
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}
