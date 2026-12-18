import request from "supertest";
import jwt from "jsonwebtoken";
import { createApp } from "../src/app";
import { prisma } from "../src/lib/prisma";
import { createUser, loginAs, resetDb } from "./helpers";

beforeEach(resetDb);

describe("POST /auth/login", () => {
  it("login đúng → 200, trả user không có passwordHash, set cookie httpOnly", async () => {
    await createUser({ username: "minh" });
    const res = await request(createApp())
      .post("/auth/login")
      .send({ username: "Minh", password: "password123" });
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ username: "minh", role: "DEV" });
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.headers["set-cookie"][0]).toMatch(/pm_token=.*HttpOnly.*SameSite=Lax/i);
  });

  it("sai mật khẩu → 401", async () => {
    await createUser({ username: "minh" });
    const res = await request(createApp()).post("/auth/login").send({ username: "minh", password: "wrong-pass" });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Sai tên đăng nhập hoặc mật khẩu");
  });

  it("user isActive=false không đăng nhập được → 401", async () => {
    await createUser({ username: "minh", isActive: false });
    const res = await request(createApp()).post("/auth/login").send({ username: "minh", password: "password123" });
    expect(res.status).toBe(401);
  });
});

describe("requireAuth", () => {
  it("GET /auth/me không cookie → 401 Chưa đăng nhập", async () => {
    const res = await request(createApp()).get("/auth/me");
    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Chưa đăng nhập");
  });

  it("GET /auth/me với token rác / ký bằng secret khác → 401", async () => {
    const u = await createUser();
    const forged = jwt.sign({ userId: u.id }, "other-secret");
    for (const token of ["garbage", forged]) {
      const res = await request(createApp()).get("/auth/me").set("Cookie", `pm_token=${token}`);
      expect(res.status).toBe(401);
    }
  });

  it("cookie hợp lệ nhưng user bị vô hiệu sau đó → 401", async () => {
    const u = await createUser({ username: "minh" });
    const agent = await loginAs(u);
    expect((await agent.get("/auth/me")).status).toBe(200);
    await prisma.user.update({ where: { id: u.id }, data: { isActive: false } });
    expect((await agent.get("/auth/me")).status).toBe(401);
  });

  it("route lạ khi chưa đăng nhập → 401 (requireAuth chặn trước 404)", async () => {
    const res = await request(createApp()).get("/khong-ton-tai");
    expect(res.status).toBe(401);
  });

  it("GET /auth/me trả user hiện tại", async () => {
    const u = await createUser({ username: "minh", displayName: "Đặng Minh" });
    const res = await (await loginAs(u)).get("/auth/me");
    expect(res.body.user).toMatchObject({ id: u.id, displayName: "Đặng Minh" });
  });
});

describe("logout & change-password", () => {
  it("logout xóa cookie; /auth/me sau đó → 401", async () => {
    const agent = await loginAs(await createUser());
    expect((await agent.post("/auth/logout")).status).toBe(204);
    expect((await agent.get("/auth/me")).status).toBe(401);
  });

  it("change-password: sai hiện tại → 400; mới 7 ký tự → 400; hợp lệ → 204 và login bằng mật khẩu mới", async () => {
    const u = await createUser({ username: "minh" });
    const agent = await loginAs(u);
    const wrong = await agent.post("/auth/change-password").send({ currentPassword: "nope-nope", newPassword: "newpass123" });
    expect(wrong.status).toBe(400);
    expect(wrong.body.message).toBe("Mật khẩu hiện tại không đúng");
    const short = await agent.post("/auth/change-password").send({ currentPassword: "password123", newPassword: "1234567" });
    expect(short.status).toBe(400);
    expect(short.body.message).toBe("Mật khẩu tối thiểu 8 ký tự");
    const ok = await agent.post("/auth/change-password").send({ currentPassword: "password123", newPassword: "newpass123" });
    expect(ok.status).toBe(204);
    await loginAs(u, "newpass123");
  });
});
