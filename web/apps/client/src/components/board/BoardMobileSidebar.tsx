import Button from "../Button";
import BrandTagline from "../brand/BrandTagline";
import { css } from "@linaria/core";
import { useLocation, useNavigate } from "@solidjs/router";
import { For, Show, createMemo, createSignal, createTrackedEffect, onCleanup, onSettled, untrack } from "solid-js";

import { hasEntitlement, workspacePlanProfile } from "../../../../../shared/pricing/catalog";
import { useApi } from "../../context/ApiContext";
import { useTheme } from "../../context/ThemeContext";
import { useToast } from "../../context/ToastContext";
import { getCachedBoardState, setCachedBoardState } from "../../lib/boardCache";
import { readStoredBoardSelection, writeStoredBoardSelection } from "../../lib/boardSelection";
import { extractQuickAddLabels, mergeNormalizedLabels, parseQuickAddLabels } from "../../lib/quickAddLabels";
import { isAbortError, shouldPreviewQuickAdd } from "../../lib/quickAddPreview";
import {
  type BoardCard,
  type BoardCommandPayload,
  type BoardMember,
  type BoardPoint,
  type BoardProgressionLevel,
  type BoardQuestObjective,
  type BoardQuestReward,
  type BoardStack,
  type BoardStateResponse,
  type Project,
  type QuickAddParsed,
  type Task,
  type TeamMember,
  type TeamSettings,
} from "../../server/api";
import AppShell from "../AppShell";
import SidebarAccountCard from "../SidebarAccountCard";

import {
  DEFAULT_BOARD,
  BOARD_DEV_CONTROLS_ENABLED,
  CARD_WIDTH,
  CARD_HEIGHT,
  STACK_OFFSET_Y,
  DECK_ROW_SIDE_PADDING,
  DECK_ROW_BOTTOM,
  MOBILE_DECK_ROW_BOTTOM,
  DECK_ROW_MIN_STEP,
  DECK_ROW_MAX_STEP,
  Z_INDEX_WORLD_MAX,
  Z_INDEX_DRAG,
  Z_INDEX_DRAG_OVER_COLLECT,
  Z_INDEX_DECK_BASE,
  MINIMAP_WIDTH,
  MINIMAP_HEIGHT,
  MINIMAP_PADDING,
  DECK_ROW_MAX_VISIBLE,
  DECK_ROW_PREFS_KEY,
  MOBILE_BREAKPOINT,
  MOBILE_DECK_SCALE,
  DEFAULT_VILLAGER_STAMINA,
  BOARD_GRID_SPACING,
  BOARD_GRID_ORIGIN_OFFSET,
  MERGE_GAP_DISTANCE,
  MIN_MERGE_OVERLAP,
  BOARD_ID_PATTERN,
  ApiError,
  DragState,
  Rect,
  StackPreview,
  WorldRect,
  BoardSummary,
  VillagerStatus,
  PanDragState,
  TokenKind,
  TokenPiece,
  MiningSession,
  DeckRowSlot,
  BoardChoice,
  DECK_PRIORITY_ORDER,
  dataString,
  dataNumber,
  dataStringArray,
  dataObject,
  QUICK_ADD_TOKEN_PATTERN,
  classifyToken,
  tokenizeQuickAdd,
  tokenClass,
  questTypeLabel,
  humanizeToken,
  questObjectiveLabel,
  questObjectiveProgressLabel,
  questRewardLabel,
  taskCompletionToastMessage,
  notificationToneClass,
  notificationToneLabel,
  addChip,
  scheduleDateTimeFormatter,
  notificationTimeFormatter,
  formatScheduleDateTime,
  formatNotificationTime,
  scheduleTokenFromInput,
  parseScheduleInstant,
  scheduleValidationWarning,
} from "../../features/board/board-model";
import {
  cardKind,
  isDeckDef,
  isPackDef,
  prettifyDefID,
  deckDisplayName,
  cardIcon,
  cardSkin,
  titleFromCard,
  subtitleFromCard,
  descriptionFromCard,
  cardFromStack,
  taskCardFromStack,
  villagerStatusForStack,
  villagerTooltipLabel,
  cardFromCardIDs,
  splitCardIDs,
  snapBoardCoordinate,
  snapBoardPoint,
  trailingCardIDs,
  stackHeightPx,
  stackBounds,
  overlapArea,
  rectGap,
  rectsIntersect,
  packDeckID,
  projectSlug,
  normalizeBoardID,
  boardProjectIDForBoard,
  boardIDFromName,
  boardIDFromSearch,
  boardHref,
  boardStoreHref,
  isBoardProject,
  boardIDForProject,
  matchesBoardProject,
  boardChoicesFromProjects,
  escapeRegex,
  ensureBoardProjectToken,
  normalizeLabelToken,
  hasBoardLiveLabel,
  parseEmailEntries,
  sameStringArray,
} from "../../features/board/board-rules";import { useBoard } from "../../page/BoardContext";

export default function BoardMobileSidebar() {
  const {
    toast,
    state,
    busy,
    questClaimingID,
    setNotificationHistoryOpen,
    boardSelectorValue,
    activeBoardChoice,
    stacks,
    activeQuests,
    progressionLevels,
    villagerPerkLabel,
    summary,
    villagerStatuses,
    handleBoardSelectorInput,
    openCreateBoardModal,
    claimQuestReward,
    boardSelectorFieldClass,
    boardChipClass,
    boardSidebarCardClass,
    boardPerkChipClass,
    boardHeaderButtonClass,
    renderBoardSelectorOptions,
  } = useBoard();
  return (
        <div class={mobileSidebar}>
          <div class={mobileTagline}><BrandTagline /></div>
          <section class={sidebarSection}>
            <p class={sectionHeading}>Board</p>
            <select
              value={boardSelectorValue()}
              onInput={(event) => handleBoardSelectorInput(event.currentTarget.value)}
              class={` ${boardSelect} ${boardSelectorFieldClass}`}
              data-testid="board-selector-mobile"
            >
              {renderBoardSelectorOptions()}
            </select>
            <Show when={activeBoardChoice()?.isTeamBoard}>
              <p class={` ${teamBoardBadge} ${boardChipClass}`}>
                Team board
              </p>
            </Show>
            <p class={sidebarHint}>
              Use board settings to create boards, rename them, remove them, or manage access.
            </p>
            <Button
              type="button"
              class={` ${manageBoardsButton} ${boardHeaderButtonClass}`}
              onClick={openCreateBoardModal}
            >
              Manage boards
            </Button>
            <Button
              type="button"
              class={` ${notificationButton} ${boardHeaderButtonClass}`}
              onClick={() => setNotificationHistoryOpen(true)}
              data-testid="board-open-notifications-mobile"
            >
              Notes {toast.history().length}
            </Button>
          </section>

          <section class={sidebarSection}>
            <p class={sectionHeading}>Task Summary</p>
            <div class={taskSummary}>
              <p>
                Danger:{" "}
                <span class={summary().zombieCount > 0 ? highDanger : safeDanger}>
                  {summary().zombieCount > 0 ? "HIGH" : "SAFE"}
                </span>
              </p>
              <p>Villagers: {summary().villagerCount}</p>
              <p>Active stacks: {summary().activeTaskCount}</p>
              <p>Completed tasks: {summary().completedCount}</p>
            </div>
          </section>

          <section class={sidebarSection}>
            <div class={progressionHeader}>
              <p class={sectionHeading}>Progression</p>
              <span class={levelRange}>Lv 2-{state()?.meta?.progression?.maxLevel ?? 10}</span>
            </div>

            <Show
              when={progressionLevels().length > 0}
              fallback={<p class={sidebarHint}>Progression data unavailable.</p>}
            >
              <div class={progressionList}>
                <For each={progressionLevels()}>
                  {(level) => (
                    <article class={boardSidebarCardClass}>
                      <div class={progressionItemHeader}>
                        <span class={levelLabel}>Level {level.level}</span>
                        <span class={xpThreshold}>{level.threshold} XP</span>
                      </div>
                      <Show
                        when={(level.perks ?? []).length > 0}
                        fallback={<p class={noPerks}>No perk assigned.</p>}
                      >
                        <div class={perkList}>
                          <For each={level.perks ?? []}>
                            {(perk) => (
                              <span class={boardPerkChipClass} title={perk.summary || perk.label}>
                                {perk.label}
                              </span>
                            )}
                          </For>
                        </div>
                      </Show>
                      <Show when={(level.perks ?? []).some((perk) => dataString(perk.summary))}>
                        <div class={perkSummaries}>
                          <For each={(level.perks ?? []).filter((perk) => dataString(perk.summary))}>
                            {(perk) => (
                              <p class={perkSummary}>{perk.summary}</p>
                            )}
                          </For>
                        </div>
                      </Show>
                    </article>
                  )}
                </For>
              </div>
            </Show>
          </section>

          <section class={sidebarSection}>
            <div class={progressionHeader}>
              <p class={sectionHeading}>Villagers</p>
              <span class={levelRange}>{villagerStatuses().length}</span>
            </div>

            <Show
              when={villagerStatuses().length > 0}
              fallback={<p class={sidebarHint}>No villagers on board.</p>}
            >
              <div class={progressionList}>
                <For each={villagerStatuses()}>
                  {(villager) => (
                    <div class={boardSidebarCardClass}>
                      <div class={villagerHeader}>
                        <span class={villagerName}>{villager.name}</span>
                        <span class={villager.stamina <= 0 ? exhaustedStamina : availableStamina}>
                          STA {villager.stamina}/{villager.maxStamina}
                        </span>
                      </div>
                      <p class={villagerProgress}>
                        Lv {villager.level} · XP {villager.xp}/{villager.nextLevelXP}
                      </p>
                      <p class={xpRemaining}>
                        {villager.xpToNextLevel > 0 ? `+${villager.xpToNextLevel} to next level` : "Max level reached"}
                      </p>
                      <Show when={villager.perks.length > 0}>
                        <div class={perkList}>
                          <For each={villager.perks}>
                            {(perkID) => <span class={boardPerkChipClass}>{villagerPerkLabel(perkID)}</span>}
                          </For>
                        </div>
                      </Show>
                      <Show when={villager.stamina <= 0}>
                        <p class={staminaWarning}>Needs action</p>
                      </Show>
                    </div>
                  )}
                </For>
              </div>
            </Show>
          </section>

          <section class={sidebarSection}>
            <div class={progressionHeader}>
              <p class={sectionHeading}>Quests</p>
              <span class={levelRange}>{activeQuests().length} active</span>
            </div>

            <Show when={activeQuests().length > 0} fallback={<p class={sidebarHint}>No active quests.</p>}>
              <div class={activeQuestList}>
                <For each={activeQuests().slice(0, 3)}>
                  {(quest) => {
                    const objectives = () => quest.objectives ?? [];
                    const completedCount = () => objectives().filter((objective) => objective.complete).length;
                    const rewardText = () =>
                      (quest.rewards ?? [])
                        .slice(0, 2)
                        .map((reward) => questRewardLabel(reward))
                        .join(" · ");
                    return (
                      <article class={questCard}>
                        <div class={questHeader}>
                          <p class={questTitle}>{quest.title}</p>
                          <span class={` ${questTypeBadge} ${boardChipClass}`}>
                            {questTypeLabel(quest.type)}
                          </span>
                        </div>
                        <p class={noPerks}>
                          {completedCount()}/{objectives().length || 1} objectives
                        </p>
                        <Show when={quest.howToComplete}>
                          <p class={questInstructions}>How: {quest.howToComplete}</p>
                        </Show>
                        <Show when={quest.definitionOfDone}>
                          <p class={questCompletionCriteria}>Done when: {quest.definitionOfDone}</p>
                        </Show>
                        <div class={objectivesList}>
                          <For each={objectives()}>
                            {(objective) => (
                              <div class={objectiveRow}>
                                <span class={objective.complete ? completedObjective : pendingObjective}>{questObjectiveLabel(objective)}</span>
                                <span class={objective.complete ? safeDanger : pendingCount}>
                                  {objective.complete ? "Done" : questObjectiveProgressLabel(objective)}
                                </span>
                              </div>
                            )}
                          </For>
                        </div>
                        <Show when={(quest.acceptanceCriteria ?? []).length > 0}>
                          <div class={acceptanceList}>
                            <For each={(quest.acceptanceCriteria ?? []).slice(0, 2)}>
                              {(criterion) => (
                                <p class={acceptanceItem}>- {criterion}</p>
                              )}
                            </For>
                          </div>
                        </Show>
                        <Show when={rewardText()}>
                          <p class={questReward}>Reward: {rewardText()}</p>
                        </Show>
                        <Show when={quest.claimable}>
                          <Button
                            type="button"
                            class={claimRewardButton}
                            onClick={() => void claimQuestReward(quest.id)}
                            disabled={busy() || questClaimingID() === quest.id}
                          >
                            {questClaimingID() === quest.id ? "Claiming..." : "Claim reward"}
                          </Button>
                        </Show>
                      </article>
                    );
                  }}
                </For>
              </div>
            </Show>
          </section>

          <section class={sidebarSection}>
            <p class={sectionHeading}>Board Stats</p>
            <div class={taskSummary}>
              <p>Decks: {summary().deckCount}</p>
              <p>Zombies: {summary().zombieCount}</p>
              <p>Day ticks: {summary().dayTicks}</p>
              <p>Total stacks: {stacks().length}</p>
            </div>
          </section>

          <section class={sidebarSection}>
            <p class={sectionHeading}>Inventory</p>
            <div class={inventorySummary}>
              <p>🪙 {summary().inventory.coin ?? 0}</p>
              <p>📄 {summary().inventory.paper ?? 0}</p>
              <p>🖋️ {summary().inventory.ink ?? 0}</p>
              <p>⚙️ {summary().inventory.gear ?? 0}</p>
              <p>🔩 {summary().inventory.parts ?? 0}</p>
            </div>
          </section>

          <p class={deckRowHint}>
            Deck row is pinned above the bottom tab bar on mobile.
          </p>
        </div>
  );
}

const mobileTagline = css`display: flex; justify-content: center; padding: .8rem .5rem 1rem; border-bottom: 1px solid var(--palette-rgba-255-32-114-28-ae32d8);`;


const mobileSidebar = css`
:where(& > :not(:last-child)) {
    --tw-space-y-reverse: 0;
    margin-block-start: calc(calc(var(--spacing) * 3) * var(--tw-space-y-reverse));
    margin-block-end: calc(calc(var(--spacing) * 3) * calc(1 - var(--tw-space-y-reverse)));
  }
`;

const sidebarSection = css`
border-radius: var(--radius-2xl);
padding-inline: calc(var(--spacing) * 3);
padding-block: calc(var(--spacing) * 3);
background: var(--panel-soft); border: 1px solid var(--border-soft); backdrop-filter: blur(12px);
`;

const sectionHeading = css`
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
--tw-tracking: 0.12em;
  letter-spacing: 0.12em;
color: var(--text-dim);
text-transform: uppercase;
`;

const boardSelect = css`
margin-top: calc(var(--spacing) * 2);
width: 100%;
`;

const teamBoardBadge = css`
margin-top: calc(var(--spacing) * 2);
display: inline-flex;
`;

const sidebarHint = css`
margin-top: calc(var(--spacing) * 2);
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
color: var(--text-soft);
`;

const manageBoardsButton = css`
margin-top: calc(var(--spacing) * 3);
`;

const notificationButton = css`
margin-top: calc(var(--spacing) * 2);
`;

const taskSummary = css`
margin-top: calc(var(--spacing) * 2);
:where(& > :not(:last-child)) {
    --tw-space-y-reverse: 0;
    margin-block-start: calc(calc(var(--spacing) * 1) * var(--tw-space-y-reverse));
    margin-block-end: calc(calc(var(--spacing) * 1) * calc(1 - var(--tw-space-y-reverse)));
  }
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
color: var(--text-soft);
`;

const highDanger = css`
color: var(--palette-hex-ff8c8c-71b27a);
`;

const safeDanger = css`
color: var(--palette-hex-7ddf98-541a53);
`;

const progressionHeader = css`
display: flex;
align-items: center;
justify-content: space-between;
`;

const levelRange = css`
font-size: 11px;
color: var(--text-soft);
`;

const progressionList = css`
margin-top: calc(var(--spacing) * 2);
:where(& > :not(:last-child)) {
    --tw-space-y-reverse: 0;
    margin-block-start: calc(calc(var(--spacing) * 1.5) * var(--tw-space-y-reverse));
    margin-block-end: calc(calc(var(--spacing) * 1.5) * calc(1 - var(--tw-space-y-reverse)));
  }
`;

const progressionItemHeader = css`
display: flex;
align-items: center;
justify-content: space-between;
gap: calc(var(--spacing) * 2);
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
`;

const levelLabel = css`
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
color: var(--text-main);
`;

const xpThreshold = css`
color: var(--text-soft);
`;

const noPerks = css`
margin-top: calc(var(--spacing) * 1);
font-size: 11px;
color: var(--text-soft);
`;

const perkList = css`
margin-top: calc(var(--spacing) * 2);
display: flex;
flex-wrap: wrap;
gap: calc(var(--spacing) * 1.5);
`;

const perkSummaries = css`
margin-top: calc(var(--spacing) * 2);
:where(& > :not(:last-child)) {
    --tw-space-y-reverse: 0;
    margin-block-start: calc(calc(var(--spacing) * 1) * var(--tw-space-y-reverse));
    margin-block-end: calc(calc(var(--spacing) * 1) * calc(1 - var(--tw-space-y-reverse)));
  }
`;

const perkSummary = css`
font-size: 10px;
color: var(--text-soft);
`;

const villagerHeader = css`
display: flex;
align-items: center;
justify-content: space-between;
gap: calc(var(--spacing) * 2);
`;

const villagerName = css`
overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
`;

const exhaustedStamina = css`
color: var(--danger);
`;

const availableStamina = css`
color: var(--warning);
`;

const villagerProgress = css`
margin-top: calc(var(--spacing) * 0.5);
font-size: 11px;
color: var(--text-soft);
`;

const xpRemaining = css`
margin-top: calc(var(--spacing) * 1);
font-size: 10px;
color: var(--text-soft);
`;

const staminaWarning = css`
margin-top: calc(var(--spacing) * 1);
font-size: 10px;
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
--tw-tracking: 0.08em;
  letter-spacing: 0.08em;
color: var(--danger);
text-transform: uppercase;
`;

const activeQuestList = css`
margin-top: calc(var(--spacing) * 2);
:where(& > :not(:last-child)) {
    --tw-space-y-reverse: 0;
    margin-block-start: calc(calc(var(--spacing) * 2) * var(--tw-space-y-reverse));
    margin-block-end: calc(calc(var(--spacing) * 2) * calc(1 - var(--tw-space-y-reverse)));
  }
`;

const questCard = css`
border-radius: var(--radius-xl);
padding-inline: calc(var(--spacing) * 2);
padding-block: calc(var(--spacing) * 2);
background: var(--panel-soft); border: 1px solid var(--border-soft); backdrop-filter: blur(12px);
`;

const questHeader = css`
display: flex;
align-items: flex-start;
justify-content: space-between;
gap: calc(var(--spacing) * 2);
`;

const questTitle = css`
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
color: var(--text-main);
`;

const questTypeBadge = css`
border-radius: 0.25rem;
border-style: var(--tw-border-style);
  border-width: 1px;
padding-inline: calc(var(--spacing) * 1.5);
padding-block: calc(var(--spacing) * 0.5);
font-size: 10px;
--tw-tracking: 0.08em;
  letter-spacing: 0.08em;
text-transform: uppercase;
`;

const questInstructions = css`
margin-top: calc(var(--spacing) * 1);
font-size: 11px;
color: var(--palette-hex-b7c9e8-1b5be8);
`;

const questCompletionCriteria = css`
margin-top: calc(var(--spacing) * 1);
font-size: 11px;
color: var(--palette-hex-9ec4b1-6cbc98);
`;

const objectivesList = css`
margin-top: calc(var(--spacing) * 1);
:where(& > :not(:last-child)) {
    --tw-space-y-reverse: 0;
    margin-block-start: calc(calc(var(--spacing) * 1) * var(--tw-space-y-reverse));
    margin-block-end: calc(calc(var(--spacing) * 1) * calc(1 - var(--tw-space-y-reverse)));
  }
`;

const objectiveRow = css`
display: flex;
align-items: center;
justify-content: space-between;
gap: calc(var(--spacing) * 2);
font-size: 11px;
`;

const completedObjective = css`
color: var(--palette-hex-8be39f-791baf);
`;

const pendingObjective = css`
color: var(--palette-hex-cdd9ef-febb91);
`;

const pendingCount = css`
color: var(--palette-hex-8ca4cf-59fe7d);
`;

const acceptanceList = css`
margin-top: calc(var(--spacing) * 1);
:where(& > :not(:last-child)) {
    --tw-space-y-reverse: 0;
    margin-block-start: calc(calc(var(--spacing) * 0.5) * var(--tw-space-y-reverse));
    margin-block-end: calc(calc(var(--spacing) * 0.5) * calc(1 - var(--tw-space-y-reverse)));
  }
`;

const acceptanceItem = css`
font-size: 10px;
color: var(--palette-hex-88a2c7-042765);
`;

const questReward = css`
margin-top: calc(var(--spacing) * 1);
font-size: 11px;
color: var(--palette-hex-f1d38e-b3d242);
`;

const claimRewardButton = css`
margin-top: calc(var(--spacing) * 2);
border-radius: var(--radius-md);
border-style: var(--tw-border-style);
  border-width: 1px;
border-color: var(--palette-hex-4b6d48-325c97);
background-color: var(--palette-hex-12301f-852285);
padding-inline: calc(var(--spacing) * 2);
padding-block: calc(var(--spacing) * 1);
font-size: 11px;
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
color: var(--palette-hex-bff5cb-7fbc84);
&:disabled {
    opacity: 50%;
  }
`;

const inventorySummary = css`
margin-top: calc(var(--spacing) * 2);
display: grid;
grid-template-columns: repeat(2, minmax(0, 1fr));
gap: calc(var(--spacing) * 1.5);
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
color: var(--text-soft);
`;

const deckRowHint = css`
border-radius: var(--radius-xl);
padding-inline: calc(var(--spacing) * 3);
padding-block: calc(var(--spacing) * 2);
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
color: var(--text-soft);
background: var(--panel-soft); border: 1px solid var(--border-soft); backdrop-filter: blur(12px);
`;
