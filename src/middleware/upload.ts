import multer from "multer";
import path from "path";
import { mkdirSync } from "fs";
import { v4 as uuidv4 } from "uuid";
import { env } from "../config/env";

mkdirSync(env.UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, env.UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || ".csv";
    cb(null, `${uuidv4()}${ext}`);
  }
});

const fileFilter: multer.Options["fileFilter"] = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ext !== ".csv") {
    (req as { fileValidationError?: string }).fileValidationError =
      "Only CSV files are allowed";
    cb(null, false);
    return;
  }
  cb(null, true);
};

export const upload = multer({
  storage,
  limits: {
    fileSize: env.MAX_UPLOAD_BYTES
  },
  fileFilter
});
