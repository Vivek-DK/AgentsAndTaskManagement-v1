import { FormEvent, useState } from "react";
import { LuChevronRight, LuPlus } from "react-icons/lu";
import { createAgent, deactivateAgent } from "../../api/agentApi";
import { getErrorMessage } from "../../api/axios";
import TaskTable from "../../components/TaskTable";
import {
  Alert,
  ConfirmDialog,
  Dialog,
  Empty,
  Field,
  Loading,
  RefreshButton,
  Spinner,
} from "../../components/ui";
import { useAdminData } from "../../context/AdminDataContext";
import { useToast } from "../../context/ToastContext";
import { countStatuses } from "../../lib/status";
import { plural } from "../../lib/text";
import {
  emailError,
  newPasswordError,
  PASSWORD_HINT,
} from "../../lib/validation";
import { Agent } from "../../types/agent";
import { Task } from "../../types/task";

const emptyForm = { name: "", email: "", mobile: "", password: "" };

function AddAgentForm({
  busy,
  setBusy,
  onDone,
}: {
  busy: boolean;
  setBusy: (busy: boolean) => void;
  onDone: (name: string) => Promise<void>;
}) {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState(emptyForm);
  const [failure, setFailure] = useState("");

  const set = (field: keyof typeof form) => (value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: "" }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFailure("");

    const found = {
      name: form.name.trim().length < 2 ? "Enter the agent's name" : "",
      email: emailError(form.email),
      mobile: /^\d{10}$/.test(form.mobile) ? "" : "Enter a 10 digit number",
      password: newPasswordError(form.password),
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;

    setBusy(true);
    try {
      await createAgent({
        ...form,
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
      });
      await onDone(form.name.trim());
    } catch (err) {
      setFailure(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-5">
      <p className="text-muted">
        They get a share of the tasks nobody has called yet.
      </p>
      {failure && <Alert tone="error">{failure}</Alert>}
      <Field
        label="Name"
        autoComplete="off"
        value={form.name}
        error={errors.name}
        onChange={(e) => set("name")(e.target.value)}
      />
      <Field
        label="Email"
        type="email"
        autoComplete="off"
        value={form.email}
        error={errors.email}
        onChange={(e) => set("email")(e.target.value)}
      />
      <Field
        label="Mobile"
        type="tel"
        inputMode="numeric"
        maxLength={10}
        autoComplete="off"
        value={form.mobile}
        error={errors.mobile}
        onChange={(e) => set("mobile")(e.target.value.replace(/\D/g, ""))}
      />
      <Field
        label="Password"
        type="password"
        autoComplete="new-password"
        hint={PASSWORD_HINT}
        value={form.password}
        error={errors.password}
        onChange={(e) => set("password")(e.target.value)}
      />
      <button type="submit" disabled={busy} className="btn btn-primary">
        {busy && <Spinner />}
        {busy ? "Adding agent" : "Add agent"}
      </button>
    </form>
  );
}

const agentIdOf = (task: Task) =>
  task.agent && typeof task.agent === "object" ? task.agent._id : task.agent;

export default function AgentsPage() {
  const { agents, tasks, error, refresh, refreshing } = useAdminData();
  const toast = useToast();

  const [expanded, setExpanded] = useState<string | null>(null);

  const [adding, setAdding] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [saving, setSaving] = useState(false);

  const [target, setTarget] = useState<Agent | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState("");

  const tasksOf = (agent: Agent) =>
    (tasks || []).filter((t) => agentIdOf(t) === agent._id);

  const openOf = (agent: Agent) => countStatuses(tasksOf(agent)).open;

  const most = Math.max(1, ...(agents || []).map(openOf));
  const total = countStatuses(tasks || []);

  const openForm = () => {
    setFormKey((k) => k + 1); // start from an empty form each time
    setAdding(true);
  };

  const remove = async () => {
    if (!target) return;
    setRemoving(true);
    setRemoveError("");
    try {
      await deactivateAgent(target._id);
      await refresh(["agents", "tasks"]);
      setConfirming(false);
      toast(`${target.name} removed`);
    } catch (err) {
      setRemoveError(getErrorMessage(err));
    } finally {
      setRemoving(false);
    }
  };

  const targetCount = target ? tasksOf(target).length : 0;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Agents</h1>
          {agents && tasks && (
            <p className="mt-1 text-muted">
              {plural(agents.length, "agent")} sharing{" "}
              {plural(total.open, "open task")}
              {total.done > 0 && `, ${total.done.toLocaleString()} done`}
            </p>
          )}
        </div>
        <div className="flex gap-3">
          <RefreshButton
            onClick={() => refresh(["agents", "tasks"])}
            refreshing={refreshing}
          />
          <button type="button" onClick={openForm} className="btn btn-primary">
            <LuPlus className="size-4" aria-hidden="true" />
            Add agent
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-line bg-white">
        {!agents ? (
          error ? (
            <Empty title="Agents couldn't be loaded" />
          ) : (
            <Loading what="agents" />
          )
        ) : agents.length === 0 ? (
          <Empty
            title="No agents yet"
            action={
              <button
                type="button"
                onClick={openForm}
                className="btn btn-primary"
              >
                Add your first agent
              </button>
            }
          >
            Tasks need someone to go to, so add an agent before you upload a
            list.
          </Empty>
        ) : (
          <ul className="divide-y divide-line">
            {agents.map((agent) => {
              const own = tasksOf(agent);
              const { open, done } = countStatuses(own);
              const isOpen = expanded === agent._id;
              return (
                <li key={agent._id}>
                  <div className="flex items-center gap-2 pr-2">
                    <button
                      type="button"
                      onClick={() => setExpanded(isOpen ? null : agent._id)}
                      aria-expanded={isOpen}
                      aria-controls={`tasks-${agent._id}`}
                      className="grid min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2 py-4 pl-4 text-left md:grid-cols-[auto_minmax(0,1fr)_14rem]"
                    >
                      <LuChevronRight
                        aria-hidden="true"
                        className={`size-4 text-muted transition-transform duration-200 ${isOpen ? "rotate-90" : ""}`}
                      />
                      <span className="min-w-0">
                        <span className="block font-semibold">
                          {agent.name}
                        </span>
                        <span className="block truncate text-sm text-muted">
                          {agent.email}
                        </span>
                      </span>
                      {tasks && (
                        <span className="col-start-2 flex items-center gap-3 md:col-start-3">
                          <span
                            aria-hidden="true"
                            className="h-2 w-28 overflow-hidden rounded-full bg-mist"
                          >
                            <span
                              className="block h-full rounded-full bg-petrol transition-[width] duration-450 ease-settle"
                              style={{ width: `${(open / most) * 100}%` }}
                            />
                          </span>
                          <span className="text-sm font-medium tabular-nums">
                            {open.toLocaleString()} open
                            {done > 0 && `, ${done.toLocaleString()} done`}
                          </span>
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTarget(agent);
                        setRemoveError("");
                        setConfirming(true);
                      }}
                      aria-label={`Remove ${agent.name}`}
                      className="btn btn-quiet-danger px-3"
                    >
                      Remove
                    </button>
                  </div>

                  <div
                    id={`tasks-${agent._id}`}
                    className="reveal"
                    data-open={isOpen}
                  >
                    <div>
                      <div className="max-h-96 overflow-y-auto border-t border-line bg-paper md:pl-8">
                        {own.length ? (
                          isOpen && <TaskTable tasks={own} />
                        ) : (
                          <p className="p-4 text-muted">
                            No tasks assigned to {agent.name}.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <Dialog
        open={adding}
        title="Add agent"
        variant="panel"
        busy={saving}
        onClose={() => setAdding(false)}
      >
        <AddAgentForm
          key={formKey}
          busy={saving}
          setBusy={setSaving}
          onDone={async (name) => {
            await refresh(["agents", "tasks"]);
            setAdding(false);
            toast(`${name} added`);
          }}
        />
      </Dialog>

      <ConfirmDialog
        open={confirming}
        title={`Remove ${target?.name ?? "agent"}?`}
        action="Remove agent"
        busyAction="Removing"
        danger
        busy={removing}
        error={removeError}
        onConfirm={remove}
        onClose={() => setConfirming(false)}
      >
        They won't be able to log in any more.
        {targetCount > 0 &&
          ` Their ${plural(targetCount, "task")} will go to the other agents.`}
      </ConfirmDialog>
    </>
  );
}
