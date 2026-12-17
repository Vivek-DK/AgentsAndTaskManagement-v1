"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.redistributeTasks = void 0;
const Task_1 = require("../models/Task");
const Agent_1 = require("../models/Agent");
const AppError_1 = require("../utils/AppError");
const rebalance_service_1 = require("./rebalance.service");
// Shares tasks again after an agent joins, or just before `leavingId` is removed.
const redistributeTasks = async (leavingId) => {
    const tasks = await Task_1.Task.find({}).sort({ _id: 1 }).select("agent status");
    if (!tasks.length)
        return;
    const agents = await Agent_1.Agent.find({
        isActive: true,
        ...(leavingId && { _id: { $ne: leavingId } }),
    })
        .sort({ _id: 1 })
        .select("_id");
    if (!agents.length) {
        throw new AppError_1.AppError("No active agents available", 400);
    }
    const agentIds = agents.map((a) => a._id.toString());
    const moves = (0, rebalance_service_1.rebalance)(tasks.map((t) => ({
        id: t._id.toString(),
        agent: String(t.agent),
        status: t.status,
    })), agentIds);
    if (!moves.size)
        return;
    const staying = new Set(agentIds);
    await Task_1.Task.bulkWrite(tasks
        .filter((t) => moves.has(t._id.toString()))
        .map((t) => ({
        updateOne: {
            filter: {
                _id: t._id,
                // Skip a task its agent called in the meantime. A leaving agent's
                // tasks always move.
                ...(staying.has(String(t.agent)) && {
                    status: { $nin: ["called", "done"] },
                }),
            },
            update: { $set: { agent: moves.get(t._id.toString()) } },
        },
    })));
};
exports.redistributeTasks = redistributeTasks;
