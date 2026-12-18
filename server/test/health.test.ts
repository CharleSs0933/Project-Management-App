import request from "supertest";
import { createApp } from "../src/app";

it("GET /health trả 200", async () => {
  const res = await request(createApp()).get("/health");
  expect(res.status).toBe(200);
  expect(res.body).toEqual({ ok: true });
});

it("lỗi không xác định trả 500 với message tiếng Việt", async () => {
  const res = await request(createApp()).get("/__boom");
  expect(res.status).toBe(500);
  expect(res.body).toEqual({ message: "Lỗi máy chủ" });
});
