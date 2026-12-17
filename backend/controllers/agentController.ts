import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { Agent } from "../models/Agent";
import { User } from "../models/User";
import { Task } from "../models/Task";
import { redistributeTasks } from "../services/taskRedistribution.service";
import { asyncHandler } from "../utils/asyncHandler";
import { AppError } from "../utils/AppError";
import mongoose from "mongoose";

// add agent
export const addAgent = asyncHandler(async (req: Request, res: Response) => {
  const { name, email, mobile, password } = req.body;

  const existingAgent = await Agent.findOne({ email });
  const existingUser = await User.findOne({ email });

  // A login with no agent behind it was left over by an earlier removal.
  const isLeftoverLogin = existingUser?.role === "agent" && !existingAgent;

  if (existingAgent || (existingUser && !isLeftoverLogin)) {
    throw new AppError("Email already exists", 400);
  }

  const mobileExists = await Agent.findOne({ mobile });

  if (mobileExists) {
    throw new AppError("Mobile already exists", 400);
  }

  if (isLeftoverLogin) {
    await existingUser.deleteOne();
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  await User.create({
    email,
    mobile,
    password: hashedPassword,
    role: "agent",
  });

  const agent = await Agent.create({
    name,
    email,
    mobile,
    password: hashedPassword,
  });

  // give the new agent a share of the tasks nobody has called yet
  await redistributeTasks();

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
export const getAgents = asyncHandler(async (_req: Request, res: Response) => {
  const agents = await Agent.find({ isActive: true })
    .select("-password")
    .sort({ createdAt: -1 });

  res.json(agents);
});

// get all tasks (admin)
  export const getTasks = asyncHandler(async (_req: Request, res: Response) => {
    const tasks = await Task.find()
      .populate("agent", "name email")
      .sort({ createdAt: -1 });

    res.json(tasks);
  });

// get logged-in agent profile
export const getMyProfile = asyncHandler(
  async (req: Request, res: Response) => {
    const currentUser = req.user;

    if (!currentUser) {
      throw new AppError("Not authorized", 401);
    }

    const agent = await Agent.findOne({
      email: currentUser.email,
    }).select("-password");

    if (!agent) {
      throw new AppError("Agent not found", 404);
    }

    res.status(200).json(agent);
  }
);

// deactivate agent + redistribute tasks + DELETE
export const deactivateAgent = asyncHandler(
  async (req: Request, res: Response) => {
    const id = req.params.id as string;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError("Invalid agent id", 400);
    }

    const agent = await Agent.findById(id);

    if (!agent) {
      throw new AppError("Agent not found", 404);
    }

    // The last agent can't go while tasks still need an owner.
    const otherAgents = await Agent.countDocuments({
      _id: { $ne: agent._id },
      isActive: true,
    });

    if (!otherAgents && (await Task.exists({}))) {
      throw new AppError(
        "This is the only agent and there are tasks assigned. Add another agent or delete the tasks first.",
        400
      );
    }

    // Hand their tasks over first, so a failure can't leave tasks without an owner.
    await redistributeTasks(id);

    // The login is a separate record with its own id, so match it by email.
    await agent.deleteOne();
    await User.deleteOne({ email: agent.email, role: "agent" });

    res.json({
      message: "Agent deleted and tasks redistributed",
    });
  }
);