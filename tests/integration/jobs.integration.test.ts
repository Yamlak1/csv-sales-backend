import fs from "fs";
import path from "path";
import request from "supertest";
import { makeTempDir } from "../helpers/makeTempDir";

const mockGetJob = jest.fn();

jest.mock("../../src/queue/sales.queue", () => ({
  salesQueue: {
    add: jest.fn(),
    getJob: (...args: unknown[]) => mockGetJob(...args)
  }
}));

describe("jobs route", () => {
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

  test("unknown job returns 404", async () => {
    mockGetJob.mockResolvedValueOnce(null);

    const { createApp } = await import("../../src/app");
    const app = createApp();

    await request(app)
      .get("/jobs/unknown")
      .set("x-api-key", "testkey")
      .expect(404);
  });
});
