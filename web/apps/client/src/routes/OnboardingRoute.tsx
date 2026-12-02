import Button from "../components/Button";
import { css } from "@linaria/core";
import { useLocation, useNavigate } from "@solidjs/router";
import { createSignal, onSettled } from "solid-js";

import { pricingCatalog } from "../../../../shared/pricing/catalog";
import { useApi } from "../context/ApiContext";

function parseInviteEmails(raw: string): string[] {
  return raw
    .split(/[\n,;]+/g)
    .map((value) => value.trim())
    .filter((value) => value.length > 0);
}

function normalizePlan(raw: string): "personal" | "pro_trial" | "enterprise" {
  const value = raw.trim().toLowerCase();
  if (value === "pro_trial" || value === "pro") return "pro_trial";
  if (value === "enterprise") return "enterprise";
  return "personal";
}

function normalizeBoardNameInput(raw: string): string {
  return raw
    .trim()
    .replace(/[^A-Za-z0-9\s-]+/g, "")
    .replace(/[\s-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function hasBoardNameSpacingHint(raw: string): boolean {
  return /\s/.test(raw);
}

export default function OnboardingRoute() {
  const api = useApi();
  const location = useLocation();
  const navigate = useNavigate();
  const [name, setName] = createSignal("");
  const [personalBoardName, setPersonalBoardName] = createSignal("");
  const [teamBoardName, setTeamBoardName] = createSignal("");
  const [plan, setPlan] = createSignal<"personal" | "pro_trial" | "enterprise">("personal");
  const [inviteInput, setInviteInput] = createSignal("");
  const [saving, setSaving] = createSignal(false);
  const [error, setError] = createSignal("");
  const [personalBoardSpacingHint, setPersonalBoardSpacingHint] = createSignal(false);
  const [teamBoardSpacingHint, setTeamBoardSpacingHint] = createSignal(false);

  onSettled(() => void (async () => {
    const params = new URLSearchParams(location.search);
    setPlan(normalizePlan(params.get("plan") || "personal"));
    try {
      const { session } = await api.auth.me();
      if (!session.user.showOnboarding) {
        navigate("/task/inbox", { replace: true });
        return;
      }
      setName(session.user.name || "");
    } catch {
      navigate("/login", { replace: true });
    }
  })());

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      await api.auth.completeOnboarding({
        personalBoardName: personalBoardName().trim(),
        teamBoardName: plan() === "personal" ? undefined : teamBoardName().trim(),
        name: name().trim(),
        emails: plan() === "personal" ? [] : parseInviteEmails(inviteInput()),
        plan: plan(),
      });
      navigate("/task/inbox", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Onboarding failed");
    } finally {
      setSaving(false);
    }
  }

  function handlePersonalBoardNameInput(raw: string) {
    const normalized = normalizeBoardNameInput(raw);
    setPersonalBoardSpacingHint(hasBoardNameSpacingHint(raw));
    setPersonalBoardName(normalized);
  }

  function handleTeamBoardNameInput(raw: string) {
    const normalized = normalizeBoardNameInput(raw);
    setTeamBoardSpacingHint(hasBoardNameSpacingHint(raw));
    setTeamBoardName(normalized);
  }

  const freePlan = pricingCatalog.planFamilies.free;
  const proPlan = pricingCatalog.planFamilies.pro;
  const enterprisePlan = pricingCatalog.planFamilies.enterprise;

  return (
    <main class={onboardingPage}>
      <form
        class={onboardingForm}
        onSubmit={(event) => void submit(event)}
      >
        <p class={onboardingEyebrow}>Onboarding</p>
        <h1 class={onboardingTitle}>Set up your workspace</h1>
        <p class={onboardingDescription}>
          Choose your board names now. Free creates a private board. Pro adds a shared team board.
        </p>

        <label class={nameLabel}>Your name (optional)</label>
        <input
          value={name()}
          onInput={(event) => setName(event.currentTarget.value)}
          class={onboardingInput}
          placeholder="Your name"
        />

        <label class={nameLabel}>Personal board name (optional)</label>
        <input
          value={personalBoardName()}
          onInput={(event) => handlePersonalBoardNameInput(event.currentTarget.value)}
          class={onboardingInput}
          placeholder="super-cool"
        />
        {personalBoardSpacingHint() ? (
          <p class={spacingHint}>Spaces turn into hyphens. Example: super cool -&gt; super-cool.</p>
        ) : null}
        <p class={defaultBoardHint}>
          Leave blank to default to a quick-add-friendly version of your name (or email prefix) + &quot;board&quot;.
        </p>

        {plan() !== "personal" ? (
          <>
            <label class={teamBoardLabel}>Team board name (optional)</label>
            <input
              value={teamBoardName()}
              onInput={(event) => handleTeamBoardNameInput(event.currentTarget.value)}
              class={onboardingInput}
              placeholder="team-maze"
            />
            {teamBoardSpacingHint() ? (
              <p class={spacingHint}>Spaces turn into hyphens. Example: super cool -&gt; super-cool.</p>
            ) : null}
            <p class={defaultBoardHint}>
              Leave blank to default to a quick-add-friendly version of your name + &quot;team board&quot;.
            </p>
          </>
        ) : null}

        <fieldset class={planFieldset}>
          <legend class={planLegend}>Plan</legend>
          <div class={planOptions}>
            <label class={planOption}>
              <input
                type="radio"
                name="plan"
                value="personal"
                checked={plan() === "personal"}
                onChange={() => setPlan("personal")}
              />
              <span>
                <span class={planName}>{freePlan.label}</span>
                <span class={planDescription}>{freePlan.description}</span>
              </span>
            </label>
            <label class={planOption}>
              <input
                type="radio"
                name="plan"
                value="pro_trial"
                checked={plan() === "pro_trial"}
                onChange={() => setPlan("pro_trial")}
              />
              <span>
                <span class={planName}>{proPlan.label} (14-day trial)</span>
                <span class={planDescription}>{proPlan.description}</span>
              </span>
            </label>
            <label class={planOption}>
              <input
                type="radio"
                name="plan"
                value="enterprise"
                checked={plan() === "enterprise"}
                onChange={() => setPlan("enterprise")}
              />
              <span>
                <span class={planName}>{enterprisePlan.label}</span>
                <span class={planDescription}>{enterprisePlan.description}</span>
              </span>
            </label>
          </div>
        </fieldset>

        {plan() !== "personal" ? (
          <>
            <label class={teamBoardLabel}>Invite emails (optional)</label>
            <textarea
              rows={4}
              value={inviteInput()}
              onInput={(event) => setInviteInput(event.currentTarget.value)}
              class={onboardingInput}
              placeholder="teammate1@company.com, teammate2@company.com"
            />
            <p class={defaultBoardHint}>Use commas or new lines between emails.</p>
          </>
        ) : null}

        <Button
          type="submit"
          disabled={saving()}
          class={submitButton}
        >
          {saving() ? "Finishing..." : "Finish onboarding"}
        </Button>

        {error() ? <p class={onboardingError}>{error()}</p> : null}
      </form>
    </main>
  );
}


const onboardingPage = css`
display: flex;
min-height: 100vh;
align-items: flex-start;
justify-content: center;
overflow-y: auto;
padding-inline: calc(var(--spacing) * 4);
padding-block: calc(var(--spacing) * 6);
color: var(--text-main);
@media (width >= 40rem) {
    padding-block: calc(var(--spacing) * 10);
  }
`;

const onboardingForm = css`
width: 100%;
max-width: var(--container-xl);
border-radius: var(--radius-2xl);
padding: calc(var(--spacing) * 6);
background: var(--panel); border: 1px solid var(--border-strong); box-shadow: var(--shadow-elevated); backdrop-filter: blur(18px);
`;

const onboardingEyebrow = css`
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
--tw-tracking: 0.12em;
  letter-spacing: 0.12em;
color: var(--text-muted);
text-transform: uppercase;
`;

const onboardingTitle = css`
margin-top: calc(var(--spacing) * 2);
font-size: var(--text-2xl);
  line-height: var(--tw-leading, var(--text-2xl--line-height));
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
--tw-tracking: -0.03em;
  letter-spacing: -0.03em;
color: var(--text-main);
font-family: "Space Grotesk", "IBM Plex Sans", sans-serif;
`;

const onboardingDescription = css`
margin-top: calc(var(--spacing) * 1);
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
color: var(--text-soft);
`;

const nameLabel = css`
margin-top: calc(var(--spacing) * 5);
display: block;
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
--tw-tracking: 0.12em;
  letter-spacing: 0.12em;
color: var(--text-muted);
text-transform: uppercase;
`;

const onboardingInput = css`
margin-top: calc(var(--spacing) * 2);
width: 100%;
border-radius: var(--radius-lg);
padding-inline: calc(var(--spacing) * 3);
padding-block: calc(var(--spacing) * 2);
background: var(--panel-soft); border: 1px solid var(--border-strong); color: var(--text-main); &:focus { border-color: var(--accent); outline: none; }
`;

const spacingHint = css`
margin-top: calc(var(--spacing) * 1);
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
color: var(--warning);
`;

const defaultBoardHint = css`
margin-top: calc(var(--spacing) * 1);
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
color: var(--text-muted);
`;

const teamBoardLabel = css`
margin-top: calc(var(--spacing) * 4);
display: block;
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
--tw-tracking: 0.12em;
  letter-spacing: 0.12em;
color: var(--text-muted);
text-transform: uppercase;
`;

const planFieldset = css`
margin-top: calc(var(--spacing) * 5);
`;

const planLegend = css`
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
--tw-tracking: 0.12em;
  letter-spacing: 0.12em;
color: var(--text-muted);
text-transform: uppercase;
`;

const planOptions = css`
margin-top: calc(var(--spacing) * 2);
:where(& > :not(:last-child)) {
    --tw-space-y-reverse: 0;
    margin-block-start: calc(calc(var(--spacing) * 2) * var(--tw-space-y-reverse));
    margin-block-end: calc(calc(var(--spacing) * 2) * calc(1 - var(--tw-space-y-reverse)));
  }
`;

const planOption = css`
display: flex;
cursor: pointer;
align-items: flex-start;
gap: calc(var(--spacing) * 2);
border-radius: var(--radius-lg);
padding-inline: calc(var(--spacing) * 3);
padding-block: calc(var(--spacing) * 2);
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
color: var(--text-main);
background: var(--panel-soft); border: 1px solid var(--border-soft); backdrop-filter: blur(12px);
`;

const planName = css`
display: block;
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
`;

const planDescription = css`
display: block;
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
color: var(--text-muted);
`;

const submitButton = css`
margin-top: calc(var(--spacing) * 5);
width: 100%;
border-radius: var(--radius-lg);
padding-inline: calc(var(--spacing) * 4);
padding-block: calc(var(--spacing) * 2);
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
&:disabled {
    opacity: 60%;
  }
background: var(--accent); color: var(--accent-contrast); transition: background-color 160ms ease; &:hover { background: var(--accent-soft); }
`;

const onboardingError = css`
margin-top: calc(var(--spacing) * 3);
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
color: var(--danger);
`;
