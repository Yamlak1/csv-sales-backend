import { Router } from "express";
import path from "path";
import { createReadStream, existsSync } from "fs";
import { env } from "../config/env";
import { apiKeyAuth } from "../middleware/auth";

export const downloadRouter = Router();

downloadRouter.get("/:resultId", apiKeyAuth, (req, res) => {
  const resultId = req.params.resultId;
  const resultPath = path.join(env.RESULT_DIR, `${resultId}.csv`);

  if (!existsSync(resultPath)) {
    res.status(404).json({ error: "Result not found" });
    return;
  }

  res.setHeader("Content-Type", "text/csv");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${resultId}.csv"`
  );

  const stream = createReadStream(resultPath);
  stream.on("error", () => {
    res.status(500).end();
  });
  stream.pipe(res);
});
