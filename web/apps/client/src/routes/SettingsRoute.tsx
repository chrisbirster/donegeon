import Button from "../components/Button";
import { css } from "@linaria/core";
import { useQuery } from "@tanstack/solid-query";
import { For, Show } from "solid-js";

import AppShell from "../components/AppShell";
import { useApi } from "../context/ApiContext";
import { useTheme } from "../context/ThemeContext";
import { queryClient } from "../lib/queryClient";
import { type AuthSession } from "../server/api";

const THEME_OPTIONS = [
  {
    value: "system",
    label: "Use Browser Default",
    description: "Follow your browser or operating system preference automatically.",
  },
  {
    value: "light",
    label: "Light Mode",
    description: "Bright surfaces with the same orange and blue Donegeon accents.",
  },
  {
    value: "dark",
    label: "Dark Mode",
    description: "Keep the current marketing-inspired dark theme everywhere.",
  },
] as const;

function resolvedThemeLabel(value: "light" | "dark"): string {
  return value === "light" ? "Light" : "Dark";
}

function preferenceLabel(value: "system" | "light" | "dark"): string {
  if (value === "system") return "Browser Default";
  return resolvedThemeLabel(value);
}

export default function SettingsRoute() {
  const api = useApi();
  const theme = useTheme();
  const sessionQuery = useQuery(() => ({
    queryKey: ["auth", "me"],
    queryFn: async () => {
      const response = await api.auth.me();
      return response.session as AuthSession;
    },
  }), () => queryClient);

  const session = () => sessionQuery.data ?? null;

  return (
    <AppShell
      activeView="settings"
      mobileSidebar={
        <div class={settingsMobileSidebar}>
          <section class={mobileSidebarSection}>
            <p class={eyebrow}>Account</p>
            <p class={accountNameText}>{session()?.user.name || "Donegeon User"}</p>
            <p class={accountEmailText}>{session()?.user.email || ""}</p>
          </section>

          <section class={mobileSidebarSection}>
            <p class={eyebrow}>Appearance</p>
            <p class={themePreferenceText}>
              {theme.preference() === "system" ? "Using browser default" : `${preferenceLabel(theme.preference())} mode selected`}
            </p>
            <p class={accountEmailText}>Current result: {resolvedThemeLabel(theme.resolvedTheme())}</p>
          </section>
        </div>
      }
    >
      <section class={settingsPage}>
        <div class={settingsContent}>
          <header class={settingsHeader}>
            <p class={eyebrow}>Personal Settings</p>
            <h1 class={pageTitle}>
              Appearance
            </h1>
            <p class={pageDescription}>
              Choose whether Donegeon follows your browser default, stays bright, or stays dark.
            </p>
          </header>

          <section class={themePanel} data-testid="settings-theme-panel">
            <div class={themePanelHeader}>
              <div>
                <h2 class={themePanelTitle}>Theme Preference</h2>
                <p class={themePanelDescription}>
                  Browser default uses `prefers-color-scheme` and updates automatically when your system theme changes.
                </p>
              </div>
              <span class={activeThemeLabel}>
                Active: {resolvedThemeLabel(theme.resolvedTheme())}
              </span>
            </div>

            <div class={themeOptions}>
              <For each={THEME_OPTIONS}>
                {(option) => {
                  const selected = () => theme.preference() === option.value;
                  return (
                    <Button
                      type="button"
                      class={` ${themeOption} ${
                        selected()
                          ? selectedThemeOption
                          : unselectedThemeOption
                      }`}
                      onClick={() => theme.setPreference(option.value)}
                      aria-pressed={selected() ? "true" : "false"}
                      data-testid={`theme-option-${option.value}`}
                    >
                      <div class={themeOptionHeader}>
                        <p class={` ${themeOptionLabel} ${selected() ? selectedOptionLabel : unselectedOptionLabel}`}>
                          {option.label}
                        </p>
                        <Show when={selected()}>
                          <span class={selectedIndicator}>
                            Selected
                          </span>
                        </Show>
                      </div>
                      <p class={` ${themeOptionDescription} ${selected() ? unselectedOptionLabel : inactiveOptionDescription}`}>
                        {option.description}
                      </p>
                    </Button>
                  );
                }}
              </For>
            </div>

            <p class={systemThemeNotice}>
              {theme.preference() === "system"
                ? `Browser default is currently resolving to ${resolvedThemeLabel(theme.resolvedTheme())} mode.`
                : `You are forcing ${preferenceLabel(theme.preference())} mode until you switch back to browser default.`}
            </p>
          </section>

          <section class={themePanel}>
            <p class={eyebrow}>Account</p>
            <Show when={sessionQuery.isPending}>
              <p class={accountLoading}>
                Loading account settings...
              </p>
            </Show>

            <Show when={!sessionQuery.isPending && session()}>
              <div class={accountDetails}>
                <div class={accountDetailCard}>
                  <p class={accountDetailLabel}>Name</p>
                  <p class={accountDetailValue}>{session()?.user.name || "Not set"}</p>
                </div>
                <div class={accountDetailCard}>
                  <p class={accountDetailLabel}>Email</p>
                  <p class={accountDetailValue}>{session()?.user.email || "Not set"}</p>
                </div>
              </div>
            </Show>
          </section>
        </div>
      </section>
    </AppShell>
  );
}


const settingsMobileSidebar = css`
:where(& > :not(:last-child)) {
    --tw-space-y-reverse: 0;
    margin-block-start: calc(calc(var(--spacing) * 3) * var(--tw-space-y-reverse));
    margin-block-end: calc(calc(var(--spacing) * 3) * calc(1 - var(--tw-space-y-reverse)));
  }
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
`;

const mobileSidebarSection = css`
border-radius: var(--radius-lg);
padding-inline: calc(var(--spacing) * 3);
padding-block: calc(var(--spacing) * 2.5);
background: var(--panel); border: 1px solid var(--border-strong); box-shadow: var(--shadow-elevated); backdrop-filter: blur(18px);
`;

const eyebrow = css`
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
--tw-tracking: 0.12em;
  letter-spacing: 0.12em;
color: var(--text-muted);
text-transform: uppercase;
`;

const accountNameText = css`
margin-top: calc(var(--spacing) * 1);
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
color: var(--text-main);
`;

const accountEmailText = css`
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
color: var(--text-soft);
`;

const themePreferenceText = css`
margin-top: calc(var(--spacing) * 1);
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
color: var(--text-main);
`;

const settingsPage = css`
height: 100%;
overflow-y: auto;
padding-inline: calc(var(--spacing) * 4);
padding-block: calc(var(--spacing) * 4);
@media (width >= 48rem) {
    padding-inline: calc(var(--spacing) * 6);
  }
@media (width >= 48rem) {
    padding-block: calc(var(--spacing) * 6);
  }
`;

const settingsContent = css`
margin-inline: auto;
display: flex;
width: 100%;
max-width: var(--container-4xl);
flex-direction: column;
gap: calc(var(--spacing) * 4);
`;

const settingsHeader = css`
border-radius: var(--radius-2xl);
padding-inline: calc(var(--spacing) * 5);
padding-block: calc(var(--spacing) * 4);
background: linear-gradient(180deg, var(--panel-strong-start), var(--panel-strong-end)); border: 1px solid var(--border-strong); box-shadow: var(--shadow-elevated); backdrop-filter: blur(18px);
`;

const pageTitle = css`
margin-top: calc(var(--spacing) * 2);
font-size: var(--text-3xl);
  line-height: var(--tw-leading, var(--text-3xl--line-height));
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
--tw-tracking: -0.03em;
  letter-spacing: -0.03em;
color: var(--text-main);
font-family: "Space Grotesk", "IBM Plex Sans", sans-serif;
`;

const pageDescription = css`
margin-top: calc(var(--spacing) * 2);
max-width: var(--container-2xl);
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
color: var(--text-soft);
`;

const themePanel = css`
border-radius: var(--radius-2xl);
padding: calc(var(--spacing) * 5);
background: var(--panel); border: 1px solid var(--border-strong); box-shadow: var(--shadow-elevated); backdrop-filter: blur(18px);
`;

const themePanelHeader = css`
display: flex;
flex-wrap: wrap;
align-items: flex-start;
justify-content: space-between;
gap: calc(var(--spacing) * 3);
`;

const themePanelTitle = css`
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
--tw-tracking: 0.12em;
  letter-spacing: 0.12em;
color: var(--text-muted);
text-transform: uppercase;
`;

const themePanelDescription = css`
margin-top: calc(var(--spacing) * 2);
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
color: var(--text-soft);
`;

const activeThemeLabel = css`
border-radius: calc(infinity * 1px);
border-style: var(--tw-border-style);
  border-width: 1px;
border-color: var(--palette-rgba-255-139-80-0-24-f2fd9a);
background-color: var(--accent-wash);
padding-inline: calc(var(--spacing) * 3);
padding-block: calc(var(--spacing) * 1);
font-size: 11px;
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
--tw-tracking: 0.12em;
  letter-spacing: 0.12em;
color: var(--accent-text);
text-transform: uppercase;
`;

const themeOptions = css`
margin-top: calc(var(--spacing) * 4);
display: grid;
gap: calc(var(--spacing) * 3);
@media (width >= 48rem) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
`;

const themeOption = css`
border-radius: var(--radius-2xl);
border-style: var(--tw-border-style);
  border-width: 1px;
padding: calc(var(--spacing) * 4);
text-align: left;
transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --tw-gradient-from, --tw-gradient-via, --tw-gradient-to, opacity, box-shadow, transform, translate, scale, rotate, filter, -webkit-backdrop-filter, backdrop-filter, display, content-visibility, overlay, pointer-events;
  transition-timing-function: var(--tw-ease, var(--default-transition-timing-function));
  transition-duration: var(--tw-duration, var(--default-transition-duration));
`;

const selectedThemeOption = css`
background-color: var(--accent-wash);
--tw-shadow: 0 18px 36px var(--tw-shadow-color, var(--palette-rgba-0-0-0-0-12-cead0c));
  box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow);
`;

const unselectedThemeOption = css`
&:hover {
    @media (hover: hover) {
      border-color: var(--border-hover);
    }
  }
background: var(--panel-soft); border: 1px solid var(--border-soft); backdrop-filter: blur(12px);
`;

const themeOptionHeader = css`
display: flex;
align-items: center;
justify-content: space-between;
gap: calc(var(--spacing) * 3);
`;

const themeOptionLabel = css`
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
`;

const selectedOptionLabel = css`
color: var(--accent-text);
`;

const unselectedOptionLabel = css`
color: var(--text-main);
`;

const selectedIndicator = css`
border-radius: calc(infinity * 1px);
border-style: var(--tw-border-style);
  border-width: 1px;
border-color: var(--palette-rgba-255-139-80-0-24-f2fd9a);
background-color: var(--palette-rgba-255-255-255-0-4-2f59e7);
padding-inline: calc(var(--spacing) * 2);
padding-block: calc(var(--spacing) * 0.5);
font-size: 10px;
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
--tw-tracking: 0.1em;
  letter-spacing: 0.1em;
color: var(--accent-text);
text-transform: uppercase;
`;

const themeOptionDescription = css`
margin-top: calc(var(--spacing) * 2);
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
`;

const inactiveOptionDescription = css`
color: var(--text-soft);
`;

const systemThemeNotice = css`
margin-top: calc(var(--spacing) * 4);
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
color: var(--text-muted);
`;

const accountLoading = css`
margin-top: calc(var(--spacing) * 3);
border-radius: var(--radius-xl);
border-style: var(--tw-border-style);
  border-width: 1px;
border-color: var(--border-soft);
background-color: var(--panel-soft);
padding-inline: calc(var(--spacing) * 4);
padding-block: calc(var(--spacing) * 3);
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
color: var(--text-soft);
`;

const accountDetails = css`
margin-top: calc(var(--spacing) * 3);
display: grid;
gap: calc(var(--spacing) * 3);
@media (width >= 48rem) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

const accountDetailCard = css`
border-radius: var(--radius-xl);
padding-inline: calc(var(--spacing) * 4);
padding-block: calc(var(--spacing) * 3);
background: var(--panel-soft); border: 1px solid var(--border-soft); backdrop-filter: blur(12px);
`;

const accountDetailLabel = css`
font-size: 11px;
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
--tw-tracking: 0.12em;
  letter-spacing: 0.12em;
color: var(--text-muted);
text-transform: uppercase;
`;

const accountDetailValue = css`
margin-top: calc(var(--spacing) * 2);
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
--tw-font-weight: var(--font-weight-medium);
  font-weight: var(--font-weight-medium);
color: var(--text-main);
`;
