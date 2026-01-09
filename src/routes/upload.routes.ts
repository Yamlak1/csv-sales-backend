import { Router } from "express";
import { upload } from "../middleware/upload";
import { apiKeyAuth } from "../middleware/auth";
import { salesQueue } from "../queue/sales.queue";

export const uploadRouter = Router();

uploadRouter.post("/", apiKeyAuth, upload.single("file"), async (req, res, next) => {
  try {
    const validationError = (req as { fileValidationError?: string })
      .fileValidationError;
    if (validationError) {
      const error = new Error(validationError) as Error & { statusCode?: number };
      error.statusCode = 415;
      throw error;
    }

    if (!req.file) {
      const error = new Error("File is required") as Error & {
        statusCode?: number;
      };
      error.statusCode = 400;
      throw error;
    }

    const job = await salesQueue.add("process", {
      uploadPath: req.file.path,
      originalName: req.file.originalname,
      uploadBytes: req.file.size,
    });

    res.status(202).json({ jobId: job.id });
  } catch (err) {
    next(err);
  }
});
