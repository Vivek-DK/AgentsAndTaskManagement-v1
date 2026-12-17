import Joi from "joi";
import { TASK_STATUSES } from "../models/Task";

export const taskSchema = Joi.object({
  FirstName: Joi.string().required(),
  Phone: Joi.string().pattern(/^[0-9]{10}$/).required(),
  Notes: Joi.string().allow(""),
});

export const taskStatusSchema = Joi.object({
  status: Joi.string()
    .valid(...TASK_STATUSES)
    .required(),
});
