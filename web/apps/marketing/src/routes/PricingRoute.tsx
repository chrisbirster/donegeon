import { css } from "@linaria/core";
import { For } from "solid-js";

import MarketingLayout from "../components/MarketingLayout";
import { usePublicConfig } from "../context/PublicConfigContext";
import { FAQS, PLAN_SUMMARIES, PRICING_MATRIX, planHref, waitlistHref } from "../lib/site";

function PricingContent() {
  const publicConfig = usePublicConfig();

  return (
    <>
      <section class={pricingIntro}>
        <div>
          <p class={eyebrow}>Pricing</p>
          <h1 class={pageTitle}>Pricing that stays simple as your team grows.</h1>
          <p class={pageDescription}>
            Start free for solo use, add collaboration when you need it, and talk to us when rollout needs more support.
          </p>
        </div>

        <aside class={overviewPanel}>
          <p class={eyebrow}>What to expect</p>
          <ul class={overviewList}>
            <li>• A Free path for solo use</li>
            <li>• Team features when collaboration matters</li>
            <li>• Support for larger rollouts and enterprise questions</li>
          </ul>
        </aside>
      </section>

      <section class={planGrid}>
        <For each={PLAN_SUMMARIES}>
          {(plan) => (
            <article
              class={` ${planCard} ${
                plan.featured
                  ? featuredPlan
                  : standardPlan
              }`}
            >
              <p class={planName}>{plan.name}</p>
              <h2 class={planPrice}>{plan.price}</h2>
              <p class={planCadence}>{plan.cadence}</p>
              <p class={planDescription}>{plan.description}</p>
              <ul class={planBenefits}>
                <For each={plan.bullets}>{(bullet) => <li>• {bullet}</li>}</For>
              </ul>
              <a
                href={
                  publicConfig.openBeta || plan.id === "enterprise"
                    ? plan.loginPlan
                      ? planHref(plan.loginPlan)
                      : plan.href
                    : waitlistHref({
                        source: "marketing-pricing",
                        plan: plan.loginPlan,
                      })
                }
                class={` ${planAction} ${
                  plan.featured
                    ? featuredPlanAction
                    : standardPlanAction
                }`}
              >
                {publicConfig.openBeta || plan.id === "enterprise"
                  ? plan.ctaLabel
                  : plan.waitlistLabel}
              </a>
            </article>
          )}
        </For>
      </section>

      <section class={comparisonSection}>
        <div class={comparisonHeader}>
          <div>
            <p class={eyebrow}>Compare plans</p>
            <h2 class={comparisonTitle}>Choose the plan that fits your team.</h2>
          </div>
          <div class={comparisonActions}>
            <a href="/features" class={comparisonLink}>
              Product detail
            </a>
            <a href="/docs" class={comparisonLink}>
              Docs
            </a>
          </div>
        </div>

        <div class={comparisonTableContainer}>
          <table class={comparisonTable}>
            <thead>
              <tr class={comparisonTableHeading}>
                <th class={comparisonColumnHeading}>Capability</th>
                <th class={comparisonColumnHeading}>Free</th>
                <th class={comparisonColumnHeading}>Pro</th>
                <th class={comparisonColumnHeading}>Enterprise</th>
              </tr>
            </thead>
            <tbody>
              <For each={PRICING_MATRIX}>
                {(group) => (
                  <>
                    <tr>
                      <td colspan="4" class={comparisonGroupHeading}>
                        {group.title}
                      </td>
                    </tr>
                    <For each={group.rows}>
                      {(row) => (
                        <tr class={comparisonRow}>
                          <td class={comparisonLabel}>{row.label}</td>
                          <td class={comparisonValue}>{row.free}</td>
                          <td class={comparisonValue}>{row.pro}</td>
                          <td class={comparisonValue}>{row.enterprise}</td>
                        </tr>
                      )}
                    </For>
                  </>
                )}
              </For>
            </tbody>
          </table>
        </div>
      </section>

      <section class={supportSection}>
        <div class={supportPanel}>
          <p class={eyebrow}>Rollout support</p>
          <h2 class={comparisonTitle}>Get more help when your rollout goes beyond self-serve.</h2>
          <p class={supportDescription}>
            Compare plans, learn the product through docs, and reach out when setup, procurement, or migration needs a closer hand.
          </p>
        </div>

        <div class={faqPanel}>
          <p class={eyebrow}>FAQ</p>
          <div class={faqList}>
            <For each={FAQS}>
              {(item) => (
                <div class={faqItem}>
                  <p class={faqQuestion}>{item.question}</p>
                  <p class={faqAnswer}>{item.answer}</p>
                </div>
              )}
            </For>
          </div>
        </div>
      </section>
    </>
  );
}

export default function PricingRoute() {
  return (
    <MarketingLayout>
      <PricingContent />
    </MarketingLayout>
  );
}


const pricingIntro = css`
display: grid;
gap: calc(var(--spacing) * 8);
@media (width >= 64rem) {
    grid-template-columns: minmax(0,1fr) 360px;
  }
@media (width >= 64rem) {
    align-items: flex-start;
  }
`;

const eyebrow = css`
color: #9fe8b4; font-size: .75rem; font-weight: 700; letter-spacing: .18em; margin: 0 0 .6rem; text-transform: uppercase;
`;

const pageTitle = css`
font-size: var(--text-5xl);
  line-height: var(--tw-leading, var(--text-5xl--line-height));
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
color: var(--color-white);
@media (width >= 48rem) {
    font-size: var(--text-6xl);
    line-height: var(--tw-leading, var(--text-6xl--line-height));
  }
font-family: "Space Grotesk", "IBM Plex Sans", sans-serif;
`;

const pageDescription = css`
margin-top: calc(var(--spacing) * 5);
max-width: var(--container-3xl);
font-size: var(--text-lg);
  line-height: var(--tw-leading, var(--text-lg--line-height));
--tw-leading: calc(var(--spacing) * 8);
  line-height: calc(var(--spacing) * 8);
color: var(--text-soft);
`;

const overviewPanel = css`
border-radius: 1.8rem;
border-style: var(--tw-border-style);
  border-width: 1px;
border-color: var(--border-strong);
background-color: rgba(11,20,30,0.84);
padding: calc(var(--spacing) * 6);
--tw-shadow: 0 20px 40px var(--tw-shadow-color, rgba(0,0,0,0.22));
  box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow);
`;

const overviewList = css`
margin-top: calc(var(--spacing) * 4);
:where(& > :not(:last-child)) {
    --tw-space-y-reverse: 0;
    margin-block-start: calc(calc(var(--spacing) * 3) * var(--tw-space-y-reverse));
    margin-block-end: calc(calc(var(--spacing) * 3) * calc(1 - var(--tw-space-y-reverse)));
  }
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
--tw-leading: calc(var(--spacing) * 7);
  line-height: calc(var(--spacing) * 7);
color: var(--text-soft);
`;

const planGrid = css`
margin-top: calc(var(--spacing) * 12);
display: grid;
gap: calc(var(--spacing) * 5);
@media (width >= 64rem) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
`;

const planCard = css`
border-radius: 2rem;
border-style: var(--tw-border-style);
  border-width: 1px;
padding: calc(var(--spacing) * 7);
--tw-shadow: 0 24px 50px var(--tw-shadow-color, rgba(0,0,0,0.24));
  box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow);
`;

const featuredPlan = css`
border-color: #5579a3;
background-image: linear-gradient(180deg,rgba(18,34,51,0.97),rgba(13,23,35,0.94));
`;

const standardPlan = css`
border-color: var(--border-strong);
background-color: rgba(11,20,30,0.84);
`;

const planName = css`
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
--tw-tracking: 0.14em;
  letter-spacing: 0.14em;
color: var(--text-muted);
text-transform: uppercase;
`;

const planPrice = css`
margin-top: calc(var(--spacing) * 4);
font-size: var(--text-4xl);
  line-height: var(--tw-leading, var(--text-4xl--line-height));
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
color: var(--color-white);
font-family: "Space Grotesk", "IBM Plex Sans", sans-serif;
`;

const planCadence = css`
margin-top: calc(var(--spacing) * 1);
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
color: var(--text-muted);
`;

const planDescription = css`
margin-top: calc(var(--spacing) * 4);
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
--tw-leading: calc(var(--spacing) * 7);
  line-height: calc(var(--spacing) * 7);
color: var(--text-soft);
`;

const planBenefits = css`
margin-top: calc(var(--spacing) * 6);
:where(& > :not(:last-child)) {
    --tw-space-y-reverse: 0;
    margin-block-start: calc(calc(var(--spacing) * 3) * var(--tw-space-y-reverse));
    margin-block-end: calc(calc(var(--spacing) * 3) * calc(1 - var(--tw-space-y-reverse)));
  }
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
color: var(--text-main);
`;

const planAction = css`
margin-top: calc(var(--spacing) * 7);
display: inline-flex;
border-radius: calc(infinity * 1px);
padding-inline: calc(var(--spacing) * 5);
padding-block: calc(var(--spacing) * 3);
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --tw-gradient-from, --tw-gradient-via, --tw-gradient-to, opacity, box-shadow, transform, translate, scale, rotate, filter, -webkit-backdrop-filter, backdrop-filter, display, content-visibility, overlay, pointer-events;
  transition-timing-function: var(--tw-ease, var(--default-transition-timing-function));
  transition-duration: var(--tw-duration, var(--default-transition-duration));
`;

const featuredPlanAction = css`
background-color: var(--accent);
color: #1d1108;
&:hover {
    @media (hover: hover) {
      background-color: #ff9f6d;
    }
  }
`;

const standardPlanAction = css`
border-color: var(--border-strong);
background-color: rgba(255,255,255,0.04);
color: var(--text-main);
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

const comparisonSection = css`
margin-top: calc(var(--spacing) * 14);
border-radius: 2rem;
border-style: var(--tw-border-style);
  border-width: 1px;
border-color: var(--border-strong);
background-color: rgba(11,20,30,0.84);
padding: calc(var(--spacing) * 7);
--tw-shadow: 0 24px 50px var(--tw-shadow-color, rgba(0,0,0,0.24));
  box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow);
`;

const comparisonHeader = css`
display: flex;
align-items: flex-end;
justify-content: space-between;
gap: calc(var(--spacing) * 4);
`;

const comparisonTitle = css`
font-size: var(--text-3xl);
  line-height: var(--tw-leading, var(--text-3xl--line-height));
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
color: var(--color-white);
font-family: "Space Grotesk", "IBM Plex Sans", sans-serif;
`;

const comparisonActions = css`
display: flex;
gap: calc(var(--spacing) * 3);
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
color: var(--text-muted);
`;

const comparisonLink = css`
transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --tw-gradient-from, --tw-gradient-via, --tw-gradient-to, opacity, box-shadow, transform, translate, scale, rotate, filter, -webkit-backdrop-filter, backdrop-filter, display, content-visibility, overlay, pointer-events;
  transition-timing-function: var(--tw-ease, var(--default-transition-timing-function));
  transition-duration: var(--tw-duration, var(--default-transition-duration));
&:hover {
    @media (hover: hover) {
      color: var(--color-white);
    }
  }
`;

const comparisonTableContainer = css`
margin-top: calc(var(--spacing) * 6);
overflow-x: auto;
scrollbar-color: rgba(137,160,182,.5) transparent;
`;

const comparisonTable = css`
min-width: 100%;
border-collapse: separate;
--tw-border-spacing-x: calc(var(--spacing) * 0);
  --tw-border-spacing-y: calc(var(--spacing) * 0);
  border-spacing: var(--tw-border-spacing-x) var(--tw-border-spacing-y);
overflow: hidden;
border-radius: 1.5rem;
border-style: var(--tw-border-style);
  border-width: 1px;
border-color: rgba(255,255,255,0.08);
`;

const comparisonTableHeading = css`
background-color: rgba(255,255,255,0.04);
`;

const comparisonColumnHeading = css`
padding-inline: calc(var(--spacing) * 4);
padding-block: calc(var(--spacing) * 4);
text-align: left;
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
--tw-tracking: 0.14em;
  letter-spacing: 0.14em;
color: var(--text-muted);
text-transform: uppercase;
`;

const comparisonGroupHeading = css`
border-top-style: var(--tw-border-style);
  border-top-width: 1px;
border-color: rgba(255,255,255,0.08);
background-color: rgba(255,255,255,0.03);
padding-inline: calc(var(--spacing) * 4);
padding-block: calc(var(--spacing) * 3);
font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
--tw-tracking: 0.14em;
  letter-spacing: 0.14em;
color: #9fe8b4;
text-transform: uppercase;
`;

const comparisonRow = css`
border-color: rgba(255,255,255,0.08);
`;

const comparisonLabel = css`
padding-inline: calc(var(--spacing) * 4);
padding-block: calc(var(--spacing) * 4);
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
color: var(--color-white);
`;

const comparisonValue = css`
padding-inline: calc(var(--spacing) * 4);
padding-block: calc(var(--spacing) * 4);
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
color: var(--text-soft);
`;

const supportSection = css`
margin-top: calc(var(--spacing) * 14);
display: grid;
gap: calc(var(--spacing) * 6);
@media (width >= 64rem) {
    grid-template-columns: minmax(0,1fr) 340px;
  }
`;

const supportPanel = css`
border-radius: 2rem;
border-style: var(--tw-border-style);
  border-width: 1px;
border-color: var(--border-strong);
background-image: linear-gradient(135deg,rgba(255,139,80,0.1),rgba(82,142,196,0.08) 58%,rgba(138,228,163,0.08));
padding: calc(var(--spacing) * 7);
--tw-shadow: 0 24px 50px var(--tw-shadow-color, rgba(0,0,0,0.24));
  box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow);
`;

const supportDescription = css`
margin-top: calc(var(--spacing) * 4);
max-width: var(--container-2xl);
font-size: var(--text-base);
  line-height: var(--tw-leading, var(--text-base--line-height));
--tw-leading: calc(var(--spacing) * 7);
  line-height: calc(var(--spacing) * 7);
color: var(--text-soft);
`;

const faqPanel = css`
border-radius: 2rem;
border-style: var(--tw-border-style);
  border-width: 1px;
border-color: var(--border-strong);
background-color: rgba(11,20,30,0.84);
padding: calc(var(--spacing) * 7);
--tw-shadow: 0 24px 50px var(--tw-shadow-color, rgba(0,0,0,0.24));
  box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow);
`;

const faqList = css`
margin-top: calc(var(--spacing) * 4);
:where(& > :not(:last-child)) {
    --tw-space-y-reverse: 0;
    margin-block-start: calc(calc(var(--spacing) * 4) * var(--tw-space-y-reverse));
    margin-block-end: calc(calc(var(--spacing) * 4) * calc(1 - var(--tw-space-y-reverse)));
  }
`;

const faqItem = css`
border-radius: 1.2rem;
border-style: var(--tw-border-style);
  border-width: 1px;
border-color: rgba(255,255,255,0.08);
background-color: rgba(255,255,255,0.03);
padding: calc(var(--spacing) * 4);
`;

const faqQuestion = css`
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
color: var(--color-white);
`;

const faqAnswer = css`
margin-top: calc(var(--spacing) * 2);
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
--tw-leading: calc(var(--spacing) * 7);
  line-height: calc(var(--spacing) * 7);
color: var(--text-soft);
`;
