import { css } from "@linaria/core";
type TaskViewHeaderProps = {
  title: string;
  count: number;
};

export default function TaskViewHeader(props: TaskViewHeaderProps) {
  return (
    <div class={taskViewHeader}>
      <h2 class={taskViewTitle}>{props.title}</h2>
      <span class={taskViewCount}>{props.count} task(s)</span>
    </div>
  );
}


const taskViewHeader = css`
margin-bottom: calc(var(--spacing) * 6);
display: flex;
align-items: center;
justify-content: space-between;
`;

const taskViewTitle = css`
font-size: var(--text-4xl);
  line-height: var(--tw-leading, var(--text-4xl--line-height));
--tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
--tw-tracking: -0.03em;
  letter-spacing: -0.03em;
color: var(--text-main);
font-family: "Space Grotesk", "IBM Plex Sans", sans-serif;
`;

const taskViewCount = css`
font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
color: var(--text-dim);
`;
