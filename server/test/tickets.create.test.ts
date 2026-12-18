import { prisma } from "../src/lib/prisma";
import { compareRank } from "../src/domain/rank";
import { createTicket, createUser, resetDb, setupProject } from "./helpers";

beforeEach(resetDb);

it("tạo story → 201, key PRJ-1, status TODO, priority MEDIUM, reporter là người đăng nhập", async () => {
  const { me, agent } = await setupProject();
  const res = await agent.post("/tickets").send({ type: "STORY", title: "  Đăng ký  " });
  expect(res.status).toBe(201);
  expect(res.body).toMatchObject({
    key: "PRJ-1",
    number: 1,
    type: "STORY",
    title: "Đăng ký",
    status: "TODO",
    priority: "MEDIUM",
    reporter: { id: me.id },
    assignee: null,
    epicKey: null,
    sprintId: null,
    subtaskCount: 0,
  });
});

it("10 request song song → number 1..10 không trùng", async () => {
  const { agent } = await setupProject();
  const res = await Promise.all(
    Array.from({ length: 10 }, (_, i) => agent.post("/tickets").send({ type: "TASK", title: `t${i}` })),
  );
  expect(res.every((r) => r.status === 201)).toBe(true);
  expect(res.map((r) => r.body.number).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});

it("sub-task không có parentId → 400; cha là EPIC → 400; cha là SUBTASK → 400", async () => {
  const { agent } = await setupProject();
  const epic = await createTicket(agent, { type: "EPIC", title: "E" });
  const story = await createTicket(agent, { type: "STORY", title: "S" });
  const sub = await createTicket(agent, { type: "SUBTASK", title: "sub", parentId: story.id });
  expect(sub.parentKey).toBe(story.key);
  expect((await agent.post("/tickets").send({ type: "SUBTASK", title: "x" })).status).toBe(400);
  expect((await agent.post("/tickets").send({ type: "SUBTASK", title: "x", parentId: epic.id })).status).toBe(400);
  expect((await agent.post("/tickets").send({ type: "SUBTASK", title: "x", parentId: sub.id })).status).toBe(400);
  expect((await agent.post("/tickets").send({ type: "SUBTASK", title: "x", parentId: 9999 })).status).toBe(400);
});

it("epicId trỏ tới TASK → 400; tới epic đã xóa → 400; tới epic hợp lệ → epicKey", async () => {
  const { agent } = await setupProject();
  const task = await createTicket(agent, { type: "TASK", title: "T" });
  const epic = await createTicket(agent, { type: "EPIC", title: "E" });
  expect((await agent.post("/tickets").send({ type: "BUG", title: "b", epicId: task.id })).status).toBe(400);
  const ok = await createTicket(agent, { type: "BUG", title: "b", epicId: epic.id });
  expect(ok.epicKey).toBe(epic.key);
  await prisma.ticket.update({ where: { id: epic.id }, data: { deletedAt: new Date() } });
  expect((await agent.post("/tickets").send({ type: "BUG", title: "b", epicId: epic.id })).status).toBe(400);
});

it("EPIC kèm epicId hoặc parentId → 400", async () => {
  const { agent } = await setupProject();
  const epic = await createTicket(agent, { type: "EPIC", title: "E" });
  const story = await createTicket(agent, { type: "STORY", title: "S" });
  expect((await agent.post("/tickets").send({ type: "EPIC", title: "x", epicId: epic.id })).status).toBe(400);
  expect((await agent.post("/tickets").send({ type: "STORY", title: "x", parentId: story.id })).status).toBe(400);
});

it("title rỗng/khoảng trắng hoặc type sai → 400", async () => {
  const { agent } = await setupProject();
  expect((await agent.post("/tickets").send({ type: "TASK", title: "   " })).status).toBe(400);
  expect((await agent.post("/tickets").send({ type: "TASK" })).status).toBe(400);
  expect((await agent.post("/tickets").send({ type: "FEATURE", title: "x" })).status).toBe(400);
  expect((await agent.post("/tickets").send({ type: "TASK", title: "x", storyPoints: -1 })).status).toBe(400);
  expect((await agent.post("/tickets").send({ type: "TASK", title: "x", storyPoints: 1.5 })).status).toBe(400);
});

it("trường Bug lưu với BUG, bị bỏ với TASK", async () => {
  const { agent } = await setupProject();
  const bugFields = { severity: "MAJOR", stepsToReproduce: "1. mở\n2. bấm", environment: "Chrome" };
  const bug = await createTicket(agent, { type: "BUG", title: "b", ...bugFields });
  expect(bug).toMatchObject(bugFields);
  const task = await createTicket(agent, { type: "TASK", title: "t", ...bugFields });
  expect(task).toMatchObject({ severity: null, stepsToReproduce: null, environment: null });
});

it("ticket mới có backlogRank lớn hơn mọi ticket trước", async () => {
  const { agent } = await setupProject();
  const a = await createTicket(agent, { type: "TASK", title: "a", priority: "LOW" });
  const b = await createTicket(agent, { type: "TASK", title: "b", priority: "URGENT" });
  const c = await createTicket(agent, { type: "TASK", title: "c" });
  expect(compareRank(a.backlogRank, b.backlogRank)).toBeLessThan(0);
  expect(compareRank(b.backlogRank, c.backlogRank)).toBeLessThan(0);
});

it("tạo ticket ghi 1 Activity CREATED với actorId người tạo", async () => {
  const { me, agent } = await setupProject();
  const t = await createTicket(agent, { type: "TASK", title: "a" });
  const acts = await prisma.activity.findMany({ where: { ticketId: t.id } });
  expect(acts).toHaveLength(1);
  expect(acts[0]).toMatchObject({ kind: "CREATED", actorId: me.id });
});

it("assignee là user bị vô hiệu hoặc không tồn tại → 400; hợp lệ → assignee", async () => {
  const { agent } = await setupProject();
  const off = await createUser({ isActive: false });
  const dev = await createUser({ displayName: "Dev" });
  expect((await agent.post("/tickets").send({ type: "TASK", title: "x", assigneeId: off.id })).status).toBe(400);
  expect((await agent.post("/tickets").send({ type: "TASK", title: "x", assigneeId: 9999 })).status).toBe(400);
  const t = await createTicket(agent, { type: "TASK", title: "x", assigneeId: dev.id });
  expect(t.assignee).toMatchObject({ id: dev.id, displayName: "Dev" });
});
