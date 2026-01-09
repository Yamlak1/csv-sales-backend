import fs from "fs";
import path from "path";
import { makeTempDir } from "../helpers/makeTempDir";

describe("fileStore", () => {
  const tempDir = makeTempDir();

  beforeAll(() => {
    process.env.NODE_ENV = "test";
    process.env.API_KEY = "testkey";
    process.env.REDIS_URL = "redis://localhost:6379";
    process.env.UPLOAD_DIR = path.join(tempDir, "uploads");
    process.env.RESULT_DIR = path.join(tempDir, "results");
    process.env.PUBLIC_BASE_URL = "http://localhost";
    process.env.LOG_LEVEL = "silent";
  });

  afterAll(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  test("produces unique result ids and csv filenames", async () => {
    jest.resetModules();
    const { createResultFilePath } = await import("../../src/services/fileStore");

    const first = createResultFilePath();
    const second = createResultFilePath();

    expect(first.resultId).not.toBe(second.resultId);
    expect(first.resultPath).toMatch(/\.csv$/);
    expect(second.resultPath).toMatch(/\.csv$/);
  });
});
