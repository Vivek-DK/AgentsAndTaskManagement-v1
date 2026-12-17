import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from "react";
import { setSessionExpiredHandler } from "../api/axios";
import { UserRole } from "../types/user";

// Why the last session ended, so the login page can say so.
type Notice = "logged-out" | "expired" | null;

type Auth = {
  token: string | null;
  role: UserRole | null;
  notice: Notice;
  login: (token: string, role: UserRole) => void;
  logout: (notice?: Notice) => void;
  clearNotice: () => void;
};

const AuthContext = createContext<Auth | null>(null);

// safe role parsing
const getStoredRole = (): UserRole | null => {
  const r = localStorage.getItem("role");
  return r === "admin" || r === "agent" ? r : null;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem("token")
  );
  const [role, setRole] = useState<UserRole | null>(getStoredRole);
  const [notice, setNotice] = useState<Notice>(null);

  const login = useCallback((token: string, role: UserRole) => {
    localStorage.setItem("token", token);
    localStorage.setItem("role", role);
    setToken(token);
    setRole(role);
    setNotice(null);
  }, []);

  const logout = useCallback((notice: Notice = "logged-out") => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    setToken(null);
    setRole(null);
    setNotice(notice);
  }, []);

  const clearNotice = useCallback(() => setNotice(null), []);

  useEffect(() => {
    setSessionExpiredHandler(() => logout("expired"));
    return () => setSessionExpiredHandler(null);
  }, [logout]);

  // Follow a login or logout made in another tab of the same browser.
  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.key && e.key !== "token" && e.key !== "role") return;
      setToken(localStorage.getItem("token"));
      setRole(getStoredRole());
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const value = useMemo(
    () => ({ token, role, notice, login, logout, clearNotice }),
    [token, role, notice, login, logout, clearNotice]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("AuthContext error");
  return context;
};
