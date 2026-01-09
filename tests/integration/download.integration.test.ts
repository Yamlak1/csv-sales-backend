import fs from "fs";
import path from "path";
import request from "supertest";
import { makeTempDir } from "../helpers/makeTempDir";

jest.setTimeout(20000);

jest.mock("../../src/queue/sales.queue", () => ({
  salesQueue: {
    add: jest.fn(),
    getJob: jest.fn()
  }
}));

describe("download route", () => {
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
    jest.resetModules();
  });

  test("unknown result id returns 404", async () => {
    const { createApp } = await import("../../src/app");
    const app = createApp();

    await request(app)
      .get("/download/missing")
      .set("x-api-key", "testkey")
      .expect(404);
  });
});
