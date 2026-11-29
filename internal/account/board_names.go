package account

import (
	"donegeon/internal/sessionctx"
	"donegeon/internal/tenant"
	"strings"
)

func defaultBoardProjectName(teamName string) string {
	teamName = strings.TrimSpace(teamName)
	if teamName == "" {
		return "Personal board"
	}
	return teamName
}

func resolvePersonalBoardName(boardName string, userName string, userEmail string) string {
	boardName = strings.TrimSpace(boardName)
	if boardName != "" {
		return boardName
	}
	base := personalBoardBaseName(userName, userEmail)
	return generatedBoardName(base, "board")
}

func resolveTeamBoardName(boardName string, userName string, userEmail string) string {
	boardName = strings.TrimSpace(boardName)
	if boardName != "" {
		return boardName
	}
	base := personalBoardBaseName(userName, userEmail)
	return generatedBoardName(base, "team board")
}

func resolveWorkspaceName(plan string, personalBoardName string, teamBoardName string) string {
	if normalizeWorkspacePlan(plan) == PlanPersonal {
		return resolvePersonalBoardName(personalBoardName, "", "")
	}
	if strings.TrimSpace(teamBoardName) != "" {
		return strings.TrimSpace(teamBoardName)
	}
	if strings.TrimSpace(personalBoardName) != "" {
		return strings.TrimSpace(personalBoardName)
	}
	return "Team board"
}

func normalizeExplicitBoardName(raw string) string {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return ""
	}

	var b strings.Builder
	lastDash := false
	for _, ch := range trimmed {
		switch {
		case ch >= 'a' && ch <= 'z':
			b.WriteRune(ch)
			lastDash = false
		case ch >= 'A' && ch <= 'Z':
			b.WriteRune(ch)
			lastDash = false
		case ch >= '0' && ch <= '9':
			b.WriteRune(ch)
			lastDash = false
		case ch == '-' || ch == ' ' || ch == '\t' || ch == '\n' || ch == '\r':
			if !lastDash && b.Len() > 0 {
				b.WriteByte('-')
				lastDash = true
			}
		}
	}

	return strings.Trim(b.String(), "-")
}

func generatedBoardName(base string, suffix string) string {
	base = strings.TrimSpace(base)
	suffix = strings.TrimSpace(suffix)
	switch {
	case base == "" && suffix == "":
		return ""
	case base == "":
		return normalizeGeneratedBoardName(suffix)
	case suffix == "":
		return normalizeGeneratedBoardName(base)
	default:
		return normalizeGeneratedBoardName(base + " " + suffix)
	}
}

func normalizeGeneratedBoardName(raw string) string {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return ""
	}

	var b strings.Builder
	lastDash := false
	for _, ch := range trimmed {
		switch {
		case ch >= 'a' && ch <= 'z':
			b.WriteRune(ch)
			lastDash = false
		case ch >= 'A' && ch <= 'Z':
			b.WriteRune(ch)
			lastDash = false
		case ch >= '0' && ch <= '9':
			b.WriteRune(ch)
			lastDash = false
		default:
			if !lastDash && b.Len() > 0 {
				b.WriteByte('-')
				lastDash = true
			}
		}
	}

	return strings.Trim(b.String(), "-")
}

func personalBoardBaseName(userName string, userEmail string) string {
	displayName := strings.TrimSpace(userName)
	if displayName != "" {
		return displayName
	}
	fromEmail := strings.TrimSpace(defaultNameFromEmail(userEmail))
	if fromEmail != "" {
		return fromEmail
	}
	return "Personal"
}

func projectStorageID(workspaceID, slug string) string {
	if strings.TrimSpace(workspaceID) == sessionctx.DefaultWorkspaceID {
		return strings.TrimSpace(slug)
	}
	return tenant.CanonicalProjectID(workspaceID, slug)
}

func normalizeBoardID(raw string) string {
	boardID := strings.ToLower(strings.TrimSpace(raw))
	if boardID == "" || strings.EqualFold(boardID, "board") || strings.EqualFold(boardID, defaultBoardID) {
		return defaultBoardID
	}
	return boardID
}
