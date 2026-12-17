import { Task, TaskStatus } from "../types/task";

export const STATUSES: TaskStatus[] = ["pending", "called", "done"];

export const statusLabel: Record<TaskStatus, string> = {
  pending: "To call",
  called: "Called",
  done: "Done",
};

export type StatusFilter = TaskStatus | "all";

// "open" is everything that isn't done yet
export type StatusCounts = Record<StatusFilter | "open", number>;

export const statusOf = (task: Task): TaskStatus => task.status ?? "pending";

export const filterByStatus = (tasks: Task[], status: StatusFilter) =>
  status === "all" ? tasks : tasks.filter((t) => statusOf(t) === status);

export const countStatuses = (tasks: Task[]): StatusCounts => {
  const counts = { all: tasks.length, pending: 0, called: 0, done: 0, open: 0 };
  for (const task of tasks) counts[statusOf(task)]++;
  counts.open = counts.pending + counts.called;
  return counts;
};
