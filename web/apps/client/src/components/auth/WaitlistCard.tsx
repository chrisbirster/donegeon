import Button from "../Button";
import { css } from "@linaria/core";
import { createSignal } from "solid-js";

import { workspacePlanLabel } from "../../../../../shared/pricing/catalog";
import { useApi } from "../../context/ApiContext";

type WaitlistCardProps = {
  openBetaStartsLabel: string;
  requestedPlan?: string;
  source?: string;
  title?: string;
  description?: string;
};

export default function WaitlistCard(props: WaitlistCardProps) {
  const api = useApi();
  const [name, setName] = createSignal("");
  const [email, setEmail] = createSignal("");
  const [saving, setSaving] = createSignal(false);
  const [error, setError] = createSignal("");
  const [success, setSuccess] = createSignal("");
  const [deliveryWarning, setDeliveryWarning] = createSignal("");

  const requestedPlan = props.requestedPlan?.trim() ? workspacePlanLabel(props.requestedPlan) : "";

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setDeliveryWarning("");
    setSaving(true);

    try {
      const response = await api.public.joinWaitlist({
        name: name().trim(),
        email: email().trim(),
        source: (props.source || "app-waitlist").trim(),
        requestedPlan: props.requestedPlan?.trim() || undefined,
      });

      setSuccess(
        response.alreadyJoined
          ? `You're already on the Donegeon waitlist. We'll email you when beta opens on ${response.openBetaStartsLabel}.`
          : `You're on the Donegeon waitlist. We'll email you when beta opens on ${response.openBetaStartsLabel}.`,
      );
      setDeliveryWarning((response.deliveryWarning || "").trim());
      if (!response.alreadyJoined) {
        setName("");
        setEmail("");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to join the waitlist");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main class={waitlistPage}>
      <div class={waitlistPanel}>
        <p class={waitlistBrand}>Donegeon</p>
        <p class={betaStartLabel}>
          Open beta starts {props.openBetaStartsLabel}
        </p>

        <h1 class={waitlistTitle}>
          {props.title || "Join the waitlist"}
        </h1>
        <p class={waitlistDescription}>
          {props.description ||
            "Donegeon is currently in closed beta. Leave your name and email and we'll notify you as soon as access opens."}
        </p>
        {requestedPlan ? (
          <p class={requestedPlanLabel}>Requested plan: {requestedPlan}</p>
        ) : null}

        <form class={waitlistForm} onSubmit={(event) => void submit(event)}>
          <label class={nameLabel}>Name</label>
          <input
            type="text"
            required
            value={name()}
            onInput={(event) => setName(event.currentTarget.value)}
            class={waitlistInput}
            placeholder="Your name"
          />

          <label class={emailLabel}>Email</label>
          <input
            type="email"
            required
            value={email()}
            onInput={(event) => setEmail(event.currentTarget.value)}
            class={waitlistInput}
            placeholder="you@company.com"
          />
          <p class={confirmationNotice}>Confirmation emails are sent from no-reply@donegeon.com.</p>

          <Button
            type="submit"
            disabled={saving() || !name().trim() || !email().trim()}
            class={waitlistSubmit}
          >
            {saving() ? "Joining..." : "Join the waitlist"}
          </Button>
        </form>

        {success() ? <p class={successMessage}>{success()}</p> : null}
        {deliveryWarning() ? <p class={deliveryWarningMessage}>{deliveryWarning()}</p> : null}
        {error() ? <p class={errorMessage}>{error()}</p> : null}
      </div>
    </main>
  );
}


const waitlistPage = css`
display: flex;
height: 100vh;
align-items: center;
justify-content: center;
padding-inline: calc(var(--spacing) * 4);
color: var(--text-main);
`;

const waitlistPanel = css`
width: 100%;
max-width: var(--container-md);
border-radius: var(--radius-2xl);
padding: calc(var(--spacing) * 6);
background: var(--panel); border: 1px solid var(--border-strong); box-shadow: var(--shadow-elevated); backdrop-filter: blur(18px);
`;

const waitlistBrand = css`
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
--tw-tracking: 0.12em;
  letter-spacing: 0.12em;
color: var(--text-muted);
text-transform: uppercase;
`;

const betaStartLabel = css`
margin-top: calc(var(--spacing) * 3);
display: inline-flex;
border-radius: calc(infinity * 1px);
border-style: var(--tw-border-style);
  border-width: 1px;
border-color: var(--palette-rgba-255-139-80-0-24-f2fd9a);
background-color: var(--accent-wash);
padding-inline: calc(var(--spacing) * 3);
padding-block: calc(var(--spacing) * 1);
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
--tw-tracking: 0.12em;
  letter-spacing: 0.12em;
color: var(--accent-text);
text-transform: uppercase;
`;

const waitlistTitle = css`
margin-top: calc(var(--spacing) * 4);
font-size: var(--text-2xl);
  line-height: var(--tw-leading, var(--text-2xl--line-height));
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
--tw-tracking: -0.03em;
  letter-spacing: -0.03em;
color: var(--text-main);
font-family: "Space Grotesk", "IBM Plex Sans", sans-serif;
`;

const waitlistDescription = css`
margin-top: calc(var(--spacing) * 2);
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
--tw-leading: calc(var(--spacing) * 7);
  line-height: calc(var(--spacing) * 7);
color: var(--text-soft);
`;

const requestedPlanLabel = css`
margin-top: calc(var(--spacing) * 2);
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
--tw-tracking: 0.12em;
  letter-spacing: 0.12em;
color: var(--text-muted);
text-transform: uppercase;
`;

const waitlistForm = css`
margin-top: calc(var(--spacing) * 6);
`;

const nameLabel = css`
display: block;
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
--tw-tracking: 0.12em;
  letter-spacing: 0.12em;
color: var(--text-muted);
text-transform: uppercase;
`;

const waitlistInput = css`
margin-top: calc(var(--spacing) * 2);
width: 100%;
border-radius: var(--radius-lg);
padding-inline: calc(var(--spacing) * 3);
padding-block: calc(var(--spacing) * 2);
background: var(--panel-soft); border: 1px solid var(--border-strong); color: var(--text-main); &:focus { border-color: var(--accent); outline: none; }
`;

const emailLabel = css`
margin-top: calc(var(--spacing) * 5);
display: block;
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
--tw-tracking: 0.12em;
  letter-spacing: 0.12em;
color: var(--text-muted);
text-transform: uppercase;
`;

const confirmationNotice = css`
margin-top: calc(var(--spacing) * 2);
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
color: var(--text-muted);
`;

const waitlistSubmit = css`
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

const successMessage = css`
margin-top: calc(var(--spacing) * 4);
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
color: var(--success);
`;

const deliveryWarningMessage = css`
margin-top: calc(var(--spacing) * 2);
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
color: var(--warning);
`;

const errorMessage = css`
margin-top: calc(var(--spacing) * 3);
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
color: var(--danger);
`;
