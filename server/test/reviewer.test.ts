import { prisma } from "../src/lib/prisma";
import { createTicket, createUser, loginAs, resetDb, setupProject } from "./helpers";

beforeEach(resetDb);

async function ctx() {
  const base = await setupProject();
  const r = await createUser({ username: "rev", displayName: "Reviewer R" });
  const rAgent = await loginAs(r);
  return { ...base, r, rAgent };
}

const kinds = async (userId: number) =>
  (await prisma.notification.findMany({ where: { userId }, orderBy: { id: "asc" } })).map((n) => n.kind);

it("tạo ticket có người review → DTO có reviewer, người review nhận REVIEW_REQUESTED", async () => {
  const { agent, r, rAgent } = await ctx();
  const t = await createTicket(agent, { type: "TASK", title: "x", reviewerId: r.id });
  expect(t.reviewer).toMatchObject({ id: r.id, displayName: "Reviewer R" });
  expect((await agent.get("/tickets/PRJ-1")).body.reviewer).toMatchObject({ id: r.id });
  const list = (await rAgent.get("/notifications")).body;
  expect(list).toHaveLength(1);
  expect(list[0]).toMatchObject({ kind: "REVIEW_REQUESTED", ticket: { key: "PRJ-1" } });
});

it("ticket không có người review → reviewer null", async () => {
  const { agent } = await ctx();
  const t = await createTicket(agent, { type: "TASK", title: "x" });
  expect(t.reviewer).toBeNull();
});

it("PATCH đổi người review → lưu, ghi lịch sử, báo người mới; gỡ (null) được", async () => {
  const { agent, r } = await ctx();
  await createTicket(agent, { type: "TASK", title: "x" });
  const res = await agent.patch("/tickets/PRJ-1").send({ reviewerId: r.id });
  expect(res.status).toBe(200);
  expect(res.body.reviewer).toMatchObject({ id: r.id });
  const acts = (await agent.get("/tickets/PRJ-1/activities")).body;
  expect(acts[0]).toMatchObject({ kind: "FIELD_CHANGED", field: "reviewer", oldValue: null, newValue: "Reviewer R" });
  expect(await kinds(r.id)).toEqual(["REVIEW_REQUESTED"]);

  const cleared = await agent.patch("/tickets/PRJ-1").send({ reviewerId: null });
  expect(cleared.body.reviewer).toBeNull();
  expect(await kinds(r.id)).toEqual(["REVIEW_REQUESTED"]);
});

it("chuyển sang In Review → người review nhận READY_FOR_REVIEW một lần", async () => {
  const { agent, r } = await ctx();
  await createTicket(agent, { type: "TASK", title: "x", reviewerId: r.id });
  await agent.patch("/tickets/PRJ-1").send({ status: "IN_PROGRESS" });
  await agent.patch("/tickets/PRJ-1").send({ status: "IN_REVIEW" });
  await agent.patch("/tickets/PRJ-1").send({ title: "y" }); // vẫn In Review: không báo lại
  expect(await kinds(r.id)).toEqual(["REVIEW_REQUESTED", "READY_FOR_REVIEW"]);
});

it("vừa chọn người review vừa chuyển In Review cùng lúc → chỉ một thông báo REVIEW_REQUESTED", async () => {
  const { agent, r } = await ctx();
  await createTicket(agent, { type: "TASK", title: "x" });
  await agent.patch("/tickets/PRJ-1").send({ reviewerId: r.id, status: "IN_REVIEW" });
  expect(await kinds(r.id)).toEqual(["REVIEW_REQUESTED"]);
});

it("In Review khi chưa có người review vẫn được (không chặn), không ai nhận thông báo", async () => {
  const { agent } = await ctx();
  await createTicket(agent, { type: "TASK", title: "x" });
  const res = await agent.patch("/tickets/PRJ-1").send({ status: "IN_REVIEW" });
  expect(res.status).toBe(200);
  expect(await prisma.notification.count()).toBe(0);
});

it("tự chọn mình làm người review → không có thông báo", async () => {
  const { agent, me } = await ctx();
  await createTicket(agent, { type: "TASK", title: "x", reviewerId: me.id });
  await agent.patch("/tickets/PRJ-1").send({ status: "IN_REVIEW" });
  expect(await prisma.notification.count()).toBe(0);
});

it("người review không tồn tại hoặc đã khóa → 400", async () => {
  const { agent } = await ctx();
  const locked = await createUser({ isActive: false });
  const a = await agent.post("/tickets").send({ type: "TASK", title: "x", reviewerId: 9999 });
  expect(a.status).toBe(400);
  expect(a.body.message).toBe("Người review không hợp lệ");
  await createTicket(agent, { type: "TASK", title: "x" });
  const b = await agent.patch("/tickets/PRJ-1").send({ reviewerId: locked.id });
  expect(b.status).toBe(400);
  expect(b.body.message).toBe("Người review không hợp lệ");
});

it("lọc danh sách theo reviewerId và reviewerId=none", async () => {
  const { agent, r } = await ctx();
  await createTicket(agent, { type: "TASK", title: "có review", reviewerId: r.id });
  await createTicket(agent, { type: "TASK", title: "chưa có" });
  const mine = (await agent.get(`/tickets?reviewerId=${r.id}`)).body;
  expect(mine.map((t: any) => t.title)).toEqual(["có review"]);
  const none = (await agent.get("/tickets?reviewerId=none")).body;
  expect(none.map((t: any) => t.title)).toEqual(["chưa có"]);
});
