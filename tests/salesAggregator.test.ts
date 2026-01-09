import fs from "fs";
import os from "os";
import path from "path";
import { aggregateSales } from "../src/services/salesAggregator";

test("aggregateSales sums totals per department", async () => {
  const csvContent = [
    "Department Name,Date,Number of Sales",
    "Electronics,2024-01-01,100",
    "Furniture,2024-01-02,75",
    "Electronics,2024-01-03,150"
  ].join("\n");

  const tempPath = path.join(os.tmpdir(), `sales-${Date.now()}.csv`);
  fs.writeFileSync(tempPath, csvContent, "utf8");

  const result = await aggregateSales(tempPath);

  expect(result.rowsProcessed).toBe(3);
  expect(result.departments).toBe(2);
  expect(result.bytesProcessed).toBeGreaterThan(0);
  expect(result.totals.get("Electronics")).toBe(250);
  expect(result.totals.get("Furniture")).toBe(75);

  fs.unlinkSync(tempPath);
});
