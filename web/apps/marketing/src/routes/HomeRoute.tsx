import { For } from "solid-js";

import MarketingLayout from "../components/MarketingLayout";
import { usePublicConfig } from "../context/PublicConfigContext";
import { docs, formatPublishDate, posts } from "../lib/content";
import { FEATURES, PLAN_SUMMARIES, TRUST_POINTS, planHref, waitlistHref } from "../lib/site";
import {
  completeStamp,
  heroArtwork,
  missionBoard,
  missionColumns,
  missionTitle,
  heroLayout,
  eyebrow,
  heroTitle,
  heroDescription,
  heroActions,
  primaryAction,
  secondaryAction,
  heroStats,
  heroStat,
  heroStatLabel,
  heroStatValue,
  heroStatDescription,
  missionBoardPanel,
  resourceExcerpt,
  featureSection,
  sectionHeader,
  featureSectionTitle,
  sectionLink,
  featureGrid,
  featureCard,
  featureCategoryWrap,
  featureCategory,
  featureTitle,
  cardDescription,
  featureList,
  resourcesSection,
  contentPanel,
  sectionTitle,
  docsList,
  docCard,
  resourceMeta,
  resourceTitle,
  postsList,
  postCard,
  pricingSection,
  pricingPanel,
  pricingIntro,
  pricingGrid,
  pricingCard,
  featuredPricingCard,
  standardPricingCard,
  planName,
  planPrice,
  planCadence,
  trustList,
  trustItem,
} from "./styles/HomeRoute.styles";

const featuredDocs = docs.filter((entry) => entry.featured).slice(0, 3);
const docHighlights = featuredDocs.length > 0 ? featuredDocs : docs.slice(0, 3);
const postHighlights = posts.slice(0, 3);
const homeFeatureHighlights = [
  {
    category: "Capture",
    title: "Capture work without slowing down",
    description: "Add tasks, priorities, dates, and repeat schedules in one quick step so work gets recorded before it gets forgotten.",
    bullets: [
      "Create tasks in seconds",
      "Add due dates, deadlines, and repeat schedules",
      "Keep structure without wrestling a long form",
    ],
  },
  {
    category: "Scheduling",
    title: "Stay ahead of recurring work",
    description: "Keep weekly routines, recurring responsibilities, and follow-ups visible so nothing slips through the cracks.",
    bullets: [
      "Flexible daily, weekly, and monthly repeats",
      "A clearer view of what is coming next",
      "Less manual re-entry for repeat work",
    ],
  },
  {
    category: "Execution",
    title: "Move from list to action",
    description: "Capture everything in one place, then shift active work onto a board your team can use to make faster decisions.",
    bullets: [
      "Task lists and board play in one workflow",
      "Shared visibility into active work",
      "A better way to decide what moves next",
    ],
  },
  {
    category: "Board",
    title: "Make progress visible",
    description: "Donegeon turns active work into a living board so priorities stay clear and progress is easy to spot at a glance.",
    bullets: [
      "Drag work across a shared map",
      "Keep backlog pressure visible",
      "Give the team a board worth checking",
    ],
  },
];

function HomeContent() {
  const publicConfig = usePublicConfig();
  const heroPrimaryHref = () =>
    publicConfig.openBeta ? planHref("personal") : waitlistHref({ source: "marketing-home-hero", plan: "personal" });

  return (
    <>
      <section class={`${heroArtwork} ${heroLayout}`}>
        <div>
          <p class={eyebrow}>Turn chaos into coordination. Make your team legendary.</p>
          <h1 class={heroTitle}>
            Welcome to the Donegeon.
          </h1>
          <p class={heroDescription}>
            Donegeon turns disorganized work into clear missions, shared intel, and team momentum. Plan the job. Assign the crew. Execute. Get paid.
          </p>

          <div class={heroActions}>
            <a
              href={heroPrimaryHref()}
              class={primaryAction}
            >
              {publicConfig.openBeta ? "Enter the Donegeon" : "Join waitlist"}
            </a>
            <a
              href="/features"
              class={secondaryAction}
            >
              See how it works
            </a>
          </div>

          <div class={heroStats}>
            <div class={heroStat}>
              <p class={heroStatLabel}>Built for planning</p>
              <p class={heroStatValue}>{FEATURES.length}</p>
              <p class={heroStatDescription}>
                Feature areas covering capture, scheduling, boards, collaboration, and more.
              </p>
            </div>

            <div class={heroStat}>
              <p class={heroStatLabel}>Built for teamwork</p>
              <p class={heroStatValue}>{docs.length}</p>
              <p class={heroStatDescription}>Guides and walkthroughs to help your team get started faster.</p>
            </div>

            <div class={heroStat}>
              <p class={heroStatLabel}>Built for momentum</p>
              <p class={heroStatValue}>{posts.length}</p>
              <p class={heroStatDescription}>
                Product updates and ideas to keep teams learning as Donegeon grows.
              </p>
            </div>
          </div>
        </div>

        <aside class={`${missionBoardPanel} ${missionBoard}`}>
          <p class={missionTitle}>Mission Board</p>
          <div class={missionColumns}>
            <div><b>Planning</b><span>Stakeout</span><span>Recon</span></div>
            <div><b>In Progress</b><span>Data heist</span><span>Clean getaway</span></div>
            <div><b>Review</b><span>Evidence docs</span><span>Money drop</span></div>
            <div><b>Done</b><span class={completeStamp}>Complete</span></div>
          </div>
        </aside>
      </section>

      <section class={featureSection}>
        <div class={sectionHeader}>
          <div>
            <p class={eyebrow}>Everything your team needs</p>
            <h2 class={featureSectionTitle}>Everything your team needs to plan and execute.</h2>
          </div>
          <a href="/features" class={sectionLink}>
            Explore features
          </a>
        </div>

        <div class={featureGrid}>
          <For each={homeFeatureHighlights}>
            {(feature) => (
              <article class={featureCard}>
                <div class={featureCategoryWrap}>
                  <p class={featureCategory}>
                    {feature.category}
                  </p>
                </div>
                <h3 class={featureTitle}>{feature.title}</h3>
                <p class={cardDescription}>{feature.description}</p>
                <ul class={featureList}>
                  <For each={feature.bullets}>{(bullet) => <li>• {bullet}</li>}</For>
                </ul>
              </article>
            )}
          </For>
        </div>
      </section>

      <section class={resourcesSection}>
        <div class={contentPanel}>
          <div class={sectionHeader}>
            <div>
              <p class={eyebrow}>Learn the essentials</p>
              <h2 class={sectionTitle}>Guides that help your team get started quickly.</h2>
            </div>
            <a href="/docs" class={sectionLink}>
              Browse docs
            </a>
          </div>

          <div class={docsList}>
            <For each={docHighlights}>
              {(entry) => (
                <a
                  href={`/docs/${entry.slug}`}
                  class={docCard}
                >
                  <div class={resourceMeta}>
                    <span>{entry.category}</span>
                    <span>•</span>
                    <span>{entry.readingMinutes} min read</span>
                  </div>
                  <h3 class={resourceTitle}>{entry.title}</h3>
                  <p class={resourceExcerpt}>{entry.excerpt}</p>
                </a>
              )}
            </For>
          </div>
        </div>

        <div class={contentPanel}>
          <div class={sectionHeader}>
            <div>
              <p class={eyebrow}>Tips, updates, and product news</p>
              <h2 class={sectionTitle}>Stay in the loop as the product grows.</h2>
            </div>
            <a href="/blog" class={sectionLink}>
              Visit blog
            </a>
          </div>

          <div class={postsList}>
            <For each={postHighlights}>
              {(entry) => (
                <a
                  href={`/blog/${entry.slug}`}
                  class={postCard}
                >
                  <div class={resourceMeta}>
                    <span>{formatPublishDate(entry.publishedAt)}</span>
                    <span>•</span>
                    <span>{entry.readingMinutes} min read</span>
                  </div>
                  <h3 class={resourceTitle}>{entry.title}</h3>
                  <p class={resourceExcerpt}>{entry.excerpt}</p>
                </a>
              )}
            </For>
          </div>
        </div>
      </section>

      <section class={pricingSection}>
        <div class={pricingPanel}>
          <p class={eyebrow}>Simple pricing as you grow</p>
          <h2 class={sectionTitle}>Start simple and add more when your team is ready.</h2>
          <p class={pricingIntro}>
            Start free, add collaboration when it matters, and talk to us when rollout needs more support.
          </p>

          <div class={pricingGrid}>
            <For each={PLAN_SUMMARIES}>
              {(plan) => (
                <article
                  class={` ${pricingCard} ${
                    plan.featured
                      ? featuredPricingCard
                      : standardPricingCard
                  }`}
                >
                  <p class={planName}>{plan.name}</p>
                  <h3 class={planPrice}>{plan.price}</h3>
                  <p class={planCadence}>{plan.cadence}</p>
                  <p class={cardDescription}>{plan.description}</p>
                </article>
              )}
            </For>
          </div>
        </div>

        <div class={contentPanel}>
          <p class={eyebrow}>Why teams stick with it</p>
          <ul class={trustList}>
            <For each={TRUST_POINTS}>
              {(item) => (
                <li class={trustItem}>
                  {item}
                </li>
              )}
            </For>
          </ul>
        </div>
      </section>
    </>
  );
}

export default function HomeRoute() {
  return (
    <MarketingLayout>
      <HomeContent />
    </MarketingLayout>
  );
}
