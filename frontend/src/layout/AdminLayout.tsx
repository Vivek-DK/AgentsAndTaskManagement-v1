import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import {
  LuHouse,
  LuListChecks,
  LuMenu,
  LuShield,
  LuUpload,
  LuUsers,
  LuX,
} from "react-icons/lu";
import { AdminDataProvider, useAdminData } from "../context/AdminDataContext";
import { Alert, Brand } from "../components/ui";
import LogoutButton from "../components/LogoutButton";

const pages = [
  { to: "/admin/agents", label: "Agents", Icon: LuUsers },
  { to: "/admin/tasks", label: "Tasks", Icon: LuListChecks },
  { to: "/admin/upload", label: "Upload", Icon: LuUpload },
  { to: "/admin/admins", label: "Admins", Icon: LuShield },
];

const itemClass = "btn justify-start gap-3";

function Shell() {
  const { me, error, refresh, refreshing } = useAdminData();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  const menu = (
    <>
      <nav aria-label="Admin" className="grid gap-1">
        {pages.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={close}
            className={({ isActive }) =>
              `${itemClass} ${
                isActive
                  ? "bg-petrol text-white"
                  : "text-ink hover:bg-line/60"
              }`
            }
          >
            <Icon className="size-4.5" aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-6 grid gap-1 border-t border-line pt-4 md:mt-auto">
        {me && (
          <div className="px-4 pb-2">
            <p className="text-sm text-muted">
              {me.isSuperAdmin ? "Super admin" : "Admin"}
            </p>
            <p className="truncate font-semibold" title={me.email}>
              {me.email}
            </p>
          </div>
        )}
        <Link to="/" className={`${itemClass} text-muted hover:bg-line/60 hover:text-ink`}>
          <LuHouse className="size-4" aria-hidden="true" />
          Home page
        </Link>
        <LogoutButton className="justify-start gap-3 hover:bg-line/60!" />
      </div>
    </>
  );

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[16rem_1fr]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col overflow-y-auto border-r border-line bg-mist px-3 py-5 md:flex">
        <Link to="/admin/agents" className="mb-7 px-4 text-petrol">
          <Brand />
        </Link>
        {menu}
      </aside>

      {/* Phone header */}
      <header className="sticky top-0 z-40 border-b border-line bg-mist md:hidden">
        <div className="wrap flex h-16 items-center justify-between">
          <Link to="/admin/agents" onClick={close} className="text-petrol">
            <Brand />
          </Link>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="admin-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            className="btn -mr-3 w-11 px-0"
          >
            {open ? <LuX className="size-5" /> : <LuMenu className="size-5" />}
          </button>
        </div>
        <div id="admin-menu" className="reveal" data-open={open}>
          <div>
            <div className="px-3 pb-4">{menu}</div>
          </div>
        </div>
      </header>

      <main className="min-w-0 px-5 py-8 md:px-10">
        <div className="mx-auto max-w-5xl">
          {error && (
            <div className="mb-6">
              <Alert
                tone="error"
                action={
                  <button
                    type="button"
                    onClick={() => refresh()}
                    disabled={refreshing}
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
          <Outlet />
        </div>
      </main>
    </div>
  );
}

export default function AdminLayout() {
  return (
    <AdminDataProvider>
      <Shell />
    </AdminDataProvider>
  );
}
