import { FormEvent, useState } from "react";
import { LuPlus } from "react-icons/lu";
import { createAdmin, deleteAdmin } from "../../api/adminApi";
import { getErrorMessage } from "../../api/axios";
import {
  Alert,
  Dialog,
  Empty,
  Field,
  Loading,
  RefreshButton,
  Spinner,
} from "../../components/ui";
import { useAdminData } from "../../context/AdminDataContext";
import { useToast } from "../../context/ToastContext";
import {
  emailError,
  newPasswordError,
  PASSWORD_HINT,
} from "../../lib/validation";
import { User } from "../../types/user";

type FormProps = {
  busy: boolean;
  setBusy: (busy: boolean) => void;
  onDone: (email: string) => Promise<void>;
};

const emptyForm = { email: "", mobile: "", password: "" };

function AddAdminForm({ busy, setBusy, onDone }: FormProps) {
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
      email: emailError(form.email),
      mobile: /^[6-9]\d{9}$/.test(form.mobile)
        ? ""
        : "Enter a 10 digit number starting with 6, 7, 8 or 9",
      password: newPasswordError(form.password),
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;

    const email = form.email.trim().toLowerCase();
    setBusy(true);
    try {
      await createAdmin({ ...form, email });
      await onDone(email);
    } catch (err) {
      setFailure(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-5">
      <p className="text-muted">
        Admins can upload lists, delete tasks, and manage agents and other
        admins.
      </p>
      {failure && <Alert tone="error">{failure}</Alert>}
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
        {busy ? "Adding admin" : "Add admin"}
      </button>
    </form>
  );
}

function DeleteAdminForm({
  admin,
  busy,
  setBusy,
  onDone,
  onCancel,
}: FormProps & { admin: User; onCancel: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!password) {
      setError("Enter this admin's password");
      return;
    }

    setBusy(true);
    setError("");
    try {
      await deleteAdmin({ email: admin.email, password });
      await onDone(admin.email);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <p className="mb-5 text-muted">
        <strong className="break-words text-ink">{admin.email}</strong> will
        lose access straight away. You can't undo this.
      </p>
      <Field
        label="This admin's password"
        type="password"
        autoComplete="off"
        value={password}
        error={error}
        onChange={(e) => setPassword(e.target.value)}
      />
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          className="btn btn-secondary"
        >
          Cancel
        </button>
        <button type="submit" disabled={busy} className="btn btn-danger">
          {busy && <Spinner />}
          {busy ? "Deleting" : "Delete admin"}
        </button>
      </div>
    </form>
  );
}

export default function AdminsPage() {
  const { me, admins, error, refresh, refreshing } = useAdminData();
  const toast = useToast();

  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [target, setTarget] = useState<User | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [busy, setBusy] = useState(false);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-bold">Admins</h1>
        <div className="flex gap-3">
          <RefreshButton
            onClick={() => refresh(["admins"])}
            refreshing={refreshing}
          />
          <button
            type="button"
            onClick={() => {
              setFormKey((k) => k + 1);
              setAdding(true);
            }}
            className="btn btn-primary"
          >
            <LuPlus className="size-4" aria-hidden="true" />
            Add admin
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-line bg-white">
        {!admins ? (
          error ? (
            <Empty title="Admins couldn't be loaded" />
          ) : (
            <Loading what="admins" />
          )
        ) : (
          <ul className="divide-y divide-line">
            {admins.map((admin) => {
              const isMe = admin._id === me?._id;
              return (
                <li
                  key={admin._id}
                  className="flex min-h-18 items-center justify-between gap-4 py-3 pr-2 pl-4"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold">
                      {admin.email}
                      {isMe && (
                        <span className="font-normal text-muted"> (you)</span>
                      )}
                    </p>
                    <p className="text-sm text-muted">{admin.mobile}</p>
                  </div>
                  {admin.isSuperAdmin ? (
                    <p className="pr-3 text-sm text-muted">Super admin</p>
                  ) : (
                    !isMe && (
                      <button
                        type="button"
                        onClick={() => {
                          setTarget(admin);
                          setFormKey((k) => k + 1);
                          setDeleting(true);
                        }}
                        aria-label={`Delete ${admin.email}`}
                        className="btn btn-quiet-danger px-3"
                      >
                        Delete
                      </button>
                    )
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <Dialog
        open={adding}
        title="Add admin"
        variant="panel"
        busy={busy}
        onClose={() => setAdding(false)}
      >
        <AddAdminForm
          key={formKey}
          busy={busy}
          setBusy={setBusy}
          onDone={async (email) => {
            await refresh(["admins"]);
            setAdding(false);
            toast(`${email} added`);
          }}
        />
      </Dialog>

      <Dialog
        open={deleting}
        title="Delete admin?"
        busy={busy}
        onClose={() => setDeleting(false)}
      >
        {target && (
          <DeleteAdminForm
            key={formKey}
            admin={target}
            busy={busy}
            setBusy={setBusy}
            onCancel={() => setDeleting(false)}
            onDone={async (email) => {
              await refresh(["admins"]);
              setDeleting(false);
              toast(`${email} deleted`);
            }}
          />
        )}
      </Dialog>
    </>
  );
}
