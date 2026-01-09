import fs from "fs";
import path from "path";
import { aggregateSales } from "../../src/services/salesAggregator";
import { makeTempDir } from "../helpers/makeTempDir";
import { writeCsv, writeCsvRows } from "../helpers/writeCsv";

describe("aggregateSales", () => {
  const tempDir = makeTempDir();

  afterAll(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  test("aggregates sample CSV correctly", async () => {
    const filePath = path.join(tempDir, "sample.csv");
    await writeCsv(
      filePath,
      ["Department Name", "Date", "Number of Sales"],
      [
        ["Electronics", "2024-01-01", "100"],
        ["Clothing", "2024-01-02", "200"],
        ["Electronics", "2024-01-03", "150"]
      ]
    );

    const result = await aggregateSales(filePath);

    expect(result.rowsProcessed).toBe(3);
    expect(result.totals.get("Electronics")).toBe(250);
    expect(result.totals.get("Clothing")).toBe(200);
  });

  test("trims headers and values", async () => {
    const filePath = path.join(tempDir, "trim.csv");
    await writeCsv(
      filePath,
      [" Department Name ", " Date ", " Number of Sales "],
      [[" Electronics ", " 2024-01-01 ", " 42 "]]
    );

    const result = await aggregateSales(filePath);

    expect(result.totals.get("Electronics")).toBe(42);
    expect(result.rowsProcessed).toBe(1);
  });

  test("skips invalid rows without throwing", async () => {
    const filePath = path.join(tempDir, "invalid.csv");
    await writeCsv(
      filePath,
      ["Department Name", "Date", "Number of Sales"],
      [
        ["", "2024-01-01", "10"],
        ["Toys", "2024-01-02", ""],
        ["Books", "2024-01-03", "not-a-number"],
        ["Games", "2024-01-04", "5"]
      ]
    );

    const result = await aggregateSales(filePath);

    expect(result.rowsProcessed).toBe(1);
    expect(result.totals.get("Games")).toBe(5);
    expect(result.totals.has("Books")).toBe(false);
  });

  test(
    "calls progress callback at threshold and end",
    async () => {
      const filePath = path.join(tempDir, "progress.csv");
      const totalRows = 60000;

      await writeCsvRows(
        filePath,
        ["Department Name", "Date", "Number of Sales"],
        totalRows,
        (index) => ["Dept", `2024-01-${index + 1}`, "1"]
      );

    const progressCalls: number[] = [];
    const result = await aggregateSales(filePath, (progress) => {
      progressCalls.push(progress.rowsProcessed);
    });

    expect(result.rowsProcessed).toBe(totalRows);
    expect(progressCalls).toContain(50000);
    expect(progressCalls[progressCalls.length - 1]).toBe(totalRows);
    },
    15000
  );
});
