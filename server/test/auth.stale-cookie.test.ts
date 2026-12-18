import request from "supertest";
import { createApp } from "../src/app";
import { prisma } from "../src/lib/prisma";
import { createUser, loginAs, resetDb } from "./helpers";

beforeEach(resetDb);

const clearsCookie = (res: request.Response) =>
  ([] as string[]).concat(res.headers["set-cookie"] ?? []).some((c) => /^pm_token=;/.test(c) && /Expires=Thu, 01 Jan 1970/.test(c));

it("401 vì user bị vô hiệu hóa → xóa cookie để client về được trang login", async () => {
  const u = await createUser();
  const agent = await loginAs(u);
  await prisma.user.update({ where: { id: u.id }, data: { isActive: false } });
  const res = await agent.get("/auth/me");
  expect(res.status).toBe(401);
  expect(clearsCookie(res)).toBe(true);
});

it("401 vì token rác → xóa cookie", async () => {
  const res = await request(createApp()).get("/users").set("Cookie", "pm_token=garbage");
  expect(res.status).toBe(401);
  expect(clearsCookie(res)).toBe(true);
});
