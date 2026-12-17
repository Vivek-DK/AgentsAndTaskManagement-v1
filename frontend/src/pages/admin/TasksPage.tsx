import { useState } from "react";
import { Link } from "react-router-dom";
import { getErrorMessage } from "../../api/axios";
import { deleteAllTasksApi, deleteTaskById } from "../../api/taskApi";
import TaskTable, { filterTasks } from "../../components/TaskTable";
import {
  ConfirmDialog,
  Empty,
  Loading,
  RefreshButton,
  SearchBox,
  StatusTabs,
} from "../../components/ui";
import { useAdminData } from "../../context/AdminDataContext";
import { useToast } from "../../context/ToastContext";
import { countStatuses, filterByStatus, StatusFilter } from "../../lib/status";
import { plural } from "../../lib/text";
import { Task } from "../../types/task";

export default function TasksPage() {
  const { tasks, error, refresh, refreshing } = useAdminData();
  const toast = useToast();

  const [search, setSearch] = useState("");
  // the task to delete, or null for all of them
  const [target, setTarget] = useState<Task | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const [status, setStatus] = useState<StatusFilter>("all");

  const matches = filterTasks(tasks || [], search);
  const found = filterByStatus(matches, status);

  const ask = (task: Task | null) => {
    setTarget(task);
    setDeleteError("");
    setConfirming(true);
  };

  const remove = async () => {
    setDeleting(true);
    setDeleteError("");
    try {
      if (target) await deleteTaskById(target._id);
      else await deleteAllTasksApi();
      await refresh(["tasks"]);
      setConfirming(false);
      toast(target ? `${target.FirstName} deleted` : "All tasks deleted");
    } catch (err) {
      setDeleteError(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Tasks</h1>
          {tasks && (
            <p className="mt-1 text-muted">
              {search.trim() || status !== "all"
                ? `${found.length.toLocaleString()} of ${plural(tasks.length, "task")}`
                : plural(tasks.length, "task")}
            </p>
          )}
        </div>
        <div className="flex gap-3">
          <RefreshButton
            onClick={() => refresh(["tasks"])}
            refreshing={refreshing}
          />
          <Link to="/admin/upload" className="btn btn-primary">
            Upload list
          </Link>
        </div>
      </div>

      {tasks && tasks.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <SearchBox
            label="Search tasks or agents"
            value={search}
            onChange={setSearch}
          />
          <button
            type="button"
            onClick={() => ask(null)}
            className="btn btn-quiet-danger"
          >
            Delete all tasks
          </button>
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
        {!tasks ? (
          error ? (
            <Empty title="Tasks couldn't be loaded" />
          ) : (
            <Loading what="tasks" />
          )
        ) : tasks.length === 0 ? (
          <Empty
            title="No tasks yet"
            action={
              <Link to="/admin/upload" className="btn btn-primary">
                Upload a list
              </Link>
            }
          >
            Upload a CSV or Excel file and it's shared between your agents.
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
          <TaskTable tasks={found} showAgent onDelete={ask} />
        )}
      </div>

      <ConfirmDialog
        open={confirming}
        title={
          target
            ? `Delete ${target.FirstName}?`
            : `Delete all ${plural(tasks?.length ?? 0, "task")}?`
        }
        action={target ? "Delete task" : "Delete all tasks"}
        busyAction="Deleting"
        danger
        busy={deleting}
        error={deleteError}
        onConfirm={remove}
        onClose={() => setConfirming(false)}
      >
        {target
          ? "This contact is removed from the agent's list. You can't undo this."
          : "Every agent's list will be empty. You can't undo this."}
      </ConfirmDialog>
    </>
  );
}
