import { createTicket, createUser, resetDb, setupProject } from "./helpers";

beforeEach(resetDb);

async function seed() {
  const ctx = await setupProject();
  const { agent } = ctx;
  const dev = await createUser({ displayName: "Dev" });
  const epic = await createTicket(agent, { type: "EPIC", title: "Giỏ hàng" }); // 1
  const story = await createTicket(agent, { type: "STORY", title: "Thêm vào GIỎ", epicId: epic.id, storyPoints: 3, assigneeId: dev.id }); // 2
  await agent.patch(`/tickets/${story.key}`).send({ status: "DONE" });
  await createTicket(agent, { type: "BUG", title: "Lỗi 100% giảm giá_x", epicId: epic.id, priority: "URGENT" }); // 3
  await createTicket(agent, { type: "SUBTASK", title: "sub", parentId: story.id, storyPoints: 5 }); // 4
  await agent.patch("/tickets/PRJ-4").send({ status: "DONE" });
  await createTicket(agent, { type: "TASK", title: "Cache", assigneeId: dev.id }); // 5
  const gone = await createTicket(agent, { type: "TASK", title: "Bị xóa giỏ" }); // 6
  await agent.delete(`/tickets/${gone.key}`);
  return { ...ctx, dev, epic };
}

const keys = (res: any) => res.body.map((t: any) => t.key).sort();

it("không lọc → mọi ticket chưa xóa, mới cập nhật trước", async () => {
  const { agent } = await seed();
  const res = await agent.get("/tickets");
  expect(res.status).toBe(200);
  expect(keys(res)).toEqual(["PRJ-1", "PRJ-2", "PRJ-3", "PRJ-4", "PRJ-5"]);
  const times = res.body.map((t: any) => new Date(t.updatedAt).getTime());
  expect([...times].sort((a, b) => b - a)).toEqual(times);
});

it("lọc theo loại (nhiều giá trị), trạng thái, priority", async () => {
  const { agent } = await seed();
  expect(keys(await agent.get("/tickets?type=BUG,TASK"))).toEqual(["PRJ-3", "PRJ-5"]);
  expect(keys(await agent.get("/tickets?status=DONE"))).toEqual(["PRJ-2", "PRJ-4"]);
  expect(keys(await agent.get("/tickets?type=BUG&status=TODO"))).toEqual(["PRJ-3"]);
  expect(keys(await agent.get("/tickets?priority=URGENT"))).toEqual(["PRJ-3"]);
  expect((await agent.get("/tickets?type=XYZ")).status).toBe(400);
});

it("lọc theo người được giao và 'none'", async () => {
  const { agent, dev } = await seed();
  expect(keys(await agent.get(`/tickets?assigneeId=${dev.id}`))).toEqual(["PRJ-2", "PRJ-5"]);
  expect(keys(await agent.get("/tickets?assigneeId=none"))).toEqual(["PRJ-1", "PRJ-3", "PRJ-4"]);
});

it("lọc theo epic", async () => {
  const { agent, epic } = await seed();
  expect(keys(await agent.get(`/tickets?epicId=${epic.id}`))).toEqual(["PRJ-2", "PRJ-3"]);
});

it("tìm q không phân biệt hoa thường, không lấy ticket đã xóa", async () => {
  const { agent } = await seed();
  expect(keys(await agent.get(`/tickets?q=${encodeURIComponent("giỏ")}`))).toEqual(["PRJ-1", "PRJ-2"]);
});

it("q có % hoặc _ → không lỗi, khớp theo nghĩa đen", async () => {
  const { agent } = await seed();
  const pct = await agent.get(`/tickets?q=${encodeURIComponent("%")}`);
  expect(pct.status).toBe(200);
  expect(keys(pct)).toEqual(["PRJ-3"]);
  expect(keys(await agent.get("/tickets?q=_x"))).toEqual(["PRJ-3"]);
});

it("q là mã ticket → đúng ticket đó", async () => {
  const { agent } = await seed();
  expect(keys(await agent.get("/tickets?q=PRJ-2"))).toEqual(["PRJ-2"]);
  expect(keys(await agent.get("/tickets?q=prj-5"))).toEqual(["PRJ-5"]);
});

it("GET /epics trả progress chỉ đếm story/task/bug", async () => {
  const { agent } = await seed();
  const res = await agent.get("/epics");
  expect(res.status).toBe(200);
  expect(res.body).toHaveLength(1);
  expect(res.body[0]).toMatchObject({
    key: "PRJ-1",
    progress: { tickets: { done: 1, total: 2, percent: 50 }, points: { done: 3, total: 3, percent: 100 } },
  });
});
