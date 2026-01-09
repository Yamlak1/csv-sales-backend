import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  PORT: z.string().default("3000"),
  API_KEY: z.string().min(1),
  REDIS_URL: z.string().optional(),
  REDIS_HOST: z.string().optional(),
  REDIS_PORT: z.string().optional(),
  UPLOAD_DIR: z.string().min(1),
  RESULT_DIR: z.string().min(1),
  MAX_UPLOAD_BYTES: z.string().default("50000000"),
  WORKER_CONCURRENCY: z.string().default("2"),
  PUBLIC_BASE_URL: z.string().min(1),
  LOG_LEVEL: z.string().default("info")
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  const issues = parsed.error.issues
    .map((issue) => {
      const path = issue.path.join(".") || "env";
      return `${path}: ${issue.message}`;
    })
    .join(", ");
  throw new Error(`Invalid environment variables: ${issues}`);
}

const raw = parsed.data;

export const env = {
  PORT: Number(raw.PORT),
  API_KEY: raw.API_KEY,
  REDIS_URL:
    raw.REDIS_URL ??
    (raw.REDIS_HOST && raw.REDIS_PORT
      ? `redis://${raw.REDIS_HOST}:${raw.REDIS_PORT}`
      : ""),
  UPLOAD_DIR: raw.UPLOAD_DIR,
  RESULT_DIR: raw.RESULT_DIR,
  MAX_UPLOAD_BYTES: Number(raw.MAX_UPLOAD_BYTES),
  WORKER_CONCURRENCY: Number(raw.WORKER_CONCURRENCY),
  PUBLIC_BASE_URL: raw.PUBLIC_BASE_URL,
  LOG_LEVEL: raw.LOG_LEVEL
};

if (!env.REDIS_URL) {
  throw new Error("Invalid environment variables: REDIS_URL is required");
}
