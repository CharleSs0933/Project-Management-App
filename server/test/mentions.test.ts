import { parseMentions } from "../src/domain/mentions";

it("lấy id duy nhất theo thứ tự xuất hiện", () => {
  expect(parseMentions("hi @[An](1) và @[Bình](2) @[An](1)")).toEqual([1, 2]);
});

it("không nhầm email hay định dạng sai", () => {
  expect(parseMentions("email a@b.com")).toEqual([]);
  expect(parseMentions("@[x](abc)")).toEqual([]);
  expect(parseMentions("@An")).toEqual([]);
});

it("tên có khoảng trắng và dấu", () => {
  expect(parseMentions("@[Đặng Minh](12), xem giúp")).toEqual([12]);
});
