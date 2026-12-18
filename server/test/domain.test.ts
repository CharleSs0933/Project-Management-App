import { compareRank, rankBetween } from "../src/domain/rank";
import { formatTicketKey, parseTicketKey } from "../src/domain/ticketKey";
import { computeProgress } from "../src/domain/progress";

describe("rankBetween", () => {
  it("rankBetween(null,null) = '1'", () => {
    expect(rankBetween(null, null)).toBe("1");
  });

  it("nối đuôi tăng dần và đúng thứ tự 1000 lần", () => {
    let r: string | null = null;
    const all: string[] = [];
    for (let k = 0; k < 1000; k++) {
      r = rankBetween(r, null);
      all.push(r);
    }
    expect([...all].sort(compareRank)).toEqual(all);
    expect(all[999].length).toBeLessThan(45);
  });

  it("chèn giữa ngẫu nhiên 500 lần luôn a<r<b và không kết thúc bằng '0'", () => {
    const list: string[] = [rankBetween(null, null)];
    let seed = 42;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let k = 0; k < 500; k++) {
      const i = Math.floor(rnd() * (list.length + 1));
      const a = i === 0 ? null : list[i - 1];
      const b = i === list.length ? null : list[i];
      const r = rankBetween(a, b);
      if (a !== null) expect(compareRank(a, r)).toBeLessThan(0);
      if (b !== null) expect(compareRank(r, b)).toBeLessThan(0);
      expect(r.endsWith("0")).toBe(false);
      list.splice(i, 0, r);
    }
  });

  it("chèn đầu: rankBetween(null, '1') < '1'", () => {
    const r = rankBetween(null, "1");
    expect(compareRank(r, "1")).toBeLessThan(0);
    expect(r.endsWith("0")).toBe(false);
  });

  it("compareRank so sánh theo mã ký tự", () => {
    expect(compareRank("9", "a")).toBeLessThan(0);
    expect(compareRank("a", "a")).toBe(0);
    expect(compareRank("az", "b")).toBeLessThan(0);
  });
});

describe("ticket key", () => {
  it("formatTicketKey", () => {
    expect(formatTicketKey("PRJ", 12)).toBe("PRJ-12");
  });

  it("parseTicketKey", () => {
    expect(parseTicketKey("PRJ-12")).toBe(12);
    expect(parseTicketKey("prj-5")).toBe(5);
    expect(parseTicketKey("OLD2-7")).toBe(7);
    expect(parseTicketKey("12")).toBeNull();
    expect(parseTicketKey("PRJ-x")).toBeNull();
  });
});

describe("computeProgress", () => {
  it("bỏ epic/subtask, point null = 0, percent làm tròn", () => {
    expect(
      computeProgress([
        { type: "STORY", status: "DONE", storyPoints: 3 },
        { type: "BUG", status: "TODO", storyPoints: null },
        { type: "TASK", status: "IN_REVIEW", storyPoints: 5 },
        { type: "SUBTASK", status: "DONE", storyPoints: 8 },
        { type: "EPIC", status: "DONE", storyPoints: 13 },
      ]),
    ).toEqual({ tickets: { done: 1, total: 3, percent: 33 }, points: { done: 3, total: 8, percent: 38 } });
  });

  it("danh sách rỗng → percent 0", () => {
    expect(computeProgress([]).tickets.percent).toBe(0);
    expect(computeProgress([]).points.percent).toBe(0);
  });
});
