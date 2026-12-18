import { prisma } from "../src/lib/prisma";
import { createTicket, createUser, loginAs, resetDb, setupProject } from "./helpers";

beforeEach(resetDb);

async function ctx() {
  const base = await setupProject();
  const b = await createUser({ username: "bbb", displayName: "B" });
  const bAgent = await loginAs(b);
  return { ...base, b, bAgent };
}

it("giao ticket cho B khi tạo → B có ASSIGNED, list có mã + tiêu đề + actor", async () => {
  const { agent, me, b, bAgent } = await ctx();
  await createTicket(agent, { type: "TASK", title: "Việc mới", assigneeId: b.id });
  const list = (await bAgent.get("/notifications")).body;
  expect(list).toHaveLength(1);
  expect(list[0]).toMatchObject({
    kind: "ASSIGNED",
    actor: { id: me.id },
    ticket: { key: "PRJ-1", title: "Việc mới" },
    readAt: null,
  });
  expect((await bAgent.get("/notifications/unread-count")).body).toEqual({ count: 1 });
});

it("tự giao cho mình → 0 thông báo", async () => {
  const { agent, me } = await ctx();
  await createTicket(agent, { type: "TASK", title: "x", assigneeId: me.id });
  expect((await agent.get("/notifications/unread-count")).body.count).toBe(0);
});

it("đổi assignee A→B → chỉ B nhận; gỡ giao (null) → không ai nhận", async () => {
  const { agent, b } = await ctx();
  const a = await createUser({ displayName: "A" });
  await createTicket(agent, { type: "TASK", title: "x", assigneeId: a.id });
  await agent.patch("/tickets/PRJ-1").send({ assigneeId: b.id });
  await agent.patch("/tickets/PRJ-1").send({ assigneeId: null });
  expect(await prisma.notification.count({ where: { userId: a.id } })).toBe(1);
  expect(await prisma.notification.count({ where: { userId: b.id } })).toBe(1);
  // PATCH không đổi assignee → không báo lại
  await agent.patch("/tickets/PRJ-1").send({ assigneeId: b.id });
  await agent.patch("/tickets/PRJ-1").send({ assigneeId: b.id, title: "y" });
  expect(await prisma.notification.count({ where: { userId: b.id } })).toBe(2);
});

it("đánh dấu đã đọc thông báo của người khác → 404; của mình → 204", async () => {
  const { agent, b, bAgent } = await ctx();
  await createTicket(agent, { type: "TASK", title: "x", assigneeId: b.id });
  const n = (await bAgent.get("/notifications")).body[0];
  expect((await agent.post(`/notifications/${n.id}/read`)).status).toBe(404);
  expect((await bAgent.post(`/notifications/${n.id}/read`)).status).toBe(204);
  expect((await bAgent.get("/notifications/unread-count")).body.count).toBe(0);
  expect((await bAgent.get("/notifications")).body[0].readAt).not.toBeNull();
});

it("read-all → count 0", async () => {
  const { agent, b, bAgent } = await ctx();
  await createTicket(agent, { type: "TASK", title: "x", assigneeId: b.id });
  await createTicket(agent, { type: "TASK", title: "y", assigneeId: b.id });
  expect((await bAgent.get("/notifications/unread-count")).body.count).toBe(2);
  expect((await bAgent.post("/notifications/read-all")).status).toBe(204);
  expect((await bAgent.get("/notifications/unread-count")).body.count).toBe(0);
});

it("xóa ticket → thông báo biến khỏi list và count", async () => {
  const { agent, b, bAgent } = await ctx();
  await createTicket(agent, { type: "TASK", title: "x", assigneeId: b.id });
  await createTicket(agent, { type: "TASK", title: "y", assigneeId: b.id });
  await agent.delete("/tickets/PRJ-1");
  expect((await bAgent.get("/notifications")).body.map((n: any) => n.ticket.key)).toEqual(["PRJ-2"]);
  expect((await bAgent.get("/notifications/unread-count")).body.count).toBe(1);
});

it("list tối đa 20, mới nhất trước", async () => {
  const { agent, b, bAgent } = await ctx();
  for (let i = 0; i < 22; i++) await createTicket(agent, { type: "TASK", title: `t${i}`, assigneeId: b.id });
  const list = (await bAgent.get("/notifications")).body;
  expect(list).toHaveLength(20);
  expect(list[0].ticket.key).toBe("PRJ-22");
});
