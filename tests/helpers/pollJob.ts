import request from "supertest";
import type { SuperTest, Test } from "supertest";

type JobProgress = {
  rowsProcessed: number;
  bytesProcessed: number;
};

type JobResult = {
  resultId: string;
  downloadUrl: string;
  metrics: {
    ms: number;
    rowsProcessed: number;
    departments: number;
    bytesProcessed: number;
  };
};

type JobResponse = {
  jobId: string;
  state: string;
  progress: number | JobProgress;
  result?: JobResult;
  error?: string;
};

type RequestClient = SuperTest<Test> | ReturnType<typeof request>;

export async function pollJob(
  request: RequestClient,
  jobId: string,
  apiKey: string,
  timeoutMs = 20000,
  intervalMs = 500
): Promise<JobResponse> {
  const start = Date.now();

  while (Date.now() - start < timeoutMs) {
    const response = await request
      .get(`/jobs/${jobId}`)
      .set("x-api-key", apiKey);

    if (response.status !== 200) {
      throw new Error(`Unexpected status: ${response.status}`);
    }

    const payload = response.body as JobResponse;
    if (payload.state === "completed" || payload.state === "failed") {
      return payload;
    }

    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }

  throw new Error("Timed out waiting for job completion");
}
