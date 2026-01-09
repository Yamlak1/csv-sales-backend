import { Worker } from "bullmq";
import { env } from "../../src/config/env";
import { connection } from "../../src/queue/connection";
import { aggregateSales } from "../../src/services/salesAggregator";
import { writeCsv } from "../../src/services/csvWriter";
import { createResultFilePath } from "../../src/services/fileStore";

type SalesJobData = {
  uploadPath: string;
  originalName: string;
  uploadBytes: number;
};

export function startTestWorker() {
  const worker = new Worker<SalesJobData>(
    "sales-csv",
    async (job) => {
      const start = process.hrtime.bigint();
      const aggregation = await aggregateSales(job.data.uploadPath, (progress) => {
        job.updateProgress(progress);
      });

      const { resultId, resultPath } = createResultFilePath();
      await writeCsv(resultPath, aggregation.totals);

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
      concurrency: 1
    }
  );

  return worker;
}
