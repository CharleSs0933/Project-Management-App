import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";
import multer from "multer";
import type { RequestHandler } from "express";
import {
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
  type S3ClientConfig,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { bad } from "./validate";

/** Giới hạn mỗi file (MB): MAX_UPLOAD_MB, mặc định 20. Trên Vercel phải ≤ 4 vì body request tối đa 4.5MB. */
const MAX_UPLOAD_MB = Number(process.env.MAX_UPLOAD_MB) || 20;
export const MAX_FILE_BYTES = MAX_UPLOAD_MB * 1024 * 1024;
export const MAX_FILES_PER_REQUEST = 10;

export const MSG_BAD_TYPE =
  "Loại file không được hỗ trợ. Chỉ nhận ảnh, PDF, Word, Excel, PowerPoint, TXT, CSV, ZIP, RAR, 7Z";
export const MSG_TOO_LARGE = `File vượt quá ${MAX_UPLOAD_MB}MB`;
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

/**
 * Nơi lưu file: bucket S3 (Neon Object Storage) khi có STORAGE_BUCKET, ngược lại là thư mục local.
 * Thông tin kết nối: xem s3Config().
 */
function bucket(): string | undefined {
  return process.env.STORAGE_BUCKET || undefined;
}

/**
 * Ưu tiên STORAGE_* để không đụng AWS_* có sẵn trên máy (dotenv không ghi đè biến đã có),
 * rồi mới tới tên chuẩn AWS_* mà Neon cấp.
 */
function s3Config(): S3ClientConfig {
  const env = process.env;
  const accessKeyId = env.STORAGE_ACCESS_KEY_ID || env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = env.STORAGE_SECRET_ACCESS_KEY || env.AWS_SECRET_ACCESS_KEY;
  return {
    forcePathStyle: true,
    endpoint: env.STORAGE_ENDPOINT || env.AWS_ENDPOINT_URL_S3,
    region: env.STORAGE_REGION || env.AWS_REGION,
    ...(accessKeyId && secretAccessKey ? { credentials: { accessKeyId, secretAccessKey } } : {}),
  };
}

let s3Client: S3Client | undefined;
function s3(): S3Client {
  // Neon chỉ hỗ trợ path-style.
  s3Client ??= new S3Client(s3Config());
  return s3Client;
}

function contentDisposition(mimeType: string, fileName: string): string {
  const kind = isInlineMime(mimeType) ? "inline" : "attachment";
  return `${kind}; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}

async function putFile(f: ValidFile): Promise<void> {
  const b = bucket();
  if (!b) {
    await fs.promises.writeFile(storedPath(f.storedName), f.buffer);
    return;
  }
  await s3().send(
    new PutObjectCommand({
      Bucket: b,
      Key: path.basename(f.storedName),
      Body: f.buffer,
      ContentType: f.mimeType,
      // Lưu sẵn header để link tải trực tiếp từ bucket vẫn mở/tải đúng kiểu.
      ContentDisposition: contentDisposition(f.mimeType, f.fileName),
      CacheControl: "private, max-age=31536000, immutable",
    }),
  );
}

export async function writeFiles(files: ValidFile[]): Promise<void> {
  const written: string[] = [];
  try {
    for (const f of files) {
      await putFile(f);
      written.push(f.storedName);
    }
  } catch (err) {
    await removeStoredFiles(written);
    throw err;
  }
}

async function deleteKeys(b: string, keys: string[]): Promise<void> {
  for (let i = 0; i < keys.length; i += 1000) {
    const chunk = keys.slice(i, i + 1000);
    await s3().send(new DeleteObjectsCommand({ Bucket: b, Delete: { Objects: chunk.map((Key) => ({ Key })), Quiet: true } }));
  }
}

export async function removeStoredFiles(names: string[]): Promise<void> {
  if (names.length === 0) return;
  const b = bucket();
  if (!b) {
    await Promise.all(names.map((n) => fs.promises.rm(storedPath(n), { force: true })));
    return;
  }
  await deleteKeys(b, names.map((n) => path.basename(n)));
}

/** Nơi đọc file: đường dẫn local, hoặc URL ký sẵn (hết hạn sau 1 giờ) tới bucket. null nếu file không còn. */
export type StoredFile = { kind: "local"; path: string } | { kind: "url"; url: string };

export async function locateStoredFile(storedName: string): Promise<StoredFile | null> {
  const b = bucket();
  if (!b) {
    const p = storedPath(storedName);
    return fs.existsSync(p) ? { kind: "local", path: p } : null;
  }
  const Key = path.basename(storedName);
  try {
    await s3().send(new HeadObjectCommand({ Bucket: b, Key }));
  } catch (err) {
    const status = (err as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode;
    if (status === 404) return null;
    throw err;
  }
  const url = await getSignedUrl(s3(), new GetObjectCommand({ Bucket: b, Key }), { expiresIn: 3600 });
  return { kind: "url", url };
}

export async function clearUploads(): Promise<void> {
  const b = bucket();
  if (!b) {
    const dir = uploadDir();
    const names = await fs.promises.readdir(dir);
    await Promise.all(names.map((n) => fs.promises.rm(path.join(dir, n), { recursive: true, force: true })));
    return;
  }
  let token: string | undefined;
  do {
    const page = await s3().send(new ListObjectsV2Command({ Bucket: b, ContinuationToken: token }));
    await deleteKeys(b, (page.Contents ?? []).map((o) => o.Key!).filter(Boolean));
    token = page.IsTruncated ? page.NextContinuationToken : undefined;
  } while (token);
}
