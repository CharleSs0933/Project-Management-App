import { prisma } from "../src/lib/prisma";
import { createTicket, createUser, resetDb, setupProject } from "./helpers";

beforeEach(resetDb);

const acts = async (agent: any, key: string) => (await agent.get(`/tickets/${key}/activities`)).body;

it("đổi status tự do TODO→DONE→IN_PROGRESS, mỗi lần 1 Activity status với nhãn cũ/mới", async () => {
  const { agent } = await setupProject();
  await createTicket(agent, { type: "TASK", title: "a" });
  expect((await agent.patch("/tickets/PRJ-1").send({ status: "DONE" })).status).toBe(200);
  const res = await agent.patch("/tickets/PRJ-1").send({ status: "IN_PROGRESS" });
  expect(res.body.status).toBe("IN_PROGRESS");
  const list = await acts(agent, "PRJ-1");
  expect(list.filter((a: any) => a.field === "status").map((a: any) => [a.oldValue, a.newValue])).toEqual([
    ["Done", "In Progress"],
    ["To Do", "Done"],
  ]);
  expect(list[list.length - 1].kind).toBe("CREATED");
});

it("status 'BLOCKED' → 400", async () => {
  const { agent } = await setupProject();
  await createTicket(agent, { type: "TASK", title: "a" });
  expect((await agent.patch("/tickets/PRJ-1").send({ status: "BLOCKED" })).status).toBe(400);
});

it("PATCH gửi lại giá trị cũ → không có Activity mới", async () => {
  const { agent } = await setupProject();
  await createTicket(agent, { type: "TASK", title: "a", priority: "HIGH", storyPoints: 3 });
  await agent.patch("/tickets/PRJ-1").send({ title: "a", priority: "HIGH", storyPoints: 3, status: "TODO" });
  expect(await acts(agent, "PRJ-1")).toHaveLength(1);
});

it("đổi assignee ghi tên hiển thị; sửa description ghi field description, value null; đổi title ghi cũ/mới", async () => {
  const { agent } = await setupProject();
  const dev = await createUser({ displayName: "Đặng Minh" });
  await createTicket(agent, { type: "TASK", title: "a" });
  await agent.patch("/tickets/PRJ-1").send({ assigneeId: dev.id, description: "mới", title: "b" });
  const list = await acts(agent, "PRJ-1");
  const byField = Object.fromEntries(list.filter((a: any) => a.field).map((a: any) => [a.field, a]));
  expect(byField.assignee).toMatchObject({ oldValue: null, newValue: "Đặng Minh", kind: "FIELD_CHANGED" });
  expect(byField.description).toMatchObject({ oldValue: null, newValue: null });
  expect(byField.title).toMatchObject({ oldValue: "a", newValue: "b" });
  expect(byField.assignee.actor.displayName).toBe("Tôi");
});

it("GET prj-1 và OLD-1 đều trả ticket số 1; PRJ-999 và rác → 404", async () => {
  const { agent } = await setupProject();
  await createTicket(agent, { type: "TASK", title: "a" });
  expect((await agent.get("/tickets/prj-1")).body.number).toBe(1);
  expect((await agent.get("/tickets/OLD-1")).body.number).toBe(1);
  expect((await agent.get("/tickets/PRJ-999")).status).toBe(404);
  expect((await agent.get("/tickets/abc")).status).toBe(404);
});

it("GET chi tiết có danh sách sub-task", async () => {
  const { agent } = await setupProject();
  const s = await createTicket(agent, { type: "STORY", title: "s" });
  await createTicket(agent, { type: "SUBTASK", title: "sub", parentId: s.id });
  const res = await agent.get("/tickets/PRJ-1");
  expect(res.body.subtaskCount).toBe(1);
  expect(res.body.subtasks.map((t: any) => t.key)).toEqual(["PRJ-2"]);
});

it("đổi STORY→EPIC khi có sub-task → 400; EPIC→TASK khi còn con → 400; TASK→SUBTASK → 400; STORY→BUG ok", async () => {
  const { agent } = await setupProject();
  const s = await createTicket(agent, { type: "STORY", title: "s" });
  await createTicket(agent, { type: "SUBTASK", title: "sub", parentId: s.id });
  const e = await createTicket(agent, { type: "EPIC", title: "e" });
  await createTicket(agent, { type: "TASK", title: "t", epicId: e.id });
  expect((await agent.patch(`/tickets/${s.key}`).send({ type: "EPIC" })).status).toBe(400);
  expect((await agent.patch(`/tickets/${e.key}`).send({ type: "TASK" })).status).toBe(400);
  expect((await agent.patch("/tickets/PRJ-4").send({ type: "SUBTASK" })).status).toBe(400);
  expect((await agent.patch("/tickets/PRJ-2").send({ type: "TASK" })).status).toBe(400);
  const ok = await agent.patch(`/tickets/${s.key}`).send({ type: "BUG", severity: "MINOR" });
  expect(ok.body).toMatchObject({ type: "BUG", severity: "MINOR" });
});

it("đổi khỏi BUG giữ dữ liệu Bug", async () => {
  const { agent } = await setupProject();
  await createTicket(agent, { type: "BUG", title: "b", environment: "Chrome" });
  const res = await agent.patch("/tickets/PRJ-1").send({ type: "TASK" });
  expect(res.body).toMatchObject({ type: "TASK", environment: "Chrome" });
});

it("đổi epic của task sang ticket không phải epic → 400; gán epicId cho sub-task → 400", async () => {
  const { agent } = await setupProject();
  const s = await createTicket(agent, { type: "STORY", title: "s" });
  const sub = await createTicket(agent, { type: "SUBTASK", title: "sub", parentId: s.id });
  const e = await createTicket(agent, { type: "EPIC", title: "e" });
  expect((await agent.patch(`/tickets/${s.key}`).send({ epicId: sub.id })).status).toBe(400);
  expect((await agent.patch(`/tickets/${sub.key}`).send({ epicId: e.id })).status).toBe(400);
  const ok = await agent.patch(`/tickets/${s.key}`).send({ epicId: e.id });
  expect(ok.body.epicKey).toBe(e.key);
});

it("xóa epic: con mất epicId và có Activity epic; GET epic → 404", async () => {
  const { agent } = await setupProject();
  const e = await createTicket(agent, { type: "EPIC", title: "e" });
  const t = await createTicket(agent, { type: "TASK", title: "t", epicId: e.id });
  expect((await agent.delete(`/tickets/${e.key}`)).status).toBe(204);
  expect((await agent.get(`/tickets/${e.key}`)).status).toBe(404);
  const child = (await agent.get(`/tickets/${t.key}`)).body;
  expect(child.epicId).toBeNull();
  const list = await acts(agent, t.key);
  expect(list[0]).toMatchObject({ field: "epic", oldValue: e.key, newValue: null });
  const delActs = await prisma.activity.findMany({ where: { ticketId: e.id, kind: "DELETED" } });
  expect(delActs).toHaveLength(1);
});

it("xóa story có sub-task: sub-task cũng 404; tạo ticket mới không dùng lại số cũ", async () => {
  const { agent } = await setupProject();
  const s = await createTicket(agent, { type: "STORY", title: "s" });
  const sub = await createTicket(agent, { type: "SUBTASK", title: "sub", parentId: s.id });
  await agent.delete(`/tickets/${s.key}`);
  expect((await agent.get(`/tickets/${sub.key}`)).status).toBe(404);
  const t = await createTicket(agent, { type: "TASK", title: "new" });
  expect(t.number).toBe(3);
});

it("PATCH ticket đã xóa → 404", async () => {
  const { agent } = await setupProject();
  await createTicket(agent, { type: "TASK", title: "a" });
  await agent.delete("/tickets/PRJ-1");
  expect((await agent.patch("/tickets/PRJ-1").send({ title: "x" })).status).toBe(404);
  expect((await agent.delete("/tickets/PRJ-1")).status).toBe(404);
});
