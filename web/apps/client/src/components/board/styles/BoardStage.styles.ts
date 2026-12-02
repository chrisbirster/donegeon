import { css } from "@linaria/core";

export const boardArtwork = css`
  background:
    linear-gradient(var(--palette-rgba-5-7-15-38-1daf7b), var(--palette-rgba-5-7-15-58-952b0a)),
    url('/images/donegeon-board-city.png') center / cover no-repeat;
  box-shadow: inset 0 0 120px var(--palette-rgba-0-0-0-7-a6668f);
`;

export const boardStage = css`
position: relative;
height: 100%;
min-height: calc(var(--spacing) * 0);
overflow: hidden;
`;

export const mobileMapHub = css`
pointer-events: none;
position: absolute;
top: calc(var(--spacing) * 3);
left: calc(1 / 2 * 100%);
z-index: 40;
width: min(240px, calc(100% - 1.5rem));
--tw-translate-x: calc(calc(1 / 2 * 100%) * -1);
  translate: var(--tw-translate-x) var(--tw-translate-y);
@media (width >= 48rem) {
    display: none;
  }
`;

export const mobileMapHeader = css`
margin-bottom: calc(var(--spacing) * 2);
display: flex;
align-items: center;
justify-content: space-between;
gap: calc(var(--spacing) * 3);
font-size: 10px;
--tw-tracking: 0.1em;
  letter-spacing: 0.1em;
text-transform: uppercase;
`;

export const minimapSurface = css`
margin-inline: auto;
`;

export const minimapDot = css`
position: absolute;
height: 6px;
width: 6px;
transform: translate(-50%, -50%);
border-radius: 999px;
box-shadow: 0 0 0 1px var(--palette-rgba-0-0-0-72-551182), 0 0 7px currentColor;
`;

export const selectedMinimapDot = css`
outline: 2px solid var(--palette-hex-f7f0e7-7eccec);
outline-offset: 1px;
`;

export const desktopMapHub = css`
pointer-events: none;
position: absolute;
top: calc(var(--spacing) * 3);
right: calc(var(--spacing) * 3);
z-index: 40;
display: none;
@media (width >= 48rem) {
    display: block;
  }
`;

export const desktopMapHeader = css`
margin-bottom: calc(var(--spacing) * 2);
display: flex;
align-items: center;
justify-content: space-between;
gap: calc(var(--spacing) * 4);
font-size: 11px;
--tw-tracking: 0.11em;
  letter-spacing: 0.11em;
text-transform: uppercase;
`;

export const deckHubHeader = css`
margin-bottom: calc(var(--spacing) * 3);
display: flex;
align-items: center;
justify-content: space-between;
`;

export const deckHubTitle = css`
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
--tw-tracking: 0.16em;
  letter-spacing: 0.16em;
text-transform: uppercase;
`;

export const deckHubDescription = css`
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
`;

export const deckHubSections = css`
:where(& > :not(:last-child)) {
    --tw-space-y-reverse: 0;
    margin-block-start: calc(calc(var(--spacing) * 3) * var(--tw-space-y-reverse));
    margin-block-end: calc(calc(var(--spacing) * 3) * calc(1 - var(--tw-space-y-reverse)));
  }
`;

export const deckSectionHeader = css`
margin-bottom: calc(var(--spacing) * 1);
display: flex;
align-items: center;
justify-content: space-between;
`;

export const deckSectionTitle = css`
font-size: 11px;
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
--tw-tracking: 0.12em;
  letter-spacing: 0.12em;
text-transform: uppercase;
`;

export const deckSectionMeta = css`
font-size: 11px;
`;

export const deckHubItem = css`
display: flex;
align-items: center;
justify-content: space-between;
border-radius: var(--radius-md);
border-style: var(--tw-border-style);
  border-width: 1px;
padding-inline: calc(var(--spacing) * 2);
padding-block: calc(var(--spacing) * 1.5);
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
`;

export const draggedDeckItem = css`
border-color: var(--palette-hex-8db4ff-7a4a8c);
background-color: var(--palette-hex-243a63-30b2ed);
color: var(--palette-hex-eff5ff-8d11fb);
`;

export const visibleDeckItem = css`
border-color: var(--palette-hex-466288-46d637);
background-color: var(--palette-hex-162946-a24987);
color: var(--palette-hex-d9e7ff-e531e4);
`;

export const deckItemName = css`
overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
padding-right: calc(var(--spacing) * 2);
`;

export const hideDeckButton = css`
border-radius: 0.25rem;
border-style: var(--tw-border-style);
  border-width: 1px;
border-color: var(--palette-hex-55729b-616155);
padding-inline: calc(var(--spacing) * 1.5);
padding-block: calc(var(--spacing) * 0.5);
font-size: 10px;
color: var(--palette-hex-d2e2ff-e519d7);
&:hover {
    @media (hover: hover) {
      border-color: var(--accent);
    }
  }
`;

export const emptyDeckMessage = css`
border-radius: var(--radius-md);
border-style: var(--tw-border-style);
  border-width: 1px;
--tw-border-style: dashed;
  border-style: dashed;
padding-inline: calc(var(--spacing) * 2);
padding-block: calc(var(--spacing) * 2);
font-size: 11px;
`;

export const lightEmptyDeck = css`
border-color: var(--border-strong);
background-color: var(--palette-rgba-255-255-255-0-8-78f233);
color: var(--text-soft);
`;

export const darkEmptyDeck = css`
border-color: var(--palette-hex-42628f-a67299);
background-color: var(--palette-hex-13223a-f17ea7);
color: var(--palette-hex-8ca5cd-76a635);
`;

export const reservedDeckItem = css`
border-color: var(--palette-hex-415a80-55df79);
background-color: var(--palette-hex-141f34-a16c5c);
color: var(--palette-hex-cedcf6-1fe260);
`;

export const showDeckButton = css`
border-radius: 0.25rem;
border-style: var(--tw-border-style);
  border-width: 1px;
border-color: var(--palette-hex-4f6c95-bf19a9);
padding-inline: calc(var(--spacing) * 1.5);
padding-block: calc(var(--spacing) * 0.5);
font-size: 10px;
color: var(--palette-hex-d2e2ff-e519d7);
&:hover {
    @media (hover: hover) {
      border-color: var(--accent);
    }
  }
`;

export const darkEmptyReserve = css`
border-color: var(--palette-hex-375172-61316f);
background-color: var(--palette-hex-121f32-c4209c);
color: var(--palette-hex-8ca5cd-76a635);
`;

export const loadingMessage = css`
padding: calc(var(--spacing) * 4);
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
color: var(--text-soft);
`;

export const boardWorld = css`
position: absolute;
inset: calc(var(--spacing) * 0);
`;

export const boardStack = css`
position: absolute;
-webkit-user-select: none;
  user-select: none;
`;

export const deckStack = css`
cursor: pointer;
`;

export const cardStack = css`
cursor: grab;
&:active {
    cursor: grabbing;
  }
`;

export const mergeTargetStack = css`
--tw-ring-color: var(--palette-hex-efb05f-789320);
--tw-ring-offset-width: 2px;
  --tw-ring-offset-shadow: var(--tw-ring-inset,) 0 0 0 var(--tw-ring-offset-width) var(--tw-ring-offset-color);
--tw-ring-offset-color: var(--bg-base);
`;

export const exhaustedStack = css`
--tw-ring-shadow: var(--tw-ring-inset,) 0 0 0 calc(2px + var(--tw-ring-offset-width)) var(--tw-ring-color, currentcolor);
  box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow);
--tw-ring-color: var(--palette-hex-f87171-7062ff);
--tw-ring-offset-width: 2px;
  --tw-ring-offset-shadow: var(--tw-ring-inset,) 0 0 0 var(--tw-ring-offset-width) var(--tw-ring-offset-color);
--tw-ring-offset-color: var(--bg-base);
`;

export const nextActionStack = css`
--tw-ring-shadow: var(--tw-ring-inset,) 0 0 0 calc(2px + var(--tw-ring-offset-width)) var(--tw-ring-color, currentcolor);
  box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow);
--tw-ring-color: color-mix(in oklab, var(--palette-hex-facc15-fb73b2) 90%, var(--color-transparent));
--tw-ring-offset-width: 2px;
  --tw-ring-offset-shadow: var(--tw-ring-inset,) 0 0 0 var(--tw-ring-offset-width) var(--tw-ring-offset-color);
--tw-ring-offset-color: var(--bg-base);
`;

export const exhaustedIndicator = css`
pointer-events: none;
position: absolute;
top: calc(var(--spacing) * -3);
left: calc(var(--spacing) * 0);
border-radius: var(--radius-md);
border-style: var(--tw-border-style);
  border-width: 1px;
border-color: var(--palette-hex-7d3f3f-d87ad0);
background-color: color-mix(in oklab, var(--palette-hex-311617-073326) 96%, var(--color-transparent));
padding-inline: calc(var(--spacing) * 2);
padding-block: calc(var(--spacing) * 0.5);
font-size: 10px;
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
--tw-tracking: 0.08em;
  letter-spacing: 0.08em;
color: var(--palette-hex-ffb3ad-3cf099);
text-transform: uppercase;
--tw-shadow: 0 10px 20px var(--tw-shadow-color, var(--palette-rgba-0-0-0-0-35-4ac867));
  box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow);
`;

export const miningProgressStyle = css`
pointer-events: none;
position: absolute;
right: calc(var(--spacing) * 0);
bottom: calc(var(--spacing) * -3);
left: calc(var(--spacing) * 0);
border-radius: var(--radius-md);
border-style: var(--tw-border-style);
  border-width: 1px;
border-color: var(--palette-hex-335244-092c1b);
background-color: color-mix(in oklab, var(--palette-hex-0c1b14-ecaad0) 92%, var(--color-transparent));
padding-inline: calc(var(--spacing) * 1);
padding-block: calc(var(--spacing) * 0.5);
`;

export const miningTrack = css`
height: calc(var(--spacing) * 1.5);
width: 100%;
overflow: hidden;
border-radius: calc(infinity * 1px);
border-style: var(--tw-border-style);
  border-width: 1px;
border-color: var(--palette-hex-2f4a3f-887e95);
background-color: var(--palette-hex-13291f-6f5e84);
`;

export const miningFill = css`
height: 100%;
--tw-gradient-position: to right in oklab;
  background-image: linear-gradient(var(--tw-gradient-stops));
--tw-gradient-from: var(--palette-hex-78cc57-0e9ff7);
  --tw-gradient-stops: var(--tw-gradient-via-stops, var(--tw-gradient-position), var(--tw-gradient-from) var(--tw-gradient-from-position), var(--tw-gradient-to) var(--tw-gradient-to-position));
--tw-gradient-to: var(--palette-hex-b8ef90-f28bf7);
  --tw-gradient-stops: var(--tw-gradient-via-stops, var(--tw-gradient-position), var(--tw-gradient-from) var(--tw-gradient-from-position), var(--tw-gradient-to) var(--tw-gradient-to-position));
transition-property: width;
  transition-timing-function: var(--tw-ease, var(--default-transition-timing-function));
  transition-duration: var(--tw-duration, var(--default-transition-duration));
--tw-duration: 100ms;
  transition-duration: 100ms;
`;

export const boardCard = css`
position: absolute;
left: calc(var(--spacing) * 0);
height: 165px;
width: 110px;
overflow: hidden;
border-radius: 10px;
border-style: var(--tw-border-style);
  border-width: 2px;
border-color: color-mix(in srgb, var(--palette-hex-000-598b32) 55%, var(--color-transparent));
  @supports (color: color-mix(in lab, red, red)) {
    border-color: color-mix(in oklab, var(--color-black) 55%, var(--color-transparent));
  }
box-shadow: 0 9px 20px var(--palette-rgba-0-0-0-58-b16608), 0 0 12px var(--palette-rgba-196-69-255-22-7769cd);
`;

export const cardTitle = css`
position: absolute;
inset-inline: calc(var(--spacing) * 0);
top: 6px;
display: flex;
height: 21px;
align-items: center;
justify-content: space-between;
border-bottom-style: var(--tw-border-style);
  border-bottom-width: 2px;
border-color: color-mix(in srgb, var(--palette-hex-000-598b32) 40%, var(--color-transparent));
  @supports (color: color-mix(in lab, red, red)) {
    border-color: color-mix(in oklab, var(--color-black) 40%, var(--color-transparent));
  }
padding-inline: calc(var(--spacing) * 1);
font-size: 10px;
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
--tw-tracking: 0.08em;
  letter-spacing: 0.08em;
text-transform: uppercase;
opacity: 0;
pointer-events: none;
`;

export const titleInput = css`
height: calc(var(--spacing) * 4);
width: 100%;
--tw-border-style: none;
  border-style: none;
background-color: var(--color-transparent);
padding-inline: calc(var(--spacing) * 0);
font-size: 10px;
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
--tw-tracking: 0.08em;
  letter-spacing: 0.08em;
color: var(--palette-hex-1a1f2a-d20148);
text-transform: uppercase;
--tw-outline-style: none;
  outline-style: none;
`;

export const cardTitleText = css`
overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const cardBody = css`
position: absolute;
inset-inline: calc(var(--spacing) * 0);
top: 27px;
bottom: calc(var(--spacing) * 0);
display: flex;
flex-direction: column;
align-items: center;
justify-content: center;
gap: calc(var(--spacing) * 1);
padding-inline: calc(var(--spacing) * 1);
`;

export const cardIconStyle = css`
display: flex;
height: 46px;
width: 46px;
align-items: center;
justify-content: center;
border-radius: 8px;
border-style: var(--tw-border-style);
  border-width: 2px;
border-color: color-mix(in srgb, var(--palette-hex-000-598b32) 30%, var(--color-transparent));
  @supports (color: color-mix(in lab, red, red)) {
    border-color: color-mix(in oklab, var(--color-black) 30%, var(--color-transparent));
  }
background-color: color-mix(in srgb, var(--palette-hex-fff-d14f90) 30%, var(--color-transparent));
  @supports (color: color-mix(in lab, red, red)) {
    background-color: color-mix(in oklab, var(--color-white) 30%, var(--color-transparent));
  }
font-size: 18px;
opacity: 0;
`;

export const cardSubtitle = css`
max-width: 100%;
overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
font-size: 9px;
--tw-tracking: 0.12em;
  letter-spacing: 0.12em;
color: color-mix(in srgb, var(--palette-hex-000-598b32) 75%, var(--color-transparent));
  @supports (color: color-mix(in lab, red, red)) {
    color: color-mix(in oklab, var(--color-black) 75%, var(--color-transparent));
  }
text-transform: uppercase;
opacity: 0;
`;

export const stackCount = css`
position: absolute;
right: calc(var(--spacing) * 1);
bottom: calc(var(--spacing) * 1);
display: flex;
height: calc(var(--spacing) * 4);
min-width: calc(var(--spacing) * 4);
align-items: center;
justify-content: center;
border-radius: calc(infinity * 1px);
border-style: var(--tw-border-style);
  border-width: 1px;
border-color: color-mix(in srgb, var(--palette-hex-000-598b32) 40%, var(--color-transparent));
  @supports (color: color-mix(in lab, red, red)) {
    border-color: color-mix(in oklab, var(--color-black) 40%, var(--color-transparent));
  }
background-color: color-mix(in srgb, var(--palette-hex-fff-d14f90) 80%, var(--color-transparent));
  @supports (color: color-mix(in lab, red, red)) {
    background-color: color-mix(in oklab, var(--color-white) 80%, var(--color-transparent));
  }
padding-inline: calc(var(--spacing) * 1);
font-size: 10px;
--tw-font-weight: var(--font-weight-bold);
  font-weight: var(--font-weight-bold);
color: var(--palette-hex-1a1e28-8e2cc3);
`;

export const deckHubPlaceholder = css`
pointer-events: none;
position: absolute;
-webkit-user-select: none;
  user-select: none;
`;

export const deckHubStack = css`
position: absolute;
height: 124px;
width: 92px;
cursor: pointer;
border-radius: 3px;
border-style: var(--tw-border-style);
  border-width: 2px;
border-color: color-mix(in srgb, var(--palette-hex-000-598b32) 55%, var(--color-transparent));
  @supports (color: color-mix(in lab, red, red)) {
    border-color: color-mix(in oklab, var(--color-black) 55%, var(--color-transparent));
  }
background-color: var(--palette-hex-a9b7cf-0d395f);
color: var(--palette-hex-121722-749dc7);
--tw-shadow: 2px 2px 0 var(--tw-shadow-color, var(--palette-rgba-0-0-0-0-35-4ac867));
  box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow);
-webkit-user-select: none;
  user-select: none;
`;

export const deckHubLabel = css`
position: absolute;
inset-inline: calc(var(--spacing) * 0);
top: calc(var(--spacing) * 0);
display: flex;
height: 18px;
align-items: center;
justify-content: center;
border-bottom-style: var(--tw-border-style);
  border-bottom-width: 2px;
border-color: color-mix(in srgb, var(--palette-hex-000-598b32) 40%, var(--color-transparent));
  @supports (color: color-mix(in lab, red, red)) {
    border-color: color-mix(in oklab, var(--color-black) 40%, var(--color-transparent));
  }
background-color: var(--palette-hex-8494af-c232f3);
padding-inline: calc(var(--spacing) * 1);
font-size: 10px;
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
--tw-tracking: 0.08em;
  letter-spacing: 0.08em;
text-transform: uppercase;
`;

export const deckHubIcon = css`
display: flex;
height: 46px;
width: 46px;
align-items: center;
justify-content: center;
border-radius: 8px;
border-style: var(--tw-border-style);
  border-width: 2px;
border-color: color-mix(in srgb, var(--palette-hex-000-598b32) 30%, var(--color-transparent));
  @supports (color: color-mix(in lab, red, red)) {
    border-color: color-mix(in oklab, var(--color-black) 30%, var(--color-transparent));
  }
background-color: color-mix(in srgb, var(--palette-hex-fff-d14f90) 30%, var(--color-transparent));
  @supports (color: color-mix(in lab, red, red)) {
    background-color: color-mix(in oklab, var(--color-white) 30%, var(--color-transparent));
  }
font-size: 20px;
`;

export const hiddenDeckCount = css`
font-size: 9px;
--tw-tracking: 0.12em;
  letter-spacing: 0.12em;
color: color-mix(in srgb, var(--palette-hex-000-598b32) 75%, var(--color-transparent));
  @supports (color: color-mix(in lab, red, red)) {
    color: color-mix(in oklab, var(--color-black) 75%, var(--color-transparent));
  }
text-transform: uppercase;
`;

export const boardError = css`
position: absolute;
bottom: calc(var(--spacing) * 4);
left: calc(var(--spacing) * 4);
z-index: 40;
max-width: var(--container-md);
border-radius: var(--radius-md);
border-style: var(--tw-border-style);
  border-width: 1px;
border-color: var(--palette-hex-8d3a3a-a9f605);
background-color: var(--palette-hex-321417-34e38c);
padding-inline: calc(var(--spacing) * 3);
padding-block: calc(var(--spacing) * 2);
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
color: var(--palette-hex-ffd2d2-a85ba3);
@media (width >= 48rem) {
    display: none;
  }
`;
