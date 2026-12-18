import { createUser, loginAs, resetDb } from "./helpers";

beforeEach(resetDb);

async function setup() {
  const me = await createUser({ username: "po1", displayName: "An", role: "PO" });
  return { me, agent: await loginAs(me) };
}

it("GET /users trả danh sách sắp theo displayName, không có passwordHash", async () => {
  const { agent } = await setup();
  await createUser({ displayName: "Bình" });
  const res = await agent.get("/users");
  expect(res.status).toBe(200);
  expect(res.body.map((u: any) => u.displayName)).toEqual(["An", "Bình"]);
  expect(res.body[0].passwordHash).toBeUndefined();
});

it("POST /users tạo user → 201, username lưu chữ thường, đăng nhập được", async () => {
  const { agent } = await setup();
  const res = await agent.post("/users").send({ username: "Dev9", displayName: "Dev Chín", role: "DEV", password: "password123" });
  expect(res.status).toBe(201);
  expect(res.body).toMatchObject({ username: "dev9", role: "DEV", isActive: true });
  await loginAs({ username: "dev9" });
});

it("POST /users trùng username khác hoa/thường → 409", async () => {
  const { agent } = await setup();
  await createUser({ username: "minh" });
  const res = await agent.post("/users").send({ username: "Minh", displayName: "M", role: "DEV", password: "password123" });
  expect(res.status).toBe(409);
  expect(res.body.message).toBe("Tên đăng nhập đã tồn tại");
});

it("POST /users thiếu trường / role sai / password ngắn / username sai định dạng → 400", async () => {
  const { agent } = await setup();
  const base = { username: "dev9", displayName: "D", role: "DEV", password: "password123" };
  for (const body of [
    { ...base, displayName: "" },
    { ...base, role: "ADMIN" },
    { ...base, password: "short" },
    { ...base, username: "a b" },
    { ...base, username: "ab" },
  ]) {
    expect((await agent.post("/users").send(body)).status).toBe(400);
  }
});

it("PATCH /users/:id đổi vai trò, tên, vô hiệu hóa", async () => {
  const { agent } = await setup();
  const u = await createUser();
  const res = await agent.patch(`/users/${u.id}`).send({ role: "BA", displayName: "Mới", isActive: false });
  expect(res.status).toBe(200);
  expect(res.body).toMatchObject({ role: "BA", displayName: "Mới", isActive: false });
});

it("PATCH tự vô hiệu hóa chính mình → 400", async () => {
  const { me, agent } = await setup();
  const res = await agent.patch(`/users/${me.id}`).send({ isActive: false });
  expect(res.status).toBe(400);
  expect(res.body.message).toBe("Không thể vô hiệu hóa chính mình");
});

it("PATCH user không tồn tại → 404; role sai → 400", async () => {
  const { me, agent } = await setup();
  expect((await agent.patch("/users/9999").send({ role: "BA" })).status).toBe(404);
  expect((await agent.patch(`/users/${me.id}`).send({ role: "X" })).status).toBe(400);
});

it("reset-password: ngắn → 400; hợp lệ → 204 và đăng nhập bằng mật khẩu mới", async () => {
  const { agent } = await setup();
  const u = await createUser({ username: "dev7" });
  expect((await agent.post(`/users/${u.id}/reset-password`).send({ password: "123" })).status).toBe(400);
  expect((await agent.post(`/users/${u.id}/reset-password`).send({ password: "brandnew99" })).status).toBe(204);
  await loginAs(u, "brandnew99");
});
