import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { LuMenu, LuX } from "react-icons/lu";
import { useAuth } from "../context/AuthContext";
import { Brand } from "../components/ui";
import LogoutButton from "../components/LogoutButton";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `btn btn-quiet max-md:justify-start ${isActive ? "text-ink underline decoration-2 underline-offset-8" : ""}`;

export default function Navbar() {
  const { token, role } = useAuth();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  const links = (
    <>
      <NavLink to="/" end onClick={close} className={linkClass}>
        Home
      </NavLink>
      {token && role ? (
        <>
          <NavLink to={`/${role}`} onClick={close} className={linkClass}>
            Dashboard
          </NavLink>
          <LogoutButton className="max-md:justify-start" />
        </>
      ) : (
        <>
          <NavLink to="/login/agent" onClick={close} className={linkClass}>
            Agent login
          </NavLink>
          <NavLink to="/login/admin" onClick={close} className={linkClass}>
            Admin login
          </NavLink>
        </>
      )}
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper">
      <div className="wrap flex h-16 items-center justify-between">
        <Link to="/" onClick={close} className="text-petrol">
          <Brand />
        </Link>

        <nav aria-label="Main" className="hidden gap-1 md:flex">
          {links}
        </nav>

        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          className="btn btn-quiet -mr-3 w-11 px-0 md:hidden"
        >
          {open ? <LuX className="size-5" /> : <LuMenu className="size-5" />}
        </button>
      </div>

      <div id="mobile-menu" className="reveal md:hidden" data-open={open}>
        <nav aria-label="Main">
          <div className="wrap grid gap-1 pb-4">{links}</div>
        </nav>
      </div>
    </header>
  );
}
