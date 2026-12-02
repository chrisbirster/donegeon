import { css } from "@linaria/core";
import { createRouter, useNavigate } from "@solidjs/router";
import { useQuery } from "@tanstack/solid-query";
import { Dynamic } from "@solidjs/web";
import { Match, Switch, onSettled, type Component } from "solid-js";

import BoardRoute from "./routes/BoardRoute";
import BoardStoreRoute from "./routes/BoardStoreRoute";
import HomeRoute from "./routes/HomeRoute";
import LoginRoute from "./routes/LoginRoute";
import OnboardingRoute from "./routes/OnboardingRoute";
import OpenSourceRoute from "./routes/OpenSourceRoute";
import ProfileRoute from "./routes/ProfileRoute";
import SettingsRoute from "./routes/SettingsRoute";
import TeamSettingsRoute from "./routes/TeamSettingsRoute";
import WaitlistRoute from "./routes/WaitlistRoute";
import { useApi } from "./context/ApiContext";
import { queryClient } from "./lib/queryClient";

function Redirect(props: { href: string }) {
  const navigate = useNavigate();
  onSettled(() => {
    const timer = window.setTimeout(() => navigate(props.href, { replace: true }), 0);
    return () => window.clearTimeout(timer);
  });
  return null;
}

function ProtectedRoute(props: { component: Component }) {
  const api = useApi();
  const session = useQuery(() => ({
    queryKey: ["auth", "me"],
    queryFn: async () => (await api.auth.me()).session,
  }), () => queryClient);

  return (
    <Switch>
      <Match when={session.isPending}>
        <main class={loadingPage}>Loading...</main>
      </Match>
      <Match when={session.isError}>
        <Redirect href="/login" />
      </Match>
      <Match when={session.data?.user.showOnboarding}>
        <Redirect href="/onboarding" />
      </Match>
      <Match when={session.data}>
        <Dynamic component={props.component} />
      </Match>
    </Switch>
  );
}

const protect = (component: Component): Component =>
  import.meta.env.VITE_E2E_BYPASS_AUTH === "true"
    ? component
    : () => <ProtectedRoute component={component} />;
const inboxRedirect: Component = () => <Redirect href="/task/inbox" />;

export const AppRouter = createRouter({
  routes: [
    { path: "/", component: inboxRedirect },
    { path: "/login", component: LoginRoute },
    { path: "/waitlist", component: WaitlistRoute },
    { path: "/open-source", component: OpenSourceRoute },
    { path: "/onboarding", component: OnboardingRoute },
    { path: "/task", component: inboxRedirect },
    { path: "/task/*rest", component: protect(HomeRoute) },
    { path: "/board/store", component: protect(BoardStoreRoute) },
    { path: "/board", component: protect(BoardRoute) },
    { path: "/profile", component: protect(ProfileRoute) },
    { path: "/settings", component: protect(SettingsRoute) },
    { path: "/team/settings", component: protect(TeamSettingsRoute) },
  ],
});


const loadingPage = css`
display: flex;
height: 100vh;
align-items: center;
justify-content: center;
color: var(--text-soft);
`;