import { css } from "@linaria/core";
import AppShell from "../components/AppShell";
import HomeDesktopSidebar from "../components/task/HomeDesktopSidebar";
import HomeLabelsManager from "../components/task/HomeLabelsManager";
import HomeMobileSidebar from "../components/task/HomeMobileSidebar";
import HomeSearchModal from "../components/task/HomeSearchModal";
import HomeSectionManager from "../components/task/HomeSectionManager";
import HomeTaskContent from "../components/task/HomeTaskContent";
import HomeTaskCreateModal from "../components/task/HomeTaskCreateModal";
import HomeTaskDetailModal from "../components/task/HomeTaskDetailModal";

export default function HomeView() {
  return (
    <AppShell activeView="task" accountPlacement="sidebar" mobileSidebar={<HomeMobileSidebar />}>
      <div class={homeLayout}>
        <div class={homeContent}>
          <HomeDesktopSidebar />
          <div class={mainColumn}>
            <HomeSectionManager />
            <HomeTaskContent />
          </div>
        </div>
        <HomeSearchModal />
        <HomeTaskDetailModal />
        <HomeTaskCreateModal />
        <HomeLabelsManager />
      </div>
    </AppShell>
  );
}

const homeLayout = css`
height: 100%;
overflow: hidden;
padding: calc(var(--spacing) * 3);
@media (width >= 48rem) {
    padding: calc(var(--spacing) * 6);
  }
`;

const homeContent = css`
display: grid;
height: 100%;
min-height: calc(var(--spacing) * 0);
width: 100%;
grid-template-columns: repeat(1, minmax(0, 1fr));
gap: calc(var(--spacing) * 4);
@media (width >= 48rem) {
    grid-template-columns: 300px minmax(0,1fr);
  }
`;

const mainColumn = css`
display:flex;
flex-direction:column;
min-height:0;
overflow:hidden;
`;
