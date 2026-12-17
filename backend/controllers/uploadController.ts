import { Request, Response } from "express";
import fs from "fs";
import parseFile, { ParsedRow } from "../utils/fileParser";
import distributeTasks from "../services/distributionService";
import { Agent } from "../models/Agent";
import { Task } from "../models/Task";
import { taskSchema } from "../validators/task.validator";
import { asyncHandler } from "../utils/asyncHandler";
import { AppError } from "../utils/AppError";

type ParsedTask = {
  FirstName: string;
  Phone: string;
  Notes?: string;
};

type RowError = {
  row: number;
  name: string;
  reason: string;
};

const MAX_REPORTED_ERRORS = 100;

// Excel can save a long number to CSV as 9.88E+09, which drops its last digits.
const SCIENTIFIC = /^\d(?:\.(\d+))?e\+?(\d+)$/i;

const hasLostDigits = (phone: string): boolean => {
  const match = phone.match(SCIENTIFIC);
  if (!match) return false;
  return (match[1] || "").length < Number(match[2]);
};

const normalizeTask = (item: ParsedRow): ParsedTask => {
  let phone = String(item.Phone ?? "").trim();

  // Every digit is still there (9.876543210E+09), so it is safe to expand.
  if (SCIENTIFIC.test(phone)) {
    phone = Number(phone).toFixed(0);
  }

  phone = phone.replace(/\D/g, "");

  // +91 98765 43210 is the same number with India's country code
  if (/^91\d{10}$/.test(phone)) {
    phone = phone.slice(2);
  }

  return {
    FirstName: String(item.FirstName ?? "").trim(),
    Phone: phone,
    Notes: String(item.Notes ?? "").trim(),
  };
};

// Returns why a row can't be imported, or null when it is fine.
const findProblem = (raw: ParsedRow, item: ParsedTask): string | null => {
  const phone = String(raw.Phone ?? "").trim();

  if (hasLostDigits(phone)) {
    return "Excel shortened this phone number. Format the column as Text and export again.";
  }

  if (/[^\d\s()+.-]/.test(phone) && !SCIENTIFIC.test(phone)) {
    return "Phone can only contain numbers";
  }

  const { error } = taskSchema.validate(item);
  if (!error) return null;

  return error.details[0].path[0] === "FirstName"
    ? "FirstName is missing"
    : "Phone must be 10 digits";
};

export const uploadAndDistribute = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.file) {
      throw new AppError("File is required", 400);
    }

    const filePath = req.file.path;

    try {
      // 🔥 validate extension
      const allowedExtensions = [".csv", ".xlsx", ".xls"];
      const isValidFile = allowedExtensions.some((ext) =>
        req.file!.originalname.toLowerCase().endsWith(ext)
      );

      if (!isValidFile) {
        throw new AppError("Only CSV, XLSX or XLS files are allowed", 400);
      }

      // 🔥 parse file
      const data = await parseFile(filePath).catch(() => {
        throw new AppError(
          "This file can't be read. It may be damaged or password protected.",
          400
        );
      });

      if (!data.length) {
        throw new AppError("File is empty", 400);
      }

      // 🔥 validate headers
      const requiredHeaders = ["FirstName", "Phone", "Notes"];
      const fileHeaders = Object.keys(data[0]);

      const isValidHeaders = requiredHeaders.every((h) =>
        fileHeaders.includes(h)
      );

      if (!isValidHeaders) {
        throw new AppError(
          "Invalid format. Required headers: FirstName, Phone, Notes",
          400
        );
      }

      // normalize + validate every row
      const cleanedData: ParsedTask[] = [];
      const rowErrors: RowError[] = [];

      const items = data.map((raw) => ({ raw, item: normalizeTask(raw) }));

      // who already has each phone number
      const existing = await Task.find({
        Phone: { $in: items.map(({ item }) => item.Phone) },
      })
        .select("Phone agent")
        .populate<{ agent: { name: string } | null }>("agent", "name");
      const ownerOf = new Map(
        existing.map((t) => [t.Phone, t.agent?.name ?? "another agent"])
      );
      const rowOf = new Map<string, number>();

      for (const { raw, item } of items) {
        let reason = findProblem(raw, item);

        if (!reason && ownerOf.has(item.Phone)) {
          reason = `Already a task, assigned to ${ownerOf.get(item.Phone)}`;
        } else if (!reason && rowOf.has(item.Phone)) {
          reason = `Same phone number as row ${rowOf.get(item.Phone)}`;
        }

        if (reason) {
          rowErrors.push({ row: raw.row, name: item.FirstName, reason });
        } else {
          rowOf.set(item.Phone, raw.row);
          cleanedData.push(item);
        }
      }

      // Nothing is imported until the admin chooses to skip the bad rows.
      const skipInvalid = req.body?.skipInvalid === "true";

      if (rowErrors.length && (!skipInvalid || !cleanedData.length)) {
        return res.status(400).json({
          message: `${rowErrors.length} of ${data.length} rows can't be imported`,
          rowErrors: rowErrors.slice(0, MAX_REPORTED_ERRORS),
          errorCount: rowErrors.length,
          validCount: cleanedData.length,
        });
      }

      // 🔥 fetch active agents
      const agents = await Agent.find({ isActive: true }).lean();

      if (!agents.length) {
        throw new AppError("No active agents available", 400);
      }

      // Leftover tasks go to the first agents in the list, so put the agents
      // with the fewest open tasks first. Otherwise the same people get the extra
      // task on every upload.
      const loads = await Task.aggregate<{ _id: unknown; count: number }>([
        { $match: { status: { $ne: "done" } } },
        { $group: { _id: "$agent", count: { $sum: 1 } } },
      ]);
      const loadOf = new Map(loads.map((l) => [String(l._id), l.count]));
      agents.sort(
        (a, b) =>
          (loadOf.get(String(a._id)) ?? 0) - (loadOf.get(String(b._id)) ?? 0)
      );

      // 🔥 distribute tasks
      const distributedData = distributeTasks(cleanedData, agents);

      const tasksToInsert = distributedData.map((task) => ({
        FirstName: task.FirstName,
        Phone: task.Phone,
        Notes: task.Notes,
        agent: task.agent,
      }));

      // 🔥 bulk insert
      await Task.insertMany(tasksToInsert);

      res.json({
        message: "Tasks distributed successfully",
        totalTasks: tasksToInsert.length,
        skipped: rowErrors.length,
      });
    } finally {
      // 🔥 ALWAYS CLEAN FILE (safe cleanup)
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
  }
);