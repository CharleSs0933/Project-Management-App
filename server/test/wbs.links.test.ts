import { createTicket, resetDb, setupProject } from "./helpers";

beforeEach(resetDb);

async function setup() {
  const ctx = await setupProject();
  const root = (await ctx.agent.post("/wbs").send({ name: "Gốc" })).body;
  const node = (await ctx.agent.post("/wbs").send({ name: "Đặc tả", parentId: root.id })).body;
  const t = [];
  for (const title of ["T1", "T2", "T3"]) t.push(await createTicket(ctx.agent, { type: "TASK", title }));
  await ctx.agent.patch(`/tickets/${t[0].key}`).send({ status: "DONE" });
  return { ...ctx, node, t };
}
const link = (agent: any, id: number, ticketKey: string) => agent.post(`/wbs/${id}/links`).send({ ticketKey });

it("link ticket → progress đếm DONE/total, link trùng không nhân đôi", async () => {
  const { agent, node, t } = await setup();
  for (const x of t) expect((await link(agent, node.id, x.key)).status).toBe(204);
  expect((await link(agent, node.id, t[1].key)).status).toBe(204);
  const res = await agent.get(`/wbs/${node.id}`);
  expect(res.body.progress).toEqual({ done: 1, total: 3 });
  expect(res.body.tickets.map((x: any) => x.key)).toEqual(t.map((x) => x.key));
});

it("ticket xóa mềm không còn tính và không hiện", async () => {
  const { agent, node, t } = await setup();
  for (const x of t) await link(agent, node.id, x.key);
  await agent.delete(`/tickets/${t[2].key}`);
  const res = await agent.get(`/wbs/${node.id}`);
  expect(res.body.progress).toEqual({ done: 1, total: 2 });
  expect(res.body.tickets.map((x: any) => x.key)).not.toContain(t[2].key);
  expect((await link(agent, node.id, t[2].key)).status).toBe(404);
  expect((await link(agent, node.id, "PRJ-999")).status).toBe(404);
});

it("unlink giảm tiến độ; GET /tickets/:key/wbs trả node có mã", async () => {
  const { agent, node, t } = await setup();
  for (const x of t) await link(agent, node.id, x.key);
  const wbs = await agent.get(`/tickets/${t[0].key}/wbs`);
  expect(wbs.status).toBe(200);
  expect(wbs.body).toEqual([{ id: node.id, code: "1.1", name: "Đặc tả" }]);
  expect((await agent.delete(`/wbs/${node.id}/links/${t[0].key}`)).status).toBe(204);
  const res = await agent.get(`/wbs/${node.id}`);
  expect(res.body.progress).toEqual({ done: 0, total: 2 });
  expect((await agent.get(`/tickets/${t[0].key}/wbs`)).body).toEqual([]);
});
