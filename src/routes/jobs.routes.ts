import { Router } from "express";
import { salesQueue } from "../queue/sales.queue";
import { apiKeyAuth } from "../middleware/auth";

export const jobsRouter = Router();

jobsRouter.get("/:id", apiKeyAuth, async (req, res, next) => {
  try {
    const job = await salesQueue.getJob(req.params.id);
    if (!job) {
      res.status(404).json({ error: "Job not found" });
      return;
    }

    const state = await job.getState();
    const progress = job.progress ?? 0;

    if (state === "completed") {
      res.json({
        jobId: job.id,
        state,
        progress,
        result: job.returnvalue,
      });
      return;
    }

    if (state === "failed") {
      res.json({
        jobId: job.id,
        state,
        progress,
        error: job.failedReason || "Job failed",
      });
      return;
    }

    res.json({
      jobId: job.id,
      state,
      progress,
    });
  } catch (err) {
    next(err);
  }
});
