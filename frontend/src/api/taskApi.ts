import api from "./axios";
import { Task, TaskStatus } from "../types/task";

// get tasks for logged-in agent
export const getMyTasks = async (): Promise<Task[]> => {
  return await api.get<Task[]>("/tasks/my-tasks");
};

// get all tasks (admin)
export const getAllTasks = async (): Promise<Task[]> => {
  return await api.get<Task[]>("/upload/tasks");
};

// agent sets the status of their own task
export const setTaskStatus = async (id: string, status: TaskStatus) => {
  return await api.patch<{ message: string }>(`/tasks/${id}/status`, {
    status,
  });
};

// delete single task
export const deleteTaskById = async (id: string) => {
  return await api.delete<{ message: string }>(`/tasks/${id}`);
};

// delete all tasks
export const deleteAllTasksApi = async () => {
  return await api.delete<{ message: string }>("/tasks");
};

export type RowError = { row: number; name: string; reason: string };

export type UploadResult = {
  message: string;
  totalTasks: number;
  skipped: number;
};

// body of the 400 response when some rows can't be imported
export type UploadProblems = {
  message: string;
  rowErrors: RowError[];
  errorCount: number;
  validCount: number;
};

// upload & distribute tasks
export const uploadTasks = async (
  file: File,
  skipInvalid: boolean,
  onProgress?: (percent: number) => void
) => {
  const formData = new FormData();
  formData.append("skipInvalid", String(skipInvalid));
  formData.append("file", file);

  return await api.post<UploadResult>("/upload", formData, {
    onUploadProgress: (event) => {
      if (!event.total) return;
      onProgress?.(Math.round((event.loaded * 100) / event.total));
    },
  });
};
