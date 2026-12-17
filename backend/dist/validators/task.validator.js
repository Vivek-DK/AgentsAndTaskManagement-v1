"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.taskStatusSchema = exports.taskSchema = void 0;
const joi_1 = __importDefault(require("joi"));
const Task_1 = require("../models/Task");
exports.taskSchema = joi_1.default.object({
    FirstName: joi_1.default.string().required(),
    Phone: joi_1.default.string().pattern(/^[0-9]{10}$/).required(),
    Notes: joi_1.default.string().allow(""),
});
exports.taskStatusSchema = joi_1.default.object({
    status: joi_1.default.string()
        .valid(...Task_1.TASK_STATUSES)
        .required(),
});
