import { Queue } from "bullmq";
import { connection } from "./connection";

export const salesQueue = new Queue("sales-csv", { connection });
