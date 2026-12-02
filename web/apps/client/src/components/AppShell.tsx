import Button from "./Button";
import { css } from "@linaria/core";
import { Show, createSignal } from "solid-js";
import type { JSX } from "@solidjs/web";

import { storedBoardHref } from "../lib/boardSelection";
import SidebarAccountCard from "./SidebarAccountCard";
import DonegeonLogo from "./brand/DonegeonLogo";

type ShellProps = {
  activeView: "task" | "board" | "profile" | "team" | "settings";
  headerRight?: JSX.Element;
  mobileSidebar?: JSX.Element;
  accountPlacement?: "floating" | "sidebar";
  chromeTone?: "default" | "board";
  children: JSX.Element;
};

const navBoardActive = css`
  color: var(--palette-hex-ff7a1a-9f0c02);
  font-family: "Permanent Marker", cursive;
  font-size: 1.08em;
  transform: rotate(-2deg);
  text-shadow: 0 0 10px var(--palette-rgba-255-138-0-38-cc2292);
  &::before { content: ""; position: absolute; inset: .12rem -.15rem; z-index: -1; border: 1px solid var(--palette-rgba-255-92-26-62-e1c0f7); background: var(--palette-rgba-255-122-26-12-dc3727); clip-path: polygon(5% 3%, 95% 0, 100% 83%, 89% 100%, 3% 91%, 0 18%); transform: rotate(1deg); }
  &::after { content: ""; position: absolute; left: .55rem; right: .35rem; bottom: .28rem; height: 3px; background: var(--palette-hex-ff6a1a-c06f35); clip-path: polygon(0 25%, 90% 0, 100% 60%, 30% 100%); box-shadow: 0 0 8px var(--palette-rgba-255-106-26-42-b79de3); }
`;
const navBoardIdle = css`color: var(--board-control-text); &:hover { background: var(--panel-soft); color: var(--board-chrome-text); }`;
const navActive = css`background: var(--accent-wash); color: var(--accent-text);`;
const navIdle = css`color: var(--text-muted); &:hover { background: var(--panel-soft); color: var(--text-main); }`;
const mobileBoardActive = css`border-color: var(--palette-rgba-255-139-80-34-b90d5c); background: var(--palette-rgba-255-139-80-14-9b7d05); color: var(--palette-hex-b14f00-16c481);`;
const mobileBoardIdle = css`border-color: var(--board-control-border); background: var(--board-control-bg); color: var(--board-control-text); &:hover { border-color: var(--board-control-hover); }`;
const mobileActive = css`border-color: var(--palette-rgba-255-139-80-28-6f4c9c); background: var(--accent-wash); color: var(--accent-text);`;
const mobileIdle = css`background: var(--panel-soft); border: 1px solid var(--border-strong); color: var(--text-soft); &:hover { border-color: var(--border-hover); }`;

export default function AppShell(props: ShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = createSignal(false);
  const accountPlacement = () => props.accountPlacement || "floating";
  const chromeTone = () => props.chromeTone || "default";
  const boardTone = () => chromeTone() === "board";
  const boardHref = () => storedBoardHref();
  const navItemClass = (active: boolean) =>
    boardTone()
      ? active
        ? navBoardActive
        : navBoardIdle
      : active
        ? navActive
        : navIdle;
  const mobileActionClass = (active: boolean) =>
    boardTone()
      ? active
        ? mobileBoardActive
        : mobileBoardIdle
      : active
        ? mobileActive
        : mobileIdle;

  function closeMobileMenu() {
    setMobileMenuOpen(false);
  }

  const bottomNavItemClass = (active: boolean) =>
    boardTone()
      ? active
        ? navBoardActive
        : navBoardIdle
      : active
        ? navActive
        : navIdle;

  return (
    <main class={appShell}>
      <header
        class={` ${shellHeader} ${
          boardTone()
            ? boardHeader
            : taskHeader
        }`}
      >
        <div class={headerContent}>
          <Show when={props.mobileSidebar}>
            <Button
              type="button"
              class={` ${menuButton} ${boardTone() ? boardMenuButton : taskMenuButton}`}
              aria-label="Open sidebar"
              onClick={() => setMobileMenuOpen(true)}
              data-testid="appshell-mobile-menu"
            >
              ☰
            </Button>
          </Show>
          <a href="/task/inbox" class={brandLockup} aria-label="Donegeon home">
            <DonegeonLogo compact />
          </a>
          <nav class={desktopNavigation}>
            <a
              href="/task/inbox"
              class={` ${desktopNavigationLink} ${navItemClass(props.activeView === "task")}`}
            >
              Tasks
            </a>
            <a
              href={boardHref()}
              class={` ${desktopNavigationLink} ${navItemClass(props.activeView === "board")}`}
            >
              Board
            </a>
            <a
              href="/profile"
              class={` ${desktopNavigationLink} ${navItemClass(props.activeView === "profile")}`}
            >
              Profile
            </a>
            <a
              href="/team/settings"
              class={` ${desktopNavigationLink} ${navItemClass(props.activeView === "team")}`}
            >
              Team
            </a>
          </nav>
        </div>

        <div class={headerActions}>
          <a
            href="/profile"
            class={` ${mobileProfileLink} ${mobileActionClass(props.activeView === "profile")}`}
          >
            Profile
          </a>
          <a
            href="/team/settings"
            class={` ${mobileProfileLink} ${mobileActionClass(props.activeView === "team")}`}
          >
            Team
          </a>
          {props.headerRight}
        </div>
      </header>

      <div class={pageContent}>
        {props.children}
      </div>

      <nav
        class={` ${bottomNavigation} ${
          boardTone()
            ? boardBottomNavigation
            : taskBottomNavigation
        }`}
      >
        <div class={bottomNavigationItems}>
          <a
            href="/task/inbox"
            class={` ${bottomNavigationLink} ${bottomNavItemClass(props.activeView === "task")}`}
          >
            <span class={bottomNavigationIcon}>✓</span>
            <span>Tasks</span>
          </a>
          <a
            href={boardHref()}
            class={` ${bottomNavigationLink} ${bottomNavItemClass(props.activeView === "board")}`}
          >
            <span class={bottomNavigationIcon}>▦</span>
            <span>Board</span>
          </a>
        </div>
      </nav>

      <Show when={mobileMenuOpen() && !!props.mobileSidebar}>
        <div class={mobileSidebarOverlay}>
          <Button
            type="button"
            class={mobileSidebarBackdrop}
            aria-label="Close sidebar"
            onClick={closeMobileMenu}
          />
          <aside
            class={` ${mobileSidebar} ${
              boardTone()
                ? boardMobileSidebar
                : taskMobileSidebar
            }`}
          >
            <div
              class={` ${mobileSidebarHeader} ${
                boardTone()
                  ? boardSidebarHeader
                  : taskHeader
              }`}
            >
              <p class={` ${mobileSidebarTitle} ${boardTone() ? boardSidebarTitle : taskSidebarTitle}`}>Sidebar</p>
              <Button
                type="button"
                class={` ${closeSidebarButton} ${boardTone() ? boardCloseSidebarButton : taskCloseSidebarButton}`}
                onClick={closeMobileMenu}
              >
                Close
              </Button>
            </div>
            <div class={mobileSidebarBody}>
              {props.mobileSidebar}
              <Show when={accountPlacement() === "sidebar"}>
                <div class={sidebarAccount}>
                  <SidebarAccountCard onNavigate={closeMobileMenu} />
                </div>
              </Show>
            </div>
          </aside>
        </div>
      </Show>

      <Show when={accountPlacement() === "floating"}>
        <div class={floatingAccount}>
          <div class={floatingAccountPanel}>
            <SidebarAccountCard class={floatingAccountCard} />
          </div>
        </div>
      </Show>
    </main>
  );
}


const appShell = css`
height: 100vh;
overflow: hidden;
color: var(--text-main);
`;

const brandLockup = css`
  display: inline-flex;
  align-items: center;
  gap: .65rem;
  min-width: 11rem;
`;

const shellHeader = css`
display: flex;
height: 70px;
align-items: center;
justify-content: space-between;
gap: 1.25rem;
padding-inline: clamp(.75rem, 2vw, 1.75rem);
border-bottom: 1px solid var(--palette-rgba-196-69-255-22-7769cd);
box-shadow: 0 8px 30px var(--palette-rgba-0-0-0-16-dc0c50), inset 0 -1px var(--palette-rgba-196-69-255-1-303e02);
--tw-backdrop-blur: blur(var(--blur-xl));
  -webkit-backdrop-filter: var(--tw-backdrop-blur,) var(--tw-backdrop-brightness,) var(--tw-backdrop-contrast,) var(--tw-backdrop-grayscale,) var(--tw-backdrop-hue-rotate,) var(--tw-backdrop-invert,) var(--tw-backdrop-opacity,) var(--tw-backdrop-saturate,) var(--tw-backdrop-sepia,);
  backdrop-filter: var(--tw-backdrop-blur,) var(--tw-backdrop-brightness,) var(--tw-backdrop-contrast,) var(--tw-backdrop-grayscale,) var(--tw-backdrop-hue-rotate,) var(--tw-backdrop-invert,) var(--tw-backdrop-opacity,) var(--tw-backdrop-saturate,) var(--tw-backdrop-sepia,);
`;

const boardHeader = css`
border-color: var(--board-chrome-border);
background-color: var(--board-chrome-bg);
color: var(--board-chrome-text);
`;

const taskHeader = css`
border-color: var(--border-strong);
background-color: var(--panel-overlay);
`;

const headerContent = css`
display: flex;
align-items: center;
gap: clamp(1.5rem, 3vw, 3.5rem);
min-width: 0;
flex: 1;
`;

const menuButton = css`
border-radius: var(--radius-md);
padding: calc(var(--spacing) * 1.5);
@media (width >= 48rem) {
    display: none;
  }
`;

const boardMenuButton = css`
border-color: var(--board-control-border);
background-color: var(--board-control-bg);
color: var(--board-chrome-text);
&:hover {
    @media (hover: hover) {
      border-color: var(--board-control-hover);
    }
  }
`;

const taskMenuButton = css`
color: var(--text-main);
background: var(--panel-soft); border: 1px solid var(--border-strong); color: var(--text-main); transition: border-color 160ms ease, background-color 160ms ease, color 160ms ease; &:hover { background: color-mix(in srgb, var(--panel-soft) 78%, var(--color-white) 22%); border-color: var(--border-hover); }
`;

const legacyLogoLink = css`
font-size: 2rem;
  line-height: var(--tw-leading, var(--text-sm--line-height));
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
letter-spacing: .02em;
font-family: "Permanent Marker", "Space Grotesk", sans-serif;
text-transform: uppercase;
transform: rotate(-2deg);
text-shadow: 0 0 18px var(--palette-rgba-255-32-114-42-b4c3f2);
`;

const legacyLogoMark = css`
color: var(--color-white);
`;

const legacyLogoText = css`
color: var(--text-main);
`;

const desktopNavigation = css`
display: none;
align-items: center;
gap: .35rem;
font-family: "Bebas Neue", "IBM Plex Sans", sans-serif;
font-size: 1.1rem;
letter-spacing: .06em;
text-transform: uppercase;
  line-height: var(--tw-leading, var(--text-xs--line-height));
@media (width >= 48rem) {
    display: flex;
  }
`;

const desktopNavigationLink = css`
position: relative;
border-radius: 4px;
padding: .7rem 1rem;
transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --tw-gradient-from, --tw-gradient-via, --tw-gradient-to, opacity, box-shadow, transform, translate, scale, rotate, filter, -webkit-backdrop-filter, backdrop-filter, display, content-visibility, overlay, pointer-events;
  transition-timing-function: var(--tw-ease, var(--default-transition-timing-function));
  transition-duration: var(--tw-duration, var(--default-transition-duration));
`;

const headerActions = css`
display: flex;
align-items: center;
justify-content: flex-end;
gap: .55rem;
flex: 0 0 auto;
`;

const mobileProfileLink = css`
border-radius: calc(infinity * 1px);
padding-inline: calc(var(--spacing) * 3);
padding-block: calc(var(--spacing) * 1);
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --tw-gradient-from, --tw-gradient-via, --tw-gradient-to, opacity, box-shadow, transform, translate, scale, rotate, filter, -webkit-backdrop-filter, backdrop-filter, display, content-visibility, overlay, pointer-events;
  transition-timing-function: var(--tw-ease, var(--default-transition-timing-function));
  transition-duration: var(--tw-duration, var(--default-transition-duration));
@media (width >= 48rem) {
    display: none;
  }
`;

const pageContent = css`
height: calc(100vh - 70px - 62px - env(safe-area-inset-bottom));
@media (width >= 48rem) {
    height: calc(100vh - 70px);
  }
`;

const bottomNavigation = css`
position: fixed;
inset-inline: calc(var(--spacing) * 0);
bottom: calc(var(--spacing) * 0);
z-index: 50;
padding-inline: calc(var(--spacing) * 2);
padding-top: calc(var(--spacing) * 1);
padding-bottom: max(env(safe-area-inset-bottom), 0px);
--tw-backdrop-blur: blur(var(--blur-xl));
  -webkit-backdrop-filter: var(--tw-backdrop-blur,) var(--tw-backdrop-brightness,) var(--tw-backdrop-contrast,) var(--tw-backdrop-grayscale,) var(--tw-backdrop-hue-rotate,) var(--tw-backdrop-invert,) var(--tw-backdrop-opacity,) var(--tw-backdrop-saturate,) var(--tw-backdrop-sepia,);
  backdrop-filter: var(--tw-backdrop-blur,) var(--tw-backdrop-brightness,) var(--tw-backdrop-contrast,) var(--tw-backdrop-grayscale,) var(--tw-backdrop-hue-rotate,) var(--tw-backdrop-invert,) var(--tw-backdrop-opacity,) var(--tw-backdrop-saturate,) var(--tw-backdrop-sepia,);
@media (width >= 48rem) {
    display: none;
  }
`;

const boardBottomNavigation = css`
border-color: var(--board-chrome-border);
background-color: var(--board-chrome-bg);
`;

const taskBottomNavigation = css`
border-color: var(--border-strong);
background-color: var(--panel-overlay);
`;

const bottomNavigationItems = css`
display: grid;
grid-template-columns: repeat(2, minmax(0, 1fr));
gap: calc(var(--spacing) * 1);
`;

const bottomNavigationLink = css`
display: flex;
flex-direction: column;
align-items: center;
justify-content: center;
border-radius: var(--radius-lg);
padding-inline: calc(var(--spacing) * 2);
padding-block: calc(var(--spacing) * 1);
font-size: 11px;
transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --tw-gradient-from, --tw-gradient-via, --tw-gradient-to, opacity, box-shadow, transform, translate, scale, rotate, filter, -webkit-backdrop-filter, backdrop-filter, display, content-visibility, overlay, pointer-events;
  transition-timing-function: var(--tw-ease, var(--default-transition-timing-function));
  transition-duration: var(--tw-duration, var(--default-transition-duration));
`;

const bottomNavigationIcon = css`
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
`;

const mobileSidebarOverlay = css`
position: fixed;
inset: calc(var(--spacing) * 0);
z-index: 60;
@media (width >= 48rem) {
    display: none;
  }
`;

const mobileSidebarBackdrop = css`
position: absolute;
inset: calc(var(--spacing) * 0);
background-color: color-mix(in srgb, var(--palette-hex-000-598b32) 55%, var(--color-transparent));
  @supports (color: color-mix(in lab, red, red)) {
    background-color: color-mix(in oklab, var(--color-black) 55%, var(--color-transparent));
  }
`;

const mobileSidebar = css`
position: absolute;
top: calc(var(--spacing) * 0);
left: calc(var(--spacing) * 0);
height: 100%;
width: min(84vw, 320px);
overflow-y: auto;
border-right-style: var(--tw-border-style);
  border-right-width: 1px;
--tw-shadow: 0 20px 50px var(--tw-shadow-color, var(--palette-rgba-0-0-0-0-3-869679));
  box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow);
--tw-backdrop-blur: blur(var(--blur-xl));
  -webkit-backdrop-filter: var(--tw-backdrop-blur,) var(--tw-backdrop-brightness,) var(--tw-backdrop-contrast,) var(--tw-backdrop-grayscale,) var(--tw-backdrop-hue-rotate,) var(--tw-backdrop-invert,) var(--tw-backdrop-opacity,) var(--tw-backdrop-saturate,) var(--tw-backdrop-sepia,);
  backdrop-filter: var(--tw-backdrop-blur,) var(--tw-backdrop-brightness,) var(--tw-backdrop-contrast,) var(--tw-backdrop-grayscale,) var(--tw-backdrop-hue-rotate,) var(--tw-backdrop-invert,) var(--tw-backdrop-opacity,) var(--tw-backdrop-saturate,) var(--tw-backdrop-sepia,);
`;

const boardMobileSidebar = css`
border-color: var(--board-chrome-border);
background-color: var(--board-sidebar-bg);
`;

const taskMobileSidebar = css`
border-color: var(--border-strong);
background-color: var(--panel-strong-start);
`;

const mobileSidebarHeader = css`
position: sticky;
top: calc(var(--spacing) * 0);
z-index: 10;
display: flex;
align-items: center;
justify-content: space-between;
padding-inline: calc(var(--spacing) * 3);
padding-block: calc(var(--spacing) * 2);
--tw-backdrop-blur: blur(var(--blur-sm));
  -webkit-backdrop-filter: var(--tw-backdrop-blur,) var(--tw-backdrop-brightness,) var(--tw-backdrop-contrast,) var(--tw-backdrop-grayscale,) var(--tw-backdrop-hue-rotate,) var(--tw-backdrop-invert,) var(--tw-backdrop-opacity,) var(--tw-backdrop-saturate,) var(--tw-backdrop-sepia,);
  backdrop-filter: var(--tw-backdrop-blur,) var(--tw-backdrop-brightness,) var(--tw-backdrop-contrast,) var(--tw-backdrop-grayscale,) var(--tw-backdrop-hue-rotate,) var(--tw-backdrop-invert,) var(--tw-backdrop-opacity,) var(--tw-backdrop-saturate,) var(--tw-backdrop-sepia,);
`;

const boardSidebarHeader = css`
border-color: var(--board-chrome-border);
background-color: var(--board-chrome-bg);
`;

const mobileSidebarTitle = css`
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
--tw-tracking: 0.12em;
  letter-spacing: 0.12em;
text-transform: uppercase;
`;

const boardSidebarTitle = css`
color: var(--board-control-text);
`;

const taskSidebarTitle = css`
color: var(--text-muted);
`;

const closeSidebarButton = css`
border-radius: var(--radius-md);
padding-inline: calc(var(--spacing) * 2);
padding-block: calc(var(--spacing) * 1);
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
`;

const boardCloseSidebarButton = css`
border-color: var(--board-control-border);
background-color: var(--board-control-bg);
color: var(--board-chrome-text);
&:hover {
    @media (hover: hover) {
      border-color: var(--board-control-hover);
    }
  }
`;

const taskCloseSidebarButton = css`
background: var(--panel-soft); border: 1px solid var(--border-strong); color: var(--text-main); transition: border-color 160ms ease, background-color 160ms ease, color 160ms ease; &:hover { background: color-mix(in srgb, var(--panel-soft) 78%, var(--color-white) 22%); border-color: var(--border-hover); }
`;

const mobileSidebarBody = css`
padding: calc(var(--spacing) * 3);
`;

const sidebarAccount = css`
margin-top: calc(var(--spacing) * 3);
border-top-style: var(--tw-border-style);
  border-top-width: 1px;
border-color: var(--border-strong);
padding-top: calc(var(--spacing) * 3);
`;

const floatingAccount = css`
pointer-events: none;
position: fixed;
bottom: calc(var(--spacing) * 3);
left: calc(var(--spacing) * 3);
z-index: 55;
display: none;
@media (width >= 48rem) {
    display: block;
  }
`;

const floatingAccountPanel = css`
pointer-events: auto;
`;

const floatingAccountCard = css`
width: 220px;
`;
