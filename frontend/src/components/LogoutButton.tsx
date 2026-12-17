import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LuLogOut } from "react-icons/lu";
import { useAuth } from "../context/AuthContext";
import { ConfirmDialog } from "./ui";

export default function LogoutButton({ className = "" }) {
  const navigate = useNavigate();
  const { role, logout } = useAuth();
  const [open, setOpen] = useState(false);

  const confirm = () => {
    setOpen(false);
    logout();
    navigate(`/login/${role || "admin"}`);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`btn btn-quiet ${className}`}
      >
        <LuLogOut className="size-4" aria-hidden="true" />
        Log out
      </button>

      <ConfirmDialog
        open={open}
        title="Log out?"
        action="Log out"
        onConfirm={confirm}
        onClose={() => setOpen(false)}
      >
        You'll need your email and password to log in again.
      </ConfirmDialog>
    </>
  );
}
