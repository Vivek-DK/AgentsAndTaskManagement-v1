"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fs_1 = __importDefault(require("fs"));
const csv_parser_1 = __importDefault(require("csv-parser"));
const xlsx_1 = __importDefault(require("xlsx"));
const isBlank = (data) => Object.values(data).every((value) => String(value ?? "").trim() === "");
const parseFile = (filePath) => {
    return new Promise((resolve, reject) => {
        const results = [];
        if (filePath.toLowerCase().endsWith(".csv")) {
            let row = 1; // the header is row 1
            fs_1.default.createReadStream(filePath)
                .on("error", reject)
                .pipe((0, csv_parser_1.default)({ mapHeaders: ({ header }) => header.trim() }))
                .on("data", (data) => {
                row++;
                if (!isBlank(data))
                    results.push({ ...data, row });
            })
                .on("end", () => resolve(results))
                .on("error", reject);
        }
        else {
            const workbook = xlsx_1.default.readFile(filePath);
            const sheet = workbook.Sheets[workbook.SheetNames[0]];
            // defval keeps empty cells, so a blank Notes cell isn't read as a missing column
            const data = xlsx_1.default.utils.sheet_to_json(sheet, {
                defval: "",
            });
            resolve(data
                .filter((item) => !isBlank(item))
                .map((item) => ({ ...item, row: item.__rowNum__ + 1 })));
        }
    });
};
exports.default = parseFile;
