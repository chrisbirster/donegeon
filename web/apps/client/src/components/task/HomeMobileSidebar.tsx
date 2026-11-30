import Button from "../Button";
import { css } from "@linaria/core";
import { For, Show } from "solid-js";

import { isTeamBoardProject } from "../../features/tasks/home-model";
import { useHome } from "../../page/HomeContext";

const openTaskCreate = () => window.dispatchEvent(new CustomEvent("donegeon:open-task-create"));
const openLabels = () => window.dispatchEvent(new CustomEvent("donegeon:open-labels"));

export default function HomeMobileSidebar() {
  const {
    inboxCount,
    isProjectActive,
    isViewActive,
    navigateToProject,
    navigateToView,
    openSearchModal,
    projectMap,
    sidebarProjectCount,
    sidebarProjects,
    todayCount,
    upcomingCount,
  } = useHome();

  const views = [
    { key: "inbox" as const, label: "Inbox", count: inboxCount },
    { key: "today" as const, label: "Today", count: todayCount },
    { key: "upcoming" as const, label: "Upcoming", count: upcomingCount },
  ];

  return (
    <div class={stack}>
      <section class={card}>
        <div class={headingRow}>
          <h2 class={heading}>Tasks</h2>
          <Button type="button" class={smallButton} onClick={openTaskCreate}>Add</Button>
        </div>
        <Button type="button" class={searchButton} onClick={openSearchModal}>
          <span>⌕ Search</span><span class={muted}>⌘K</span>
        </Button>
        <Button type="button" class={searchButton} onClick={openLabels}>Manage labels</Button>
      </section>

      <section class={card}>
        <p class={sectionLabel}>Views</p>
        <div class={list}>
          <For each={views}>
            {(view) => (
              <Button type="button" class={`${row} ${isViewActive(view.key) ? activeRow : ""}`} onClick={() => navigateToView(view.key)}>
                <span>{view.label}</span><span class={muted}>{view.count()}</span>
              </Button>
            )}
          </For>
        </div>
      </section>

      <section class={card}>
        <p class={sectionLabel}>Projects</p>
        <div class={list}>
          <For each={sidebarProjects()}>
            {(project) => (
              <Button
                type="button"
                class={`${row} ${isProjectActive(project.id) ? activeRow : ""} ${isTeamBoardProject(project.id, projectMap()) ? teamRow : ""}`}
                onClick={() => navigateToProject(project.id)}
              >
                <span class={projectIdentity}>
                  <span class={projectName}>{project.name}</span>
                  <Show when={isTeamBoardProject(project.id, projectMap())}><span class={teamChip}>◆ Team Board</span></Show>
                </span>
                <span class={muted}>{sidebarProjectCount(project)}</span>
              </Button>
            )}
          </For>
        </div>
      </section>
    </div>
  );
}

const stack = css`display:flex; flex-direction:column; gap:1rem;`;
const card = css`border:1px solid var(--border-strong); border-radius:.9rem; padding:.85rem; background:var(--panel-soft);`;
const headingRow = css`display:flex; align-items:center; justify-content:space-between; gap:.75rem;`;
const heading = css`font-size:1rem; font-weight:650; color:var(--text-main);`;
const smallButton = css`border:1px solid var(--border-strong); border-radius:.55rem; padding:.4rem .65rem; background:var(--palette-rgba-255-255-255-025-40fa64); color:var(--text-main); font-size:.8rem;`;
const searchButton = css`display:flex; justify-content:space-between; width:100%; margin-top:.75rem; border:1px solid var(--border-soft); border-radius:.65rem; padding:.58rem .65rem; background:var(--palette-rgba-255-255-255-02-d33d85); color:var(--text-main); font-size:.88rem;`;
const sectionLabel = css`font-size:.7rem; font-weight:750; letter-spacing:.12em; color:var(--text-dim); text-transform:uppercase;`;
const list = css`display:flex; flex-direction:column; gap:.38rem; margin-top:.55rem;`;
const row = css`display:flex; align-items:center; justify-content:space-between; gap:.6rem; width:100%; border:1px solid var(--color-transparent); border-radius:.65rem; padding:.6rem .65rem; background:var(--color-transparent); color:var(--text-main); text-align:left; font-size:.88rem;`;
const activeRow = css`border-color:var(--palette-rgba-196-69-255-35-c9e16d); background:var(--accent-wash);`;
const teamRow = css`border-color:var(--palette-rgba-218-67-255-34-7c15eb); background:linear-gradient(110deg,var(--palette-rgba-82-22-112-46-0d7432),var(--palette-rgba-255-32-114-06-e7299b));`;
const muted = css`flex:0 0 auto; color:var(--text-dim); font-size:.72rem;`;
const projectIdentity = css`display:flex; align-items:center; gap:.45rem; min-width:0; flex-wrap:wrap;`;
const projectName = css`overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-weight:600;`;
const teamChip = css`border:1px solid var(--palette-rgba-218-67-255-32-653476); border-radius:999px; padding:.1rem .35rem; color:var(--palette-hex-efc4ff-6ae75a); font-size:.58rem; font-weight:750; letter-spacing:.08em; text-transform:uppercase;`;
