import Button from "../Button";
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
import {
  settingsBackdrop,
  settingsHeader,
  settingsEyebrow,
  settingsDescription,
  settingsBody,
  settingsColumns,
  settingsSection,
  sectionTitle,
  createBoardForm,
  fieldLabel,
  boardNameInput,
  slugHint,
  slugToken,
  createBoardButton,
  boardListHeader,
  boardCount,
  boardList,
  boardChoice,
  selectedBoardChoice,
  unselectedBoardChoice,
  boardChoiceContent,
  boardChoiceName,
  boardChoiceDescription,
  boardChoiceBadges,
  emptySelection,
  boardDetailsHeader,
  boardDetailsName,
  boardDetailsActions,
  renameBoardForm,
  renameFieldLabel,
  defaultBoardNote,
  memberNotice,
  membersList,
  memberRow,
  memberCheckbox,
  memberIdentity,
  memberEmail,
  inviteSection,
  inviteHint,
  inviteWarning,
  inviteButton,
} from "./styles/BoardSettingsModal.styles";

export default function BoardSettingsModal() {
  const {
    newBoardName,
    setNewBoardName,
    createBoardModalOpen,
    boardCrudBusy,
    managedBoardID,
    managedBoardName,
    setManagedBoardName,
    teamSettings,
    boardMembers,
    boardMembersBusy,
    boardInviteEmail,
    setBoardInviteEmail,
    setCreateBoardInputRef,
    activeBoardID,
    boardChoices,
    managedBoardChoice,
    createBoardSlugHint,
    canManageBoardMembers,
    canManageBoardInvites,
    boardMemberManagementNotice,
    currentUserID,
    boardMemberIDs,
    setManagedBoard,
    switchBoard,
    deleteBoard,
    closeCreateBoardModal,
    submitCreateBoardFromModal,
    renameManagedBoard,
    inviteBoardMembersByEmail,
    toggleManagedBoardMember,
    boardChipClass,
    boardHeaderButtonClass,
    boardDangerButtonClass,
    boardModalPanelClass,
    boardModalBackdropClass,
  } = useBoard();
  return (
      <Show when={createBoardModalOpen()}>
        <div
          class={` ${settingsBackdrop} ${boardModalBackdropClass()}`}
          onClick={closeCreateBoardModal}
        >
          <div
            class={boardModalPanelClass}
            onClick={(event) => event.stopPropagation()}
            data-testid="board-create-modal"
          >
            <div class={settingsHeader}>
              <div>
                <p class={settingsEyebrow}>Board Settings</p>
                <p class={settingsDescription}>
                  Create boards, rename them, remove them, and manage which teammates can access each board.
                </p>
              </div>
              <Button
                type="button"
                class={boardHeaderButtonClass}
                onClick={closeCreateBoardModal}
                disabled={boardCrudBusy()}
              >
                Close
              </Button>
            </div>

            <div class={settingsBody}>
              <div class={settingsColumns}>
                <section class={settingsSection}>
                  <p class={sectionTitle}>Create board</p>
                  <form
                    class={createBoardForm}
                    onSubmit={(event) => {
                      event.preventDefault();
                      void submitCreateBoardFromModal();
                    }}
                  >
                    <label class={fieldLabel}>
                      Board name
                      <input
                        ref={setCreateBoardInputRef}
                        value={newBoardName()}
                        onInput={(event) => setNewBoardName(event.currentTarget.value)}
                        placeholder="Sprint Board"
                        class={boardNameInput}
                        data-testid="board-create-name-input"
                      />
                    </label>
                    <Show when={createBoardSlugHint()}>
                      {(slug) => (
                        <p class={slugHint}>
                          Quick add token: <span class={slugToken}>#{slug()}</span>
                        </p>
                      )}
                    </Show>
                    <Button
                      type="submit"
                      class={createBoardButton}
                      disabled={boardCrudBusy() || !newBoardName().trim()}
                      data-testid="board-create-submit"
                    >
                      {boardCrudBusy() ? "Creating..." : "Create board"}
                    </Button>
                  </form>
                </section>

                <section class={settingsSection}>
                  <div class={boardListHeader}>
                    <p class={sectionTitle}>Boards</p>
                    <span class={boardCount}>{boardChoices().length}</span>
                  </div>
                  <div class={boardList}>
                    <For each={boardChoices()}>
                      {(choice) => {
                        const selected = () => managedBoardID() === choice.boardID;
                        const isActive = () => activeBoardID() === choice.boardID;
                        return (
                          <Button
                            type="button"
                            class={` ${boardChoice} ${
                              selected()
                                ? selectedBoardChoice
                                : unselectedBoardChoice
                            }`}
                            onClick={() => setManagedBoard(choice.boardID)}
                          >
                            <div class={settingsHeader}>
                              <div class={boardChoiceContent}>
                                <p class={boardChoiceName}>{choice.name}</p>
                                <p class={boardChoiceDescription}>
                                  {choice.isTeamBoard ? "Shared team board" : "Personal board"}
                                </p>
                              </div>
                              <div class={boardChoiceBadges}>
                                <Show when={choice.isTeamBoard}>
                                  <span class={boardChipClass}>Team</span>
                                </Show>
                                <Show when={isActive()}>
                                  <span class={boardChipClass}>Open</span>
                                </Show>
                              </div>
                            </div>
                          </Button>
                        );
                      }}
                    </For>
                  </div>
                </section>
              </div>

              <Show
                when={managedBoardChoice()}
                fallback={
                  <section class={settingsSection}>
                    <p class={emptySelection}>Select a board to manage.</p>
                  </section>
                }
              >
                {(choice) => (
                  <div class={settingsColumns}>
                    <section class={settingsSection}>
                      <div class={boardDetailsHeader}>
                        <div>
                          <p class={sectionTitle}>Board details</p>
                          <p class={boardDetailsName}>{choice().name}</p>
                          <p class={settingsDescription}>
                            {choice().isTeamBoard ? "This board belongs to your team workspace." : "This board belongs to your personal workspace."}
                          </p>
                        </div>
                        <div class={boardDetailsActions}>
                          <Show when={managedBoardID() !== activeBoardID()}>
                            <Button
                              type="button"
                              class={boardHeaderButtonClass}
                              onClick={() => switchBoard(managedBoardID())}
                            >
                              Open board
                            </Button>
                          </Show>
                          <Button
                            type="button"
                            class={boardDangerButtonClass}
                            disabled={boardCrudBusy() || managedBoardID() === DEFAULT_BOARD}
                            onClick={() => void deleteBoard(managedBoardID())}
                          >
                            Delete board
                          </Button>
                        </div>
                      </div>

                      <form
                        class={renameBoardForm}
                        onSubmit={(event) => {
                          event.preventDefault();
                          void renameManagedBoard();
                        }}
                      >
                        <label class={renameFieldLabel}>
                          Board name
                          <input
                            value={managedBoardName()}
                            onInput={(event) => setManagedBoardName(event.currentTarget.value)}
                            class={boardNameInput}
                          />
                        </label>
                        <Button
                          type="submit"
                          class={boardHeaderButtonClass}
                          disabled={boardCrudBusy() || !managedBoardName().trim()}
                        >
                          {boardCrudBusy() ? "Saving..." : "Save name"}
                        </Button>
                      </form>
                      <Show when={managedBoardID() === DEFAULT_BOARD}>
                        <p class={defaultBoardNote}>
                          The default board can be renamed, but it cannot be deleted.
                        </p>
                      </Show>
                    </section>

                    <section class={settingsSection}>
                      <div class={boardListHeader}>
                        <div>
                          <p class={sectionTitle}>Board access</p>
                          <p class={settingsDescription}>
                            Select or deselect teammates to control access for <span class={slugToken}>{choice().name}</span>.
                          </p>
                        </div>
                        <span class={boardChipClass}>{boardMembers().length} member(s)</span>
                      </div>

                      <Show
                        when={canManageBoardMembers()}
                        fallback={
                          <p class={memberNotice}>
                            {boardMemberManagementNotice()}
                          </p>
                        }
                      >
                        <>
                          <Show
                            when={teamSettings()?.members && teamSettings()!.members.length > 0}
                            fallback={
                              <p class={memberNotice}>
                                No team members are available yet.
                              </p>
                            }
                          >
                            <div class={membersList}>
                              <For each={teamSettings()?.members ?? []}>
                                {(member) => {
                                  const checked = () => boardMemberIDs().has(member.userId);
                                  const disabled = () => boardMembersBusy() || (member.userId === currentUserID() && checked());
                                  return (
                                    <label class={memberRow}>
                                      <input
                                        type="checkbox"
                                        class={memberCheckbox}
                                        checked={checked()}
                                        disabled={disabled()}
                                        onChange={(event) => void toggleManagedBoardMember(member, event.currentTarget.checked)}
                                      />
                                      <div class={memberIdentity}>
                                        <p class={boardChoiceName}>{member.name || member.email}</p>
                                        <p class={memberEmail}>{member.email}</p>
                                      </div>
                                      <span class={boardChipClass}>{member.role}</span>
                                    </label>
                                  );
                                }}
                              </For>
                            </div>
                          </Show>

                          <div class={inviteSection}>
                            <label class={fieldLabel}>
                              Add by email
                              <textarea
                                rows={3}
                                value={boardInviteEmail()}
                                onInput={(event) => setBoardInviteEmail(event.currentTarget.value)}
                                class={boardNameInput}
                                placeholder="teammate@company.com"
                                disabled={boardMembersBusy()}
                              />
                            </label>
                            <p class={inviteHint}>
                              Existing team members are added immediately. Unknown emails receive a team invite first, then they can be added to the board after accepting.
                            </p>
                            <Show when={!canManageBoardInvites()}>
                              <p class={inviteWarning}>
                                Invite-by-email requires team invite access on this workspace.
                              </p>
                            </Show>
                            <Button
                              type="button"
                              class={` ${inviteButton} ${boardHeaderButtonClass}`}
                              onClick={() => void inviteBoardMembersByEmail()}
                              disabled={boardMembersBusy() || !boardInviteEmail().trim()}
                            >
                              {boardMembersBusy() ? "Working..." : "Add or invite"}
                            </Button>
                          </div>
                        </>
                      </Show>
                    </section>
                  </div>
                )}
              </Show>
            </div>
          </div>
        </div>
      </Show>
  );
}
