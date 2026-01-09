import path from "path";
import { mkdirSync } from "fs";
import { v4 as uuidv4 } from "uuid";
import { env } from "../config/env";

export function createResultFilePath(): { resultId: string; resultPath: string } {
  mkdirSync(env.RESULT_DIR, { recursive: true });
  const resultId = uuidv4();
  const resultPath = path.join(env.RESULT_DIR, `${resultId}.csv`);
  return { resultId, resultPath };
}
