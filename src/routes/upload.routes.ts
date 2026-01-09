import { Router } from "express";
import { upload } from "../middleware/upload";
import { salesQueue } from "../queue/sales.queue";

export const uploadRouter = Router();

uploadRouter.post("/", upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file) {
      const error = new Error("File is required") as Error & { statusCode?: number };
      error.statusCode = 400;
      throw error;
    }

    const job = await salesQueue.add("process", {
      uploadPath: req.file.path,
      originalName: req.file.originalname,
      uploadBytes: req.file.size
    });

    res.status(202).json({ jobId: job.id });
  } catch (err) {
    next(err);
  }
});
