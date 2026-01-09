import fs from "fs";
import csvParser from "csv-parser";

export type AggregationProgress = {
  rowsProcessed: number;
  bytesProcessed: number;
};

export type AggregationResult = {
  totals: Map<string, number>;
  rowsProcessed: number;
  bytesProcessed: number;
  departments: number;
};

const DEFAULT_PROGRESS_EVERY = 50000;

export async function aggregateSales(
  filePath: string,
  onProgress?: (progress: AggregationProgress) => void,
  progressEvery: number = DEFAULT_PROGRESS_EVERY
): Promise<AggregationResult> {
  const totals = new Map<string, number>();
  let rowsProcessed = 0;
  let bytesProcessed = 0;

  const readStream = fs.createReadStream(filePath);
  readStream.on("data", (chunk) => {
    bytesProcessed += chunk.length;
  });

  const parser = csvParser({
    mapHeaders: ({ header }) => header?.trim() ?? header,
    mapValues: ({ value }) =>
      typeof value === "string" ? value.trim() : value,
  });

  await new Promise<void>((resolve, reject) => {
    readStream.on("error", (err) => reject(err));
    readStream
      .pipe(parser)
      .on("data", (row: Record<string, string>) => {
        const department = row["Department Name"]?.trim();
        const salesValue = row["Number of Sales"]?.trim();

        if (!department || salesValue === undefined || salesValue === "") {
          return;
        }

        const sales = Number(salesValue);
        if (!Number.isFinite(sales)) {
          return;
        }

        const current = totals.get(department) ?? 0;
        totals.set(department, current + sales);

        rowsProcessed += 1;
        if (onProgress && rowsProcessed % progressEvery === 0) {
          onProgress({ rowsProcessed, bytesProcessed });
        }
      })
      .on("end", () => {
        if (onProgress) {
          onProgress({ rowsProcessed, bytesProcessed });
        }
        resolve();
      })
      .on("error", (err) => reject(err));
  });

  return {
    totals,
    rowsProcessed,
    bytesProcessed,
    departments: totals.size,
  };
}
