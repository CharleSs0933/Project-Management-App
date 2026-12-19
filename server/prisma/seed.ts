import dotenv from "dotenv";
dotenv.config();
import type { Project, Role, User } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import { truncateAll } from "../src/lib/db";
import { clearUploads } from "../src/lib/uploads";
import { hashPassword } from "../src/services/authService";
import { createTicket, moveTicket, updateTicket } from "../src/services/ticketService";
import { completeSprint, createSprint, startSprint } from "../src/services/sprintService";
import { addComment } from "../src/services/commentService";
import { createWbsNode, linkTicket } from "../src/services/wbsService";
import { toPublicUser } from "../src/dto/user";
import type { TicketDTO } from "../src/dto/ticket";

export const SEED_PASSWORD = "password123";

const USERS: { username: string; displayName: string; role: Role }[] = [
  { username: "po1", displayName: "Nguyễn An", role: "PO" },
  { username: "po2", displayName: "Trần Bình", role: "PO" },
  { username: "ba1", displayName: "Lê Chi", role: "BA" },
  { username: "ba2", displayName: "Phạm Dung", role: "BA" },
  { username: "ba3", displayName: "Hoàng Giang", role: "BA" },
  { username: "dev1", displayName: "Vũ Hà", role: "DEV" },
  { username: "dev2", displayName: "Đỗ Khánh", role: "DEV" },
  { username: "dev3", displayName: "Bùi Lan", role: "DEV" },
  { username: "dev4", displayName: "Đặng Minh", role: "DEV" },
  { username: "dev5", displayName: "Ngô Nam", role: "DEV" },
];

export async function seedUsers(): Promise<User[]> {
  const passwordHash = await hashPassword(SEED_PASSWORD);
  const users: User[] = [];
  for (const [i, u] of USERS.entries()) {
    users.push(await prisma.user.create({ data: { ...u, passwordHash, profilePictureUrl: `p${i + 1}.jpeg` } }));
  }
  return users;
}

export async function seedProject(): Promise<Project> {
  return prisma.project.create({
    data: { key: "PRJ", name: "Mini Jira", description: "Dự án mẫu" },
  });
}

type SeedTicket = {
  type: string;
  title: string;
  epic?: number;
  priority?: string;
  points?: number;
  assignee?: number;
  reviewer?: number;
  status?: string;
  severity?: string;
  steps?: string;
  env?: string;
  description?: string;
};

/** epic = chỉ số trong EPICS; assignee, reviewer = chỉ số user (0–9). */
const EPICS = ["Đăng ký & đăng nhập", "Giỏ hàng", "Thanh toán"];

export const TICKETS: SeedTicket[] = [
  {
    type: "STORY", title: "Đăng ký bằng email", epic: 0, priority: "HIGH", points: 5, assignee: 5, reviewer: 6, status: "DONE",
    description: "Là khách hàng, tôi muốn **đăng ký bằng email** để mua hàng.\n\n- Email hợp lệ\n- Mật khẩu tối thiểu 8 ký tự",
  },
  { type: "STORY", title: "Đăng nhập bằng Google", epic: 0, priority: "MEDIUM", points: 3, assignee: 6, reviewer: 5, status: "IN_PROGRESS" },
  { type: "TASK", title: "Trang quên mật khẩu", epic: 0, priority: "LOW", points: 2, assignee: 7 },
  {
    type: "BUG", title: "Không gửi email xác nhận khi đăng ký", epic: 0, priority: "URGENT", points: 2, assignee: 5, reviewer: 8,
    status: "IN_REVIEW", severity: "CRITICAL", steps: "1. Đăng ký tài khoản mới\n2. Kiểm tra hộp thư", env: "Production",
  },
  { type: "STORY", title: "Thêm sản phẩm vào giỏ", epic: 1, priority: "HIGH", points: 5, assignee: 8, reviewer: 9, status: "DONE" },
  { type: "STORY", title: "Sửa số lượng trong giỏ", epic: 1, priority: "HIGH", points: 3, assignee: 8, status: "IN_PROGRESS" },
  { type: "TASK", title: "Lưu giỏ hàng khi đăng xuất", epic: 1, priority: "MEDIUM", points: 3, assignee: 9 },
  {
    type: "BUG", title: "Tổng tiền sai khi áp mã giảm 0%", epic: 1, priority: "HIGH", points: 1, assignee: 9,
    severity: "MAJOR", steps: "1. Thêm 2 sản phẩm\n2. Nhập mã GIAM0", env: "Staging, Chrome 120",
  },
  { type: "STORY", title: "Hiển thị gợi ý sản phẩm trong giỏ", epic: 1, priority: "LOW", points: 8 },
  { type: "STORY", title: "Thanh toán qua thẻ", epic: 2, priority: "URGENT", points: 8, assignee: 6, reviewer: 7, status: "IN_REVIEW" },
  { type: "STORY", title: "Thanh toán qua ví điện tử", epic: 2, priority: "HIGH", points: 5, assignee: 7 },
  { type: "TASK", title: "Tích hợp sandbox cổng thanh toán", epic: 2, priority: "HIGH", points: 3, assignee: 7, reviewer: 6, status: "DONE" },
  {
    type: "BUG", title: "Nút Thanh toán bị ẩn trên iPhone SE", epic: 2, priority: "MEDIUM", points: 1, assignee: 8,
    severity: "MINOR", steps: "Mở trang giỏ trên iPhone SE", env: "iOS 17 Safari",
  },
  { type: "STORY", title: "Email hóa đơn sau thanh toán", epic: 2, priority: "MEDIUM", points: 3 },
  { type: "TASK", title: "Ghi log giao dịch thất bại", epic: 2, priority: "LOW", points: 2 },
  { type: "TASK", title: "Thiết lập CI chạy test", priority: "HIGH", points: 3, assignee: 5, reviewer: 6, status: "DONE" },
  { type: "TASK", title: "Cấu hình môi trường staging", priority: "MEDIUM", points: 2, assignee: 6 },
  { type: "BUG", title: "Ảnh sản phẩm tải chậm", priority: "LOW", points: 2, severity: "TRIVIAL", env: "Production" },
  { type: "STORY", title: "Trang lịch sử đơn hàng", priority: "MEDIUM", points: 5, assignee: 9 },
  { type: "TASK", title: "Viết tài liệu API", priority: "LOW", points: 1, assignee: 2 },
  { type: "STORY", title: "Tìm kiếm sản phẩm", priority: "HIGH", points: 8, assignee: 3, reviewer: 2 },
  {
    type: "BUG", title: "Sai múi giờ ở ngày đặt hàng", priority: "MEDIUM", points: 1, assignee: 5, reviewer: 9, status: "IN_PROGRESS",
    severity: "MAJOR", steps: "Đặt hàng lúc 23h", env: "Production",
  },
  { type: "TASK", title: "Nâng cấp thư viện bảo mật", priority: "URGENT", points: 2, assignee: 6 },
  { type: "STORY", title: "Đánh giá sản phẩm", priority: "LOW", points: 5 },
];

/** parent = chỉ số trong TICKETS. */
const SUBTASKS: { parent: number; title: string; assignee?: number; reviewer?: number; status?: string }[] = [
  { parent: 1, title: "Nút đăng nhập Google trên UI", assignee: 6, status: "DONE" },
  { parent: 1, title: "Xử lý callback OAuth", assignee: 6, status: "IN_PROGRESS" },
  { parent: 5, title: "API cập nhật số lượng", assignee: 8, status: "DONE" },
  { parent: 5, title: "Ô nhập số lượng", assignee: 8 },
  { parent: 9, title: "Form nhập thẻ", assignee: 6, status: "DONE" },
  { parent: 9, title: "Xác thực 3-D Secure", assignee: 7, reviewer: 6, status: "IN_REVIEW" },
];

export type SeededTickets = { epics: TicketDTO[]; tickets: TicketDTO[]; subtasks: TicketDTO[] };

export async function seedTickets(users: User[]): Promise<SeededTickets> {
  const actor = (i: number) => toPublicUser(users[i % users.length]);
  const epics: TicketDTO[] = [];
  for (const [i, title] of EPICS.entries()) {
    epics.push(await createTicket({ type: "EPIC", title, priority: "HIGH" }, actor(i % 2)));
  }
  const tickets: TicketDTO[] = [];
  for (const [i, t] of TICKETS.entries()) {
    const created = await createTicket(
      {
        type: t.type,
        title: t.title,
        description: t.description,
        priority: t.priority,
        storyPoints: t.points,
        epicId: t.epic === undefined ? undefined : epics[t.epic].id,
        assigneeId: t.assignee === undefined ? undefined : users[t.assignee].id,
        reviewerId: t.reviewer === undefined ? undefined : users[t.reviewer].id,
        severity: t.severity,
        stepsToReproduce: t.steps,
        environment: t.env,
      },
      actor(i % 5),
    );
    tickets.push(t.status ? await updateTicket(created.key, { status: t.status }, actor(t.assignee ?? 0)) : created);
  }
  const subtasks: TicketDTO[] = [];
  for (const s of SUBTASKS) {
    const created = await createTicket(
      {
        type: "SUBTASK",
        title: s.title,
        parentId: tickets[s.parent].id,
        assigneeId: s.assignee === undefined ? undefined : users[s.assignee].id,
        reviewerId: s.reviewer === undefined ? undefined : users[s.reviewer].id,
      },
      actor(2),
    );
    subtasks.push(s.status ? await updateTicket(created.key, { status: s.status }, actor(s.assignee ?? 0)) : created);
  }
  return { epics, tickets, subtasks };
}

const DAY = 86_400_000;
const isoDay = (offset: number) => new Date(Date.now() + offset * DAY).toISOString().slice(0, 10);

/** Chỉ số trong TICKETS cho từng sprint. */
const SPRINT1 = [0, 4, 11, 15];
const SPRINT2 = [1, 3, 5, 7, 9, 12, 16, 21, 22, 20];
const SPRINT3 = [2, 6, 10, 18];

export async function seedSprints(users: User[], seeded: SeededTickets): Promise<void> {
  const po = toPublicUser(users[0]);
  const move = async (idx: number[], sprintId: number) => {
    for (const i of idx) await moveTicket(seeded.tickets[i].key, { sprintId }, po);
  };

  const s1 = await createSprint({ name: "Sprint 1", goal: "Nền tảng đăng ký và CI", startDate: isoDay(-26), endDate: isoDay(-12) });
  await move(SPRINT1, s1.id);
  await startSprint(s1.id);
  await completeSprint(s1.id, "backlog", po);
  await prisma.sprint.update({
    where: { id: s1.id },
    data: { startedAt: new Date(Date.now() - 26 * DAY), completedAt: new Date(Date.now() - 12 * DAY) },
  });

  const s2 = await createSprint({ name: "Sprint 2", goal: "Giỏ hàng và thanh toán thẻ", startDate: isoDay(-5), endDate: isoDay(9) });
  await move(SPRINT2, s2.id);
  await startSprint(s2.id);
  await prisma.sprint.update({ where: { id: s2.id }, data: { startedAt: new Date(Date.now() - 5 * DAY) } });

  const s3 = await createSprint({ name: "Sprint 3", goal: "Ví điện tử, lịch sử đơn hàng", startDate: isoDay(9), endDate: isoDay(23) });
  await move(SPRINT3, s3.id);
}

/** [chỉ số ticket trong TICKETS, chỉ số user viết, nội dung]; {u:N} = mention user N. */
const COMMENTS: [number, number, string][] = [
  [9, 0, "{u:6} nhớ kiểm tra trường hợp thẻ hết hạn nhé."],
  [9, 6, "Đã thêm test cho thẻ hết hạn, nhờ {u:2} review giúp."],
  [9, 2, "Review xong, còn thiếu thông báo lỗi tiếng Việt."],
  [5, 8, "Đang làm phần cập nhật số lượng, dự kiến xong mai."],
  [5, 1, "{u:8} số lượng tối đa mỗi sản phẩm là 99."],
  [3, 5, "Đã tìm ra nguyên nhân: cấu hình SMTP sai trên production."],
  [3, 0, "Cảm ơn {u:5}, ưu tiên sửa trong hôm nay."],
  [7, 3, "Lỗi tái hiện được với mã GIAM0, {u:9} xem giúp."],
  [7, 9, "OK, mình nhận."],
  [1, 6, "Cần client id Google từ {u:1}."],
  [1, 1, "Đã gửi client id qua email."],
  [21, 5, "Server đang dùng UTC, cần đổi sang Asia/Ho_Chi_Minh khi hiển thị."],
  [22, 6, "Đã nâng cấp 3/5 thư viện."],
  [12, 8, "Chưa có máy iPhone SE để test, {u:4} có không?"],
  [12, 4, "Mình có, chiều nay test giúp."],
];

export async function seedComments(users: User[], seeded: SeededTickets): Promise<number> {
  for (const [ti, ui, text] of COMMENTS) {
    const body = text.replace(/\{u:(\d+)\}/g, (_m, n) => `@[${users[Number(n)].displayName}](${users[Number(n)].id})`);
    await addComment(seeded.tickets[ti].key, body, toPublicUser(users[ui]));
  }
  return COMMENTS.length;
}

type SeedWbs = { name: string; owner?: number; estimate?: number; description?: string; tickets?: number[]; children?: SeedWbs[] };

/** owner = chỉ số trong USERS; tickets = chỉ số trong TICKETS. */
const WBS: SeedWbs[] = [
  {
    name: "Phân tích yêu cầu", owner: 2, estimate: 24,
    description: "Thu thập và chốt yêu cầu với khách hàng.\n\n- Phỏng vấn người dùng\n- Viết user story",
    children: [
      { name: "Đặc tả tài khoản", owner: 2, estimate: 8, description: "Luồng **đăng ký / đăng nhập / quên mật khẩu**.", tickets: [0, 1, 2] },
      { name: "Đặc tả giỏ hàng", owner: 3, estimate: 8, description: "Quy tắc tính tổng tiền, mã giảm giá.", tickets: [4, 5, 7] },
      { name: "Đặc tả thanh toán", owner: 4, estimate: 8, description: "Các cổng thanh toán hỗ trợ: thẻ, ví điện tử.", tickets: [9, 10] },
    ],
  },
  {
    name: "Thiết kế", owner: 3, estimate: 32,
    description: "Thiết kế giao diện và kiến trúc.",
    children: [
      { name: "Wireframe màn hình chính", owner: 3, estimate: 12, tickets: [8, 12] },
      {
        name: "Thiết kế API", owner: 5, estimate: 20,
        description: "REST, JSON. Tài liệu ở dạng OpenAPI.",
        children: [
          { name: "API giỏ hàng", owner: 7, estimate: 8, tickets: [4, 5, 6] },
          { name: "API thanh toán", owner: 6, estimate: 12, tickets: [11, 14] },
        ],
      },
    ],
  },
  {
    name: "Triển khai", owner: 0, estimate: 80,
    description: "Phát triển theo 3 epic.",
    children: [
      { name: "Đăng ký & đăng nhập", owner: 5, estimate: 24, tickets: [0, 1, 3] },
      { name: "Giỏ hàng", owner: 7, estimate: 24, tickets: [4, 5, 7] },
      { name: "Thanh toán", owner: 6, estimate: 32, tickets: [9, 12, 13] },
    ],
  },
];

export async function seedWbs(users: User[], seeded: SeededTickets): Promise<number> {
  let count = 0;
  const walk = async (nodes: SeedWbs[], parentId: number | null) => {
    for (const n of nodes) {
      const created = await createWbsNode({
        parentId,
        name: n.name,
        description: n.description,
        ownerId: n.owner === undefined ? undefined : users[n.owner].id,
        estimate: n.estimate,
      });
      count += 1;
      for (const ti of n.tickets ?? []) await linkTicket(created.id, { ticketKey: seeded.tickets[ti].key });
      await walk(n.children ?? [], created.id);
    }
  };
  await walk(WBS, null);
  return count;
}

async function main() {
  await truncateAll();
  await clearUploads();
  const users = await seedUsers();
  const project = await seedProject();
  const seeded = await seedTickets(users);
  await seedSprints(users, seeded);
  await seedComments(users, seeded);
  const wbsCount = await seedWbs(users, seeded);
  const count = seeded.epics.length + seeded.tickets.length + seeded.subtasks.length;
  console.log(`Seed: ${users.length} users, project ${project.key}, ${count} tickets, ${wbsCount} WBS nodes`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
