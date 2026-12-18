import { createProject, createUser, loginAs, resetDb } from "./helpers";

beforeEach(resetDb);

it("GET /project trả dự án", async () => {
  await createProject({ key: "PRJ", name: "Mini" });
  const agent = await loginAs(await createUser());
  const res = await agent.get("/project");
  expect(res.status).toBe(200);
  expect(res.body).toMatchObject({ key: "PRJ", name: "Mini" });
  expect(res.body.nextTicketNumber).toBeUndefined();
});

it("PATCH /project key sai định dạng → 400; hợp lệ → 200", async () => {
  await createProject();
  const agent = await loginAs(await createUser());
  for (const key of ["prj", "P", "PRJ-1", "ABCDEFGHIJK"]) {
    expect((await agent.patch("/project").send({ key })).status).toBe(400);
  }
  const ok = await agent.patch("/project").send({ key: "ABC2", name: "Tên mới" });
  expect(ok.status).toBe(200);
  expect(ok.body).toMatchObject({ key: "ABC2", name: "Tên mới" });
});

it("PATCH /project name rỗng → 400", async () => {
  await createProject();
  const agent = await loginAs(await createUser());
  expect((await agent.patch("/project").send({ name: "  " })).status).toBe(400);
});
