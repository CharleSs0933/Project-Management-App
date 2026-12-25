/**
 * Nạp kế hoạch triển khai ERP 6 tháng (04/01/2027 – 30/06/2027) vào mini-jira.
 *
 * Nguồn: working-artifacts/backlog-planning/trien-khai-2027/ke-hoach-trien-khai-6-thang.md
 * Chạy: npm run seed:erp  (XÓA SẠCH dữ liệu hiện có, giống npm run seed)
 *
 * Quy ước:
 * - Story point = ngày công lý tưởng của người được giao. Năng lực mỗi người ~8 điểm / sprint 2 tuần.
 * - Ticket có tiền tố [KH] là việc của khách hàng: không tính điểm, PO theo dõi, tag "khach-hang".
 * - Chỉ ticket của Dev có người được giao (assignee); việc của PO để trống assignee.
 * - Ticket có tag "cong" là cổng kiểm soát (gate) G1…G6.
 * - Đội: 2 PO (Loan Trương – trưởng dự án, Nhật Minh – phụ trách nghiệp vụ) và 2 Dev (Đức Minh, Anh Quân).
 *   Trong dữ liệu kế hoạch, người được giao ghi theo vị trí: po = Loan Trương, ba = Nhật Minh
 *   (vị trí nghiệp vụ, vai trò PO), dev1 = Đức Minh, dev2 = Anh Quân. Xem USERS.
 * - Người review: dev1 ↔ dev2 review chéo, hai PO review chéo việc của nhau;
 *   việc của khách hàng không cần review. Ghi đè từng ticket bằng trường `r`.
 */
import dotenv from "dotenv";
dotenv.config();
import type { Role, User } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import { truncateAll } from "../src/lib/db";
import { clearUploads } from "../src/lib/uploads";
import { hashPassword } from "../src/services/authService";
import { createTicket, moveTicket } from "../src/services/ticketService";
import { createSprint } from "../src/services/sprintService";
import { createWbsNode, linkTicket } from "../src/services/wbsService";
import { toPublicUser } from "../src/dto/user";
import type { TicketDTO } from "../src/dto/ticket";

const PASSWORD = "password123";

type Who = "po" | "ba" | "dev1" | "dev2";

/** Vị trí trong kế hoạch → tài khoản thật. Không gán avatar: giao diện hiện chữ cái đầu của tên. */
const USERS: { who: Who; username: string; displayName: string; role: Role }[] = [
  { who: "po", username: "loantruong", displayName: "Loan Trương", role: "PO" },
  { who: "ba", username: "nhatminh", displayName: "Nhật Minh", role: "PO" },
  { who: "dev1", username: "ducminh", displayName: "Đức Minh", role: "DEV" },
  { who: "dev2", username: "anhquan", displayName: "Anh Quân", role: "DEV" },
];

const PROJECT = {
  key: "ERP",
  name: "Triển khai ERP 2027 (WMS + Bán hàng + CRM + MISA)",
  description:
    "Triển khai hệ thống quản lý kho theo lô/serial, mua hàng, bán hàng, công nợ, giá vốn, điều phối giao hàng, CRM " +
    "và kết nối MISA cho khách hàng trong 6 tháng (04/01/2027 – 30/06/2027). Go-live 01/06/2027, nghiệm thu 30/06/2027. " +
    "Kế hoạch: working-artifacts/backlog-planning/trien-khai-2027/ke-hoach-trien-khai-6-thang.md",
};

/** [số, ngày bắt đầu, ngày kết thúc, tên ngắn, mục tiêu, năng lực điểm/người] */
const SPRINTS: [number, string, string, string, string, number][] = [
  [1, "2027-01-04", "2027-01-15", "Khởi động & khảo sát hiện trạng",
    "Kick-off, RACI, khảo sát As-Is các bộ phận, phân tích MISA, khảo sát hiện trường kho; bản cài trống chạy được.", 8],
  [2, "2027-01-18", "2027-01-29", "SOP, To-Be & fit-gap — Cổng G1",
    "CRP-1 trên dữ liệu KH, Workflow To-Be, danh sách gap, đặc tả tích hợp MISA, Staging sẵn sàng. G1 ngày 29/01.", 8],
  [3, "2027-02-01", "2027-02-12", "Cấu hình hệ thống & dữ liệu vòng 1 (Tết)",
    "Sprint ngắn vì nghỉ Tết (~5 ngày làm việc): khởi tạo hệ thống, vai trò, luồng duyệt; KH đặt mua thiết bị và làm sạch dữ liệu.", 5],
  [4, "2027-02-15", "2027-02-26", "Import dữ liệu, mẫu chứng từ, thiết bị",
    "Import Master Data vòng 1, chỉnh mẫu in theo KH, xuất danh mục sang MISA; thiết bị kho lắp đặt xong.", 8],
  [5, "2027-03-01", "2027-03-12", "Thiết bị kho & chạy thử luồng nhập",
    "PDA và máy in nhiệt hoạt động tại kho; chạy thử vòng 1 (PO → nhập → tem → quét nhận → QC); xuất chứng từ kho sang MISA.", 8],
  [6, "2027-03-15", "2027-03-26", "Hoàn thiện luồng kho — Cổng G2",
    "Master Data bản cuối, chạy thử vòng 2 (chuyển, xuất hủy, kiểm kê), sửa lỗi, đo NFR kho. G2 ngày 26/03.", 8],
  [7, "2027-03-29", "2027-04-09", "Bán hàng, giá đại lý & công nợ",
    "Bảng giá theo cấp đại lý, chiết khấu, hạn mức; kiểm chứng luồng bán – giao – hóa đơn – thu tiền; xuất HĐ, thu chi sang MISA.", 8],
  [8, "2027-04-12", "2027-04-23", "CRM & điều phối giao hàng — Cổng G3",
    "US-187, US-188, cấu hình CRM, chạy thử bán hàng end-to-end, báo cáo đối chiếu MISA. G3 ngày 23/04.", 7],
  [9, "2027-04-26", "2027-05-07", "SIT end-to-end & môi trường Production",
    "Kiểm thử tích hợp toàn luồng, dựng Production, diễn tập dữ liệu lần 1, đào tạo key user, kế hoạch cut-over.", 6],
  [10, "2027-05-10", "2027-05-21", "UAT & diễn tập chuyển dữ liệu",
    "UAT vòng 1 + vòng 2 hồi quy, sửa lỗi, diễn tập dữ liệu lần 2 và ngày vận hành thử 20/05. KH ký UAT 21/05.", 8],
  [11, "2027-05-24", "2027-06-04", "Go/No-Go, cut-over & Go-live 01/06",
    "Go/No-Go 27/05 (G4), đào tạo người dùng cuối, cut-over 29–31/05, Go-live 01/06 (G5), hypercare tuần 1.", 8],
  [12, "2027-06-07", "2027-06-18", "Hypercare & tinh chỉnh",
    "Xử lý lỗi, đối chiếu hằng tuần với MISA, đào tạo bổ sung, hoàn thiện tài liệu và bàn giao vận hành.", 8],
  [13, "2027-06-21", "2027-06-30", "Báo cáo vận hành, bàn giao & nghiệm thu — Cổng G6",
    "Báo cáo vận hành 4 tuần, rút kinh nghiệm, backlog giai đoạn sau, ký nghiệm thu 30/06 (G6).", 7],
];

const EPICS: Record<string, { title: string; description: string }> = {
  PMO: { title: "Quản trị dự án", description: "Kick-off, kế hoạch, RACI, báo cáo tuần/tháng, ban chỉ đạo, quản lý rủi ro và yêu cầu thay đổi, các cổng G1–G6." },
  KS: { title: "Khảo sát, SOP & thiết kế To-Be", description: "Khảo sát As-Is, SOP, Workflow To-Be, fit-gap (CRP-1). Kết thúc ở cổng G1 (29/01)." },
  HT: { title: "Hạ tầng, môi trường & vận hành", description: "Đóng gói (SP-02), Staging, Production, HTTPS, sao lưu/khôi phục, nâng cấp, giám sát, tài liệu vận hành." },
  DL: { title: "Dữ liệu chủ & chuyển đổi dữ liệu", description: "Template, làm sạch, import Master Data 2 vòng; tồn đầu kỳ và công nợ đầu kỳ; 2 lần diễn tập chuyển dữ liệu." },
  KHO: { title: "Kho & Mua hàng (WMS)", description: "Cấu hình, mẫu chứng từ, kiểm chứng M1–M6, chạy thử tại kho 2 vòng, đo NFR kho. Kết thúc ở cổng G2 (26/03)." },
  TB: { title: "Thiết bị kho (PDA, máy in, Wi-Fi)", description: "Khảo sát hiện trường, danh sách thiết bị, sơ đồ mã vị trí và tem, cấu hình PDA và máy in nhiệt, kiểm chứng trên thiết bị thật." },
  BH: { title: "Bán hàng, giao hàng & công nợ", description: "Bảng giá theo cấp đại lý, chiết khấu, hạn mức, đơn bán, soạn – đóng gói – giao (E14, E17), hóa đơn, phải thu/phải trả. Cổng G3 (23/04)." },
  CRM: { title: "CRM & chăm sóc đại lý", description: "Hoàn thiện E18 (US-185, US-187, US-188), cấu hình phễu bán hàng, quy trình chăm sóc khách hàng/đại lý, GLOBAL_NO (E19)." },
  MISA: { title: "Tích hợp MISA", description: "Phân tích MISA, đặc tả mapping, xuất danh mục và chứng từ (kho, mua, bán, thu chi) theo mẫu nhập MISA, báo cáo đối chiếu." },
  UAT: { title: "Kiểm thử tích hợp & UAT", description: "Kịch bản kiểm thử, SIT end-to-end, bảo mật & phân quyền, NFR, UAT 2 vòng, sửa lỗi." },
  DT: { title: "Đào tạo & tài liệu", description: "Đào tạo key user (train-the-trainer), người dùng cuối, tài liệu hướng dẫn theo vai trò, tài liệu quản trị." },
  GL: { title: "Cut-over, Go-live, Hypercare & nghiệm thu", description: "Kế hoạch cut-over, Go/No-Go, go-live 01/06, hypercare 4 tuần, báo cáo vận hành, nghiệm thu 30/06." },
  CR: { title: "Yêu cầu thay đổi (gap) — quỹ dự phòng", description: "Phát triển các gap được duyệt ở G1/G2/G3. Quỹ dự phòng ~15% năng lực dev; vượt quỹ thì đưa ra ban chỉ đạo quyết định." },
  SAU: { title: "Giai đoạn sau (ngoài phạm vi 6 tháng)", description: "Các hạng mục đã thống nhất để sau nghiệm thu: HRM, hóa đơn điện tử qua API, CRM-2, ngoại tệ…" },
};

/** Người review mặc định theo người làm (xem quy ước ở đầu file). */
const REVIEWER_OF: Record<Who, Who> = { dev1: "dev2", dev2: "dev1", ba: "po", po: "ba" };

type Prio = "URGENT" | "HIGH" | "MEDIUM" | "LOW";

type PlanTicket = {
  s: number | null; // sprint
  e: keyof typeof EPICS;
  a?: Who; // mặc định po cho việc KH
  r?: Who | null; // người review; mặc định theo reviewerOf(), null = không cần review
  t: string;
  p?: number;
  pr?: Prio;
  type?: "STORY" | "TASK";
  kh?: boolean;
  gate?: string;
  due?: string; // MM-DD năm 2027
  w: string; // mã WBS
  d?: string; // đầu ra / mô tả
  sub?: string[];
  tags?: string;
};

/* eslint-disable max-len */
const T: PlanTicket[] = [
  // ───────── S1 · 04/01 – 15/01 ─────────
  { s: 1, e: "PMO", a: "po", t: "Họp khởi động dự án (kick-off) với ban lãnh đạo khách hàng", p: 2, pr: "URGENT", due: "01-05", w: "1.1",
    d: "Thống nhất mục tiêu, phạm vi, lộ trình 5 giai đoạn, cổng G1–G6, vai trò hai bên và cách làm việc.\n\n**Đầu ra:** biên bản kick-off có chữ ký.",
    sub: ["Chuẩn bị tài liệu kick-off: phạm vi, lộ trình, RACI", "Họp kick-off và gửi biên bản", "Chốt lịch họp tuần và họp ban chỉ đạo hằng tháng"] },
  { s: 1, e: "PMO", a: "po", t: "Project charter, kế hoạch tổng thể v1.0 và ma trận RACI", p: 2, pr: "HIGH", due: "01-08", w: "1.1",
    d: "**Đầu ra:** project charter, kế hoạch tổng thể v1.0 (tài liệu này), RACI được hai bên xác nhận." },
  { s: 1, e: "PMO", a: "po", t: "Thiết lập quản trị: báo cáo tuần, nhật ký rủi ro/vấn đề, quy trình yêu cầu thay đổi (CR)", p: 1, w: "1.1",
    d: "**Đầu ra:** mẫu báo cáo tuần, sổ rủi ro/vấn đề, quy trình và mẫu CR (ai đề xuất, ai ước lượng, ai duyệt, dùng quỹ dự phòng ra sao)." },
  { s: 1, e: "PMO", kh: true, t: "Cử đầu mối dự án và key user các bộ phận (kho, mua hàng, bán hàng, kế toán)", pr: "URGENT", due: "01-06", w: "1.1",
    d: "Mỗi bộ phận 1 key user dành tối thiểu 30% thời gian cho dự án từ tháng 1 đến tháng 6.\n\n**Nếu trễ:** khảo sát và CRP-1 lùi theo, rủi ro trễ G1." },
  { s: 1, e: "MISA", kh: true, t: "Cấp quyền truy cập MISA, tài liệu và dữ liệu mẫu 3 tháng gần nhất", pr: "URGENT", due: "01-08", w: "1.3",
    d: "Tài khoản chỉ xem trên MISA, danh mục (vật tư hàng hóa, KH, NCC, kho, tài khoản), chứng từ mẫu kho/mua/bán/thu chi.\n\n**Nếu trễ:** không kịp đặc tả tích hợp MISA trước G1." },
  { s: 1, e: "KS", kh: true, t: "Gửi SOP hiện hành (bản nháp) của các bộ phận", pr: "HIGH", due: "01-15", w: "1.4" },
  { s: 1, e: "KS", a: "ba", t: "Khảo sát As-Is: kho và mua hàng (phỏng vấn, quan sát tại kho)", p: 3, pr: "HIGH", w: "1.2",
    d: "**Đầu ra:** biên bản khảo sát; danh sách chứng từ, biểu mẫu, báo cáo đang dùng; khối lượng (số SKU, kiện/ngày, số kho/vị trí)." },
  { s: 1, e: "KS", a: "ba", t: "Khảo sát As-Is: bán hàng, đại lý, giao hàng, công nợ", p: 3, pr: "HIGH", w: "1.2",
    d: "**Đầu ra:** biên bản khảo sát; cấp đại lý, chính sách giá/chiết khấu hiện hành, cách giao hàng, cách theo dõi công nợ." },
  { s: 1, e: "MISA", a: "dev1", t: "Phân tích cấu trúc dữ liệu MISA: danh mục, chứng từ kho/mua/bán, thu chi; cách nhập/xuất (Excel/API)", p: 5, pr: "HIGH", w: "1.3",
    d: "**Đầu ra:** tài liệu phân tích MISA: bản (AMIS/SME), các mẫu nhập khẩu Excel, khả năng API, ràng buộc mã (vật tư, KH, NCC, kho, TK)." },
  { s: 1, e: "MISA", a: "ba", t: "Phân tích luồng hạch toán trong MISA cùng kế toán (mua, bán, kho, giá vốn, công nợ)", p: 2, w: "1.3",
    d: "**Đầu ra:** bảng nghiệp vụ → bút toán MISA; xác định hệ thống nào là nguồn gốc của từng loại dữ liệu." },
  { s: 1, e: "TB", a: "dev2", t: "Khảo sát hiện trường kho: mặt bằng, sơ đồ vị trí, phủ Wi-Fi, khổ tem, thiết bị sẵn có", p: 2, w: "1.2",
    d: "**Đầu ra:** sơ đồ kho, điểm chết Wi-Fi, đề xuất số PDA/máy in theo khu vực." },
  { s: 1, e: "HT", a: "dev2", t: "SP-02: build image, cài bản trống bằng docker compose, kiểm tra khởi động sạch", p: 3, pr: "HIGH", w: "1.5",
    d: "Trả nợ M9 bước 4. **Xong khi:** `docker compose --profile app up` trên máy sạch, migration chạy, mở được màn thiết lập lần đầu." },
  { s: 1, e: "HT", a: "po", t: "Chốt mô hình triển khai (on-premise / cloud riêng) và RPO/RTO với khách hàng", p: 1, pr: "HIGH", due: "01-15", w: "1.1",
    d: "Q-26, OQ-02 (mặc định RPO 24h / RTO 4h). **Đầu ra:** quyết định có chữ ký; KH bắt đầu chuẩn bị máy chủ Production." },
  { s: 1, e: "CRM", a: "dev1", type: "STORY", t: "E19: bổ sung unit test GlobalNoService, backfill và phạm vi kho của trang Theo dõi giao dịch", p: 2, w: "1.5",
    d: "Trả nợ kiểm thử E19 (R1–R6, R10). Chờ PO chốt Q-189.2/Q-189.3 trong buổi CRP-1." },

  // ───────── S2 · 18/01 – 29/01 ─────────
  { s: 2, e: "KHO", a: "dev1", t: "Chuẩn bị dữ liệu demo theo nghiệp vụ khách hàng cho buổi CRP-1", p: 2, pr: "HIGH", due: "01-20", w: "1.4",
    d: "Nạp item, kho, KH, NCC mẫu lấy từ dữ liệu khảo sát để buổi demo dùng ngôn ngữ của KH." },
  { s: 2, e: "KS", a: "ba", t: "Buổi CRP-1: demo hệ thống theo kịch bản nghiệp vụ của khách hàng, ghi nhận gap", p: 3, pr: "URGENT", due: "01-22", w: "1.4",
    d: "Đi hết luồng mua → kho → bán → giao → công nợ → CRM bằng dữ liệu KH. **Đầu ra:** danh sách gap thô có người xác nhận." },
  { s: 2, e: "KS", a: "ba", t: "Sơ đồ Workflow As-Is & To-Be (mua, kho, bán, giao hàng, công nợ, CRM)", p: 3, pr: "HIGH", w: "1.4",
    d: "**Đầu ra:** bộ sơ đồ To-Be, mỗi bước ghi vai trò, chứng từ, màn hình/story tương ứng." },
  { s: 2, e: "KS", a: "ba", t: "Chuẩn hóa SOP thành cấu hình phần mềm: vai trò, ma trận quyền, luồng duyệt, tham số", p: 2, w: "1.4",
    d: "**Đầu ra:** configuration workbook bản 1 (US-005, US-006, US-008, US-003, tham số mặc định ở README §6)." },
  { s: 2, e: "KS", a: "po", t: "Danh sách gap: phân loại (cấu hình / CR / ngoài phạm vi), ước lượng và ưu tiên", p: 2, pr: "URGENT", due: "01-28", w: "1.4",
    d: "Gap loại CR được ước lượng bằng ngày công, tổng không vượt quỹ dự phòng; phần vượt đưa ban chỉ đạo quyết định. Quyết định có cần US-017 giai đoạn B không." },
  { s: 2, e: "MISA", a: "dev1", t: "Đặc tả tích hợp MISA: mapping danh mục & chứng từ, chiều dữ liệu, tần suất, quy tắc đối chiếu", p: 3, pr: "URGENT", due: "01-29", w: "1.3",
    d: "**Đầu ra:** bảng mapping trường; danh sách luồng (danh mục, phiếu nhập/xuất, HĐ mua, HĐ bán, phiếu thu/chi); quy tắc đối chiếu cuối ngày/cuối tháng." },
  { s: 2, e: "CRM", a: "dev1", type: "STORY", t: "US-185: In và gửi báo giá PDF qua email (có GLOBAL_NO)", p: 3, w: "1.5",
    d: "Dùng `OutgoingMail.send(MailMessage)` kèm `MailAttachment.pdf`, purpose QUOTATION. Xem E18." },
  { s: 2, e: "HT", a: "dev2", t: "Môi trường Staging cho khách hàng: HTTPS, sao lưu tự động, khôi phục thử", p: 3, pr: "HIGH", w: "1.5",
    d: "Staging dùng cho CRP, chạy thử và đào tạo đến hết tháng 6. **Xong khi:** khôi phục thử thành công từ bản sao lưu." },
  { s: 2, e: "HT", a: "dev2", t: "SP-02: thử nâng cấp phiên bản bằng migration trên CSDL đã có dữ liệu", p: 2, w: "1.5" },
  { s: 2, e: "DL", a: "dev2", t: "Bộ template import Master Data và hướng dẫn làm sạch dữ liệu cho khách hàng", p: 2, pr: "HIGH", w: "2.2",
    d: "SKU, ĐVT & quy đổi, nhóm hàng, kho/vị trí, NCC, KH/đại lý, mã lý do. Kèm quy tắc mã và ví dụ đúng/sai." },
  { s: 2, e: "TB", a: "dev2", t: "Danh sách thiết bị khuyến nghị (PDA, máy in nhiệt, tem, Wi-Fi) và cấu hình mạng", p: 1, pr: "HIGH", due: "01-29", w: "2.3",
    d: "Chỉ dùng thiết bị trong danh sách đã thử (rủi ro R-05 của roadmap)." },
  { s: 2, e: "MISA", kh: true, t: "Chốt bản MISA (AMIS hay SME) và gửi file mẫu nhập/xuất", pr: "URGENT", due: "01-22", w: "1.3",
    d: "**Nếu trễ:** đặc tả tích hợp không xong trước G1, lùi toàn bộ luồng MISA." },
  { s: 2, e: "KS", kh: true, t: "Chốt và ký SOP vận hành", pr: "URGENT", due: "01-27", w: "1.4" },
  { s: 2, e: "KS", kh: true, t: "Ký duyệt Workflow To-Be và danh sách gap", pr: "URGENT", due: "01-29", w: "1.4" },
  { s: 2, e: "PMO", a: "po", gate: "G1", t: "Cổng G1: review và ký duyệt thiết kế To-Be", p: 1, pr: "URGENT", due: "01-29", w: "1.4",
    d: "**Điều kiện qua cổng:** SOP đã ký; Workflow To-Be và danh sách gap đã ký; đặc tả MISA đã duyệt; mô hình triển khai đã chốt; Staging chạy được." },

  // ───────── S3 · 01/02 – 12/02 (Tết) ─────────
  { s: 3, e: "KHO", a: "dev1", t: "Khởi tạo hệ thống cho khách hàng trên Staging: thông tin DN, tham số, bật/tắt phân hệ, quy tắc sinh mã", p: 2, pr: "HIGH", w: "2.1",
    d: "US-007, US-008, US-003 theo configuration workbook." },
  { s: 3, e: "KHO", a: "ba", t: "Cấu hình vai trò, ma trận quyền, giới hạn kho và luồng duyệt theo SOP đã ký", p: 3, pr: "HIGH", w: "2.1",
    d: "US-005, US-002, US-006: duyệt PO, phiếu xuất hủy, kết quả kiểm kê, HĐ mua lệch, phiếu chi, đơn bán vượt hạn mức." },
  { s: 3, e: "DL", a: "dev2", t: "Công cụ kiểm tra chất lượng dữ liệu import (trùng mã, thiếu ĐVT, hệ số quy đổi, vị trí)", p: 2, w: "2.2" },
  { s: 3, e: "TB", a: "dev2", t: "Thiết kế sơ đồ mã vị trí và mẫu tem (vị trí, kiện, thùng) theo khổ tem thật", p: 2, w: "2.3" },
  { s: 3, e: "CR", a: "dev1", t: "Gap kho đợt 1: phát triển các CR đã duyệt ở G1", p: 3, w: "2.4" },
  { s: 3, e: "PMO", a: "po", t: "Báo cáo tháng 1 và họp ban chỉ đạo", p: 1, due: "02-03", w: "6" },
  { s: 3, e: "TB", kh: true, t: "Đặt mua thiết bị kho theo danh sách khuyến nghị", pr: "URGENT", due: "02-05", w: "2.3",
    d: "**Nếu trễ:** chạy thử tại kho (S5) không có thiết bị thật, G2 trễ." },
  { s: 3, e: "DL", kh: true, t: "Làm sạch Master Data vòng 1 (SKU, ĐVT & quy đổi, nhóm hàng, kho/vị trí, NCC, mã lý do)", pr: "URGENT", due: "02-19", w: "2.2" },

  // ───────── S4 · 15/02 – 26/02 ─────────
  { s: 4, e: "DL", a: "dev2", t: "Import Master Data vòng 1 lên Staging và trả báo cáo lỗi cho khách hàng", p: 2, pr: "HIGH", w: "2.2" },
  { s: 4, e: "KHO", a: "dev2", t: "Chỉnh mẫu in theo mẫu khách hàng: PO, phiếu nhập, phiếu xuất, phiếu chuyển, tem", p: 3, w: "2.1" },
  { s: 4, e: "KHO", a: "dev2", t: "Kiểm chứng M1–M2 trên trình duyệt theo kịch bản kiểm chứng", p: 3, w: "2.4",
    d: "Điền cột Kết quả của docs/kich-ban-kiem-chung-m1-m8.md cho M1–M2 (M9 bước 5)." },
  { s: 4, e: "CR", a: "dev1", t: "Gap kho đợt 2: phát triển các CR đã duyệt", p: 5, w: "2.4" },
  { s: 4, e: "MISA", a: "dev1", t: "Xuất danh mục (vật tư hàng hóa, KH, NCC, kho) theo mẫu nhập MISA", p: 3, pr: "HIGH", w: "2.5" },
  { s: 4, e: "UAT", a: "ba", t: "Kịch bản kiểm thử luồng kho: mua – nhập – QC – chuyển – xuất – kiểm kê", p: 3, w: "2.4" },
  { s: 4, e: "KHO", a: "ba", t: "Configuration workbook bản 2: tham số và danh mục đã chốt", p: 2, w: "2.1" },
  { s: 4, e: "DT", a: "ba", t: "Hướng dẫn nhanh key user kho trên Staging (sandbox)", p: 1, w: "2.4" },
  { s: 4, e: "PMO", a: "po", t: "Theo dõi tiến độ dữ liệu và thiết bị của khách hàng, cảnh báo sớm", p: 1, w: "6" },
  { s: 4, e: "TB", kh: true, t: "Nhận, lắp đặt thiết bị và hoàn tất phủ Wi-Fi kho", pr: "URGENT", due: "02-26", w: "2.3" },
  { s: 4, e: "KHO", kh: true, t: "Xác nhận mẫu chứng từ và tem", pr: "HIGH", due: "02-26", w: "2.1" },
  { s: 4, e: "BH", kh: true, t: "Cung cấp chính sách giá đại lý, chiết khấu, danh sách KH/đại lý/NCC hiện tại", pr: "HIGH", due: "03-05", w: "3.1",
    d: "**Nếu trễ:** cấu hình bảng giá ở S7 không có dữ liệu thật, G3 trễ." },

  // ───────── S5 · 01/03 – 12/03 ─────────
  { s: 5, e: "TB", a: "dev2", t: "Cấu hình PDA (PWA, âm báo) và máy in nhiệt tại kho; in tem vị trí toàn kho", p: 3, pr: "URGENT", w: "2.3" },
  { s: 5, e: "TB", a: "dev2", t: "Kiểm chứng trên PDA thật: quét nhận, mất mạng và gửi lại, in tem kiện (SP-05, SP-06)", p: 3, pr: "HIGH", w: "2.3" },
  { s: 5, e: "DL", a: "dev2", t: "Template và hướng dẫn tồn đầu kỳ, công nợ đầu kỳ (US-036, US-145) lấy từ MISA", p: 2, w: "4.2" },
  { s: 5, e: "MISA", a: "dev1", t: "Xuất chứng từ kho (nhập, xuất, chuyển) và mua hàng sang MISA", p: 5, pr: "HIGH", w: "2.5" },
  { s: 5, e: "KHO", a: "dev1", t: "Kiểm chứng M3–M5 (QC, chuyển kho, kiểm kê) và test đồng thời soạn hàng trên PostgreSQL", p: 3, w: "2.4" },
  { s: 5, e: "KHO", a: "ba", t: "Chạy thử tại kho vòng 1: PO → nhập → in tem → quét nhận → QC cùng key user", p: 3, pr: "URGENT", w: "2.4",
    d: "Kịch bản M2 của roadmap trên dữ liệu thật. **Đầu ra:** biên bản chạy thử, danh sách lỗi/gap." },
  { s: 5, e: "BH", a: "ba", t: "Phân tích chính sách giá đại lý → bảng giá theo nhóm KH, chiết khấu, hạn mức công nợ", p: 3, w: "3.1",
    d: "US-112 (bảng giá theo nhóm KH), US-113 (chiết khấu), US-121 (hạn mức)." },
  { s: 5, e: "PMO", a: "po", t: "Báo cáo tháng 2 và họp ban chỉ đạo", p: 1, due: "03-03", w: "6" },
  { s: 5, e: "DL", kh: true, t: "Làm sạch Master Data vòng 2 (bản cuối)", pr: "URGENT", due: "03-12", w: "2.2" },
  { s: 5, e: "KHO", kh: true, t: "Cử thủ kho tham gia chạy thử tại kho", pr: "HIGH", due: "03-03", w: "2.4" },

  // ───────── S6 · 15/03 – 26/03 ─────────
  { s: 6, e: "DL", a: "dev2", t: "Import Master Data vòng 2 (bản cuối) và đối chiếu số bản ghi với nguồn", p: 2, pr: "HIGH", w: "2.2" },
  { s: 6, e: "KHO", a: "ba", t: "Chạy thử tại kho vòng 2: chuyển kho, xuất hủy qua duyệt, kiểm kê một dãy vị trí, cảnh báo hết hạn", p: 3, pr: "URGENT", w: "2.4",
    d: "Kịch bản M3–M5 của roadmap trên dữ liệu thật." },
  { s: 6, e: "KHO", a: "dev1", t: "Sửa lỗi sau chạy thử kho", p: 5, pr: "HIGH", w: "2.4" },
  { s: 6, e: "KHO", a: "dev1", t: "Đo NFR kho: quét PDA < 1 giây, NXT 5.000 item, xuất Excel lớn", p: 2, w: "2.4" },
  { s: 6, e: "CR", a: "dev2", type: "STORY", t: "US-017 giai đoạn B: hai ĐVT khi xuất, kiểm kê, báo cáo (chỉ làm nếu fit-gap xác nhận cần)", p: 5, pr: "MEDIUM", w: "2.4",
    d: "Nếu G1 kết luận không cần catch weight: chuyển 5 điểm này sang quỹ CR." },
  { s: 6, e: "BH", a: "ba", t: "Kịch bản kiểm thử bán hàng, công nợ, giao hàng, CRM", p: 3, w: "3.1" },
  { s: 6, e: "PMO", a: "po", gate: "G2", t: "Cổng G2: biên bản chạy thử luồng kho thành công", p: 1, pr: "URGENT", due: "03-26", w: "2.4",
    d: "**Điều kiện qua cổng:** Master Data bản cuối đã import; PDA + máy in hoạt động; kịch bản kho vòng 1–2 đạt; không còn lỗi Critical; xuất chứng từ kho sang MISA nhập được." },
  { s: 6, e: "KHO", kh: true, t: "Xác nhận kết quả chạy thử luồng kho", pr: "URGENT", due: "03-26", w: "2.4" },

  // ───────── S7 · 29/03 – 09/04 ─────────
  { s: 7, e: "BH", a: "ba", t: "Cấu hình bảng giá theo cấp đại lý, chiết khấu, hạn mức công nợ, luồng duyệt đơn bán", p: 3, pr: "URGENT", w: "3.1" },
  { s: 7, e: "BH", a: "ba", t: "Cấu hình đơn vị vận chuyển, kế hoạch giao 7 ngày, đóng kho cuối ngày (E17)", p: 2, w: "3.2" },
  { s: 7, e: "DL", a: "dev2", t: "Import KH/đại lý, NCC bổ sung và bảng giá", p: 2, pr: "HIGH", w: "3.1" },
  { s: 7, e: "BH", a: "dev2", t: "Kiểm chứng M7–M8: đơn bán → giữ hàng → soạn → đóng gói → giao → hóa đơn → phiếu thu (web + PDA)", p: 3, pr: "HIGH", w: "3.1" },
  { s: 7, e: "BH", a: "dev2", t: "Mẫu in đơn bán, phiếu giao, hóa đơn, nhãn thùng theo mẫu khách hàng", p: 3, w: "3.1" },
  { s: 7, e: "CR", a: "dev1", t: "Gap bán hàng / đại lý: phát triển các CR đã duyệt", p: 5, w: "3.1" },
  { s: 7, e: "MISA", a: "dev1", t: "Xuất hóa đơn bán, hóa đơn mua, phiếu thu/chi sang MISA", p: 3, pr: "HIGH", w: "3.3" },
  { s: 7, e: "PMO", a: "po", t: "Báo cáo tháng 3 và họp ban chỉ đạo", p: 1, due: "04-01", w: "6" },
  { s: 7, e: "BH", kh: true, t: "Review nghiệp vụ bán hàng, chiết khấu, hạn mức công nợ", pr: "HIGH", due: "04-09", w: "3.1" },
  { s: 7, e: "DL", kh: true, t: "Cung cấp số dư công nợ đầu kỳ mẫu theo định dạng MISA", pr: "HIGH", due: "04-09", w: "4.2" },

  // ───────── S8 · 12/04 – 23/04 ─────────
  { s: 8, e: "CRM", a: "dev1", type: "STORY", t: "US-187: Dòng thời gian khách hàng 360", p: 3, w: "3.2" },
  { s: 8, e: "CRM", a: "dev1", type: "STORY", t: "US-188: Báo cáo phễu và dự báo doanh số", p: 3, w: "3.2" },
  { s: 8, e: "MISA", a: "dev1", t: "Báo cáo đối chiếu số liệu WMS ↔ MISA (tồn, giá trị tồn, công nợ, doanh thu)", p: 2, pr: "HIGH", w: "3.3" },
  { s: 8, e: "CRM", a: "dev2", t: "Kiểm chứng CRM (lead → cơ hội → báo giá → đơn) và E17 (kế hoạch giao, chuyến, đóng kho) trên trình duyệt", p: 3, w: "3.2" },
  { s: 8, e: "BH", a: "dev2", t: "Sửa lỗi sau chạy thử bán hàng và CRM", p: 3, w: "3.1" },
  { s: 8, e: "CRM", a: "ba", t: "Cấu hình CRM: giai đoạn bán hàng, nguồn lead, lý do; quy trình chăm sóc đại lý", p: 2, w: "3.2" },
  { s: 8, e: "BH", a: "ba", t: "Chạy thử luồng bán hàng end-to-end cùng key user bán hàng, kho, kế toán", p: 3, pr: "URGENT", w: "3.1",
    d: "Kịch bản M7–M8 của roadmap + báo giá CRM → đơn + đại lý vượt hạn mức." },
  { s: 8, e: "PMO", a: "po", gate: "G3", t: "Cổng G3: biên bản chạy thử luồng bán hàng và CRM", p: 1, pr: "URGENT", due: "04-23", w: "3.1",
    d: "**Điều kiện qua cổng:** bảng giá đại lý đã duyệt; luồng báo giá → đơn → giao → hóa đơn → thu tiền đạt trên dữ liệu thật; HĐ bán và thu chi nhập được vào MISA." },
  { s: 8, e: "CRM", kh: true, t: "Duyệt luồng CRM và bán hàng", pr: "URGENT", due: "04-23", w: "3.2" },

  // ───────── S9 · 26/04 – 07/05 ─────────
  { s: 9, e: "UAT", a: "dev1", t: "SIT: kiểm thử tích hợp end-to-end MISA ↔ mua ↔ kho ↔ bán ↔ CRM, sửa lỗi", p: 5, pr: "URGENT", w: "4.1" },
  { s: 9, e: "HT", a: "dev2", t: "Dựng môi trường Production: máy chủ, HTTPS, sao lưu tự động, giám sát", p: 3, pr: "URGENT", w: "4.1",
    sub: ["Máy chủ/VM, tên miền, chứng chỉ HTTPS", "Cài bản phát hành, cấu hình email gửi thông báo", "Lịch sao lưu tự động và khôi phục thử", "Giám sát: health check, dung lượng đĩa, cảnh báo"] },
  { s: 9, e: "DL", a: "dev2", t: "Diễn tập chuyển dữ liệu lần 1 (tồn và công nợ chốt 30/04) và đối chiếu với MISA", p: 3, pr: "HIGH", w: "4.2" },
  { s: 9, e: "DT", a: "ba", t: "Đào tạo key user theo vai trò (train-the-trainer)", p: 3, pr: "HIGH", w: "4.3" },
  { s: 9, e: "DT", a: "ba", t: "Tài liệu hướng dẫn sử dụng theo vai trò (bản cho khách hàng)", p: 2, w: "4.3" },
  { s: 9, e: "GL", a: "po", t: "Kế hoạch cut-over chi tiết theo giờ và kế hoạch rollback", p: 2, pr: "HIGH", due: "05-07", w: "4.5" },
  { s: 9, e: "PMO", a: "po", t: "Báo cáo tháng 4 và họp ban chỉ đạo", p: 1, due: "05-04", w: "6" },
  { s: 9, e: "DT", kh: true, t: "Key user tham gia đầy đủ đào tạo", pr: "HIGH", due: "05-07", w: "4.3" },
  { s: 9, e: "DL", kh: true, t: "Chuẩn bị dữ liệu tồn và công nợ chốt 30/04 cho diễn tập", pr: "HIGH", due: "05-04", w: "4.2" },
  { s: 9, e: "HT", kh: true, t: "Bàn giao máy chủ Production theo mô hình đã chốt", pr: "URGENT", due: "04-28", w: "4.1" },

  // ───────── S10 · 10/05 – 21/05 ─────────
  { s: 10, e: "UAT", a: "ba", t: "Điều phối UAT vòng 1 (10–14/05) và vòng 2 hồi quy (17–20/05)", p: 5, pr: "URGENT", w: "4.4" },
  { s: 10, e: "DT", a: "ba", t: "Tài liệu đào tạo người dùng cuối: video ngắn, thẻ thao tác PDA", p: 2, w: "4.3" },
  { s: 10, e: "UAT", a: "dev1", t: "Sửa lỗi UAT: backend và tích hợp MISA", p: 6, pr: "HIGH", w: "4.4" },
  { s: 10, e: "UAT", a: "dev1", t: "Đo NFR toàn hệ thống: 2.000 lần giao, audit, NXT và xuất Excel", p: 2, w: "4.1" },
  { s: 10, e: "UAT", a: "dev2", t: "Sửa lỗi UAT: web và PDA", p: 4, pr: "HIGH", w: "4.4" },
  { s: 10, e: "DL", a: "dev2", t: "Diễn tập chuyển dữ liệu lần 2 và diễn tập ngày vận hành (20/05)", p: 3, pr: "HIGH", w: "4.2" },
  { s: 10, e: "PMO", a: "po", t: "Theo dõi lỗi UAT, báo cáo mức sẵn sàng go-live", p: 2, w: "4.4" },
  { s: 10, e: "UAT", kh: true, t: "Thực hiện UAT theo kịch bản, báo lỗi theo mẫu", pr: "URGENT", due: "05-20", w: "4.4" },
  { s: 10, e: "UAT", kh: true, t: "Ký biên bản UAT", pr: "URGENT", due: "05-21", w: "4.4" },

  // ───────── S11 · 24/05 – 04/06 ─────────
  { s: 11, e: "PMO", a: "po", gate: "G4", t: "Cổng G4: họp Go/No-Go (27/05)", p: 1, pr: "URGENT", due: "05-27", w: "4.5",
    d: "**Điều kiện Go:** UAT đã ký; 0 lỗi Critical, lỗi Major có cách xử lý tạm; diễn tập dữ liệu lần 2 lệch 0 với MISA; Production đã khôi phục thử; ≥ 90% người dùng đã đào tạo. Không đạt → lùi go-live sang 01/07 (đầu kỳ kế tiếp)." },
  { s: 11, e: "UAT", a: "dev1", t: "Kiểm tra bảo mật và phân quyền trên Production: CA-01, phạm vi dữ liệu, ẩn giá vốn", p: 2, pr: "HIGH", due: "05-26", w: "4.1",
    d: "Làm 24–26/05, kết quả là một điều kiện của họp Go/No-Go." },
  { s: 11, e: "DT", a: "ba", t: "Đào tạo người dùng cuối, cấp tài khoản Production", p: 3, pr: "URGENT", due: "05-28", w: "4.3" },
  { s: 11, e: "GL", a: "ba", t: "Hỗ trợ tại chỗ ngày go-live: bàn trợ giúp, theo dõi tuân thủ quy trình", p: 2, w: "5.1" },
  { s: 11, e: "GL", a: "dev2", t: "Cut-over: đóng băng chứng từ, kiểm kê chốt tồn, nạp tồn và công nợ đầu kỳ (29–31/05)", p: 3, pr: "URGENT", due: "05-31", w: "4.5",
    sub: ["12:00 thứ Bảy 29/05: đóng băng chứng từ kho theo quy trình cũ", "29–30/05: kiểm kê toàn bộ, nhập số đếm", "31/05: nạp tồn đầu kỳ (US-036) và công nợ đầu kỳ (US-145)", "31/05: đối chiếu với MISA, khách hàng ký số dư", "07:00 thứ Ba 01/06: mở hệ thống cho người dùng"] },
  { s: 11, e: "GL", a: "dev1", t: "Đối chiếu số dư đầu kỳ WMS ↔ MISA, xác nhận với kế toán", p: 2, pr: "URGENT", due: "05-31", w: "4.5" },
  { s: 11, e: "GL", a: "dev1", t: "Hypercare tuần 1: trực tại chỗ, xử lý sự cố", p: 3, pr: "URGENT", w: "5.1" },
  { s: 11, e: "GL", a: "dev2", t: "Hypercare tuần 1: hỗ trợ PDA và máy in tại kho", p: 2, w: "5.1" },
  { s: 11, e: "GL", a: "po", gate: "G5", t: "Cổng G5: Go-live 01/06/2027", p: 1, pr: "URGENT", due: "06-01", w: "5.1" },
  { s: 11, e: "PMO", a: "po", t: "Báo cáo tháng 5 và họp ban chỉ đạo", p: 1, due: "06-02", w: "6" },
  { s: 11, e: "GL", kh: true, t: "Kiểm kê toàn bộ kho 29–30/05", pr: "URGENT", due: "05-30", w: "4.5" },
  { s: 11, e: "GL", kh: true, t: "Ký xác nhận số dư tồn kho và công nợ đầu kỳ", pr: "URGENT", due: "05-31", w: "4.5" },
  { s: 11, e: "GL", kh: true, t: "Vận hành 100% trên hệ thống mới từ 01/06, dừng Excel song song", pr: "URGENT", due: "06-01", w: "5.1" },

  // ───────── S12 · 07/06 – 18/06 ─────────
  { s: 12, e: "GL", a: "dev1", t: "Hypercare tuần 2–3: xử lý lỗi, tinh chỉnh hiệu năng", p: 5, pr: "HIGH", w: "5.1" },
  { s: 12, e: "GL", a: "dev1", t: "Đối chiếu số liệu với MISA hằng tuần (tuần 1–2)", p: 2, w: "5.1" },
  { s: 12, e: "GL", a: "dev2", t: "Hypercare tuần 2–3: xử lý lỗi web/PDA", p: 5, pr: "HIGH", w: "5.1" },
  { s: 12, e: "HT", a: "dev2", t: "Tài liệu vận hành: cài đặt, sao lưu/khôi phục, nâng cấp; bàn giao quản trị hệ thống cho IT khách hàng", p: 2, w: "5.2" },
  { s: 12, e: "DT", a: "ba", t: "Theo dõi tuân thủ quy trình, đào tạo bổ sung theo lỗi người dùng", p: 3, w: "5.1" },
  { s: 12, e: "DT", a: "ba", t: "Hoàn thiện tài liệu: hướng dẫn sử dụng theo vai trò, hướng dẫn quản trị hệ thống", p: 2, w: "5.2" },
  { s: 12, e: "GL", a: "po", t: "Theo dõi KPI vận hành hằng tuần", p: 1, w: "5.3" },
  { s: 12, e: "GL", kh: true, t: "Báo lỗi theo mẫu quy định trong giai đoạn hypercare", pr: "HIGH", due: "06-30", w: "5.1" },

  // ───────── S13 · 21/06 – 30/06 ─────────
  { s: 13, e: "GL", a: "dev1", t: "Hypercare tuần 4", p: 3, w: "5.1" },
  { s: 13, e: "GL", a: "dev1", t: "Đối chiếu tuần 3–4 với MISA, chuẩn bị khóa sổ tháng 6", p: 2, w: "5.1" },
  { s: 13, e: "GL", a: "dev2", t: "Hypercare tuần 4", p: 3, w: "5.1" },
  { s: 13, e: "GL", a: "dev2", t: "Bàn giao phiên bản phát hành, mã nguồn và kế hoạch bảo hành", p: 1, w: "5.2" },
  { s: 13, e: "GL", a: "ba", t: "Họp rút kinh nghiệm; lập backlog giai đoạn sau (HRM, HĐĐT, CRM-2)", p: 2, w: "5.3" },
  { s: 13, e: "GL", a: "po", t: "Báo cáo vận hành thực tế 4 tuần (KPI so với mục tiêu)", p: 2, pr: "HIGH", due: "06-25", w: "5.3" },
  { s: 13, e: "GL", a: "po", gate: "G6", t: "Cổng G6: biên bản nghiệm thu và bàn giao", p: 1, pr: "URGENT", due: "06-30", w: "5.3",
    d: "**Điều kiện:** 4 tuần vận hành đạt KPI; 0 lỗi Critical/Major mở; đối chiếu tuần với MISA khớp; tài liệu và đào tạo đã bàn giao." },
  { s: 13, e: "PMO", a: "po", t: "Báo cáo tháng 6 và đóng dự án", p: 1, due: "06-30", w: "6" },
  { s: 13, e: "GL", kh: true, t: "Xác nhận hoàn thành và ký nghiệm thu", pr: "URGENT", due: "06-30", w: "5.3" },

  // ───────── Backlog (chưa xếp sprint) ─────────
  { s: null, e: "CR", a: "dev1", t: "Quỹ dự phòng CR chưa phân bổ (gap phát sinh sau G1)", p: 8, pr: "MEDIUM", w: "2.4",
    d: "Đã xếp sẵn 13 điểm CR ở S3, S4, S7 và 5 điểm US-017 ở S6. Ticket này giữ phần còn lại; tách thành ticket cụ thể khi CR được duyệt." },
  { s: null, e: "SAU", t: "HRM (E20): đưa phân hệ nhân sự vào vận hành", pr: "LOW", w: "5.3",
    d: "HRM-1 đã có mã. Bật sau nghiệm thu, khi KH chốt Q-HRM-01 (AMIS/SME, mẫu nhập lương)." },
  { s: null, e: "SAU", t: "Kết nối API hóa đơn điện tử (thay ghi số thủ công ở US-123)", pr: "LOW", w: "5.3" },
  { s: null, e: "SAU", t: "CRM-2: khiếu nại sau bán, mục tiêu doanh số, phân khúc khách hàng", pr: "LOW", w: "5.3" },
  { s: null, e: "SAU", t: "Đồng bộ MISA qua API (thay file Excel), nếu bản MISA hỗ trợ", pr: "LOW", w: "5.3" },
];

type WbsDef = { code: string; name: string; owner: Who; description?: string; children?: WbsDef[] };

const WBS: WbsDef[] = [
  { code: "1", name: "GĐ1 · Khảo sát & thiết kế To-Be (04/01 – 29/01)", owner: "po",
    description: "**Đầu ra:** tài liệu phân tích MISA, SOP đã ký, Workflow To-Be đã duyệt, danh sách gap, đặc tả tích hợp MISA.\n\n**Cổng G1:** 29/01/2027.",
    children: [
      { code: "1.1", name: "Khởi động & quản trị dự án", owner: "po" },
      { code: "1.2", name: "Khảo sát hiện trạng (As-Is)", owner: "ba" },
      { code: "1.3", name: "Phân tích MISA & đặc tả tích hợp", owner: "dev1" },
      { code: "1.4", name: "SOP, Workflow To-Be & fit-gap", owner: "ba" },
      { code: "1.5", name: "Sẵn sàng sản phẩm & môi trường Staging", owner: "dev2" },
    ] },
  { code: "2", name: "GĐ2 · Lõi hệ thống & Kho (01/02 – 26/03)", owner: "ba",
    description: "**Đầu ra:** Master Data sạch đã import, thiết bị kho hoạt động, mẫu chứng từ chuẩn, luồng kho chạy thử thành công, chứng từ kho/mua nhập được vào MISA.\n\n**Cổng G2:** 26/03/2027.",
    children: [
      { code: "2.1", name: "Cấu hình hệ thống & mẫu chứng từ", owner: "ba" },
      { code: "2.2", name: "Master Data", owner: "dev2" },
      { code: "2.3", name: "Thiết bị kho", owner: "dev2" },
      { code: "2.4", name: "Hoàn thiện & chạy thử luồng kho", owner: "dev1" },
      { code: "2.5", name: "Tích hợp MISA đợt 1: danh mục, kho, mua hàng", owner: "dev1" },
    ] },
  { code: "3", name: "GĐ3 · Bán hàng, CRM & NCC (29/03 – 23/04)", owner: "ba",
    description: "**Đầu ra:** bảng giá theo cấp đại lý, luồng bán – giao – hóa đơn – thu tiền chạy thử thành công, CRM hoàn chỉnh, HĐ bán và thu chi nhập được vào MISA.\n\n**Cổng G3:** 23/04/2027.",
    children: [
      { code: "3.1", name: "Bán hàng, giá đại lý & công nợ", owner: "ba" },
      { code: "3.2", name: "CRM & điều phối giao hàng", owner: "dev1" },
      { code: "3.3", name: "Tích hợp MISA đợt 2: bán hàng, hóa đơn, thu chi", owner: "dev1" },
    ] },
  { code: "4", name: "GĐ4 · Tích hợp, UAT & Deploy (26/04 – 31/05)", owner: "po",
    description: "**Đầu ra:** hệ thống tích hợp end-to-end, Production sẵn sàng, biên bản UAT, 2 lần diễn tập dữ liệu, người dùng đã đào tạo, số dư đầu kỳ đã ký.\n\n**Cổng G4:** Go/No-Go 27/05/2027.",
    children: [
      { code: "4.1", name: "SIT & môi trường Production", owner: "dev2" },
      { code: "4.2", name: "Chuyển đổi dữ liệu & diễn tập", owner: "dev2" },
      { code: "4.3", name: "Đào tạo", owner: "ba" },
      { code: "4.4", name: "UAT", owner: "ba" },
      { code: "4.5", name: "Go/No-Go & cut-over", owner: "po" },
    ] },
  { code: "5", name: "GĐ5 · Go-live, Hypercare & nghiệm thu (01/06 – 30/06)", owner: "po",
    description: "**Đầu ra:** báo cáo vận hành thực tế, tài liệu hướng dẫn, bàn giao vận hành, biên bản nghiệm thu.\n\n**Cổng G5:** go-live 01/06/2027 · **Cổng G6:** nghiệm thu 30/06/2027.",
    children: [
      { code: "5.1", name: "Go-live & hypercare", owner: "dev1" },
      { code: "5.2", name: "Tài liệu & bàn giao vận hành", owner: "ba" },
      { code: "5.3", name: "Nghiệm thu, đóng dự án & giai đoạn sau", owner: "po" },
    ] },
  { code: "6", name: "Quản trị dự án (xuyên suốt)", owner: "po",
    description: "Báo cáo tuần, báo cáo tháng và họp ban chỉ đạo, theo dõi rủi ro và việc của khách hàng." },
];

// ───────────────────────── nạp dữ liệu ─────────────────────────

const day = (mmdd: string) => `2027-${mmdd}`;

function checkPlan() {
  const codes = new Set<string>();
  const walk = (ns: WbsDef[]) => ns.forEach((n) => { codes.add(n.code); walk(n.children ?? []); });
  walk(WBS);
  for (const t of T) {
    if (!codes.has(t.w)) throw new Error(`WBS ${t.w} không tồn tại: ${t.t}`);
    if (t.s !== null && !SPRINTS.some((s) => s[0] === t.s)) throw new Error(`Sprint ${t.s} không tồn tại: ${t.t}`);
    if (t.kh && t.p) throw new Error(`Việc KH không tính điểm: ${t.t}`);
    if (t.due) {
      const sp = SPRINTS.find((s) => s[0] === t.s);
      if (sp && (day(t.due) < sp[1] || day(t.due) > sp[2]) && !t.kh) {
        throw new Error(`Hạn ${t.due} nằm ngoài sprint ${t.s}: ${t.t}`);
      }
    }
  }
}

function loadTable(): string {
  const who: Who[] = ["po", "ba", "dev1", "dev2"];
  const lines = ["Sprint | " + who.map((w) => USERS.find((u) => u.who === w)!.username).join(" | ") + " | năng lực/người"];
  let over = 0;
  for (const [n, , , , , cap] of SPRINTS) {
    const row = who.map((w) => T.filter((t) => t.s === n && !t.kh && (t.a ?? "po") === w).reduce((a, t) => a + (t.p ?? 0), 0));
    row.forEach((v) => { if (v > cap + 1) over++; });
    lines.push(`S${String(n).padStart(2, "0")}   | ${row.map((v) => String(v).padStart(2)).join(" | ")} | ${cap}`);
  }
  if (over) throw new Error("Có người bị giao vượt năng lực:\n" + lines.join("\n"));
  return lines.join("\n");
}

async function main() {
  checkPlan();
  const load = loadTable();

  await truncateAll();
  await clearUploads();
  const passwordHash = await hashPassword(PASSWORD);
  const users = new Map<Who, User>();
  for (const { who, ...u } of USERS) {
    users.set(who, await prisma.user.create({ data: { ...u, passwordHash } }));
  }
  const pub = (w: Who) => toPublicUser(users.get(w)!);
  const po = pub("po");

  await prisma.project.create({ data: PROJECT });

  const sprintIds = new Map<number, { id: number; start: string; end: string }>();
  for (const [n, start, end, name, goal] of SPRINTS) {
    const s = await createSprint({ name: `S${String(n).padStart(2, "0")} · ${name}`, goal, startDate: start, endDate: end });
    sprintIds.set(n, { id: s.id, start, end });
  }

  const epicIds = new Map<string, number>();
  for (const [code, e] of Object.entries(EPICS)) {
    const created = await createTicket({ type: "EPIC", title: e.title, description: e.description, priority: "HIGH", tags: code }, po);
    epicIds.set(code, created.id);
  }

  const byWbs = new Map<string, TicketDTO[]>();
  let ticketCount = 0;
  let subCount = 0;
  let reviewedCount = 0;
  for (const t of T) {
    const owner: Who = t.a ?? "po";
    const assigneeId = users.get(owner)!.role === "DEV" ? users.get(owner)!.id : null;
    const sp = t.s === null ? null : sprintIds.get(t.s)!;
    const tags = [t.e, t.kh ? "khach-hang" : null, t.gate ? "cong" : null, t.gate, t.tags].filter(Boolean).join(",");
    const lines: string[] = [];
    if (t.kh) lines.push("**Việc của khách hàng.** PO theo dõi và nhắc trước hạn 3 ngày làm việc; trễ hạn thì ghi vào sổ rủi ro/vấn đề.");
    if (t.d) lines.push(t.d);
    lines.push(`**WBS:** ${t.w}${sp ? ` · **Sprint:** S${t.s} (${sp.start} → ${sp.end})` : " · Chưa xếp sprint"}`);
    const created = await createTicket(
      {
        type: t.type ?? "TASK",
        title: t.kh ? `[KH] ${t.t}` : t.t,
        description: lines.join("\n\n"),
        priority: t.pr ?? "MEDIUM",
        storyPoints: t.kh ? undefined : t.p,
        epicId: epicIds.get(t.e),
        assigneeId,
        dueDate: t.due ? day(t.due) : sp?.end,
        tags,
      },
      po,
    );
    ticketCount++;
    if (sp) {
      await moveTicket(created.key, { sprintId: sp.id }, po);
      await prisma.ticket.update({ where: { id: created.id }, data: { startDate: new Date(sp.start) } });
    }
    for (const title of t.sub ?? []) {
      await createTicket({ type: "SUBTASK", title, parentId: created.id, assigneeId, dueDate: t.due ? day(t.due) : sp?.end }, po);
      subCount++;
    }
    // Kế hoạch nhập một lần: gán thẳng người review, không tạo hàng trăm thông báo "nhờ review" cho việc còn ở tương lai.
    const reviewer = t.r !== undefined ? t.r : t.kh ? null : REVIEWER_OF[owner];
    if (reviewer) {
      await prisma.ticket.update({ where: { id: created.id }, data: { reviewerId: users.get(reviewer)!.id } });
      reviewedCount++;
    }
    byWbs.set(t.w, [...(byWbs.get(t.w) ?? []), created]);
  }

  const points = (code: string): number => {
    const own = T.filter((t) => t.w === code).reduce((a, t) => a + (t.p ?? 0), 0);
    const kids = WBS.flatMap(function find(n: WbsDef): WbsDef[] { return n.code === code ? [n] : (n.children ?? []).flatMap(find); })[0]?.children ?? [];
    return own + kids.reduce((a, k) => a + points(k.code), 0);
  };
  let wbsCount = 0;
  const walk = async (nodes: WbsDef[], parentId: number | null) => {
    for (const n of nodes) {
      const node = await createWbsNode({
        parentId,
        name: n.name,
        description: n.description,
        ownerId: users.get(n.owner)!.id,
        estimate: points(n.code),
      });
      wbsCount++;
      for (const tk of byWbs.get(n.code) ?? []) await linkTicket(node.id, { ticketKey: tk.key });
      await walk(n.children ?? [], node.id);
    }
  };
  await walk(WBS, null);

  const total = T.reduce((a, t) => a + (t.p ?? 0), 0);
  console.log(
    `Seed ERP: ${users.size} users, project ${PROJECT.key}, ${SPRINTS.length} sprints, ${epicIds.size} epics, ` +
      `${ticketCount} tickets (+${subCount} sub-task, ${reviewedCount} có người review), ${wbsCount} WBS nodes, ${total} ngày công đã giao`,
  );
  console.log(load);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
