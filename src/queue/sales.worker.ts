import "dotenv/config";
import { Worker } from "bullmq";
import { env } from "../config/env";
import { connection } from "./connection";
import { aggregateSales } from "../services/salesAggregator";
import { writeCsv } from "../services/csvWriter";
import { createResultFilePath } from "../services/fileStore";

type SalesJobData = {
  uploadPath: string;
  originalName: string;
  uploadBytes: number;
};

const worker = new Worker<SalesJobData>(
  "sales-csv",
  async (job) => {
    const start = process.hrtime.bigint();

    const aggregation = await aggregateSales(job.data.uploadPath, (progress) => {
      job.updateProgress(progress);
    });

    const { resultId, resultPath } = createResultFilePath();
    await writeCsv(resultPath, aggregation.totals);

    // Optional cleanup: fs.unlinkSync(job.data.uploadPath);

    const ms = Number(process.hrtime.bigint() - start) / 1_000_000;
    const downloadUrl = `${env.PUBLIC_BASE_URL.replace(/\/$/, "")}/download/${resultId}`;

    return {
      resultId,
      downloadUrl,
      metrics: {
        ms,
        rowsProcessed: aggregation.rowsProcessed,
        departments: aggregation.departments,
        bytesProcessed: aggregation.bytesProcessed
      }
    };
  },
  {
    connection,
    concurrency: env.WORKER_CONCURRENCY
  }
);

worker.on("failed", (job, err) => {
  console.error(`Job ${job?.id ?? "unknown"} failed: ${err.message}`);
});

console.log(`Worker listening with concurrency ${env.WORKER_CONCURRENCY}`);
