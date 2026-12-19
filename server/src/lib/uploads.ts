import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";
import multer from "multer";
import type { RequestHandler } from "express";
import { bad } from "./validate";

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_IMAGES_PER_REQUEST = 10;

export const MSG_BAD_TYPE = "Chỉ nhận ảnh PNG, JPG, GIF hoặc WEBP";
export const MSG_TOO_LARGE = "Ảnh vượt quá 10MB";
export const MSG_TOO_MANY = "Tối đa 10 ảnh mỗi lần";
export const MSG_NO_FILES = "Chưa chọn ảnh nào";

/** Đuôi file được nhận → MIME tương ứng. */
const EXT_MIME: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
};

export type ValidImage = {
  fileName: string;
  storedName: string;
  mimeType: string;
  size: number;
  buffer: Buffer;
};

/** Thư mục lưu ảnh: UPLOAD_DIR (tương đối theo thư mục chạy) hoặc server/uploads. Tạo nếu chưa có. */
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

export const uploadImages: RequestHandler = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: MAX_IMAGES_PER_REQUEST },
}).array("files", MAX_IMAGES_PER_REQUEST);

/** multer giải mã tên file theo latin1; đổi lại sang UTF-8 để giữ dấu tiếng Việt. */
function decodeName(name: string): string {
  const utf8 = Buffer.from(name, "latin1").toString("utf8");
  return utf8.includes("\uFFFD") ? name : utf8;
}

/** Kiểm tra toàn bộ file trước khi ghi bất cứ thứ gì; ném 400 nếu có file không hợp lệ. */
export function validateImages(files: Express.Multer.File[] | undefined): ValidImage[] {
  if (!files || files.length === 0) bad(MSG_NO_FILES);
  return files!.map((f) => {
    const fileName = decodeName(f.originalname);
    const ext = path.extname(fileName).toLowerCase();
    const mime = EXT_MIME[ext];
    if (!mime || f.mimetype !== mime) bad(MSG_BAD_TYPE);
    return { fileName, storedName: `${randomUUID()}${ext}`, mimeType: mime, size: f.size, buffer: f.buffer };
  });
}

export async function writeImages(imgs: ValidImage[]): Promise<void> {
  const written: string[] = [];
  try {
    for (const img of imgs) {
      await fs.promises.writeFile(storedPath(img.storedName), img.buffer);
      written.push(img.storedName);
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
