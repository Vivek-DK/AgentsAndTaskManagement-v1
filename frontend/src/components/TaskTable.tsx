import { useState } from "react";
import { LuPhone, LuTrash2 } from "react-icons/lu";
import { STATUSES, statusLabel, statusOf } from "../lib/status";
import { Task, TaskStatus } from "../types/task";

const PAGE = 100;

const tone: Record<TaskStatus, string> = {
  pending: "bg-mist text-ink",
  called: "bg-[#fdf1d3] text-[#6b4a00]",
  done: "bg-success-soft text-success",
};

type Props = {
  tasks: Task[];
  showAgent?: boolean;
  onDelete?: (task: Task) => void;
  // when given, the status can be changed
  onStatus?: (task: Task, status: TaskStatus) => void;
};

export const agentName = (task: Task) =>
  task.agent && typeof task.agent === "object" ? task.agent.name : "";

export const filterTasks = (tasks: Task[], search: string) => {
  const text = search.trim().toLowerCase();
  if (!text) return tasks;

  return tasks.filter((t) =>
    [t.FirstName, t.Phone, t.Notes, agentName(t)].some((value) =>
      value?.toLowerCase().includes(text)
    )
  );
};

export default function TaskTable({
  tasks,
  showAgent,
  onDelete,
  onStatus,
}: Props) {
  const [limit, setLimit] = useState(PAGE);

  return (
    <>
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Phone</th>
            <th scope="col">Notes</th>
            {showAgent && <th scope="col">Agent</th>}
            <th scope="col">Status</th>
            {onDelete && (
              <th scope="col">
                <span className="sr-only">Delete</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {tasks.slice(0, limit).map((task) => (
            <tr key={task._id}>
              <td className="font-semibold">{task.FirstName}</td>
              <td className="whitespace-nowrap">
                <a
                  href={`tel:${task.Phone}`}
                  aria-label={`Call ${task.FirstName} on ${task.Phone}`}
                  className="inline-flex items-center gap-2 font-medium text-petrol tabular-nums underline decoration-line underline-offset-4 hover:decoration-petrol max-md:min-h-11"
                >
                  <LuPhone className="size-3.5" aria-hidden="true" />
                  {task.Phone}
                </a>
              </td>
              <td className="text-muted md:w-2/5">{task.Notes}</td>
              {showAgent && (
                <td>
                  <span className="text-muted md:hidden">Assigned to </span>
                  {agentName(task) || "No agent"}
                </td>
              )}
              <td className={onStatus ? "md:w-36 md:py-1.5! max-md:pt-2!" : "whitespace-nowrap"}>
                {onStatus ? (
                  <select
                    value={statusOf(task)}
                    onChange={(e) =>
                      onStatus(task, e.target.value as TaskStatus)
                    }
                    aria-label={`Status of ${task.FirstName}`}
                    className={`input h-10 w-32 font-semibold ${tone[statusOf(task)]}`}
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {statusLabel[s]}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span
                    className={`inline-block rounded px-2 py-0.5 text-sm font-semibold ${tone[statusOf(task)]}`}
                  >
                    {statusLabel[statusOf(task)]}
                  </span>
                )}
              </td>
              {onDelete && (
                <td className="max-md:absolute max-md:top-2 max-md:right-1 max-md:p-0! md:w-16 md:py-1!">
                  <button
                    type="button"
                    onClick={() => onDelete(task)}
                    aria-label={`Delete ${task.FirstName}`}
                    title="Delete"
                    className="btn btn-quiet-danger w-11 px-0"
                  >
                    <LuTrash2 className="size-4" aria-hidden="true" />
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>

      {tasks.length > limit && (
        <div className="border-t border-line p-4 text-center">
          <button
            type="button"
            onClick={() => setLimit((l) => l + PAGE)}
            className="btn btn-secondary"
          >
            Show {Math.min(PAGE, tasks.length - limit)} more
          </button>
          <p className="mt-2 text-sm text-muted">
            Showing {limit} of {tasks.length.toLocaleString()}
          </p>
        </div>
      )}
    </>
  );
}
