import { compareRank } from "../src/domain/rank";
import { createSprint, createTicket, resetDb, setupProject } from "./helpers";

beforeEach(resetDb);

const day = 86_400_000;
const newSprint = (agent: any, body: Record<string, unknown> = {}) =>
  agent.post("/sprints").send({
    name: "Sprint 1",
    startDate: "2026-12-01",
    endDate: "2026-12-14",
    ...body,
  });

it("tạo sprint → 201 PLANNED; tên rỗng → 400", async () => {
  const { agent } = await setupProject();
  const res = await newSprint(agent, { goal: "Ra mắt giỏ hàng" });
  expect(res.status).toBe(201);
  expect(res.body).toMatchObject({ name: "Sprint 1", goal: "Ra mắt giỏ hàng", state: "PLANNED" });
  expect((await newSprint(agent, { name: " " })).status).toBe(400);
});

it("endDate < startDate khi tạo và khi sửa → 400", async () => {
  const { agent } = await setupProject();
  expect((await newSprint(agent, { startDate: "2026-12-10", endDate: "2026-12-01" })).status).toBe(400);
  const s = (await newSprint(agent)).body;
  expect((await agent.patch(`/sprints/${s.id}`).send({ endDate: "2026-11-01" })).status).toBe(400);
  const ok = await agent.patch(`/sprints/${s.id}`).send({ name: "Đổi tên" });
  expect(ok.body.name).toBe("Đổi tên");
});

it("start: PLANNED → ACTIVE; khi đã có ACTIVE → 409", async () => {
  const { agent } = await setupProject();
  const a = (await newSprint(agent)).body;
  const b = (await newSprint(agent, { name: "Sprint 2" })).body;
  const res = await agent.post(`/sprints/${a.id}/start`);
  expect(res.status).toBe(200);
  expect(res.body.state).toBe("ACTIVE");
  expect(res.body.startedAt).not.toBeNull();
  const conflict = await agent.post(`/sprints/${b.id}/start`);
  expect(conflict.status).toBe(409);
  expect(conflict.body.message).toBe("Đã có sprint đang chạy");
  expect((await agent.post(`/sprints/${a.id}/start`)).status).toBe(400);
});

it("2 request start song song cho 2 sprint → đúng 1 thành công và 1 bị 409", async () => {
  const { agent } = await setupProject();
  const a = (await newSprint(agent)).body;
  const b = (await newSprint(agent, { name: "Sprint 2" })).body;
  const res = await Promise.all([agent.post(`/sprints/${a.id}/start`), agent.post(`/sprints/${b.id}/start`)]);
  expect(res.map((r) => r.status).sort()).toEqual([200, 409]);
});

async function activeWith(agent: any) {
  const s = (await newSprint(agent, { name: "Sprint A" })).body;
  await createTicket(agent, { type: "TASK", title: "done", priority: "LOW" }); // 1
  await createTicket(agent, { type: "TASK", title: "todo", priority: "LOW" }); // 2
  await createTicket(agent, { type: "BUG", title: "review", priority: "LOW" }); // 3
  for (const k of ["PRJ-1", "PRJ-2", "PRJ-3"]) await agent.post(`/tickets/${k}/move`).send({ sprintId: s.id });
  await agent.patch("/tickets/PRJ-1").send({ status: "DONE" });
  await agent.patch("/tickets/PRJ-3").send({ status: "IN_REVIEW" });
  await createTicket(agent, { type: "TASK", title: "backlog low", priority: "LOW" }); // 4
  await agent.post(`/sprints/${s.id}/start`);
  return s;
}

it("complete → backlog: ticket chưa Done về backlog ở cuối nhóm; ticket Done ở lại; sprint COMPLETED", async () => {
  const { agent } = await setupProject();
  const s = await activeWith(agent);
  const res = await agent.post(`/sprints/${s.id}/complete`).send({ moveTo: "backlog" });
  expect(res.status).toBe(200);
  expect(res.body).toMatchObject({ movedCount: 2, target: null, sprint: { state: "COMPLETED" } });
  expect(res.body.sprint.completedAt).not.toBeNull();
  const backlog = (await agent.get("/backlog")).body.backlog.map((t: any) => t.key);
  expect(backlog).toEqual(["PRJ-4", "PRJ-2", "PRJ-3"]);
  expect((await agent.get("/tickets/PRJ-1")).body.sprintId).toBe(s.id);
});

it("complete → sprint có sẵn: ticket chưa Done sang sprint đó", async () => {
  const { agent } = await setupProject();
  const s = await activeWith(agent);
  const next = (await newSprint(agent, { name: "Sprint B" })).body;
  const res = await agent.post(`/sprints/${s.id}/complete`).send({ moveTo: next.id });
  expect(res.body).toMatchObject({ movedCount: 2, target: { id: next.id } });
  expect((await agent.get(`/tickets?sprint=${next.id}`)).body.map((t: any) => t.key).sort()).toEqual(["PRJ-2", "PRJ-3"]);
});

it("complete → new: tạo sprint '<tên> (tiếp)' PLANNED cùng độ dài và ticket chuyển sang", async () => {
  const { agent } = await setupProject();
  const s = await activeWith(agent);
  const res = await agent.post(`/sprints/${s.id}/complete`).send({ moveTo: "new" });
  expect(res.body.target).toMatchObject({ name: "Sprint A (tiếp)", state: "PLANNED" });
  const len = new Date(res.body.target.endDate).getTime() - new Date(res.body.target.startDate).getTime();
  expect(Math.round(len / day)).toBe(13);
  expect((await agent.get(`/tickets?sprint=${res.body.target.id}`)).body).toHaveLength(2);
});

it("cha chưa Done có sub-task Done → cả hai chuyển; cha Done có sub-task chưa Done → cả hai ở lại", async () => {
  const { agent } = await setupProject();
  const s = (await newSprint(agent)).body;
  const open = await createTicket(agent, { type: "STORY", title: "open" }); // 1
  const done = await createTicket(agent, { type: "STORY", title: "done" }); // 2
  await agent.post(`/tickets/${open.key}/move`).send({ sprintId: s.id });
  await agent.post(`/tickets/${done.key}/move`).send({ sprintId: s.id });
  const subDone = await createTicket(agent, { type: "SUBTASK", title: "a", parentId: open.id }); // 3
  const subOpen = await createTicket(agent, { type: "SUBTASK", title: "b", parentId: done.id }); // 4
  await agent.patch(`/tickets/${subDone.key}`).send({ status: "DONE" });
  await agent.patch(`/tickets/${done.key}`).send({ status: "DONE" });
  await agent.post(`/sprints/${s.id}/start`);
  const res = await agent.post(`/sprints/${s.id}/complete`).send({ moveTo: "backlog" });
  expect(res.body.movedCount).toBe(1);
  expect((await agent.get(`/tickets/${open.key}`)).body.sprintId).toBeNull();
  expect((await agent.get(`/tickets/${subDone.key}`)).body.sprintId).toBeNull();
  expect((await agent.get(`/tickets/${done.key}`)).body.sprintId).toBe(s.id);
  expect((await agent.get(`/tickets/${subOpen.key}`)).body.sprintId).toBe(s.id);
});

it("moveTo là chính sprint / sprint COMPLETED / complete sprint PLANNED → 400", async () => {
  const { agent } = await setupProject();
  const s = await activeWith(agent);
  const old = await createSprint({ state: "COMPLETED", name: "Old" });
  const planned = (await newSprint(agent, { name: "P" })).body;
  expect((await agent.post(`/sprints/${s.id}/complete`).send({ moveTo: s.id })).status).toBe(400);
  expect((await agent.post(`/sprints/${s.id}/complete`).send({ moveTo: old.id })).status).toBe(400);
  expect((await agent.post(`/sprints/${s.id}/complete`).send({ moveTo: "elsewhere" })).status).toBe(400);
  expect((await agent.post(`/sprints/${planned.id}/complete`).send({ moveTo: "backlog" })).status).toBe(400);
});

it("xóa sprint PLANNED → ticket về backlog; xóa sprint ACTIVE → 400", async () => {
  const { agent } = await setupProject();
  const p = (await newSprint(agent)).body;
  await createTicket(agent, { type: "TASK", title: "x" });
  await agent.post("/tickets/PRJ-1/move").send({ sprintId: p.id });
  expect((await agent.delete(`/sprints/${p.id}`)).status).toBe(204);
  expect((await agent.get("/tickets/PRJ-1")).body.sprintId).toBeNull();
  const a = (await newSprint(agent, { name: "A" })).body;
  await agent.post(`/sprints/${a.id}/start`);
  expect((await agent.delete(`/sprints/${a.id}`)).status).toBe(400);
});

it("Activity sprint ghi đúng tên cũ → mới cho ticket được chuyển khi complete", async () => {
  const { agent } = await setupProject();
  const s = await activeWith(agent);
  const res = await agent.post(`/sprints/${s.id}/complete`).send({ moveTo: "new" });
  const acts = (await agent.get("/tickets/PRJ-2/activities")).body;
  expect(acts[0]).toMatchObject({ field: "sprint", oldValue: "Sprint A", newValue: res.body.target.name });
});

it("GET /sprints?state= và GET /sprints/active (gồm cả sub-task, theo rank)", async () => {
  const { agent } = await setupProject();
  expect((await agent.get("/sprints/active")).body).toBeNull();
  const s = await activeWith(agent);
  await createSprint({ state: "COMPLETED", name: "Old" });
  expect((await agent.get("/sprints?state=COMPLETED")).body.map((x: any) => x.name)).toEqual(["Old"]);
  expect((await agent.get("/sprints")).body).toHaveLength(2);
  const sub = await createTicket(agent, { type: "SUBTASK", title: "sub", parentId: (await agent.get("/tickets/PRJ-2")).body.id });
  const active = (await agent.get("/sprints/active")).body;
  expect(active.id).toBe(s.id);
  expect(active.tickets.map((t: any) => t.key)).toContain(sub.key);
  const ranks = active.tickets.map((t: any) => t.backlogRank);
  expect([...ranks].sort(compareRank)).toEqual(ranks);
});
