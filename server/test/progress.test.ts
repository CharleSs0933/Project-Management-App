import { prisma } from "../src/lib/prisma";
import { createSprint, createTicket, createUser, resetDb, setupProject } from "./helpers";

beforeEach(resetDb);

it("không có sprint ACTIVE → null", async () => {
  const { agent } = await setupProject();
  const res = await agent.get("/sprints/active/progress");
  expect(res.status).toBe(200);
  expect(res.body).toBeNull();
});

async function scenario() {
  const ctx = await setupProject();
  const { agent, me } = ctx;
  const dev = await createUser({ displayName: "Dev" });
  const s = await createSprint({ name: "S", state: "ACTIVE" });
  const a = await createTicket(agent, { type: "STORY", title: "a", storyPoints: 3, assigneeId: dev.id });
  await createTicket(agent, { type: "STORY", title: "b", storyPoints: 5, assigneeId: dev.id });
  await createTicket(agent, { type: "STORY", title: "c", assigneeId: me.id });
  for (const k of ["PRJ-1", "PRJ-2", "PRJ-3"]) await agent.post(`/tickets/${k}/move`).send({ sprintId: s.id });
  await agent.patch("/tickets/PRJ-1").send({ status: "DONE" });
  await agent.patch("/tickets/PRJ-2").send({ status: "IN_PROGRESS" });
  const sub = await createTicket(agent, { type: "SUBTASK", title: "sub", parentId: a.id, storyPoints: 8 });
  await agent.patch(`/tickets/${sub.key}`).send({ status: "DONE" });
  return { ...ctx, dev, s };
}

it("progress chỉ đếm story/task/bug; byStatus; byAssignee", async () => {
  const { agent, dev, me } = await scenario();
  const res = (await agent.get("/sprints/active/progress")).body;
  expect(res.progress).toEqual({
    tickets: { done: 1, total: 3, percent: 33 },
    points: { done: 3, total: 8, percent: 38 },
  });
  expect(res.byStatus).toEqual({ TODO: 1, IN_PROGRESS: 1, IN_REVIEW: 0, DONE: 1 });
  expect(res.byAssignee).toEqual([
    { user: expect.objectContaining({ id: dev.id }), done: 1, total: 2 },
    { user: expect.objectContaining({ id: me.id }), done: 0, total: 1 },
  ]);
  expect(res.sprint.name).toBe("S");
  expect(res.daysLeft).toBeGreaterThanOrEqual(13);
});

it("sprint quá hạn → daysLeft = 0", async () => {
  const { agent, s } = await scenario();
  await prisma.sprint.update({ where: { id: s.id }, data: { endDate: new Date(Date.now() - 86_400_000) } });
  expect((await agent.get("/sprints/active/progress")).body.daysLeft).toBe(0);
});

it("GET /me/tickets: chỉ ticket của tôi, chưa Done, không epic; sắp theo trạng thái rồi priority", async () => {
  const { agent, me } = await setupProject();
  const other = await createUser();
  await createTicket(agent, { type: "TASK", title: "low todo", priority: "LOW", assigneeId: me.id }); // 1
  await createTicket(agent, { type: "TASK", title: "urgent todo", priority: "URGENT", assigneeId: me.id }); // 2
  await createTicket(agent, { type: "BUG", title: "in progress", assigneeId: me.id }); // 3
  await agent.patch("/tickets/PRJ-3").send({ status: "IN_PROGRESS" });
  await createTicket(agent, { type: "TASK", title: "done", assigneeId: me.id }); // 4
  await agent.patch("/tickets/PRJ-4").send({ status: "DONE" });
  await createTicket(agent, { type: "EPIC", title: "epic" }); // 5
  await agent.patch("/tickets/PRJ-5").send({ assigneeId: me.id });
  await createTicket(agent, { type: "TASK", title: "other", assigneeId: other.id }); // 6
  const res = await agent.get("/me/tickets");
  expect(res.status).toBe(200);
  expect(res.body.map((t: any) => t.key)).toEqual(["PRJ-2", "PRJ-1", "PRJ-3"]);
});
