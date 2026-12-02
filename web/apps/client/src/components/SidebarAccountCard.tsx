import Button from "./Button";
import { css } from "@linaria/core";
import { useMutation, useQuery } from "@tanstack/solid-query";
import { Show, createMemo, createSignal } from "solid-js";

import { workspacePlanLabel } from "../../../../shared/pricing/catalog";
import { useApi } from "../context/ApiContext";
import { queryClient } from "../lib/queryClient";
import { type AuthSession } from "../server/api";

const SOURCE_URL = "https://github.com/chrisbirster/donegeon";
const LICENSE_URL = `${SOURCE_URL}/blob/main/LICENSE`;

type SidebarAccountCardProps = {
  class?: string;
  onNavigate?: () => void;
};

export default function SidebarAccountCard(props: SidebarAccountCardProps) {
  const api = useApi();
  const [accountMenuOpen, setAccountMenuOpen] = createSignal(false);
  const sessionQuery = useQuery(() => ({
    queryKey: ["auth", "me"],
    queryFn: async () => {
      const response = await api.auth.me();
      return response.session as AuthSession;
    },
  }), () => queryClient);
  const logout = useMutation(() => ({
    mutationFn: () => api.auth.logout(),
    onSettled: () => {
      queryClient.clear();
      window.location.href = "/login";
    },
  }), () => queryClient);

  const session = () => sessionQuery.data ?? null;

  const accountName = createMemo(() => {
    const value = session()?.user.name?.trim();
    if (value) return value;
    return session()?.user.email?.trim() || "Donegeon User";
  });
  const accountPlan = createMemo(() => {
    return workspacePlanLabel(session()?.team?.plan || "personal");
  });
  const accountInitials = createMemo(() => {
    const source = accountName().trim();
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  });

  return (
    <Show when={session()}>
      <div class={props.class}>
        <Button
          type="button"
          class={accountTrigger}
          onClick={() => setAccountMenuOpen((open) => !open)}
          data-testid="appshell-account-toggle"
        >
          <span class={accountAvatar}>
            {accountInitials()}
          </span>
          <span class={accountIdentity}>
            <span class={accountNameText}>{accountName()}</span>
            <span class={accountPlanText}>
              {accountPlan()}
            </span>
          </span>
          <span class={accountMenuIndicator}>{accountMenuOpen() ? "▲" : "▼"}</span>
        </Button>

        <Show when={accountMenuOpen()}>
          <div
            class={accountMenu}
            data-testid="appshell-account-menu"
          >
            <a
              href="/settings"
              class={accountSettingsLink}
              onClick={() => {
                setAccountMenuOpen(false);
                props.onNavigate?.();
              }}
              data-testid="appshell-account-settings"
            >
              Settings
            </a>
            <a
              href="/profile"
              class={accountSettingsLink}
              onClick={() => {
                setAccountMenuOpen(false);
                props.onNavigate?.();
              }}
              data-testid="appshell-account-quest-log"
            >
              Quest Log
            </a>
            <a href="/open-source" class={accountSettingsLink}>
              Open source notice
            </a>
            <a
              href={SOURCE_URL}
              class={accountSettingsLink}
              target="_blank"
              rel="noreferrer"
            >
              Source code
            </a>
            <a
              href={LICENSE_URL}
              class={accountSettingsLink}
              target="_blank"
              rel="noreferrer"
            >
              AGPL-3.0 license
            </a>
            <Button
              type="button"
              class={accountLogoutButton}
              onClick={() => logout.mutate()}
              data-testid="appshell-account-signout"
            >
              Sign out
            </Button>
          </div>
        </Show>
      </div>
    </Show>
  );
}


const accountTrigger = css`
display: flex;
width: 100%;
align-items: center;
gap: calc(var(--spacing) * 2);
border-radius: var(--radius-xl);
padding-inline: calc(var(--spacing) * 2.5);
padding-block: calc(var(--spacing) * 2);
text-align: left;
transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --tw-gradient-from, --tw-gradient-via, --tw-gradient-to, opacity, box-shadow, transform, translate, scale, rotate, filter, -webkit-backdrop-filter, backdrop-filter, display, content-visibility, overlay, pointer-events;
  transition-timing-function: var(--tw-ease, var(--default-transition-timing-function));
  transition-duration: var(--tw-duration, var(--default-transition-duration));
&:hover {
    @media (hover: hover) {
      border-color: var(--border-hover);
    }
  }
background: var(--panel); border: 1px solid var(--border-strong); box-shadow: var(--shadow-elevated); backdrop-filter: blur(18px);
`;

const accountAvatar = css`
display: flex;
height: calc(var(--spacing) * 8);
width: calc(var(--spacing) * 8);
align-items: center;
justify-content: center;
border-radius: calc(infinity * 1px);
border-style: var(--tw-border-style);
  border-width: 1px;
border-color: var(--palette-rgba-119-155-187-0-32-d7c870);
background-color: var(--palette-rgba-255-139-80-0-14-e9a7d7);
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
color: var(--accent-text);
`;

const accountIdentity = css`
min-width: calc(var(--spacing) * 0);
flex: 1;
`;

const accountNameText = css`
display: block;
overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
color: var(--text-main);
`;

const accountPlanText = css`
margin-top: calc(var(--spacing) * 0.5);
display: inline-flex;
border-radius: 0.25rem;
border-style: var(--tw-border-style);
  border-width: 1px;
border-color: var(--palette-rgba-255-139-80-0-24-f2fd9a);
background-color: var(--accent-wash);
padding-inline: calc(var(--spacing) * 1.5);
padding-block: calc(var(--spacing) * 0.5);
font-size: 10px;
--tw-tracking: 0.08em;
  letter-spacing: 0.08em;
color: var(--accent-text);
text-transform: uppercase;
`;

const accountMenuIndicator = css`
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
color: var(--text-muted);
`;

const accountMenu = css`
margin-top: calc(var(--spacing) * 2);
overflow: hidden;
border-radius: var(--radius-xl);
background: var(--panel); border: 1px solid var(--border-strong); box-shadow: var(--shadow-elevated); backdrop-filter: blur(18px);
`;

const accountSettingsLink = css`
display: block;
border-bottom-style: var(--tw-border-style);
  border-bottom-width: 1px;
border-color: var(--border-strong);
padding-inline: calc(var(--spacing) * 3);
padding-block: calc(var(--spacing) * 2);
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
color: var(--text-main);
transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --tw-gradient-from, --tw-gradient-via, --tw-gradient-to, opacity, box-shadow, transform, translate, scale, rotate, filter, -webkit-backdrop-filter, backdrop-filter, display, content-visibility, overlay, pointer-events;
  transition-timing-function: var(--tw-ease, var(--default-transition-timing-function));
  transition-duration: var(--tw-duration, var(--default-transition-duration));
&:hover {
    @media (hover: hover) {
      background-color: var(--palette-rgba-255-255-255-0-04-84da7a);
    }
  }
`;

const accountLogoutButton = css`
display: block;
width: 100%;
padding-inline: calc(var(--spacing) * 3);
padding-block: calc(var(--spacing) * 2);
text-align: left;
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
color: var(--danger);
transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --tw-gradient-from, --tw-gradient-via, --tw-gradient-to, opacity, box-shadow, transform, translate, scale, rotate, filter, -webkit-backdrop-filter, backdrop-filter, display, content-visibility, overlay, pointer-events;
  transition-timing-function: var(--tw-ease, var(--default-transition-timing-function));
  transition-duration: var(--tw-duration, var(--default-transition-duration));
&:hover {
    @media (hover: hover) {
      background-color: var(--danger-bg);
    }
  }
`;