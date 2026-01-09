import fs from "fs";
import path from "path";
import request from "supertest";
import { spawnSync } from "child_process";
import { makeTempDir } from "../helpers/makeTempDir";
import { writeCsv } from "../helpers/writeCsv";
import { pollJob } from "../helpers/pollJob";

const redisCheck = spawnSync(
  "node",
  [
    "-e",
    "const net=require('net');" +
      "const url=process.env.REDIS_URL||'';" +
      "let host=process.env.REDIS_HOST||'127.0.0.1';" +
      "let port=parseInt(process.env.REDIS_PORT||'6379',10);" +
      "if(url){const m=/redis:\/\/([^:]+):(\\d+)/.exec(url);" +
      "if(m){host=m[1];port=parseInt(m[2],10);}}" +
      "const socket=net.createConnection({host,port});" +
      "const timer=setTimeout(()=>{socket.destroy();process.exit(1);},500);" +
      "socket.on('connect',()=>{clearTimeout(timer);socket.end();process.exit(0);});" +
      "socket.on('error',()=>{clearTimeout(timer);process.exit(1);});"
  ],
  { env: process.env }
);

const redisAvailable = redisCheck.status === 0;
if (!redisAvailable) {
  console.warn("Redis not available, skipping e2e tests.");
}

const describeMaybe = redisAvailable ? describe : describe.skip;

describeMaybe("e2e flow", () => {
  jest.setTimeout(30000);

  const tempDir = makeTempDir();
  const uploadDir = path.join(tempDir, "uploads");
  const resultDir = path.join(tempDir, "results");
  let worker: import("bullmq").Worker | null = null;

  beforeAll(async () => {
    process.env.NODE_ENV = "test";
    process.env.API_KEY = "testkey";
    process.env.REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";
    process.env.UPLOAD_DIR = uploadDir;
    process.env.RESULT_DIR = resultDir;
    process.env.PUBLIC_BASE_URL = "http://localhost";
    process.env.LOG_LEVEL = "silent";

    const { mkdirSync } = await import("fs");
    mkdirSync(uploadDir, { recursive: true });
    mkdirSync(resultDir, { recursive: true });

    const { startTestWorker } = await import("../helpers/startTestWorker");
    worker = startTestWorker();
  });

  afterAll(async () => {
    if (worker) {
      await worker.close();
    }

    const { salesQueue } = await import("../../src/queue/sales.queue");
    const { connection } = await import("../../src/queue/connection");

    await salesQueue.close();
    await connection.quit();

    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  test("full upload -> job -> download flow", async () => {
    const { createApp } = await import("../../src/app");
    const app = createApp();

    const filePath = path.join(tempDir, "upload.csv");
    await writeCsv(
      filePath,
      ["Department Name", "Date", "Number of Sales"],
      [
        ["Electronics", "2024-01-01", "100"],
        ["Electronics", "2024-01-02", "50"],
        ["Clothing", "2024-01-03", "25"]
      ]
    );

    const uploadResponse = await request(app)
      .post("/upload")
      .set("x-api-key", "testkey")
      .attach("file", filePath)
      .expect(202);

    const jobId = uploadResponse.body.jobId as string;
    expect(jobId).toBeTruthy();

    const job = await pollJob(request(app), jobId, "testkey");

    expect(job.state).toBe("completed");
    expect(job.result?.downloadUrl).toContain(`/download/${job.result?.resultId}`);
    expect(job.result?.metrics.rowsProcessed).toBe(3);
    expect(job.result?.metrics.departments).toBe(2);
    expect(job.result?.metrics.bytesProcessed).toBeGreaterThan(0);

    const downloadResponse = await request(app)
      .get(`/download/${job.result?.resultId}`)
      .set("x-api-key", "testkey")
      .expect(200);

    const body = downloadResponse.text.trim().split(/\r?\n/);
    expect(body[0]).toBe("Department Name,Total Number of Sales");
    expect(body).toContain("Electronics,150");
    expect(body).toContain("Clothing,25");
  });

  test("jobs with missing upload path fail", async () => {
    const { createApp } = await import("../../src/app");
    const app = createApp();
    const { salesQueue } = await import("../../src/queue/sales.queue");

    const job = await salesQueue.add("process", {
      uploadPath: path.join(tempDir, "missing.csv"),
      originalName: "missing.csv",
      uploadBytes: 0
    });

    const jobResult = await pollJob(request(app), String(job.id), "testkey");
    expect(jobResult.state).toBe("failed");
    expect(jobResult.error).toBeTruthy();
  });
});
