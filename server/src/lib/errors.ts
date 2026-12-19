import { ErrorRequestHandler, NextFunction, Request, RequestHandler, Response } from "express";
import { MulterError } from "multer";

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
  if (err instanceof AppError) {
    res.status(err.status).json({ message: err.message });
    return;
  }
  if (err instanceof MulterError) {
    const message = err.code === "LIMIT_FILE_SIZE" ? "Ảnh vượt quá 10MB" : "Tối đa 10 ảnh mỗi lần";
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
