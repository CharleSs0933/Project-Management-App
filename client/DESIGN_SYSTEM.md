# Design System: Project Management (phong cách Jira, shadcn/ui)

Nguồn chuẩn duy nhất cho giao diện. Khi code và tài liệu này khác nhau, sửa code; muốn đổi quy tắc thì sửa tài liệu trước.

- **Nền tảng:** shadcn/ui, Tailwind CSS v4, icon `lucide-react`.
- **Giá trị màu:** đối chiếu với theme light/dark trong gói `@atlaskit/tokens` 20.17.0.
- **Giới hạn thương hiệu:** học bố cục, mật độ và cách dùng màu của Jira. Không dùng logo, tên, hình minh họa, bộ icon hay font riêng của Atlassian. Muốn dùng màu thương hiệu của mình, xem mục 2.3.

## 1. Nguyên tắc

1. **Công việc là nhân vật chính.** Nền trắng/xám nhạt, viền mảnh. Màu chỉ dùng để báo trạng thái, độ ưu tiên, loại công việc và hành động chính.
2. **Dày thông tin nhưng dễ quét.** Chữ 14px, dòng 40px, control 32px, căn thẳng theo cột.
3. **Sửa tại chỗ.** Bấm vào giá trị để sửa; hạn chế trang "Chỉnh sửa" riêng.
4. **Giữ ngữ cảnh.** Mở chi tiết công việc bằng dialog/panel trên board, không đẩy người dùng sang trang khác.
5. **Một hành động chính mỗi vùng.** Mỗi header, dialog, form chỉ có một nút `default`.
6. **Màu không đứng một mình.** Luôn đi kèm chữ hoặc icon có nhãn.

## 2. Token màu

### 2.1 CSS

Gộp vào file CSS toàn cục có sẵn (`npx shadcn@latest info` cho biết đường dẫn). Giữ các `@import` và `@layer base` mà shadcn đã tạo. Thay giá trị trùng tên, thêm phần còn thiếu.

```css
@import "tailwindcss";
@import "shadcn/tailwind.css";

@custom-variant dark (&:is(.dark *));

:root {
  --radius: 0.375rem;

  /* Bề mặt */
  --background: #ffffff;
  --foreground: #292a2e;
  --card: #ffffff;
  --card-foreground: #292a2e;
  --popover: #ffffff;
  --popover-foreground: #292a2e;
  --sunken: #f8f8f8;

  /* Hành động */
  --primary: #1868db;
  --primary-hover: #1558bc;
  --primary-foreground: #ffffff;
  --secondary: #f0f1f2;
  --secondary-foreground: #292a2e;
  --muted: #f0f1f2;
  --muted-foreground: #505258;
  --accent: #f0f1f2;
  --accent-foreground: #292a2e;
  --selected: #e9f2fe;
  --selected-foreground: #1558bc;
  --destructive: #c9372c;

  /* Đường nét */
  --border: #0b120e24;
  --input: #8c8f97;
  --ring: #4688ec;

  /* Sắc thái: nền / chữ trên nền đó / icon và chỉ báo */
  --neutral: #dddee1;
  --neutral-foreground: #292a2e;
  --neutral-bold: #6b6e76;
  --info: #cfe1fd;
  --info-foreground: #123263;
  --info-bold: #1868db;
  --success: #d3f1a7;
  --success-foreground: #4c6b1f;
  --success-bold: #5b7f24;
  --warning: #fce4a6;
  --warning-foreground: #9e4c00;
  --warning-bold: #bd5b00;
  --danger: #ffd5d2;
  --danger-foreground: #ae2e24;
  --danger-bold: #c9372c;
  --discovery: #eed7fc;
  --discovery-foreground: #803fa5;
  --discovery-bold: #964ac0;

  /* Biểu đồ */
  --chart-1: #1868db;
  --chart-2: #5b7f24;
  --chart-3: #bd5b00;
  --chart-4: #964ac0;
  --chart-5: #227d9b;

  /* Sidebar */
  --sidebar: #ffffff;
  --sidebar-foreground: #505258;
  --sidebar-primary: #1868db;
  --sidebar-primary-foreground: #ffffff;
  --sidebar-accent: #e9f2fe;
  --sidebar-accent-foreground: #1558bc;
  --sidebar-border: #0b120e24;
  --sidebar-ring: #4688ec;

  --elevation-raised: 0 1px 1px #1e1f2140, 0 0 1px #1e1f214f;
  --elevation-overlay: 0 8px 12px #1e1f2126, 0 0 1px #1e1f214f;
}

.dark {
  --background: #1f1f21;
  --foreground: #cecfd2;
  --card: #242528;
  --card-foreground: #cecfd2;
  --popover: #2b2c2f;
  --popover-foreground: #cecfd2;
  --sunken: #18191a;

  --primary: #669df1;
  --primary-hover: #8fb8f6;
  --primary-foreground: #1f1f21;
  --secondary: #303134;
  --secondary-foreground: #cecfd2;
  --muted: #303134;
  --muted-foreground: #a9abaf;
  --accent: #303134;
  --accent-foreground: #cecfd2;
  --selected: #1c2b42;
  --selected-foreground: #8fb8f6;
  --destructive: #f87168;

  --border: #e3e4f21f;
  --input: #7e8188;
  --ring: #8fb8f6;

  --neutral: #4b4d51;
  --neutral-foreground: #e2e3e4;
  --neutral-bold: #96999e;
  --info: #123263;
  --info-foreground: #cfe1fd;
  --info-bold: #669df1;
  --success: #37471f;
  --success-foreground: #b3df72;
  --success-bold: #94c748;
  --warning: #693200;
  --warning-foreground: #fbc828;
  --warning-bold: #f68909;
  --danger: #5d1f1a;
  --danger-foreground: #fd9891;
  --danger-bold: #f87168;
  --discovery: #48245d;
  --discovery-foreground: #d8a0f7;
  --discovery-bold: #c97cf4;

  --chart-1: #669df1;
  --chart-2: #94c748;
  --chart-3: #fca700;
  --chart-4: #c97cf4;
  --chart-5: #6cc3e0;

  --sidebar: #1f1f21;
  --sidebar-foreground: #a9abaf;
  --sidebar-primary: #669df1;
  --sidebar-primary-foreground: #1f1f21;
  --sidebar-accent: #1c2b42;
  --sidebar-accent-foreground: #8fb8f6;
  --sidebar-border: #e3e4f21f;
  --sidebar-ring: #8fb8f6;

  --elevation-raised: 0 1px 1px #01040480, 0 0 1px #01040480;
  --elevation-overlay: 0 8px 12px #0104045c, 0 0 1px #01040480;
}

@theme inline {
  /* Mặc định của shadcn */
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --color-chart-1: var(--chart-1);
  --color-chart-2: var(--chart-2);
  --color-chart-3: var(--chart-3);
  --color-chart-4: var(--chart-4);
  --color-chart-5: var(--chart-5);
  --color-sidebar: var(--sidebar);
  --color-sidebar-foreground: var(--sidebar-foreground);
  --color-sidebar-primary: var(--sidebar-primary);
  --color-sidebar-primary-foreground: var(--sidebar-primary-foreground);
  --color-sidebar-accent: var(--sidebar-accent);
  --color-sidebar-accent-foreground: var(--sidebar-accent-foreground);
  --color-sidebar-border: var(--sidebar-border);
  --color-sidebar-ring: var(--sidebar-ring);
  --radius-sm: calc(var(--radius) * 0.6);
  --radius-md: calc(var(--radius) * 0.8);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) * 1.4);

  /* Bổ sung cho hệ thống này */
  --color-sunken: var(--sunken);
  --color-primary-hover: var(--primary-hover);
  --color-selected: var(--selected);
  --color-selected-foreground: var(--selected-foreground);
  --color-neutral: var(--neutral);
  --color-neutral-foreground: var(--neutral-foreground);
  --color-neutral-bold: var(--neutral-bold);
  --color-info: var(--info);
  --color-info-foreground: var(--info-foreground);
  --color-info-bold: var(--info-bold);
  --color-success: var(--success);
  --color-success-foreground: var(--success-foreground);
  --color-success-bold: var(--success-bold);
  --color-warning: var(--warning);
  --color-warning-foreground: var(--warning-foreground);
  --color-warning-bold: var(--warning-bold);
  --color-danger: var(--danger);
  --color-danger-foreground: var(--danger-foreground);
  --color-danger-bold: var(--danger-bold);
  --color-discovery: var(--discovery);
  --color-discovery-foreground: var(--discovery-foreground);
  --color-discovery-bold: var(--discovery-bold);
  --shadow-raised: var(--elevation-raised);
  --shadow-overlay: var(--elevation-overlay);
}
```

### 2.2 Khi nào dùng token nào

| Token | Dùng cho |
|---|---|
| `background` | Nền trang, top bar |
| `sunken` | Cột board, vùng backlog |
| `card` + `shadow-raised` | Thẻ công việc |
| `popover` + `shadow-overlay` | Menu, dialog, popover |
| `accent` | Hover của dòng, menu item, nút ghost |
| `selected` | Mục đang chọn: dòng, tab, bộ lọc đang bật |
| `sidebar-accent` | Mục sidebar đang mở |
| `muted-foreground` | Nhãn, metadata, placeholder |
| `border` / `input` | Đường phân cách / viền của control |
| `*-bold` | Icon, thanh tiến độ, chấm chỉ báo. Không dùng cho chữ nhỏ |

Cấm: mã hex hoặc class bảng màu (`bg-blue-500`, `text-gray-600`) trong component; `dark:` để đổi màu thủ công khi đã có token.

### 2.3 Đổi sang màu thương hiệu

Đổi `primary`, `primary-hover`, `ring`, `selected`, `selected-foreground`, các token `sidebar-*` tương ứng và `chart-1`, ở cả hai theme. Giữ nguyên nhóm sắc thái, vì chúng mang nghĩa trạng thái. Kiểm tra lại tương phản: chữ ≥ 4.5:1, icon và viền control ≥ 3:1.

## 3. Ánh xạ nghiệp vụ

Đặt toàn bộ ánh xạ vào **một** file, ví dụ `lib/work-item-meta.ts`. Dùng đúng enum hiện có của hệ thống; bảng dưới chỉ quy định sắc thái.

**Trạng thái.** Màu theo *nhóm*, không theo từng trạng thái:

| Nhóm | Ví dụ | Sắc thái |
|---|---|---|
| Cần làm | To Do, Backlog, Open | `neutral` |
| Đang làm | In Progress, In Review, Testing | `info` |
| Hoàn thành | Done, Closed, Released | `success` |

Bị chặn (Blocked) là cờ gắn thêm trên thẻ (`danger` + icon `Flag`), không phải nhóm màu thứ tư. Nếu hệ thống đang lưu Blocked thành trạng thái, giữ dữ liệu và hiển thị bằng `danger`.

**Độ ưu tiên.** Icon + tooltip/nhãn:

| Mức | Icon lucide | Màu |
|---|---|---|
| Highest | `ChevronsUp` | `danger-bold` |
| High | `ChevronUp` | `danger-bold` |
| Medium | `Equal` | `warning-bold` |
| Low | `ChevronDown` | `info-bold` |
| Lowest | `ChevronsDown` | `info-bold` |

**Loại công việc.** Icon 16px:

| Loại | Icon lucide | Màu |
|---|---|---|
| Epic | `Zap` | `discovery-bold` |
| Story | `Bookmark` | `success-bold` |
| Task | `SquareCheck` | `info-bold` |
| Bug | `Bug` | `danger-bold` |
| Subtask | `ListTree` | `info-bold` |

**Hạn chót:** quá hạn dùng `danger`; còn từ 0 đến 2 ngày dùng `warning`; còn lại dùng `muted-foreground`. Công việc đã hoàn thành không tô màu hạn chót.

## 4. Chữ, khoảng cách, hình khối

Font: **Inter** (có đủ dấu tiếng Việt), dự phòng `system-ui, sans-serif`. Font code: `ui-monospace`.

| Vai trò | Class | Dùng cho |
|---|---|---|
| Tiêu đề trang | `text-2xl font-semibold` | Tên dự án, tiêu đề công việc |
| Tiêu đề khu vực | `text-base font-semibold` | Mô tả, Hoạt động, tiêu đề dialog |
| Nội dung | `text-sm` | Mặc định toàn ứng dụng |
| Nhãn | `text-xs font-medium text-muted-foreground` | Header bảng, tên cột, nhãn trường |
| Mã công việc | `text-xs font-medium text-muted-foreground tabular-nums` | `PRJ-123` |

Không dùng chữ dưới 12px. Không viết hoa toàn bộ bằng CSS.

- **Khoảng cách:** thang 4px. Trong thẻ `p-3`; giữa các thẻ `gap-2`; giữa control `gap-2`; giữa khu vực `gap-6`; lề trang `px-6`.
- **Bo góc:** `rounded-sm` cho lozenge; `rounded-md` cho nút, input, thẻ; `rounded-lg` cho cột board, dialog; `rounded-full` chỉ cho avatar và badge đếm.
- **Độ nổi:** phẳng là mặc định. Chỉ dùng `shadow-raised` cho thẻ board và `shadow-overlay` cho lớp nổi.
- **Chiều cao:** control 32px (`h-8`), dòng bảng/backlog 40px (`h-10`), top bar 48px (`h-12`). Trên màn hình cảm ứng, vùng chạm tối thiểu 44px.
- **Chuyển động:** 100 đến 200ms, chỉ cho hover, mở/đóng, kéo thả. Tôn trọng `prefers-reduced-motion`.

## 5. Khung ứng dụng

```text
+------------------------------------------------------------------+
| [=] Logo        [ Tìm kiếm...            ] [+ Tạo]     (!) (?) (A)| top bar 48px
+--------------+---------------------------------------------------+
| Dành cho bạn | Dự án / Website                                   |
| Gần đây    > | Website mới                        [Chia sẻ] [...]|
| Đã gắn sao > | Tóm tắt | Backlog | Board | Danh sách | Timeline  |
| Dự án      v +---------------------------------------------------+
|  # Website   | [Tìm trên board] (A)(B)(C)  [Bộ lọc]   [Nhóm theo]|
|  # Mobile    |                                                   |
| Bộ lọc       |  nội dung của tab                                 |
| Dashboard    |                                                   |
+--------------+---------------------------------------------------+
  240px, thu gọn được
```

- **Top bar** cố định: nút thu gọn sidebar ở góc trái, tìm kiếm ở giữa, nút **Tạo** là nút `default` duy nhất, bên phải là thông báo, trợ giúp, avatar.
- **Sidebar** để đi *giữa* các dự án. **Tab ngang** để đi *trong* một dự án. Không lặp cùng một mục ở cả hai nơi.
- **Mục đang mở** ở sidebar: `sidebar-accent`. Tab đang mở: chữ `selected-foreground`, gạch dưới 2px `primary`.
- Chỉ hiển thị mục ứng với tính năng đã có thật.
- **Responsive:** dưới 768px sidebar thành Sheet, tìm kiếm thu thành icon, tab cuộn ngang, chi tiết công việc chiếm toàn màn hình.

## 6. Màn hình chính

### 6.1 Board

```text
| Cần làm  4        | Đang làm  2/3     | Hoàn thành  8     |
| +---------------+ | +---------------+ |                   |
| | Sửa lỗi đăng  | | | Thiết kế trang| |                   |
| | nhập          | | | chủ           | |                   |
| | [Thanh toán]  | | | (!) 24 Thg 12 | |                   |
| | [b] PRJ-12 ^ A| | | [s] PRJ-9  = B| |                   |
| +---------------+ | +---------------+ |                   |
| + Tạo             |                   |                   |
```

- Cột rộng 280px, nền `sunken`, `rounded-lg`, header dính khi cuộn: tên, số lượng, giới hạn WIP nếu có. Vượt WIP: số đếm dùng `warning`.
- Thẻ theo thứ tự: tiêu đề (tối đa 3 dòng) → epic/nhãn → hạn chót → hàng cuối (loại, mã, ưu tiên, điểm, người phụ trách).
- Hover: nền `accent`. Đang kéo: `shadow-overlay`, không xoay. Vị trí thả: vạch 2px `primary`.
- Phải có cách đổi cột không cần kéo: menu trên thẻ, và kéo thả dùng được bằng bàn phím.
- Kéo thả cập nhật ngay; nếu server báo lỗi thì trả về chỗ cũ và hiện toast.

### 6.2 Backlog

- Mỗi sprint là một khối thu gọn được: tên, ngày, số công việc, tổng điểm theo nhóm trạng thái, nút Bắt đầu/Hoàn thành sprint.
- Dòng 40px: checkbox (hiện khi hover hoặc focus), loại, mã, tiêu đề (cắt một dòng), epic, trạng thái, điểm, ưu tiên, người phụ trách.
- Cuối mỗi khối có "+ Tạo", nhập tại chỗ; Enter để lưu, Esc để hủy.

### 6.3 Danh sách

- Bảng có header dính, sắp xếp theo cột, sửa trong ô. Số căn phải với `tabular-nums`.
- Chọn dòng thì hiện thanh hành động hàng loạt nổi ở cuối màn hình.

### 6.4 Chi tiết công việc

```text
| [s] PRJ-9                                   (mắt) (chia sẻ) [...] X |
| Thiết kế trang chủ                        | [Đang làm v]            |
| [+ Thêm]                                  | Chi tiết                |
| Mô tả                                     |  Người phụ trách  (B)   |
|  ...                                      |  Ưu tiên          =     |
| Công việc con  ===-----  2/5              |  Hạn chót         24/12 |
| Hoạt động: [Bình luận] [Lịch sử]          |  Sprint           S12   |
```

- Dialog rộng tối đa 1200px, cao tối đa 90vh; hai cột tỉ lệ khoảng 2:1, mỗi cột tự cuộn. Có URL riêng để chia sẻ và tải lại được.
- Cột phải: trạng thái trên cùng, rồi các trường dạng nhãn – giá trị. Trường trống ghi "Không có".
- Bấm vào giá trị để sửa. Trường ngắn lưu khi chọn hoặc rời ô; mô tả dài có nút Lưu/Hủy.

### 6.5 Tạo công việc

Dialog 640px. Thứ tự: dự án, loại, tiêu đề (bắt buộc), mô tả, các trường còn lại. Chân dialog dính: Hủy (`ghost`), Tạo (`default`). Nhập dở mà đóng thì hỏi lại.

## 7. Component

| Nhu cầu | shadcn/ui | Quy tắc |
|---|---|---|
| Nút | `button` | `default` hành động chính, `outline`/`secondary` hành động phụ, `ghost` trong toolbar. Hover của `default` dùng `primary-hover` |
| Trạng thái, nhãn | `badge` | Lozenge: `rounded-sm px-1.5 text-xs font-semibold`, thêm variant theo sáu sắc thái |
| Đổi trạng thái | `dropdown-menu` | Trigger là lozenge có mũi tên |
| Người phụ trách | `avatar`, `popover` + `command` | Có ô tìm kiếm và "Chưa phân công" |
| Bộ lọc | `popover` + `command` | Bộ lọc đang bật dùng `selected`; có "Xóa bộ lọc" |
| Bảng | `table` + TanStack Table | Dùng chung một component cho mọi danh sách |
| Điều hướng | `sidebar`, `tabs`, `breadcrumb` | Tab điều hướng phải là link thật |
| Chi tiết, tạo | `dialog`; `sheet` trên mobile | Luôn có tiêu đề |
| Xóa | `alert-dialog` | Nút ghi rõ hành động: "Xóa công việc" |
| Tìm nhanh | `command` | Mở từ ô tìm kiếm trên top bar |
| Form | `field`, `input`, `select`, `textarea` | Nhãn luôn hiện; lỗi nằm dưới trường |
| Phản hồi | toast sẵn có, hoặc `sonner` | Góc dưới trái; có "Hoàn tác" khi backend hỗ trợ |

Component riêng cần tạo, dùng lại ở mọi màn hình: `StatusLozenge`, `PriorityIcon`, `WorkItemTypeIcon`, `UserAvatar`, `WorkItemCard`, `WorkItemRow`, `InlineEdit`.

**Mỗi component tương tác** có đủ: mặc định, hover, focus (ring 2px `ring`), đang chọn, vô hiệu, đang tải, lỗi.

**Mỗi màn hình dữ liệu** có đủ:
- Đang tải: `skeleton` đúng hình dạng nội dung.
- Trống: một câu giải thích và một hành động.
- Lọc không ra kết quả: có nút "Xóa bộ lọc".
- Lỗi: nói điều gì hỏng, có nút "Thử lại".

## 8. Câu chữ

- Giữ ngôn ngữ và i18n hiện có của ứng dụng. Một khái niệm chỉ có một tên.
- Nút là động từ cụ thể: "Tạo công việc", "Bắt đầu sprint". Tránh "OK", "Submit".
- Lỗi nói cách khắc phục: "Chưa lưu được. Kiểm tra kết nối rồi thử lại."
- Thời gian dưới 7 ngày ghi tương đối ("2 giờ trước"), tooltip hiện ngày giờ đầy đủ.

## 9. Trợ năng (WCAG 2.2 AA)

- Dùng được toàn bộ bằng bàn phím; focus luôn nhìn thấy; đóng dialog thì focus về nơi đã mở.
- Nút chỉ có icon phải có `aria-label` và tooltip.
- Kéo thả thông báo vị trí cho trình đọc màn hình.
- Lỗi form nối với trường bằng `aria-describedby`, kèm `aria-invalid`.
