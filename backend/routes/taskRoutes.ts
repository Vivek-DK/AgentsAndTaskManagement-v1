import { Router } from "express";
import {
  getMyTasks,
  getTasksByAgentId,
  updateTaskStatus,
  deleteTask,
  deleteAllTasks,
} from "../controllers/taskController";

import { protect } from "../middleware/authMiddleware";
import authorize from "../middleware/authorize";
import { validate } from "../middleware/validate";
import { taskStatusSchema } from "../validators/task.validator";

const router = Router();

router.get("/my-tasks", protect, authorize("agent"), getMyTasks);

router.get(
  "/agent/:agentId",
  protect,
  authorize("admin"),
  getTasksByAgentId
);

router.patch(
  "/:id/status",
  protect,
  authorize("agent"),
  validate(taskStatusSchema),
  updateTaskStatus
);

router.delete(
  "/:id", 
  protect, 
  authorize("admin"), 
  deleteTask
);

router.delete(
  "/", 
  protect, 
  authorize("admin"), 
  deleteAllTasks
);

export default router;