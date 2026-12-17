import { Task } from "../models/Task";
import { Agent } from "../models/Agent";
import { AppError } from "../utils/AppError";
import { rebalance } from "./rebalance.service";

// Shares tasks again after an agent joins, or just before `leavingId` is removed.
export const redistributeTasks = async (leavingId?: string) => {
  const tasks = await Task.find({}).sort({ _id: 1 }).select("agent status");
  if (!tasks.length) return;

  const agents = await Agent.find({
    isActive: true,
    ...(leavingId && { _id: { $ne: leavingId } }),
  })
    .sort({ _id: 1 })
    .select("_id");

  if (!agents.length) {
    throw new AppError("No active agents available", 400);
  }

  const agentIds = agents.map((a) => a._id.toString());

  const moves = rebalance(
    tasks.map((t) => ({
      id: t._id.toString(),
      agent: String(t.agent),
      status: t.status,
    })),
    agentIds
  );
  if (!moves.size) return;

  const staying = new Set(agentIds);

  await Task.bulkWrite(
    tasks
      .filter((t) => moves.has(t._id.toString()))
      .map((t) => ({
        updateOne: {
          filter: {
            _id: t._id,
            // Skip a task its agent called in the meantime. A leaving agent's
            // tasks always move.
            ...(staying.has(String(t.agent)) && {
              status: { $nin: ["called", "done"] as const },
            }),
          },
          update: { $set: { agent: moves.get(t._id.toString())! } },
        },
      })) as any
  );
};
