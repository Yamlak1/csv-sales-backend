import fs from "fs";
import path from "path";
import { writeCsv } from "../../src/services/csvWriter";
import { makeTempDir } from "../helpers/makeTempDir";

describe("csvWriter", () => {
  const tempDir = makeTempDir();

  afterAll(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  test("writes header and all departments", async () => {
    const filePath = path.join(tempDir, "out.csv");
    const totals = new Map<string, number>([
      ["Electronics", 250],
      ["Clothing", 200]
    ]);

    await writeCsv(filePath, totals);

    const content = fs.readFileSync(filePath, "utf8").trim().split(/\r?\n/);
    expect(content[0]).toBe("Department Name,Total Number of Sales");
    expect(content).toContain("Electronics,250");
    expect(content).toContain("Clothing,200");
  });

  test("escapes commas and quotes", async () => {
    const filePath = path.join(tempDir, "escape.csv");
    const totals = new Map<string, number>([
      ["Sales, East", 10],
      ["R&D \"Innovation\"", 5]
    ]);

    await writeCsv(filePath, totals);

    const content = fs.readFileSync(filePath, "utf8");
    expect(content).toContain("\"Sales, East\",10");
    expect(content).toContain("\"R&D \"\"Innovation\"\"\",5");
  });
});
