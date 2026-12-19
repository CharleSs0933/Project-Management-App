import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";
import multer from "multer";
import type { RequestHandler } from "express";
import { bad } from "./validate";

export const MAX_FILE_BYTES = 20 * 1024 * 1024;
export const MAX_FILES_PER_REQUEST = 10;

export const MSG_BAD_TYPE =
  "Loại file không được hỗ trợ. Chỉ nhận ảnh, PDF, Word, Excel, PowerPoint, TXT, CSV, ZIP, RAR, 7Z";
export const MSG_TOO_LARGE = "File vượt quá 20MB";
export const MSG_TOO_MANY = "Tối đa 10 file mỗi lần";
export const MSG_NO_FILES = "Chưa chọn file nào";

/** Ảnh: trình duyệt phải gửi đúng MIME, vì ảnh được hiển thị trực tiếp. */
const IMAGE_MIME: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
};

/**
 * Tài liệu: MIME do trình duyệt gửi khác nhau theo hệ điều hành (vd. .csv trên Windows là
 * application/vnd.ms-excel, .zip là application/x-zip-compressed), nên chỉ xét đuôi file và
 * lưu MIME chuẩn. Các file này được trả về dạng tải xuống (trừ PDF), không bao giờ chạy trong trang.
 */
const DOC_MIME: Record<string, string> = {
  ".pdf": "application/pdf",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xls": "application/vnd.ms-excel",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".ppt": "application/vnd.ms-powerpoint",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ".txt": "text/plain",
  ".csv": "text/csv",
  ".zip": "application/zip",
  ".rar": "application/vnd.rar",
  ".7z": "application/x-7z-compressed",
};

/** MIME được hiển thị ngay trong trình duyệt; mọi loại khác bị ép tải xuống. */
const INLINE_MIME = new Set([...Object.values(IMAGE_MIME), "application/pdf"]);

export function isInlineMime(mime: string): boolean {
  return INLINE_MIME.has(mime);
}

export type ValidFile = {
  fileName: string;
  storedName: string;
  mimeType: string;
  size: number;
  buffer: Buffer;
};

/** Thư mục lưu file: UPLOAD_DIR (tương đối theo thư mục chạy) hoặc server/uploads. Tạo nếu chưa có. */
export function uploadDir(): string {
  const dir = process.env.UPLOAD_DIR
    ? path.resolve(process.env.UPLOAD_DIR)
    : path.resolve(__dirname, "../../uploads");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function storedPath(storedName: string): string {
  return path.join(uploadDir(), path.basename(storedName));
}

export const uploadFiles: RequestHandler = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_BYTES, files: MAX_FILES_PER_REQUEST },
}).array("files", MAX_FILES_PER_REQUEST);

/** multer giải mã tên file theo latin1; đổi lại sang UTF-8 để giữ dấu tiếng Việt. */
function decodeName(name: string): string {
  const utf8 = Buffer.from(name, "latin1").toString("utf8");
  return utf8.includes("\uFFFD") ? name : utf8;
}

/** Kiểm tra toàn bộ file trước khi ghi bất cứ thứ gì; ném 400 nếu có file không hợp lệ. */
export function validateFiles(files: Express.Multer.File[] | undefined): ValidFile[] {
  if (!files || files.length === 0) bad(MSG_NO_FILES);
  return files!.map((f) => {
    const fileName = decodeName(f.originalname);
    const ext = path.extname(fileName).toLowerCase();
    const imageMime = IMAGE_MIME[ext];
    const mime = imageMime ?? DOC_MIME[ext];
    if (!mime || (imageMime && f.mimetype !== imageMime)) bad(MSG_BAD_TYPE);
    return { fileName, storedName: `${randomUUID()}${ext}`, mimeType: mime, size: f.size, buffer: f.buffer };
  });
}

export async function writeFiles(files: ValidFile[]): Promise<void> {
  const written: string[] = [];
  try {
    for (const f of files) {
      await fs.promises.writeFile(storedPath(f.storedName), f.buffer);
      written.push(f.storedName);
    }
  } catch (err) {
    await removeStoredFiles(written);
    throw err;
  }
}

export async function removeStoredFiles(names: string[]): Promise<void> {
  await Promise.all(names.map((n) => fs.promises.rm(storedPath(n), { force: true })));
}

export async function clearUploads(): Promise<void> {
  const dir = uploadDir();
  const names = await fs.promises.readdir(dir);
  await Promise.all(names.map((n) => fs.promises.rm(path.join(dir, n), { recursive: true, force: true })));
}
