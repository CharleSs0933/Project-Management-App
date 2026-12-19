import fs from "fs";
import { prisma } from "../src/lib/prisma";
import { storedPath, uploadDir } from "../src/lib/uploads";
import { createApp } from "../src/app";
import request from "supertest";
import { createTicket, createUser, loginAs, resetDb, setupProject } from "./helpers";

beforeEach(resetDb);

// PNG 1×1 hợp lệ.
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);
const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1, 0xff, 0xd9]);

async function ctx() {
  const base = await setupProject();
  await createTicket(base.agent, { type: "TASK", title: "t" });
  return base;
}

const filesOnDisk = () => fs.readdirSync(uploadDir());

it("upload 2 ảnh → 201, detail.attachments có 2, Activity ATTACHMENT_ADDED", async () => {
  const { agent, me } = await ctx();
  const res = await agent
    .post("/tickets/PRJ-1/attachments")
    .attach("files", png, "a.png")
    .attach("files", jpg, "b.jpg");
  expect(res.status).toBe(201);
  expect(res.body.map((a: any) => a.fileName)).toEqual(["a.png", "b.jpg"]);
  expect(res.body[0]).toMatchObject({ commentId: null, mimeType: "image/png", size: png.length, uploader: { id: me.id } });
  const detail = (await agent.get("/tickets/PRJ-1")).body;
  expect(detail.attachments.map((a: any) => a.fileName)).toEqual(["a.png", "b.jpg"]);
  const acts = (await agent.get("/tickets/PRJ-1/activities")).body;
  expect(acts[0]).toMatchObject({ kind: "ATTACHMENT_ADDED", newValue: "a.png, b.jpg" });
  expect(filesOnDisk()).toHaveLength(2);
});

it("tên tiếng Việt giữ nguyên dấu", async () => {
  const { agent } = await ctx();
  const res = await agent.post("/tickets/PRJ-1/attachments").attach("files", png, "ảnh lỗi.png");
  expect(res.status).toBe(201);
  expect(res.body[0].fileName).toBe("ảnh lỗi.png");
});

it("GET file → 200, đúng bytes và content-type", async () => {
  const { agent } = await ctx();
  const [a] = (await agent.post("/tickets/PRJ-1/attachments").attach("files", png, "a.png")).body;
  const res = await agent.get(`/attachments/${a.id}/file`).buffer(true).parse((r, cb) => {
    const chunks: Buffer[] = [];
    r.on("data", (c: Buffer) => chunks.push(c));
    r.on("end", () => cb(null, Buffer.concat(chunks)));
  });
  expect(res.status).toBe(200);
  expect(res.headers["content-type"]).toMatch(/^image\/png/);
  expect(Buffer.compare(res.body, png)).toBe(0);
});

it("sai loại (.txt) → 400", async () => {
  const { agent } = await ctx();
  const res = await agent.post("/tickets/PRJ-1/attachments").attach("files", Buffer.from("hi"), "a.txt");
  expect(res.status).toBe(400);
  expect(res.body.message).toBe("Chỉ nhận ảnh PNG, JPG, GIF hoặc WEBP");
});

it("ảnh .svg → 400", async () => {
  const { agent } = await ctx();
  const res = await agent
    .post("/tickets/PRJ-1/attachments")
    .attach("files", Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'/>"), { filename: "x.svg", contentType: "image/svg+xml" });
  expect(res.status).toBe(400);
  expect(res.body.message).toBe("Chỉ nhận ảnh PNG, JPG, GIF hoặc WEBP");
});

it("đuôi .png nhưng MIME text/plain → 400", async () => {
  const { agent } = await ctx();
  const res = await agent
    .post("/tickets/PRJ-1/attachments")
    .attach("files", png, { filename: "a.png", contentType: "text/plain" });
  expect(res.status).toBe(400);
});

it("1 ảnh hợp lệ + 1 sai loại → 400, không có bản ghi, thư mục upload rỗng", async () => {
  const { agent } = await ctx();
  const res = await agent
    .post("/tickets/PRJ-1/attachments")
    .attach("files", png, "a.png")
    .attach("files", Buffer.from("hi"), "b.txt");
  expect(res.status).toBe(400);
  expect(await prisma.attachment.count()).toBe(0);
  expect(filesOnDisk()).toHaveLength(0);
});

it("quá 10MB → 400", async () => {
  const { agent } = await ctx();
  const res = await agent.post("/tickets/PRJ-1/attachments").attach("files", Buffer.alloc(10 * 1024 * 1024 + 1), "big.png");
  expect(res.status).toBe(400);
  expect(res.body.message).toBe("Ảnh vượt quá 10MB");
});

it("11 ảnh → 400", async () => {
  const { agent } = await ctx();
  let req = agent.post("/tickets/PRJ-1/attachments");
  for (let i = 0; i < 11; i++) req = req.attach("files", png, `${i}.png`);
  const res = await req;
  expect(res.status).toBe(400);
  expect(res.body.message).toBe("Tối đa 10 ảnh mỗi lần");
});

it("không có file → 400", async () => {
  const { agent } = await ctx();
  const res = await agent.post("/tickets/PRJ-1/attachments").field("x", "1");
  expect(res.status).toBe(400);
  expect(res.body.message).toBe("Chưa chọn ảnh nào");
});

it("chưa đăng nhập: POST và GET file → 401", async () => {
  const { agent } = await ctx();
  const [a] = (await agent.post("/tickets/PRJ-1/attachments").attach("files", png, "a.png")).body;
  const anon = request(createApp());
  expect((await anon.post("/tickets/PRJ-1/attachments").attach("files", png, "a.png")).status).toBe(401);
  expect((await anon.get(`/attachments/${a.id}/file`)).status).toBe(401);
});

it("GET id không tồn tại / 'abc' → 404", async () => {
  const { agent } = await ctx();
  expect((await agent.get("/attachments/999/file")).status).toBe(404);
  expect((await agent.get("/attachments/abc/file")).status).toBe(404);
});

it("file trên ổ bị xóa tay → 404", async () => {
  const { agent } = await ctx();
  const [a] = (await agent.post("/tickets/PRJ-1/attachments").attach("files", png, "a.png")).body;
  const row = await prisma.attachment.findUniqueOrThrow({ where: { id: a.id } });
  fs.rmSync(storedPath(row.storedName));
  const res = await agent.get(`/attachments/${a.id}/file`);
  expect(res.status).toBe(404);
  expect(res.body.message).toBe("Không tìm thấy ảnh");
});

it("người khác xóa ảnh ticket → 204, file biến mất, Activity ATTACHMENT_DELETED", async () => {
  const { agent } = await ctx();
  const [a] = (await agent.post("/tickets/PRJ-1/attachments").attach("files", png, "a.png")).body;
  const other = await loginAs(await createUser({ username: "khac" }));
  expect((await other.delete(`/attachments/${a.id}`)).status).toBe(204);
  expect(filesOnDisk()).toHaveLength(0);
  expect((await agent.get("/tickets/PRJ-1")).body.attachments).toHaveLength(0);
  const acts = (await agent.get("/tickets/PRJ-1/activities")).body;
  expect(acts[0]).toMatchObject({ kind: "ATTACHMENT_DELETED", oldValue: "a.png" });
});

it("ticket không tồn tại → 404", async () => {
  const { agent } = await ctx();
  expect((await agent.post("/tickets/PRJ-99/attachments").attach("files", png, "a.png")).status).toBe(404);
});

describe("ảnh của comment", () => {
  async function withComment() {
    const base = await ctx();
    const c = (await base.agent.post("/tickets/PRJ-1/comments").send({ body: "có ảnh" })).body;
    return { ...base, c };
  }

  it("tác giả upload ảnh vào comment → 201; comments có attachments; detail.attachments vẫn rỗng", async () => {
    const { agent, c } = await withComment();
    const res = await agent.post(`/comments/${c.id}/attachments`).attach("files", png, "c.png");
    expect(res.status).toBe(201);
    expect(res.body[0]).toMatchObject({ commentId: c.id, fileName: "c.png" });
    const comments = (await agent.get("/tickets/PRJ-1/comments")).body;
    expect(comments[0].attachments.map((a: any) => a.fileName)).toEqual(["c.png"]);
    expect((await agent.get("/tickets/PRJ-1")).body.attachments).toHaveLength(0);
  });

  it("comment mới tạo có attachments rỗng", async () => {
    const { c } = await withComment();
    expect(c.attachments).toEqual([]);
  });

  it("người khác upload vào comment → 403", async () => {
    const { c } = await withComment();
    const other = await loginAs(await createUser({ username: "khac" }));
    const res = await other.post(`/comments/${c.id}/attachments`).attach("files", png, "c.png");
    expect(res.status).toBe(403);
    expect(res.body.message).toBe("Bạn chỉ có thể sửa/xóa comment của mình");
  });

  it("người khác xóa ảnh của comment → 403; tác giả xóa → 204", async () => {
    const { agent, c } = await withComment();
    const [a] = (await agent.post(`/comments/${c.id}/attachments`).attach("files", png, "c.png")).body;
    const other = await loginAs(await createUser({ username: "khac" }));
    expect((await other.delete(`/attachments/${a.id}`)).status).toBe(403);
    expect((await agent.delete(`/attachments/${a.id}`)).status).toBe(204);
    expect(filesOnDisk()).toHaveLength(0);
  });

  it("xóa comment → bản ghi và file của nó biến mất", async () => {
    const { agent, c } = await withComment();
    await agent.post(`/comments/${c.id}/attachments`).attach("files", png, "1.png").attach("files", png, "2.png");
    expect(filesOnDisk()).toHaveLength(2);
    expect((await agent.delete(`/comments/${c.id}`)).status).toBe(204);
    expect(await prisma.attachment.count()).toBe(0);
    expect(filesOnDisk()).toHaveLength(0);
  });

  it("comment không tồn tại → 404", async () => {
    const { agent } = await ctx();
    expect((await agent.post("/comments/999/attachments").attach("files", png, "c.png")).status).toBe(404);
  });
});

describe("gửi file bị gián đoạn", () => {
  it("errorHandler không ghi response lần hai khi headers đã gửi", async () => {
    const { errorHandler } = await import("../src/lib/errors");
    const res: any = { headersSent: true, status: vi.fn(() => res), json: vi.fn() };
    const next = vi.fn();
    errorHandler(new Error("ECONNABORTED"), {} as any, res, next);
    expect(res.status).not.toHaveBeenCalled();
    expect(res.json).not.toHaveBeenCalled();
  });

  it("file biến mất ngay trước sendFile (ENOENT) → 404", async () => {
    const { agent } = await ctx();
    const [a] = (await agent.post("/tickets/PRJ-1/attachments").attach("files", png, "a.png")).body;
    const row = await prisma.attachment.findUniqueOrThrow({ where: { id: a.id } });
    const realExists = fs.existsSync;
    const spy = vi.spyOn(fs, "existsSync").mockImplementation((p) => {
      if (String(p).endsWith(row.storedName)) {
        const ok = realExists(p);
        fs.rmSync(p, { force: true }); // xóa sau khi kiểm tra: mô phỏng race
        return ok;
      }
      return realExists(p);
    });
    try {
      const res = await agent.get(`/attachments/${a.id}/file`);
      expect(res.status).toBe(404);
      expect(res.body.message).toBe("Không tìm thấy ảnh");
    } finally {
      spy.mockRestore();
    }
  });
});
