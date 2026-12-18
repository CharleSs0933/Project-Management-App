import { prisma } from "../src/lib/prisma";
import { createSprint, createTicket, resetDb, setupProject } from "./helpers";

beforeEach(resetDb);

const backlogKeys = async (agent: any, priority?: string) =>
  (await agent.get("/backlog")).body.backlog
    .filter((t: any) => !priority || t.priority === priority)
    .map((t: any) => t.key);

it("backlog nhóm theo priority, trong nhóm theo rank; không có epic/subtask/done/đã xóa/trong sprint", async () => {
  const { agent } = await setupProject();
  const sprint = await createSprint();
  await createTicket(agent, { type: "TASK", title: "low", priority: "LOW" }); // 1
  await createTicket(agent, { type: "TASK", title: "urgent", priority: "URGENT" }); // 2
  const s = await createTicket(agent, { type: "STORY", title: "high", priority: "HIGH" }); // 3
  await createTicket(agent, { type: "EPIC", title: "epic" }); // 4
  await createTicket(agent, { type: "SUBTASK", title: "sub", parentId: s.id }); // 5
  await createTicket(agent, { type: "TASK", title: "done" }); // 6
  await agent.patch("/tickets/PRJ-6").send({ status: "DONE" });
  await createTicket(agent, { type: "TASK", title: "gone" }); // 7
  await agent.delete("/tickets/PRJ-7");
  await createTicket(agent, { type: "TASK", title: "in sprint" }); // 8
  await agent.post("/tickets/PRJ-8/move").send({ sprintId: sprint.id });
  await createTicket(agent, { type: "BUG", title: "urgent 2", priority: "URGENT" }); // 9

  const res = await agent.get("/backlog");
  expect(res.status).toBe(200);
  expect(res.body.backlog.map((t: any) => t.key)).toEqual(["PRJ-2", "PRJ-9", "PRJ-3", "PRJ-1"]);
  expect(res.body.sprints).toHaveLength(1);
  expect(res.body.sprints[0].tickets.map((t: any) => t.key)).toEqual(["PRJ-8"]);
});

it("move trong nhóm: thả giữa A và B → thứ tự A, X, B", async () => {
  const { agent } = await setupProject();
  const a = await createTicket(agent, { type: "TASK", title: "A", priority: "HIGH" });
  const b = await createTicket(agent, { type: "TASK", title: "B", priority: "HIGH" });
  await createTicket(agent, { type: "TASK", title: "C", priority: "HIGH" });
  const res = await agent.post("/tickets/PRJ-3/move").send({ sprintId: null, beforeId: a.id, afterId: b.id });
  expect(res.status).toBe(200);
  expect(await backlogKeys(agent, "HIGH")).toEqual(["PRJ-1", "PRJ-3", "PRJ-2"]);
  // Đổi chỉ thứ tự → không có Activity mới
  const acts = await prisma.activity.count({ where: { ticket: { number: 3 } } });
  expect(acts).toBe(1);
});

it("move lên đầu nhóm (chỉ afterId) và xuống cuối (chỉ beforeId)", async () => {
  const { agent } = await setupProject();
  const a = await createTicket(agent, { type: "TASK", title: "A", priority: "HIGH" });
  await createTicket(agent, { type: "TASK", title: "B", priority: "HIGH" });
  const c = await createTicket(agent, { type: "TASK", title: "C", priority: "HIGH" });
  await agent.post("/tickets/PRJ-3/move").send({ sprintId: null, beforeId: null, afterId: a.id });
  expect(await backlogKeys(agent, "HIGH")).toEqual(["PRJ-3", "PRJ-1", "PRJ-2"]);
  await agent.post("/tickets/PRJ-1/move").send({ sprintId: null, beforeId: (await agent.get("/tickets/PRJ-2")).body.id });
  expect(await backlogKeys(agent, "HIGH")).toEqual(["PRJ-3", "PRJ-2", "PRJ-1"]);
  expect(c.key).toBe("PRJ-3");
});

it("thả sang nhóm URGENT → priority đổi, có Activity priority High → Urgent", async () => {
  const { agent } = await setupProject();
  const u = await createTicket(agent, { type: "TASK", title: "U", priority: "URGENT" });
  await createTicket(agent, { type: "TASK", title: "H", priority: "HIGH" });
  const res = await agent.post("/tickets/PRJ-2/move").send({ sprintId: null, priority: "URGENT", beforeId: u.id });
  expect(res.body.priority).toBe("URGENT");
  expect(await backlogKeys(agent, "URGENT")).toEqual(["PRJ-1", "PRJ-2"]);
  const acts = (await agent.get("/tickets/PRJ-2/activities")).body;
  expect(acts[0]).toMatchObject({ field: "priority", oldValue: "High", newValue: "Urgent" });
});

it("thả vào sprint → sprintId đổi, sub-task đổi theo, Activity sprint 'Backlog' → 'Sprint 1'", async () => {
  const { agent } = await setupProject();
  const sprint = await createSprint({ name: "Sprint 1" });
  const s = await createTicket(agent, { type: "STORY", title: "S" });
  await createTicket(agent, { type: "SUBTASK", title: "sub", parentId: s.id });
  const res = await agent.post("/tickets/PRJ-1/move").send({ sprintId: sprint.id });
  expect(res.body).toMatchObject({ sprintId: sprint.id, sprintName: "Sprint 1" });
  expect((await agent.get("/tickets/PRJ-2")).body.sprintId).toBe(sprint.id);
  const acts = (await agent.get("/tickets/PRJ-1/activities")).body;
  expect(acts[0]).toMatchObject({ field: "sprint", oldValue: "Backlog", newValue: "Sprint 1" });
  const subActs = (await agent.get("/tickets/PRJ-2/activities")).body;
  expect(subActs[0]).toMatchObject({ field: "sprint", newValue: "Sprint 1" });
});

it("move epic hoặc sub-task → 400", async () => {
  const { agent } = await setupProject();
  const e = await createTicket(agent, { type: "EPIC", title: "E" });
  const s = await createTicket(agent, { type: "STORY", title: "S" });
  const sub = await createTicket(agent, { type: "SUBTASK", title: "sub", parentId: s.id });
  expect((await agent.post(`/tickets/${e.key}/move`).send({ sprintId: null })).status).toBe(400);
  expect((await agent.post(`/tickets/${sub.key}/move`).send({ sprintId: null })).status).toBe(400);
});

it("beforeId ở làn khác / là chính nó / before đứng sau after → 400 và không đổi gì", async () => {
  const { agent } = await setupProject();
  const sprint = await createSprint();
  const a = await createTicket(agent, { type: "TASK", title: "A", priority: "HIGH" });
  const b = await createTicket(agent, { type: "TASK", title: "B", priority: "HIGH" });
  const low = await createTicket(agent, { type: "TASK", title: "L", priority: "LOW" });
  const x = await createTicket(agent, { type: "TASK", title: "X", priority: "HIGH" });
  const before = (await agent.get(`/tickets/${x.key}`)).body;
  for (const body of [
    { sprintId: null, beforeId: low.id }, // khác nhóm priority
    { sprintId: sprint.id, beforeId: a.id }, // khác sprint
    { sprintId: null, beforeId: x.id }, // chính nó
    { sprintId: null, beforeId: b.id, afterId: a.id }, // sai thứ tự
    { sprintId: null, beforeId: 99999 },
  ]) {
    const res = await agent.post(`/tickets/${x.key}/move`).send(body);
    expect(res.status).toBe(400);
  }
  const after = (await agent.get(`/tickets/${x.key}`)).body;
  expect(after).toMatchObject({ backlogRank: before.backlogRank, sprintId: null, priority: "HIGH" });
});

it("move vào sprint COMPLETED hoặc không tồn tại → 400", async () => {
  const { agent } = await setupProject();
  const done = await createSprint({ state: "COMPLETED" });
  await createTicket(agent, { type: "TASK", title: "A" });
  expect((await agent.post("/tickets/PRJ-1/move").send({ sprintId: done.id })).status).toBe(400);
  expect((await agent.post("/tickets/PRJ-1/move").send({ sprintId: 9999 })).status).toBe(400);
});

it("tạo sub-task dưới story trong sprint → sub-task có cùng sprintId", async () => {
  const { agent } = await setupProject();
  const sprint = await createSprint();
  const s = await createTicket(agent, { type: "STORY", title: "S" });
  await agent.post(`/tickets/${s.key}/move`).send({ sprintId: sprint.id });
  const sub = await createTicket(agent, { type: "SUBTASK", title: "sub", parentId: s.id });
  expect(sub.sprintId).toBe(sprint.id);
});

it("PATCH sprintId: đổi sprint của cha đồng bộ sub-task; EPIC/SUBTASK → 400", async () => {
  const { agent } = await setupProject();
  const sprint = await createSprint();
  const s = await createTicket(agent, { type: "STORY", title: "S" });
  const sub = await createTicket(agent, { type: "SUBTASK", title: "sub", parentId: s.id });
  const e = await createTicket(agent, { type: "EPIC", title: "E" });
  expect((await agent.patch(`/tickets/${s.key}`).send({ sprintId: sprint.id })).body.sprintId).toBe(sprint.id);
  expect((await agent.get(`/tickets/${sub.key}`)).body.sprintId).toBe(sprint.id);
  expect((await agent.patch(`/tickets/${sub.key}`).send({ sprintId: null })).status).toBe(400);
  expect((await agent.patch(`/tickets/${e.key}`).send({ sprintId: sprint.id })).status).toBe(400);
});

it("GET /tickets?sprint=<id> và sprint=backlog", async () => {
  const { agent } = await setupProject();
  const sprint = await createSprint();
  await createTicket(agent, { type: "TASK", title: "A" });
  await createTicket(agent, { type: "TASK", title: "B" });
  await agent.post("/tickets/PRJ-1/move").send({ sprintId: sprint.id });
  expect((await agent.get(`/tickets?sprint=${sprint.id}`)).body.map((t: any) => t.key)).toEqual(["PRJ-1"]);
  expect((await agent.get("/tickets?sprint=backlog")).body.map((t: any) => t.key)).toEqual(["PRJ-2"]);
});
