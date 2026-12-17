import axios, { AxiosRequestConfig } from "axios";

export class ApiError extends Error {
  status?: number;
  data?: any;

  constructor(message: string, status?: number, data?: any) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

export const getErrorMessage = (err: unknown) =>
  err instanceof Error ? err.message : "Something went wrong. Try again.";

// AuthContext registers here so an expired session logs the user out.
let onSessionExpired: (() => void) | null = null;

export const setSessionExpiredHandler = (handler: (() => void) | null) => {
  onSessionExpired = handler;
};

const api = axios.create({
  // Locally, /api is proxied to the backend by vite.config.js
  baseURL: import.meta.env.VITE_API_URL || "/api",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers.set("Authorization", `Bearer ${token}`);
  }

  return config;
});

const describe = (status: number | undefined, data: any) => {
  if (!status) {
    return "Can't reach the server. Check your connection and try again.";
  }
  if (data?.message) return data.message;
  if (status === 429) {
    return "Too many requests. Wait a few minutes and try again.";
  }
  return "Something went wrong on the server. Try again.";
};

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status;
    const data = error.response?.data;

    // A 401 from the login form means a wrong password, not an expired session.
    if (status === 401 && !error.config?.url?.startsWith("/auth/")) {
      onSessionExpired?.();
    }

    return Promise.reject(new ApiError(describe(status, data), status, data));
  }
);

export type Api = {
  get<T>(url: string, config?: AxiosRequestConfig): Promise<T>;
  post<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T>;
  put<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T>;
  patch<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T>;
  delete<T>(url: string, config?: AxiosRequestConfig): Promise<T>;
};

export default api as unknown as Api;
