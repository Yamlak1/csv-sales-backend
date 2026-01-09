import fs from "fs";
import path from "path";
import request from "supertest";
import { makeTempDir } from "../helpers/makeTempDir";
import { writeCsv } from "../helpers/writeCsv";

jest.setTimeout(20000);

const mockAdd = jest.fn();

jest.mock("../../src/queue/sales.queue", () => ({
  salesQueue: {
    add: (...args: unknown[]) => mockAdd(...args),
    getJob: jest.fn()
  }
}));

describe("upload route", () => {
  const tempDir = makeTempDir();
  const uploadDir = path.join(tempDir, "uploads");
  const resultDir = path.join(tempDir, "results");

  beforeAll(() => {
    process.env.NODE_ENV = "test";
    process.env.API_KEY = "testkey";
    process.env.REDIS_URL = "redis://localhost:6379";
    process.env.UPLOAD_DIR = uploadDir;
    process.env.RESULT_DIR = resultDir;
    process.env.PUBLIC_BASE_URL = "http://localhost";
    process.env.LOG_LEVEL = "silent";
  });

  afterAll(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
    jest.resetModules();
  });

  test("missing file returns 400", async () => {
    const { createApp } = await import("../../src/app");
    const app = createApp();

    await request(app)
      .post("/upload")
      .set("x-api-key", "testkey")
      .field("placeholder", "1")
      .expect(400);
  });

  test("non-csv upload returns 415", async () => {
    const { createApp } = await import("../../src/app");
    const app = createApp();

    const filePath = path.join(tempDir, "notcsv.txt");
    fs.writeFileSync(filePath, "hello", "utf8");

    await request(app)
      .post("/upload")
      .set("x-api-key", "testkey")
      .attach("file", filePath)
      .expect(415);
  });

  test("valid csv returns 202 and jobId", async () => {
    const { createApp } = await import("../../src/app");
    const app = createApp();

    const filePath = path.join(tempDir, "ok.csv");
    await writeCsv(
      filePath,
      ["Department Name", "Date", "Number of Sales"],
      [["Electronics", "2024-01-01", "100"]]
    );

    mockAdd.mockResolvedValueOnce({ id: "job-123" });

    const response = await request(app)
      .post("/upload")
      .set("x-api-key", "testkey")
      .attach("file", filePath)
      .expect(202);

    expect(response.body.jobId).toBe("job-123");
  });
});
