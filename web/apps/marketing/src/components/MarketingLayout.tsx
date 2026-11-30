import { css } from "@linaria/core";
import { useLocation } from "@solidjs/router";
import { type ParentProps, Show, createSignal, onSettled } from "solid-js";

import LocalBetaToggle from "./LocalBetaToggle";
import { PublicConfigProvider } from "../context/PublicConfigContext";
import { applyLocalOpenBetaOverride, writeLocalOpenBetaOverride } from "../lib/openBeta";
import { APP_URL, PLAN_LINKS, defaultPublicConfig, loginHref, planHref, waitlistHref } from "../lib/site";

type AuthUser = {
  name: string;
  email: string;
};

const NAV_ITEMS = [
  { href: "/", label: "Overview" },
  { href: "/features", label: "Features" },
  { href: "/docs", label: "Docs" },
  { href: "/blog", label: "Blog" },
  { href: "/pricing", label: "Pricing" },
];

function userInitials(user: AuthUser): string {
  const name = (user.name || user.email || "?").trim();
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function MarketingLayout(props: ParentProps) {
  const location = useLocation();
  const [user, setUser] = createSignal<AuthUser | null>(null);
  const [checked, setChecked] = createSignal(false);
  const [publicConfig, setPublicConfig] = createSignal(applyLocalOpenBetaOverride(defaultPublicConfig()));
  const [configChecked, setConfigChecked] = createSignal(import.meta.env.DEV);

  onSettled(() => void (async () => {
    void (async () => {
      try {
        const response = await fetch(`${APP_URL}/api/public/config`);
        if (!response.ok) return;
        const data = await response.json();
        if (data?.config) {
          setPublicConfig(applyLocalOpenBetaOverride({
            openBeta: Boolean(data.config.openBeta),
            openBetaStartsAt: String(data.config.openBetaStartsAt || defaultPublicConfig().openBetaStartsAt),
            openBetaStartsLabel: String(data.config.openBetaStartsLabel || defaultPublicConfig().openBetaStartsLabel),
          }));
        }
      } catch {
        // Keep local fallback config when the API is unavailable.
      } finally {
        setConfigChecked(true);
      }
    })();

    try {
      const response = await fetch(`${APP_URL}/api/auth/me`, {
        credentials: "include",
      });
      if (!response.ok) return;

      const data = await response.json();
      if (!data?.session?.user) return;

      setUser({
        name: data.session.user.name ?? "",
        email: data.session.user.email ?? "",
      });
    } catch {
      // Intentionally silent for anonymous marketing traffic.
    } finally {
      setChecked(true);
    }
  })());

  function setLocalOpenBeta(next: boolean) {
    writeLocalOpenBetaOverride(next);
    setPublicConfig((current) => ({
      ...current,
      openBeta: next,
    }));
  }

  const signInHref = () => (publicConfig().openBeta ? loginHref() : waitlistHref({ source: "marketing-nav" }));
  const primaryCtaHref = () =>
    publicConfig().openBeta ? planHref("personal") : waitlistHref({ source: "marketing-footer", plan: "personal" });
  const secondaryCtaHref = () =>
    publicConfig().openBeta ? planHref("pro_trial") : waitlistHref({ source: "marketing-footer", plan: "pro_trial" });

  return (
    <div class={siteShell}>
      <div class={siteContent}>
        <Show when={configChecked()}>
          <div class={bannerWrap}>
            <div class={bannerContent}>
              <p>☆ {publicConfig().openBeta ? "Open beta is live. Assemble your crew and get moving." : `Open beta starts ${publicConfig().openBetaStartsLabel}. Join the waitlist for early access.`}</p>
              <a
                href={waitlistHref({ source: "marketing-banner" })}
                class={bannerLink}
              >
                Join the waitlist
              </a>
            </div>
          </div>
        </Show>

        <header class={siteHeader}>
          <div class={headerContent}>
            <div class={brandWrap}>
              <a href="/" class={headerGroup}>
                <span class={brandIcon}>
                  D
                </span>
                <div>
                  <p class={brandName}>Donegeon</p>
                  <p class={brandTagline}>Task management for teams</p>
                </div>
              </a>
            </div>

            <nav class={desktopNav}>
              {NAV_ITEMS.map((item) => (
                <a
                  href={item.href}
                  class={` ${desktopNavLink} ${
                    isActivePath(location.pathname, item.href)
                      ? activeNavLink
                      : inactiveDesktopNavLink
                  }`}
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div class={headerGroup}>
              <a
                href="/pricing"
                class={plansLink}
              >
                View plans
              </a>

              <Show when={checked()}>
                <Show
                  when={user()}
                  fallback={
                    <a
                      href={signInHref()}
                      class={signInLink}
                    >
                      {publicConfig().openBeta ? "Sign in" : "Join waitlist"}
                    </a>
                  }
                >
                  {(currentUser) => (
                    <a
                      href={APP_URL}
                      title={currentUser().name || currentUser().email}
                      class={userAvatarLink}
                    >
                      {userInitials(currentUser())}
                    </a>
                  )}
                </Show>
              </Show>
            </div>
          </div>

          <div class={mobileNav}>
            <div class={mobileNavItems}>
              {NAV_ITEMS.map((item) => (
                <a
                  href={item.href}
                  class={` ${mobileNavLink} ${
                    isActivePath(location.pathname, item.href)
                      ? activeNavLink
                      : inactiveMobileNavLink
                  }`}
                >
                  {item.label}
                </a>
              ))}
            </div>
          </div>
        </header>

        <PublicConfigProvider config={publicConfig()}>
          <main class={mainContent}>{props.children}</main>
        </PublicConfigProvider>

        <section class={callToAction}>
          <div class={callToActionContainer}>
            <div class={callToActionPanel}>
              <div>
                <p class={callToActionEyebrow}>Bring more focus, energy, and visibility</p>
                <h2 class={callToActionTitle}>
                  Bring more focus, energy, and visibility to your team's work.
                </h2>
                <p class={callToActionCopy}>
                  Start on Free, add collaboration when it matters, or talk to us about a broader rollout.
                </p>
              </div>

              <div class={callToActionButtons}>
                <a
                  href={primaryCtaHref()}
                  class={primaryCallToAction}
                >
                  {publicConfig().openBeta ? "Start Free" : "Join waitlist"}
                </a>
                <a
                  href={secondaryCtaHref()}
                  class={secondaryCallToAction}
                >
                  {publicConfig().openBeta ? "Start Pro Trial" : "Join Pro waitlist"}
                </a>
              </div>
            </div>
          </div>
        </section>

        <footer class={siteFooter}>
          <div class={footerGrid}>
            <div>
              <p class={footerBrand}>Donegeon</p>
              <p class={footerDescription}>
                Task management for teams that want clarity, momentum, and a little more fun.
              </p>
            </div>

            <div>
              <p class={footerHeading}>Product</p>
              <div class={footerLinks}>
                <a href="/features">Features</a>
                <a href="/pricing">Pricing</a>
                <a href={APP_URL}>Open app</a>
              </div>
            </div>

            <div>
              <p class={footerHeading}>Resources</p>
              <div class={footerLinks}>
                <a href="/docs">Documentation</a>
                <a href="/blog">Blog</a>
                <a href={PLAN_LINKS.enterprise}>Enterprise contact</a>
              </div>
            </div>

            <div>
              <p class={footerHeading}>Support</p>
              <div class={footerLinks}>
                <a href="mailto:hello@donegeon.com">hello@donegeon.com</a>
                <a href="mailto:sales@donegeon.com">sales@donegeon.com</a>
                <span>Support for teams, trials, and enterprise rollout.</span>
              </div>
            </div>
          </div>
        </footer>
        <LocalBetaToggle openBeta={publicConfig().openBeta} onToggle={setLocalOpenBeta} />
      </div>
    </div>
  );
}


const siteShell = css`
min-height: 100vh;
background: #05040c;
color: var(--text-main);
`;

const siteContent = css`
min-height: 100vh;
`;

const bannerWrap = css`
border-bottom: 1px solid rgba(255,32,114,.24);
background: #070812;
`;

const bannerContent = css`
margin-inline: auto;
display: flex;
max-width: var(--container-6xl);
flex-direction: column;
gap: calc(var(--spacing) * 2);
padding-inline: calc(var(--spacing) * 6);
padding-block: calc(var(--spacing) * 3);
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
color: #f2d6a0;
font-family: "Bebas Neue", sans-serif;
letter-spacing: .12em;
text-transform: uppercase;
@media (width >= 48rem) {
    flex-direction: row;
  }
@media (width >= 48rem) {
    align-items: center;
  }
@media (width >= 48rem) {
    justify-content: space-between;
  }
@media (width >= 48rem) {
    padding-inline: calc(var(--spacing) * 10);
  }
`;

const bannerLink = css`
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
color: var(--color-white);
transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --tw-gradient-from, --tw-gradient-via, --tw-gradient-to, opacity, box-shadow, transform, translate, scale, rotate, filter, -webkit-backdrop-filter, backdrop-filter, display, content-visibility, overlay, pointer-events;
  transition-timing-function: var(--tw-ease, var(--default-transition-timing-function));
  transition-duration: var(--tw-duration, var(--default-transition-duration));
&:hover {
    @media (hover: hover) {
      color: #ffe0c8;
    }
  }
`;

const siteHeader = css`
position: sticky;
top: calc(var(--spacing) * 0);
z-index: 40;
border-bottom-style: var(--tw-border-style);
  border-bottom-width: 1px;
border-color: var(--border-strong);
background-color: rgba(5,6,13,.94);
box-shadow: 0 12px 36px rgba(0,0,0,.46);
--tw-backdrop-blur: blur(var(--blur-xl));
  -webkit-backdrop-filter: var(--tw-backdrop-blur,) var(--tw-backdrop-brightness,) var(--tw-backdrop-contrast,) var(--tw-backdrop-grayscale,) var(--tw-backdrop-hue-rotate,) var(--tw-backdrop-invert,) var(--tw-backdrop-opacity,) var(--tw-backdrop-saturate,) var(--tw-backdrop-sepia,);
  backdrop-filter: var(--tw-backdrop-blur,) var(--tw-backdrop-brightness,) var(--tw-backdrop-contrast,) var(--tw-backdrop-grayscale,) var(--tw-backdrop-hue-rotate,) var(--tw-backdrop-invert,) var(--tw-backdrop-opacity,) var(--tw-backdrop-saturate,) var(--tw-backdrop-sepia,);
`;

const headerContent = css`
margin-inline: auto;
display: flex;
max-width: var(--container-6xl);
align-items: center;
justify-content: space-between;
gap: calc(var(--spacing) * 4);
padding-inline: calc(var(--spacing) * 6);
padding-block: calc(var(--spacing) * 4);
@media (width >= 48rem) {
    padding-inline: calc(var(--spacing) * 10);
  }
`;

const brandWrap = css`
display: flex;
align-items: center;
gap: calc(var(--spacing) * 4);
`;

const headerGroup = css`
display: flex;
align-items: center;
gap: calc(var(--spacing) * 3);
`;

const brandIcon = css`
display: flex;
height: calc(var(--spacing) * 10);
width: calc(var(--spacing) * 10);
align-items: center;
justify-content: center;
border-radius: 50%;
border-style: var(--tw-border-style);
  border-width: 1px;
border: 2px solid #ff2072;
background: #090713;
font-family: "Bebas Neue", sans-serif;
font-size: 1.5rem;
  line-height: var(--tw-leading, var(--text-sm--line-height));
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
color: #f2f1ed;
box-shadow: 0 0 18px rgba(196,69,255,.48);
--tw-shadow: 0 12px 24px var(--tw-shadow-color, rgba(0,0,0,0.28));
  box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow);
`;

const brandName = css`
font-size: 2rem;
  line-height: var(--tw-leading, var(--text-lg--line-height));
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
letter-spacing: .01em;
color: var(--color-white);
font-family: "Permanent Marker", "Space Grotesk", sans-serif;
text-transform: uppercase;
transform: rotate(-2deg);
text-shadow: 0 0 16px rgba(255,32,114,.38);
`;

const brandTagline = css`
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
--tw-tracking: 0.18em;
  letter-spacing: 0.18em;
color: var(--text-muted);
text-transform: uppercase;
`;

const desktopNav = css`
display: none;
align-items: center;
gap: calc(var(--spacing) * 2);
@media (width >= 48rem) {
    display: flex;
  }
`;

const desktopNavLink = css`
border-radius: 4px;
padding-inline: calc(var(--spacing) * 3);
padding-block: calc(var(--spacing) * 2);
font-family: "Bebas Neue", sans-serif;
font-size: 1.05rem;
letter-spacing: .07em;
text-transform: uppercase;
  line-height: var(--tw-leading, var(--text-sm--line-height));
transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --tw-gradient-from, --tw-gradient-via, --tw-gradient-to, opacity, box-shadow, transform, translate, scale, rotate, filter, -webkit-backdrop-filter, backdrop-filter, display, content-visibility, overlay, pointer-events;
  transition-timing-function: var(--tw-ease, var(--default-transition-timing-function));
  transition-duration: var(--tw-duration, var(--default-transition-duration));
`;

const activeNavLink = css`
background: linear-gradient(135deg, rgba(255,138,0,.22), rgba(255,32,114,.12));
color: #ffb15c;
box-shadow: inset 0 -2px #ff5a20, 0 0 18px rgba(255,90,32,.16);
`;

const inactiveDesktopNavLink = css`
color: var(--text-muted);
&:hover {
    @media (hover: hover) {
      background-color: rgba(255,255,255,0.04);
    }
  }
&:hover {
    @media (hover: hover) {
      color: var(--color-white);
    }
  }
`;

const plansLink = css`
display: none;
border-radius: calc(infinity * 1px);
border-style: var(--tw-border-style);
  border-width: 1px;
border-color: var(--border-strong);
background-color: rgba(255,255,255,0.03);
padding-inline: calc(var(--spacing) * 4);
padding-block: calc(var(--spacing) * 2);
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
color: var(--text-main);
transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --tw-gradient-from, --tw-gradient-via, --tw-gradient-to, opacity, box-shadow, transform, translate, scale, rotate, filter, -webkit-backdrop-filter, backdrop-filter, display, content-visibility, overlay, pointer-events;
  transition-timing-function: var(--tw-ease, var(--default-transition-timing-function));
  transition-duration: var(--tw-duration, var(--default-transition-duration));
&:hover {
    @media (hover: hover) {
      border-color: #466684;
    }
  }
&:hover {
    @media (hover: hover) {
      background-color: rgba(255,255,255,0.06);
    }
  }
@media (width >= 48rem) {
    display: inline-flex;
  }
`;

const signInLink = css`
display: inline-flex;
border-radius: calc(infinity * 1px);
background-color: var(--accent);
padding-inline: calc(var(--spacing) * 4);
padding-block: calc(var(--spacing) * 2);
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
color: #1d1108;
transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --tw-gradient-from, --tw-gradient-via, --tw-gradient-to, opacity, box-shadow, transform, translate, scale, rotate, filter, -webkit-backdrop-filter, backdrop-filter, display, content-visibility, overlay, pointer-events;
  transition-timing-function: var(--tw-ease, var(--default-transition-timing-function));
  transition-duration: var(--tw-duration, var(--default-transition-duration));
&:hover {
    @media (hover: hover) {
      background-color: #ff9f6d;
    }
  }
`;

const userAvatarLink = css`
display: inline-flex;
height: calc(var(--spacing) * 10);
width: calc(var(--spacing) * 10);
align-items: center;
justify-content: center;
border-radius: calc(infinity * 1px);
background-color: #ff8b50;
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
--tw-font-weight: var(--font-weight-bold);
  font-weight: var(--font-weight-bold);
color: #180d05;
--tw-shadow: 0 12px 24px var(--tw-shadow-color, rgba(255,139,80,0.2));
  box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow);
transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --tw-gradient-from, --tw-gradient-via, --tw-gradient-to, opacity, box-shadow, transform, translate, scale, rotate, filter, -webkit-backdrop-filter, backdrop-filter, display, content-visibility, overlay, pointer-events;
  transition-timing-function: var(--tw-ease, var(--default-transition-timing-function));
  transition-duration: var(--tw-duration, var(--default-transition-duration));
&:hover {
    @media (hover: hover) {
      background-color: #ffa16f;
    }
  }
`;

const mobileNav = css`
border-color: rgba(255,255,255,0.04);
@media (width >= 48rem) {
    display: none;
  }
`;

const mobileNavItems = css`
margin-inline: auto;
display: flex;
max-width: var(--container-6xl);
gap: calc(var(--spacing) * 1);
overflow-x: auto;
padding-inline: calc(var(--spacing) * 6);
padding-block: calc(var(--spacing) * 3);
@media (width >= 48rem) {
    padding-inline: calc(var(--spacing) * 10);
  }
`;

const mobileNavLink = css`
border-radius: calc(infinity * 1px);
padding-inline: calc(var(--spacing) * 3);
padding-block: calc(var(--spacing) * 1.5);
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
white-space: nowrap;
transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --tw-gradient-from, --tw-gradient-via, --tw-gradient-to, opacity, box-shadow, transform, translate, scale, rotate, filter, -webkit-backdrop-filter, backdrop-filter, display, content-visibility, overlay, pointer-events;
  transition-timing-function: var(--tw-ease, var(--default-transition-timing-function));
  transition-duration: var(--tw-duration, var(--default-transition-duration));
`;

const inactiveMobileNavLink = css`
color: var(--text-muted);
`;

const mainContent = css`
margin-inline: auto;
max-width: var(--container-6xl);
padding-inline: calc(var(--spacing) * 6);
padding-block: calc(var(--spacing) * 10);
@media (width >= 48rem) {
    padding-inline: calc(var(--spacing) * 10);
  }
@media (width >= 48rem) {
    padding-block: calc(var(--spacing) * 14);
  }
`;

const callToAction = css`
margin-inline: auto;
max-width: var(--container-6xl);
padding-inline: calc(var(--spacing) * 6);
padding-bottom: calc(var(--spacing) * 8);
@media (width >= 48rem) {
    padding-inline: calc(var(--spacing) * 10);
  }
@media (width >= 48rem) {
    padding-bottom: calc(var(--spacing) * 12);
  }
`;

const callToActionContainer = css`
overflow: hidden;
border-radius: 2rem;
border-style: var(--tw-border-style);
  border-width: 1px;
border-color: var(--border-strong);
background-image: linear-gradient(135deg,rgba(255,139,80,0.12),rgba(103,187,255,0.07) 55%,rgba(138,228,163,0.08));
padding: calc(var(--spacing) * 8);
--tw-shadow: 0 30px 60px var(--tw-shadow-color, rgba(0,0,0,0.28));
  box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow);
`;

const callToActionPanel = css`
display: grid;
gap: calc(var(--spacing) * 6);
@media (width >= 48rem) {
    grid-template-columns: minmax(0,1fr) auto;
  }
@media (width >= 48rem) {
    align-items: flex-end;
  }
`;

const callToActionEyebrow = css`
color: #9fe8b4; font-size: .75rem; font-weight: 700; letter-spacing: .18em; margin: 0 0 .6rem; text-transform: uppercase;
`;

const callToActionTitle = css`
font-size: var(--text-3xl);
  line-height: var(--tw-leading, var(--text-3xl--line-height));
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
color: var(--color-white);
@media (width >= 48rem) {
    font-size: var(--text-4xl);
    line-height: var(--tw-leading, var(--text-4xl--line-height));
  }
font-family: "Space Grotesk", "IBM Plex Sans", sans-serif;
`;

const callToActionCopy = css`
margin-top: calc(var(--spacing) * 3);
max-width: var(--container-2xl);
font-size: var(--text-base);
  line-height: var(--tw-leading, var(--text-base--line-height));
color: var(--text-soft);
@media (width >= 48rem) {
    font-size: var(--text-lg);
    line-height: var(--tw-leading, var(--text-lg--line-height));
  }
`;

const callToActionButtons = css`
display: flex;
flex-wrap: wrap;
gap: calc(var(--spacing) * 3);
`;

const primaryCallToAction = css`
display: inline-flex;
border-radius: calc(infinity * 1px);
background-color: var(--accent);
padding-inline: calc(var(--spacing) * 5);
padding-block: calc(var(--spacing) * 3);
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
color: #1d1108;
transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --tw-gradient-from, --tw-gradient-via, --tw-gradient-to, opacity, box-shadow, transform, translate, scale, rotate, filter, -webkit-backdrop-filter, backdrop-filter, display, content-visibility, overlay, pointer-events;
  transition-timing-function: var(--tw-ease, var(--default-transition-timing-function));
  transition-duration: var(--tw-duration, var(--default-transition-duration));
&:hover {
    @media (hover: hover) {
      background-color: #ff9f6d;
    }
  }
`;

const secondaryCallToAction = css`
display: inline-flex;
border-radius: calc(infinity * 1px);
border-style: var(--tw-border-style);
  border-width: 1px;
border-color: var(--border-strong);
background-color: rgba(255,255,255,0.05);
padding-inline: calc(var(--spacing) * 5);
padding-block: calc(var(--spacing) * 3);
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
color: var(--text-main);
transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --tw-gradient-from, --tw-gradient-via, --tw-gradient-to, opacity, box-shadow, transform, translate, scale, rotate, filter, -webkit-backdrop-filter, backdrop-filter, display, content-visibility, overlay, pointer-events;
  transition-timing-function: var(--tw-ease, var(--default-transition-timing-function));
  transition-duration: var(--tw-duration, var(--default-transition-duration));
&:hover {
    @media (hover: hover) {
      border-color: #4a6c8b;
    }
  }
&:hover {
    @media (hover: hover) {
      background-color: rgba(255,255,255,0.08);
    }
  }
`;

const siteFooter = css`
border-color: var(--border-strong);
background-color: rgba(4,8,12,0.82);
`;

const footerGrid = css`
margin-inline: auto;
display: grid;
max-width: var(--container-6xl);
gap: calc(var(--spacing) * 8);
padding-inline: calc(var(--spacing) * 6);
padding-block: calc(var(--spacing) * 10);
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
@media (width >= 48rem) {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
@media (width >= 48rem) {
    padding-inline: calc(var(--spacing) * 10);
  }
`;

const footerBrand = css`
font-size: var(--text-lg);
  line-height: var(--tw-leading, var(--text-lg--line-height));
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
color: var(--color-white);
font-family: "Space Grotesk", "IBM Plex Sans", sans-serif;
`;

const footerDescription = css`
margin-top: calc(var(--spacing) * 3);
max-width: var(--container-xs);
color: var(--text-muted);
`;

const footerHeading = css`
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
--tw-tracking: 0.12em;
  letter-spacing: 0.12em;
color: #9db8d3;
text-transform: uppercase;
`;

const footerLinks = css`
margin-top: calc(var(--spacing) * 3);
display: flex;
flex-direction: column;
gap: calc(var(--spacing) * 2);
color: var(--text-muted);
`;
