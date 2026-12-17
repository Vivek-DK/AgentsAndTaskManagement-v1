import fs from "fs";
import csv from "csv-parser";
import xlsx from "xlsx";

export type ParsedRow = {
  FirstName?: unknown;
  Phone?: unknown;
  Notes?: unknown;

  // line number as the admin sees it in the spreadsheet
  row: number;
};

const isBlank = (data: object) =>
  Object.values(data).every((value) => String(value ?? "").trim() === "");

const parseFile = (filePath: string): Promise<ParsedRow[]> => {
  return new Promise((resolve, reject) => {
    const results: ParsedRow[] = [];

    if (filePath.toLowerCase().endsWith(".csv")) {
      let row = 1; // the header is row 1

      fs.createReadStream(filePath)
        .on("error", reject)
        .pipe(csv({ mapHeaders: ({ header }) => header.trim() }))
        .on("data", (data: object) => {
          row++;
          if (!isBlank(data)) results.push({ ...data, row });
        })
        .on("end", () => resolve(results))
        .on("error", reject);
    } else {
      const workbook = xlsx.readFile(filePath);
      const sheet = workbook.Sheets[workbook.SheetNames[0]];

      // defval keeps empty cells, so a blank Notes cell isn't read as a missing column
      const data = xlsx.utils.sheet_to_json<{ __rowNum__: number }>(sheet, {
        defval: "",
      });

      resolve(
        data
          .filter((item) => !isBlank(item))
          .map((item) => ({ ...item, row: item.__rowNum__ + 1 }))
      );
    }
  });
};

export default parseFile;
