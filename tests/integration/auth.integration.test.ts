import fs from "fs";
import request from "supertest";
import path from "path";
import { makeTempDir } from "../helpers/makeTempDir";

jest.setTimeout(20000);

jest.mock("../../src/queue/sales.queue", () => ({
  salesQueue: {
    add: jest.fn(),
    getJob: jest.fn()
  }
}));

describe("auth middleware", () => {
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

  test("requires x-api-key for protected routes", async () => {
    const { createApp } = await import("../../src/app");
    const app = createApp();

    await request(app).post("/upload").field("placeholder", "1").expect(401);
    await request(app).get("/jobs/123").expect(401);
    await request(app).get("/download/abc").expect(401);
  });
});
