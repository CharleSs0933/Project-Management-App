import { toCsv } from "../src/domain/csv";
import { createTicket, resetDb, setupProject } from "./helpers";

beforeEach(resetDb);

it("toCsv bọc trường đặc biệt, nhân đôi ngoặc kép, null rỗng", () => {
  expect(toCsv([["a,b", 'c"d', "e\nf", null]])).toBe('"a,b","c""d","e\nf",');
  expect(toCsv([["x", 1], ["y", 2.5]])).toBe("x,1\r\ny,2.5");
});

it("toCsv chặn công thức Excel ở đầu ô chữ", () => {
  expect(toCsv([["=SUM(A1)", "+1", "@x", "-2", "ok"]])).toBe("'=SUM(A1),'+1,'@x,'-2,ok");
  expect(toCsv([[-2]])).toBe("-2");
});

it("GET /wbs/export.csv: BOM, header, thứ tự chiều sâu, bỏ ticket đã xóa", async () => {
  const { agent, me } = await setupProject();
  const a = (await agent.post("/wbs").send({ name: "Phân tích, thiết kế", ownerId: me.id, estimate: 8 })).body;
  await agent.post("/wbs").send({ name: "Triển khai" });
  const a1 = (await agent.post("/wbs").send({ name: 'Đặc tả "giỏ hàng"\nbản 2', parentId: a.id })).body;
  const t1 = await createTicket(agent, { type: "TASK", title: "T1" });
  const t2 = await createTicket(agent, { type: "TASK", title: "T2" });
  const t3 = await createTicket(agent, { type: "TASK", title: "T3" });
  await agent.patch(`/tickets/${t1.key}`).send({ status: "DONE" });
  for (const t of [t1, t2, t3]) await agent.post(`/wbs/${a1.id}/links`).send({ ticketKey: t.key });
  await agent.delete(`/tickets/${t3.key}`);

  const res = await agent.get("/wbs/export.csv");
  expect(res.status).toBe(200);
  expect(res.headers["content-type"]).toBe("text/csv; charset=utf-8");
  expect(res.headers["content-disposition"]).toBe('attachment; filename="wbs.csv"');
  expect(res.text.startsWith("\uFEFF")).toBe(true);
  expect(res.text.slice(1).split("\r\n")).toEqual([
    "Mã,Tên,Người phụ trách,Ước lượng (giờ),Ticket liên kết,Tiến độ",
    '1,"Phân tích, thiết kế",Tôi,8,,0/0',
    `1.1,"Đặc tả ""giỏ hàng""\nbản 2",,,"${t1.key}, ${t2.key}",1/2`,
    "2,Triển khai,,,,0/0",
  ]);
});
