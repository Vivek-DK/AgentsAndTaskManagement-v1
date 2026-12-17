"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deactivateAgent = exports.getMyProfile = exports.getTasks = exports.getAgents = exports.addAgent = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const Agent_1 = require("../models/Agent");
const User_1 = require("../models/User");
const Task_1 = require("../models/Task");
const taskRedistribution_service_1 = require("../services/taskRedistribution.service");
const asyncHandler_1 = require("../utils/asyncHandler");
const AppError_1 = require("../utils/AppError");
const mongoose_1 = __importDefault(require("mongoose"));
// add agent
exports.addAgent = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { name, email, mobile, password } = req.body;
    const existingAgent = await Agent_1.Agent.findOne({ email });
    const existingUser = await User_1.User.findOne({ email });
    // A login with no agent behind it was left over by an earlier removal.
    const isLeftoverLogin = existingUser?.role === "agent" && !existingAgent;
    if (existingAgent || (existingUser && !isLeftoverLogin)) {
        throw new AppError_1.AppError("Email already exists", 400);
    }
    const mobileExists = await Agent_1.Agent.findOne({ mobile });
    if (mobileExists) {
        throw new AppError_1.AppError("Mobile already exists", 400);
    }
    if (isLeftoverLogin) {
        await existingUser.deleteOne();
    }
    const hashedPassword = await bcryptjs_1.default.hash(password, 10);
    await User_1.User.create({
        email,
        mobile,
        password: hashedPassword,
        role: "agent",
    });
    const agent = await Agent_1.Agent.create({
        name,
        email,
        mobile,
        password: hashedPassword,
    });
    // give the new agent a share of the tasks nobody has called yet
    await (0, taskRedistribution_service_1.redistributeTasks)();
    res.status(201).json({
        message: "Agent created successfully",
        agent: {
            _id: agent._id,
            name: agent.name,
            email: agent.email,
            mobile: agent.mobile,
        },
    });
});
// get agents
exports.getAgents = (0, asyncHandler_1.asyncHandler)(async (_req, res) => {
    const agents = await Agent_1.Agent.find({ isActive: true })
        .select("-password")
        .sort({ createdAt: -1 });
    res.json(agents);
});
// get all tasks (admin)
exports.getTasks = (0, asyncHandler_1.asyncHandler)(async (_req, res) => {
    const tasks = await Task_1.Task.find()
        .populate("agent", "name email")
        .sort({ createdAt: -1 });
    res.json(tasks);
});
// get logged-in agent profile
exports.getMyProfile = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const currentUser = req.user;
    if (!currentUser) {
        throw new AppError_1.AppError("Not authorized", 401);
    }
    const agent = await Agent_1.Agent.findOne({
        email: currentUser.email,
    }).select("-password");
    if (!agent) {
        throw new AppError_1.AppError("Agent not found", 404);
    }
    res.status(200).json(agent);
});
// deactivate agent + redistribute tasks + DELETE
exports.deactivateAgent = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const id = req.params.id;
    if (!mongoose_1.default.Types.ObjectId.isValid(id)) {
        throw new AppError_1.AppError("Invalid agent id", 400);
    }
    const agent = await Agent_1.Agent.findById(id);
    if (!agent) {
        throw new AppError_1.AppError("Agent not found", 404);
    }
    // The last agent can't go while tasks still need an owner.
    const otherAgents = await Agent_1.Agent.countDocuments({
        _id: { $ne: agent._id },
        isActive: true,
    });
    if (!otherAgents && (await Task_1.Task.exists({}))) {
        throw new AppError_1.AppError("This is the only agent and there are tasks assigned. Add another agent or delete the tasks first.", 400);
    }
    // Hand their tasks over first, so a failure can't leave tasks without an owner.
    await (0, taskRedistribution_service_1.redistributeTasks)(id);
    // The login is a separate record with its own id, so match it by email.
    await agent.deleteOne();
    await User_1.User.deleteOne({ email: agent.email, role: "agent" });
    res.json({
        message: "Agent deleted and tasks redistributed",
    });
});
