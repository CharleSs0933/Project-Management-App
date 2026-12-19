import { ErrorRequestHandler, NextFunction, Request, RequestHandler, Response } from "express";
import { MulterError } from "multer";
import { MSG_TOO_LARGE, MSG_TOO_MANY } from "./uploads";

export class AppError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    fn(req, res, next).catch(next);
  };

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  // Đã gửi một phần response (vd. client hủy giữa lúc tải file): không thể trả lỗi nữa.
  if (res.headersSent) return;
  if (err instanceof AppError) {
    res.status(err.status).json({ message: err.message });
    return;
  }
  if (err instanceof MulterError) {
    const message = err.code === "LIMIT_FILE_SIZE" ? MSG_TOO_LARGE : MSG_TOO_MANY;
    res.status(400).json({ message });
    return;
  }
  if (err?.type === "entity.parse.failed") {
    res.status(400).json({ message: "Dữ liệu gửi lên không hợp lệ" });
    return;
  }
  console.error(err);
  res.status(500).json({ message: "Lỗi máy chủ" });
};
