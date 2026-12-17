import { Agent } from "./agent";

export type TaskStatus = "pending" | "called" | "done";

export type Task = {
  _id: string;

  FirstName: string;
  Phone: string;
  Notes?: string;

  // missing on tasks created before statuses existed
  status?: TaskStatus;

  agent: string | Agent | null;

  createdAt: string;
  updatedAt: string;
};

