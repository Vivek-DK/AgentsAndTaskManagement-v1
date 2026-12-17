import { TaskStatus } from "../models/Task";

export type ShareTask = {
  id: string;
  agent: string;
  status: TaskStatus;
};

/**
 * Decides which tasks change hands when the team changes. Returns task id -> new agent.
 *
 * - Tasks whose agent has left go to whoever has the fewest.
 * - Then tasks nobody has called yet move from the busiest agent to the least
 *   busy one, until open tasks are level.
 * - A contact that has been called stays with the agent who called them.
 */
export const rebalance = (
  tasks: ShareTask[],
  agents: string[]
): Map<string, string> => {
  const moves = new Map<string, string>();
  if (!agents.length) return moves;

  const open = new Map(agents.map((a) => [a, 0]));
  const done = new Map(agents.map((a) => [a, 0]));
  const movable = new Map<string, string[]>(agents.map((a) => [a, []]));
  const orphans: ShareTask[] = [];

  const give = (task: ShareTask, agent: string) => {
    const load = task.status === "done" ? done : open;
    load.set(agent, load.get(agent)! + 1);
    if (task.status === "pending") movable.get(agent)!.push(task.id);
  };

  const fewest = (load: Map<string, number>) =>
    agents.reduce((best, a) => (load.get(a)! < load.get(best)! ? a : best));

  for (const task of tasks) {
    if (open.has(task.agent)) give(task, task.agent);
    else orphans.push(task);
  }

  for (const task of orphans) {
    const agent = fewest(task.status === "done" ? done : open);
    give(task, agent);
    moves.set(task.id, agent);
  }

  for (;;) {
    const to = fewest(open);
    const from = agents
      .filter(
        (a) => movable.get(a)!.length && open.get(a)! - open.get(to)! > 1
      )
      .sort((a, b) => open.get(b)! - open.get(a)!)[0];

    if (!from) return moves;

    const id = movable.get(from)!.pop()!;
    movable.get(to)!.push(id);
    open.set(from, open.get(from)! - 1);
    open.set(to, open.get(to)! + 1);
    moves.set(id, to);
  }
};
