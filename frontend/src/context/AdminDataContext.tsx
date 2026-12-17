import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from "react";
import { getAdmins, getMyAdmin } from "../api/adminApi";
import { getAgents } from "../api/agentApi";
import { getErrorMessage } from "../api/axios";
import { getAllTasks } from "../api/taskApi";
import { Agent } from "../types/agent";
import { Task } from "../types/task";
import { User } from "../types/user";

type Data = {
  // null until first loaded
  me: User | null;
  agents: Agent[] | null;
  tasks: Task[] | null;
  admins: User[] | null;
};

type Key = keyof Data;

type AdminData = Data & {
  error: string;
  refreshing: boolean;
  refresh: (keys?: Key[]) => Promise<void>;
};

const loaders: { [K in Key]: () => Promise<Data[K]> } = {
  me: getMyAdmin,
  agents: getAgents,
  tasks: getAllTasks,
  admins: getAdmins,
};

const ALL: Key[] = ["me", "agents", "tasks", "admins"];

const AdminDataContext = createContext<AdminData | null>(null);

// One copy of the admin data for every page, so a change on one page
// (an upload, a removed agent) shows on the others straight away.
export const AdminDataProvider = ({ children }: { children: ReactNode }) => {
  const [data, setData] = useState<Data>({
    me: null,
    agents: null,
    tasks: null,
    admins: null,
  });
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async (keys: Key[] = ALL) => {
    setRefreshing(true);

    const results = await Promise.allSettled(keys.map((key) => loaders[key]()));

    const loaded: Partial<Record<Key, unknown>> = {};
    let failure = "";
    results.forEach((result, i) => {
      if (result.status === "fulfilled") loaded[keys[i]] = result.value;
      else failure = getErrorMessage(result.reason);
    });

    setData((prev) => ({ ...prev, ...loaded }) as Data);
    setError(failure);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo(
    () => ({ ...data, error, refreshing, refresh }),
    [data, error, refreshing, refresh]
  );

  return (
    <AdminDataContext.Provider value={value}>
      {children}
    </AdminDataContext.Provider>
  );
};

export const useAdminData = () => {
  const context = useContext(AdminDataContext);
  if (!context) throw new Error("AdminDataContext error");
  return context;
};
