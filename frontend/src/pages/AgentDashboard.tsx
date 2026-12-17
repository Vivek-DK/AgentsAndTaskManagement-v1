import { useCallback, useEffect, useState } from "react";
import { getMyProfile } from "../api/agentApi";
import { getErrorMessage } from "../api/axios";
import { getMyTasks, setTaskStatus } from "../api/taskApi";
import TaskTable, { filterTasks } from "../components/TaskTable";
import {
  Alert,
  Empty,
  Loading,
  RefreshButton,
  SearchBox,
  StatusTabs,
} from "../components/ui";
import { useToast } from "../context/ToastContext";
import {
  countStatuses,
  filterByStatus,
  StatusFilter,
  statusLabel,
} from "../lib/status";
import { plural } from "../lib/text";
import { Agent } from "../types/agent";
import { Task, TaskStatus } from "../types/task";

export default function AgentDashboard() {
  const [agent, setAgent] = useState<Agent | null>(null);
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const toast = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [profile, myTasks] = await Promise.all([
        getMyProfile(),
        getMyTasks(),
      ]);
      setAgent(profile);
      setTasks(myTasks);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const replace = (id: string, status?: TaskStatus) =>
    setTasks(
      (prev) =>
        prev && prev.map((t) => (t._id === id ? { ...t, status } : t))
    );

  // Show the change at once, and put it back if saving fails.
  const changeStatus = async (task: Task, next: TaskStatus) => {
    replace(task._id, next);
    try {
      await setTaskStatus(task._id, next);
      toast(`${task.FirstName}: ${statusLabel[next]}`);
      setError("");
    } catch (err) {
      replace(task._id, task.status);
      setError(getErrorMessage(err));
    }
  };

  const matches = filterTasks(tasks || [], search);
  const found = filterByStatus(matches, status);

  return (
    <div className="wrap py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">
            {tasks
              ? `You have ${plural(tasks.length, "task")}`
              : "Your tasks"}
          </h1>
          {agent && (
            <p className="mt-1 text-muted">
              {agent.name}, {agent.email}, {agent.mobile}
            </p>
          )}
        </div>
        <RefreshButton onClick={load} refreshing={loading} />
      </div>

      {error && (
        <div className="mb-6">
          <Alert
            tone="error"
            action={
              <button
                type="button"
                onClick={load}
                disabled={loading}
                className="btn btn-secondary"
              >
                Try again
              </button>
            }
          >
            {error}
          </Alert>
        </div>
      )}

      {tasks && tasks.length > 0 && (
        <div className="mb-4">
          <SearchBox
            label="Search name, phone or notes"
            value={search}
            onChange={setSearch}
          />
        </div>
      )}

      {tasks && tasks.length > 0 && (
        <StatusTabs
          value={status}
          onChange={setStatus}
          counts={countStatuses(matches)}
        />
      )}

      <div className="rounded-lg border border-line bg-white">
        {tasks ? (
          tasks.length === 0 ? (
            <Empty title="No tasks yet">
              When your admin uploads a list, your share appears here.
            </Empty>
          ) : found.length === 0 ? (
            <Empty
              title={
                matches.length
                  ? "No tasks with this status"
                  : `Nothing matches "${search}"`
              }
            />
          ) : (
            <TaskTable tasks={found} onStatus={changeStatus} />
          )
        ) : loading || !error ? (
          <Loading what="your tasks" />
        ) : (
          <Empty title="Your tasks couldn't be loaded" />
        )}
      </div>
    </div>
  );
}
