import fs from "fs";
import os from "os";
import path from "path";

export function makeTempDir(prefix = "csv-sales-test-"): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}
