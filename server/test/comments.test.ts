import { prisma } from "../src/lib/prisma";
import { createTicket, createUser, loginAs, resetDb, setupProject } from "./helpers";

beforeEach(resetDb);

const notifCount = (userId: number) => prisma.notification.count({ where: { userId } });

async function ctx() {
  const base = await setupProject();
  await createTicket(base.agent, { type: "TASK", title: "t" });
  return base;
}

it("thêm comment → 201, Activity COMMENT_ADDED", async () => {
  const { agent, me } = await ctx();
  const res = await agent.post("/tickets/PRJ-1/comments").send({ body: "  Xin chào  " });
  expect(res.status).toBe(201);
  expect(res.body).toMatchObject({ body: "Xin chào", author: { id: me.id }, editedAt: null });
  const acts = (await agent.get("/tickets/PRJ-1/activities")).body;
  expect(acts[0].kind).toBe("COMMENT_ADDED");
});

it("danh sách xếp cũ → mới", async () => {
  const { agent } = await ctx();
  for (const b of ["một", "hai", "ba"]) await agent.post("/tickets/PRJ-1/comments").send({ body: b });
  const res = await agent.get("/tickets/PRJ-1/comments");
  expect(res.body.map((c: any) => c.body)).toEqual(["một", "hai", "ba"]);
});

it("người khác sửa/xóa → 403 và body không đổi", async () => {
  const { agent } = await ctx();
  const c = (await agent.post("/tickets/PRJ-1/comments").send({ body: "gốc" })).body;
  const other = await loginAs(await createUser({ username: "khac" }));
  const edit = await other.patch(`/comments/${c.id}`).send({ body: "hack" });
  expect(edit.status).toBe(403);
  expect(edit.body.message).toBe("Bạn chỉ có thể sửa/xóa comment của mình");
  expect((await other.delete(`/comments/${c.id}`)).status).toBe(403);
  expect((await agent.get("/tickets/PRJ-1/comments")).body[0].body).toBe("gốc");
});

it("tác giả sửa → editedAt khác null, Activity COMMENT_EDITED; xóa → 204, Activity COMMENT_DELETED", async () => {
  const { agent } = await ctx();
  const c = (await agent.post("/tickets/PRJ-1/comments").send({ body: "gốc" })).body;
  const e = await agent.patch(`/comments/${c.id}`).send({ body: "đã sửa" });
  expect(e.status).toBe(200);
  expect(e.body.editedAt).not.toBeNull();
  expect((await agent.delete(`/comments/${c.id}`)).status).toBe(204);
  expect((await agent.get("/tickets/PRJ-1/comments")).body).toHaveLength(0);
  const kinds = (await agent.get("/tickets/PRJ-1/activities")).body.map((a: any) => a.kind);
  expect(kinds.slice(0, 3)).toEqual(["COMMENT_DELETED", "COMMENT_EDITED", "COMMENT_ADDED"]);
});

it("mention B và chính tác giả → chỉ B có 1 thông báo MENTION", async () => {
  const { agent, me } = await ctx();
  const b = await createUser({ displayName: "B" });
  await agent.post("/tickets/PRJ-1/comments").send({ body: `@[B](${b.id}) @[Tôi](${me.id}) xem giúp` });
  expect(await notifCount(b.id)).toBe(1);
  expect(await notifCount(me.id)).toBe(0);
  const n = await prisma.notification.findFirstOrThrow({ where: { userId: b.id } });
  expect(n).toMatchObject({ kind: "MENTION", actorId: me.id });
  expect(n.commentId).not.toBeNull();
});

it("mention B hai lần → 1 thông báo", async () => {
  const { agent } = await ctx();
  const b = await createUser();
  await agent.post("/tickets/PRJ-1/comments").send({ body: `@[B](${b.id}) và @[B](${b.id})` });
  expect(await notifCount(b.id)).toBe(1);
});

it("mention id không tồn tại và user bị vô hiệu → 201, 0 thông báo", async () => {
  const { agent } = await ctx();
  const off = await createUser({ isActive: false });
  const res = await agent.post("/tickets/PRJ-1/comments").send({ body: `@[X](9999) @[Off](${off.id})` });
  expect(res.status).toBe(201);
  expect(await prisma.notification.count()).toBe(0);
});

it("sửa comment thêm mention D, giữ B → chỉ D nhận thêm thông báo", async () => {
  const { agent } = await ctx();
  const b = await createUser();
  const d = await createUser();
  const c = (await agent.post("/tickets/PRJ-1/comments").send({ body: `@[B](${b.id})` })).body;
  await agent.patch(`/comments/${c.id}`).send({ body: `@[B](${b.id}) @[D](${d.id})` });
  expect(await notifCount(b.id)).toBe(1);
  expect(await notifCount(d.id)).toBe(1);
});

it("body rỗng → 400; ticket không tồn tại hoặc đã xóa → 404", async () => {
  const { agent } = await ctx();
  expect((await agent.post("/tickets/PRJ-1/comments").send({ body: "   " })).status).toBe(400);
  expect((await agent.post("/tickets/PRJ-9/comments").send({ body: "x" })).status).toBe(404);
  await agent.delete("/tickets/PRJ-1");
  expect((await agent.get("/tickets/PRJ-1/comments")).status).toBe(404);
});

it("xóa comment có thông báo → thông báo vẫn còn, commentId = null", async () => {
  const { agent } = await ctx();
  const b = await createUser();
  const c = (await agent.post("/tickets/PRJ-1/comments").send({ body: `@[B](${b.id})` })).body;
  await agent.delete(`/comments/${c.id}`);
  const n = await prisma.notification.findFirstOrThrow({ where: { userId: b.id } });
  expect(n.commentId).toBeNull();
});
