import { prisma } from "../src/lib/prisma";
import { resetDb, setupProject } from "./helpers";

beforeEach(resetDb);

const add = async (agent: any, body: Record<string, unknown>) => {
  const res = await agent.post("/wbs").send(body);
  if (res.status !== 201) throw new Error(`${res.status} ${JSON.stringify(res.body)}`);
  return res.body;
};
const codes = (tree: any[]): string[] =>
  tree.flatMap((n) => [`${n.code} ${n.name}`, ...codes(n.children)]);

async function sample(agent: any) {
  const a = await add(agent, { name: "A" });
  const b = await add(agent, { name: "B" });
  const a1 = await add(agent, { name: "A1", parentId: a.id });
  const a2 = await add(agent, { name: "A2", parentId: a.id });
  const a2x = await add(agent, { name: "A2x", parentId: a2.id });
  return { a, b, a1, a2, a2x };
}

it("tạo node và GET /wbs trả cây có mã đúng", async () => {
  const { agent, me } = await setupProject();
  await sample(agent);
  const res = await agent.get("/wbs");
  expect(res.status).toBe(200);
  expect(codes(res.body)).toEqual(["1 A", "1.1 A1", "1.2 A2", "1.2.1 A2x", "2 B"]);
  const n = await add(agent, { name: "  C  ", ownerId: me.id, estimate: 4.5, description: "mô tả" });
  expect(n).toMatchObject({ name: "C", estimate: 4.5, owner: { id: me.id }, progress: { done: 0, total: 0 } });
  const detail = await agent.get(`/wbs/${n.id}`);
  expect(detail.body).toMatchObject({ code: "3", description: "mô tả", tickets: [] });
});

it("validate: tên rỗng, estimate âm, parentId không tồn tại → 400; id lạ → 404", async () => {
  const { agent } = await setupProject();
  expect((await agent.post("/wbs").send({ name: " " })).status).toBe(400);
  expect((await agent.post("/wbs").send({ name: "x", estimate: -1 })).status).toBe(400);
  expect((await agent.post("/wbs").send({ name: "x", parentId: 9999 })).status).toBe(400);
  expect((await agent.get("/wbs/9999")).status).toBe(404);
});

it("PATCH sửa tên/estimate/owner", async () => {
  const { agent } = await setupProject();
  const { a } = await sample(agent);
  const res = await agent.patch(`/wbs/${a.id}`).send({ name: "Phân tích", estimate: null, ownerId: null });
  expect(res.status).toBe(200);
  expect(res.body).toMatchObject({ name: "Phân tích", estimate: null, owner: null });
});

it("move con của 1 lên gốc vị trí 0 → thành 1, các node khác đánh lại", async () => {
  const { agent } = await setupProject();
  const { a2 } = await sample(agent);
  const res = await agent.post(`/wbs/${a2.id}/move`).send({ parentId: null, position: 0 });
  expect(res.status).toBe(200);
  expect(codes(res.body)).toEqual(["1 A2", "1.1 A2x", "2 A", "2.1 A1", "3 B"]);
  const rows = await prisma.wbsNode.findMany({ where: { parentId: null }, orderBy: { position: "asc" } });
  expect(rows.map((r) => r.position)).toEqual([0, 1, 2]);
});

it("move vào chính nó hoặc con cháu → 400, cây không đổi", async () => {
  const { agent } = await setupProject();
  const { a, a2x } = await sample(agent);
  const before = codes((await agent.get("/wbs")).body);
  for (const parentId of [a.id, a2x.id]) {
    const res = await agent.post(`/wbs/${a.id}/move`).send({ parentId, position: 0 });
    expect(res.status).toBe(400);
    expect(res.body.message ?? res.body.error).toBe("Không thể chuyển node vào chính nó hoặc node con");
  }
  expect(codes((await agent.get("/wbs")).body)).toEqual(before);
});

it("position ngoài khoảng bị kẹp về cuối/đầu", async () => {
  const { agent } = await setupProject();
  const { a1, b } = await sample(agent);
  let res = await agent.post(`/wbs/${a1.id}/move`).send({ parentId: null, position: 99 });
  expect(codes(res.body).filter((c) => !c.includes("."))).toEqual(["1 A", "2 B", "3 A1"]);
  res = await agent.post(`/wbs/${b.id}/move`).send({ parentId: null, position: -3 });
  expect(codes(res.body).filter((c) => !c.includes("."))).toEqual(["1 B", "2 A", "3 A1"]);
});

it("delete node có con cháu → deletedCount, đánh lại anh em", async () => {
  const { agent } = await setupProject();
  const { a } = await sample(agent);
  const res = await agent.delete(`/wbs/${a.id}`);
  expect(res.status).toBe(200);
  expect(res.body).toEqual({ deletedCount: 4 });
  expect(codes((await agent.get("/wbs")).body)).toEqual(["1 B"]);
  expect((await prisma.wbsNode.findFirstOrThrow()).position).toBe(0);
});
