import express from "express";
import cors from "cors";
import helmet from "helmet";
import pinoHttp from "pino-http";
import { env } from "./config/env";
import { uploadRouter } from "./routes/upload.routes";
import { jobsRouter } from "./routes/jobs.routes";
import { downloadRouter } from "./routes/download.routes";
import { errorHandler } from "./middleware/error";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(
    pinoHttp({
      level: env.LOG_LEVEL,
    })
  );

  app.use("/upload", uploadRouter);
  app.use("/jobs", jobsRouter);
  app.use("/download", downloadRouter);

  app.use(errorHandler);
  return app;
}

export const app = createApp();
