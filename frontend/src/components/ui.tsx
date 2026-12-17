import {
  InputHTMLAttributes,
  ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { LuLoaderCircle, LuRefreshCw, LuSearch, LuX } from "react-icons/lu";
import { STATUSES, StatusCounts, StatusFilter, statusLabel } from "../lib/status";
import { useSlow } from "../lib/useSlow";

export const Spinner = () => (
  <LuLoaderCircle className="size-4 animate-spin" aria-hidden="true" />
);

/* ---------------- Dialog and side panel ---------------- */

type DialogProps = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  variant?: "center" | "panel";
  // while true the dialog can't be dismissed
  busy?: boolean;
};

export function Dialog({
  open,
  title,
  onClose,
  children,
  variant = "center",
  busy = false,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={`dialog ${variant === "panel" ? "dialog-panel" : ""}`}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      onClose={() => {
        if (open) onClose();
      }}
      onMouseDown={(e) => {
        if (e.target !== e.currentTarget || busy) return;
        const box = e.currentTarget.getBoundingClientRect();
        const inside =
          e.clientX >= box.left &&
          e.clientX <= box.right &&
          e.clientY >= box.top &&
          e.clientY <= box.bottom;
        if (!inside) onClose();
      }}
    >
      <div className="mb-3 flex items-start justify-between gap-4">
        <h2 id={titleId} className="text-xl font-bold">
          {title}
        </h2>
        {variant === "panel" && (
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close"
            className="btn btn-quiet -mt-2 -mr-3 w-11 px-0"
          >
            <LuX className="size-5" aria-hidden="true" />
          </button>
        )}
      </div>
      {children}
    </dialog>
  );
}

type ConfirmProps = {
  open: boolean;
  title: string;
  children: ReactNode;
  action: string;
  busyAction?: string;
  busy?: boolean;
  error?: string;
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
};

export function ConfirmDialog({
  open,
  title,
  children,
  action,
  busyAction,
  busy = false,
  error,
  danger = false,
  onConfirm,
  onClose,
}: ConfirmProps) {
  return (
    <Dialog open={open} title={title} onClose={onClose} busy={busy}>
      <div className="text-muted">{children}</div>
      {error && (
        <div className="mt-4">
          <Alert tone="error">{error}</Alert>
        </div>
      )}
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          className="btn btn-secondary"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className={`btn ${danger ? "btn-danger" : "btn-primary"}`}
        >
          {busy && <Spinner />}
          {busy ? busyAction || action : action}
        </button>
      </div>
    </Dialog>
  );
}

/* ---------------- Form field ---------------- */

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  hint?: string;
};

export function Field({ label, error, hint, type, ...input }: FieldProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";
  const note = error || hint;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={isPassword && visible ? "text" : type}
          aria-invalid={Boolean(error)}
          aria-describedby={note ? `${id}-note` : undefined}
          className={`input ${isPassword ? "pr-18" : ""}`}
          {...input}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? "Hide password" : "Show password"}
            className="absolute inset-y-1 right-1 rounded px-3 text-sm font-semibold text-petrol hover:bg-mist"
          >
            {visible ? "Hide" : "Show"}
          </button>
        )}
      </div>
      {note && (
        <p
          id={`${id}-note`}
          className={`mt-1.5 text-sm ${error ? "text-danger" : "text-muted"}`}
        >
          {note}
        </p>
      )}
    </div>
  );
}

/* ---------------- Messages ---------------- */

const tones = {
  error: "bg-danger-soft text-danger",
  success: "bg-success-soft text-success",
  info: "bg-mist text-ink",
};

export function Alert({
  tone,
  children,
  action,
}: {
  tone: keyof typeof tones;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex flex-wrap items-center justify-between gap-3 rounded-md px-4 py-3 font-medium ${tones[tone]}`}
    >
      <div className="min-w-0">{children}</div>
      {action}
    </div>
  );
}

export function Loading({ what }: { what: string }) {
  const slow = useSlow(true);

  return (
    <div role="status" className="px-4 py-12 text-center text-muted">
      <p className="inline-flex items-center gap-2">
        <Spinner />
        Loading {what}
      </p>
      {slow && (
        <p className="mt-2 text-sm">
          Still connecting. The server can take up to a minute to start.
        </p>
      )}
    </div>
  );
}

export function Empty({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="px-4 py-14 text-center">
      <p className="text-lg font-semibold">{title}</p>
      {children && (
        <p className="mx-auto mt-1 max-w-md text-muted">{children}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* ---------------- Small controls ---------------- */

export function SearchBox({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative w-full sm:w-72">
      <LuSearch
        className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted"
        aria-hidden="true"
      />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="input pl-9"
      />
    </div>
  );
}

export function StatusTabs({
  value,
  onChange,
  counts,
}: {
  value: StatusFilter;
  onChange: (value: StatusFilter) => void;
  counts: StatusCounts;
}) {
  return (
    <div
      role="group"
      aria-label="Filter by status"
      className="mb-4 flex gap-1 overflow-x-auto p-0.5"
    >
      {(["all", ...STATUSES] as const).map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => onChange(s)}
          aria-pressed={value === s}
          className={`btn shrink-0 px-3 ${
            value === s ? "bg-petrol text-white" : "btn-quiet"
          }`}
        >
          {s === "all" ? "All" : statusLabel[s]}
          <span className="font-normal tabular-nums">
            {counts[s].toLocaleString()}
          </span>
        </button>
      ))}
    </div>
  );
}

export function RefreshButton({
  onClick,
  refreshing,
}: {
  onClick: () => void;
  refreshing: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={refreshing}
      className="btn btn-secondary"
    >
      <LuRefreshCw
        className={`size-4 ${refreshing ? "animate-spin" : ""}`}
        aria-hidden="true"
      />
      Refresh
    </button>
  );
}

export function Brand() {
  return (
    <span className="flex items-center gap-2.5 text-lg font-bold whitespace-nowrap">
      <svg viewBox="0 0 18 16" className="h-4 w-4.5 shrink-0 fill-current" aria-hidden="true">
        <rect width="18" height="4" rx="1" />
        <rect y="6" width="18" height="4" rx="1" opacity=".7" />
        <rect y="12" width="18" height="4" rx="1" opacity=".45" />
      </svg>
      AgentTask Manager
    </span>
  );
}
