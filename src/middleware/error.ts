import { Request, Response, NextFunction } from "express";
import multer from "multer";

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof multer.MulterError) {
    res.status(400).json({ error: err.message });
    return;
  }

  const statusCode =
    typeof err === "object" && err !== null && "statusCode" in err
      ? Number((err as { statusCode?: number }).statusCode)
      : 500;

  const message =
    typeof err === "object" && err !== null && "message" in err
      ? String((err as { message?: string }).message)
      : "Internal server error";

  res.status(statusCode).json({ error: message });
}
