# Solution Architecture — WMS + Bán hàng + Công nợ (R1)

| Mục | Nội dung |
|---|---|
| Dự án | Phần mềm quản lý kho theo lô/serial, có bán hàng và công nợ, triển khai riêng cho từng doanh nghiệp |
| Mục đích | Chốt kiến trúc kỹ thuật trước khi bắt đầu M0 (nền móng) của [lộ trình R1](../../backlog-planning/mes-api-warehouse/build-roadmap.md) |
| Đối tượng đọc | Chủ dự án / người phát triển |
| Đầu vào | Mã nguồn `mes-core` 5.0.0, `mes-api-orchestration` 6.0.0, `mes-api-warehouse` 5.0.0 · [User Stories v0.4](../../user-stories/mes-api-warehouse/README.md) · [Product Brief v0.4](../../vision-scope/mes-api-warehouse/product-brief.md) |
| Phiên bản / Ngày | v0.1 / 2026-11-08 |
| Trạng thái | Draft |

**Quyết định của chủ dự án (2026-11-08):**

| ID | Quyết định |
|---|---|
| AD-01 | Backend là **modular monolith**: một ứng dụng Spring Boot, chia Maven module theo mô hình 3 module cũ, cộng các module mới. Không xây trực tiếp trên mã nguồn cũ |
| AD-02 | **Chỉ PostgreSQL** (bỏ MS SQL Server) |
| AD-03 | Frontend **React + TypeScript** |
| AD-04 | PDA dùng **web responsive / PWA**, chung mã nguồn với frontend web |

---

## 1. Mục tiêu và ràng buộc kiến trúc

| # | Ràng buộc / yêu cầu | Nguồn | Hệ quả kiến trúc |
|---|---|---|---|
| C-01 | Mỗi doanh nghiệp một bản cài đặt + CSDL riêng, cùng một mã nguồn | DC-05, D-08, R-10 | Không có tenant trong dữ liệu. Khác biệt giữa khách hàng chỉ bằng cấu hình và bật/tắt phân hệ |
| C-02 | Chạy được cả on-premise và cloud riêng | Q-26 | Ít thành phần hạ tầng nhất có thể; đóng gói container; không phụ thuộc dịch vụ riêng của một nhà cloud |
| C-03 | Một người phát triển và vận hành | PD-01 | Ưu tiên đơn giản: một deployable, một CSDL, không message broker trong R1 |
| C-04 | Thay đổi tồn, sổ giao dịch, giá vốn trong **cùng một transaction**; không tồn âm khi thao tác đồng thời | D-04, BR-02 | Khóa mức kiện; giá vốn tính đồng bộ trong giao dịch kho; không tách các phần này ra service khác |
| C-05 | Sổ giao dịch bất biến | R-07 | Chỉ INSERT; chặn UPDATE/DELETE ở mức CSDL |
| C-06 | Giá vốn bình quân di động, tính lại khi ghi lùi ngày | D-06, US-151 | Bảng giá trị theo item; job tính lại có khóa theo item |
| C-07 | Bật/tắt phân hệ khi đang chạy | US-007 | Kiểm tra quyền truy cập phân hệ khi chạy, không dựa vào việc nạp bean khi khởi động |
| C-08 | Thao tác quét trên PDA phản hồi < 1 giây; 100k+ kiện đang hoạt động, vài triệu giao dịch/năm | FD §7 | Chỉ mục đúng chỗ; API quét gọn; phân vùng bảng sổ giao dịch theo năm khi cần |
| C-09 | Audit lưu 10 năm, thông báo 90 ngày, file xuất 30 ngày | Q-20 | Bảng audit tách riêng, có thể phân vùng; job dọn dữ liệu hết hạn |
| C-10 | Tài khoản nội bộ, phân quyền theo vai trò tự định nghĩa, phạm vi dữ liệu theo kho/chi nhánh | Q-08, US-002, US-005 | Spring Security + phân quyền theo mã quyền + bộ lọc phạm vi dữ liệu ở tầng service |
| C-11 | Chỉ VND, số lượng 3 chữ số thập phân, làm tròn tiền theo dòng | Q-22, D-02, CA-12 | `NUMERIC` + `BigDecimal`; quy tắc làm tròn dùng chung |

---

## 2. Phân tích 3 module nguồn

### 2.1 Hiện trạng

| Module | Vai trò cũ | Quy mô | Quan sát chính |
|---|---|---|---|
| `mes-core` | Thư viện dùng chung (jar) | 855 file Java | Bao gói phản hồi `ApiResponse`, ngoại lệ (`BusinessException`, `AuthorizationException`…), mã thông báo lỗi `ApiMessageCode`, aspect `@Authorized` / `@RateLimit` / `@ExecutionTime`, `UaaSession` (kiểm token qua service UAA), Feign interceptor, tiện ích Excel/CSV/file, enum cho mọi phân hệ MES |
| `mes-api-orchestration` | Service danh mục & cấu hình | 1.193 file, ~80 controller | Item, ĐVT & quy đổi (`UnitConversion`, `ItemUnitConversion`), kho/vị trí/xưởng, NCC, khách hàng, luồng duyệt (`ApprovalWorkflow*`), cấu hình cảnh báo, cấu hình audit, sinh mã (`IncrementalVariable`)… cùng rất nhiều phần thuần sản xuất (BOM, routing, skill, ca kíp, đào tạo) |
| `mes-api-warehouse` | Service kho | 818 file, 46 controller, 84 migration | Lô gốc → kiện, nhập, chuyển, xuất, kiểm kê, NXT, 11 topic Kafka, 2 job Quartz, 24 Feign client |

**Mẫu chung của cả ba:** Spring Boot 2.5.14, Java 8, Spring Cloud (Eureka, Config, OpenFeign), JPA + Flyway, PostgreSQL và MSSQL (hai bộ migration, chọn bằng profile + `DataSourceFactory`), Log4j2, springfox Swagger, Lombok + MapStruct. Phân tầng `controller → service (interface + impl) → dao (interface + impl) → repository → entity`; mỗi request bọc trong `ApiResponse`; `BaseEntity` có `CREATED_BY/UPDATED_BY/ACTIVE/VERSION/CREATED_DATETIME/UPDATED_DATETIME`.

### 2.2 Giữ, sửa, bỏ

| Hạng mục cũ | Quyết định | Lý do |
|---|---|---|
| Phân tầng controller → service → repository, mapper MapStruct, DTO/VO/Filter | **Giữ**, bỏ tầng DAO riêng | Tầng DAO cũ chỉ bọc repository và đổi DTO, gấp đôi số file mà không thêm logic |
| `ApiResponse` + mã lỗi dạng chuỗi (`ApiMessageCode`) | **Giữ ý tưởng**, viết lại gọn | Frontend cũ đã quen bao gói này; mã lỗi chuỗi dễ dịch đa ngôn ngữ |
| `BaseEntity` với cột audit | **Giữ**, sửa: `@Version` thật sự cho khóa lạc quan, bỏ cờ `ACTIVE` thay bằng trạng thái nghiệp vụ | Cột `VERSION` cũ **không có `@Version`** nên không chặn được ghi đè đồng thời (CA-05); D-03 không xóa vật lý |
| Truy vấn gợi ý kiện FIFO/FEFO/LIFO (`LotRepository`), luồng chuyển–soạn–nhận, kiểm kê, tính NXT, mô hình luồng duyệt, mô hình quy đổi ĐVT | **Tham khảo nghiệp vụ**, viết lại | Đã được reverse-engineer vào user story; viết mới theo mô hình 2 trục trạng thái (D-01) |
| Eureka, Config Server, OpenFeign giữa các service | **Bỏ** | Một deployable (AD-01) nên module gọi nhau trực tiếp qua interface |
| Kafka (11 topic) | **Bỏ trong R1** | Các topic chủ yếu tích hợp sản xuất/chất lượng (R3). Sự kiện nội bộ dùng Spring event + bảng outbox |
| Quartz JDBC | **Giữ** | Cần đổi lịch chạy khi đang chạy (US-100 AC 7) và chạy được nhiều node sau này |
| Flyway | **Giữ**, một bộ migration PostgreSQL theo từng module | AD-02 |
| `DataSourceFactory` chọn PostgreSQL/MSSQL | **Bỏ** | AD-02 |
| `UaaSession` gọi service UAA bên ngoài để kiểm token | **Bỏ**, tự xác thực nội bộ | Q-08; không còn service UAA |
| Aspect `@Authorized` | **Thay** bằng Spring Security `@PreAuthorize` | Xem lỗi ở §2.3 |
| springfox Swagger 2 | **Thay** bằng springdoc-openapi | springfox không hỗ trợ Spring Boot 3 |
| Log4j2 | **Thay** bằng Logback mặc định, log JSON | Bớt cấu hình; đủ cho một ứng dụng |
| Spring Boot 2.5 / Java 8 | **Nâng** lên Java 21 LTS + Spring Boot 3.5.x (xem ADR-04) | Spring Boot 2.5 đã hết hỗ trợ từ lâu |
| Bản build riêng theo khách hàng (`Dockerfile.stada`, `build-stg-yoko.ps1`…) | **Bỏ** | R-10: một image cho mọi khách hàng |

### 2.3 Vấn đề trong mã nguồn cũ cần tránh lặp lại

| # | Vấn đề | Bằng chứng | Cách xử lý ở hệ thống mới |
|---|---|---|---|
| F-01 | Xác thực dựa hoàn toàn vào việc gắn `@Authorized` từng endpoint; không có Spring Security. Endpoint quên gắn thì **không yêu cầu đăng nhập** | `mes-api-orchestration`: chỉ 241/716 endpoint có `@Authorized` (ví dụ `UnitConversionController.getOne`). `mes-api-warehouse` gắn đủ 401/401 | Mặc định mọi endpoint phải đăng nhập (`anyRequest().authenticated()`), chỉ mở rõ ràng `/actuator/health` và đăng nhập |
| F-02 | Logic `hasAll` bị đảo: người dùng có **một** quyền trong danh sách thì bị từ chối | `AuthorizedAspect.checkHasAllPermission` gán `valid = FALSE` khi tìm thấy quyền | Dùng `@PreAuthorize` của Spring Security; có test phân quyền cho từng endpoint |
| F-03 | Không có khóa nào khi trừ tồn: không `@Version`, không `@Lock`, không `FOR UPDATE` | Kết quả tìm kiếm trong `mes-api-warehouse` | Khóa bi quan mức kiện + khóa lạc quan cho chứng từ (§5.2) |
| F-04 | Giá trị mặc định chứa mật khẩu CSDL, khóa AES, API secret ngay trong `application.yml` | `application.yml` của orchestration | Không có giá trị bí mật mặc định; bắt buộc truyền qua biến môi trường; quét bí mật trong CI |
| F-05 | Field injection (`@Autowired` trên field) khắp nơi | Mọi controller/service | Constructor injection |
| F-06 | Phụ thuộc jar không có trong repo (`mes-api-orchestration-core`, `mes-api-uaa-core`, `mes-core-audit`, `mes-core-license-model`…) | `pom.xml` | Toàn bộ mã nằm trong một repo mới, không phụ thuộc artifact nội bộ bên ngoài |
| F-07 | `allow-circular-references: true`, `allow-bean-definition-overriding: true` | `application.yml` | Không bật; kiểm tra phụ thuộc vòng giữa module bằng test kiến trúc |

> **Lưu ý bản quyền:** ba module cũ là mã nguồn của FPT AKAMES (tác giả `@fpt.com` trong mã). Hệ thống mới **viết lại hoàn toàn** dựa trên nghiệp vụ đã phân tích, không sao chép mã. Nếu muốn dùng lại nguyên văn đoạn mã nào, cần chắc chắn bạn có quyền sử dụng.

---

## 3. Kiến trúc tổng thể

### 3.1 Ngữ cảnh hệ thống

```mermaid
flowchart LR
    U1[Người dùng văn phòng<br/>ADM, WHM, PUR, SAL, SAM, ACC, QA] -->|Trình duyệt| SYS
    U2[Thủ kho, kiểm kê, đóng gói<br/>WHK, CNT, PCK] -->|PDA - trình duyệt / PWA| SYS
    SYS((WMS<br/>một bản cài đặt<br/>cho một doanh nghiệp))
    SYS -->|SMTP| MAIL[Máy chủ email]
    SYS -->|In tem| PRN[Máy in nhiệt / máy in văn phòng]
    ACC2[Kế toán] -.->|Phát hành HĐĐT thủ công, R1| EINV[Cổng nhà cung cấp HĐĐT]
    SYS -.->|R2| EINV
    SYS -.->|R2| SHIP[Đơn vị vận chuyển]
```

### 3.2 Container

```mermaid
flowchart TB
    subgraph Client
      WEB[React SPA<br/>web + giao diện PDA]
    end
    subgraph Server["Một bản cài đặt (Docker Compose / 1 namespace)"]
      NGINX[Nginx<br/>TLS, phục vụ file tĩnh, reverse proxy]
      APP[wms-app<br/>Spring Boot - modular monolith]
      DB[(PostgreSQL)]
      FS[(Lưu trữ file<br/>thư mục cục bộ hoặc S3-compatible)]
    end
    WEB -->|HTTPS /api/v1| NGINX
    NGINX --> APP
    NGINX -->|/| WEB
    APP --> DB
    APP --> FS
    APP -->|SMTP| MAIL[(Email)]
```

**Thành phần hạ tầng R1:** Nginx, ứng dụng Java, PostgreSQL, thư mục lưu file (on-premise) hoặc dịch vụ lưu trữ tương thích S3 (cloud). **Không** có Kafka, Redis, Eureka, Config Server. Khi cần tích hợp sản xuất (R3) mới cân nhắc thêm message broker.

---

## 4. Cấu trúc module backend

### 4.1 Maven multi-module

```text
wms-backend/
├── pom.xml                      # parent: Java 21, Spring Boot BOM, quản lý phiên bản
├── wms-core/                    # ≈ mes-core: hạ tầng dùng chung, không có nghiệp vụ
├── wms-orchestration/           # ≈ mes-api-orchestration: quản trị + danh mục
├── wms-warehouse/               # ≈ mes-api-warehouse: kho, xuất theo đơn, giá vốn
├── wms-sales/                   # mới: khách hàng, giá bán, đơn bán, hóa đơn
├── wms-finance/                 # mới: công nợ, khóa sổ
├── wms-app/                     # khởi động ứng dụng, cấu hình, ghép các module
└── wms-architecture-tests/      # ArchUnit: kiểm tra ranh giới module
```

### 4.2 Phân công epic cho module

| Module | Tham khảo từ | Epic / story | Nội dung chính |
|---|---|---|---|
| `wms-core` | `mes-core` | CA-01…CA-13 (hạ tầng) | Bao gói `ApiResponse`, mã lỗi, xử lý ngoại lệ toàn cục, phân trang/lọc, bảo mật (JWT, `CurrentUser`), hạ tầng audit, `ModuleGuard`, làm tròn tiền/số lượng, Excel/CSV, lưu file, outbox sự kiện, interface `AccountingPeriodGuard` |
| `wms-orchestration` | `mes-api-orchestration` + vai trò UAA cũ | E01 (US-001…008), E02 (US-010…017), US-102, cấu hình cảnh báo C0.4 | Khởi tạo hệ thống, bật/tắt phân hệ, người dùng, vai trò & quyền, đăng nhập, luồng duyệt, sinh mã, thông tin doanh nghiệp, chi nhánh/kho/vị trí, item, nhóm hàng, ĐVT & quy đổi, hai ĐVT, NCC, mã lý do, trung tâm thông báo |
| `wms-warehouse` | `mes-api-warehouse` | E03–E11, **E14**, **E16** | PO, nhập, QC, chuyển kho, xuất nội bộ, tách kiện, kiểm kê, tồn & NXT, cảnh báo hạn dùng/tồn an toàn; đợt soạn, đóng gói, giao hàng; **sổ giao dịch và giá vốn** |
| `wms-sales` | Mới | E12, E13 | Khách hàng, bảng giá, (R2: chiết khấu), đơn bán, duyệt, giữ hàng (gọi API kho), hóa đơn bán |
| `wms-finance` | Mới | E15, US-153 | Công nợ phải thu/phải trả, phiếu thu/chi, đặt cọc, hóa đơn mua & đối chiếu 3 chiều, báo cáo công nợ, khóa sổ kỳ |
| `wms-app` | — | — | `main()`, cấu hình Spring Security, OpenAPI, Flyway, scheduler; phụ thuộc mọi module |

**Vì sao xuất theo đơn (E14) và giá vốn (E16) nằm trong `wms-warehouse`:**
- E14 thao tác trực tiếp trên kiện: gợi ý FIFO/FEFO, tách kiện, trừ tồn. Nó dùng lại logic của E06/E07.
- E16 phải chạy trong cùng transaction với giao dịch kho (C-04) và đọc trực tiếp sổ giao dịch. Tách ra module khác sẽ tạo phụ thuộc vòng hoặc mất tính nguyên tử.

### 4.3 Quy tắc phụ thuộc giữa module

```mermaid
flowchart BT
    core[wms-core]
    orch[wms-orchestration] --> core
    wh[wms-warehouse] --> orch
    sales[wms-sales] --> wh
    fin[wms-finance] --> sales
    fin --> wh
    app[wms-app] --> fin
```

- Phụ thuộc **chỉ đi một chiều** từ trên xuống. Không có phụ thuộc vòng; `wms-architecture-tests` kiểm tra điều này.
- Module chỉ được dùng package `api` của module khác (interface dịch vụ, DTO, sự kiện), **không** dùng entity, repository hay package `internal`.
- Khi tầng dưới cần dữ liệu từ tầng trên, dùng **đảo ngược phụ thuộc**: tầng dưới khai báo interface, tầng trên cài đặt.

| Interface | Khai báo ở | Cài đặt ở | Dùng cho |
|---|---|---|---|
| `AccountingPeriodGuard` | `wms-core` | `wms-finance` | Mọi module kiểm tra kỳ đã khóa (R-11, US-153) |
| `CreditExposureProvider` | `wms-sales` | `wms-finance` | Dư nợ, nợ quá hạn khi duyệt đơn (US-121) |
| `ApprovableDocument` + sự kiện `ApprovalCompleted` | `wms-orchestration` | Từng module có chứng từ cần duyệt | Luồng duyệt dùng chung (US-006, D-10) |

**Giao tiếp giữa module:**

| Kiểu | Khi nào | Ví dụ |
|---|---|---|
| Gọi đồng bộ qua interface `api` | Cần kết quả ngay hoặc cần cùng transaction | Sales gọi `ReservationService.reserve()` của kho khi duyệt đơn |
| Sự kiện Spring trong cùng transaction (`@EventListener`) | Thay đổi phải nguyên tử | Hiếm dùng; ưu tiên gọi trực tiếp |
| Sự kiện sau khi commit (`@TransactionalEventListener(AFTER_COMMIT)`) qua bảng **outbox** | Tác dụng phụ không được làm hỏng giao dịch chính | Thông báo (US-102), ghi công nợ phải thu khi hóa đơn phát hành, giữ thêm hàng khi có tồn mới (US-122 AC 3) |

### 4.4 Cấu trúc package trong một module

```text
com.<org>.wms.warehouse
├── api/                         # công khai cho module khác
│   ├── InventoryQueryService.java
│   ├── ReservationService.java
│   ├── dto/  event/
├── internal/
│   ├── receiving/               # theo tính năng (feature-first)
│   │   ├── GoodsReceiptController.java
│   │   ├── GoodsReceiptService.java
│   │   ├── GoodsReceiptRepository.java
│   │   ├── GoodsReceipt.java            # entity
│   │   ├── GoodsReceiptMapper.java      # MapStruct
│   │   └── dto/
│   ├── transfer/  issue/  stocktaking/  lot/  outbound/
│   ├── ledger/                  # sổ giao dịch, posting
│   └── valuation/               # giá vốn bình quân
└── config/
```

Khác bản cũ: gom theo **tính năng** thay vì gom toàn bộ controller vào một thư mục, để mỗi tính năng tự chứa và dễ tìm khi phát triển một mình.

---

## 5. Thiết kế xuyên suốt

### 5.1 Bảo mật

| Hạng mục | Thiết kế | Story |
|---|---|---|
| Xác thực | Tài khoản nội bộ, mật khẩu băm BCrypt. Access token JWT ngắn hạn (15 phút) giữ trong bộ nhớ của SPA; refresh token trong cookie `HttpOnly; Secure; SameSite=Strict`, xoay vòng mỗi lần làm mới | US-001, Q-08 |
| Khóa người dùng | Kiểm tra trạng thái người dùng và phiên bản quyền ở mỗi request (đọc từ cache cục bộ, hết hạn ngắn) để khóa/đổi quyền có hiệu lực ngay | US-001 AC 4, 6 |
| Phân quyền chức năng | Mã quyền dạng `CHỨC_NĂNG:HÀNH_ĐỘNG` (ví dụ `SALES_ORDER:APPROVE`) sinh từ ma trận US-005; kiểm tra bằng `@PreAuthorize`. Mặc định mọi endpoint phải đăng nhập (sửa F-01) | US-005, CA-01 |
| Phạm vi dữ liệu | Bộ lọc ở tầng service: kho được phép (US-002), phạm vi bán hàng Của tôi/Chi nhánh/Toàn công ty (US-005). Repository nhận tham số phạm vi; không lọc ở controller | US-002, US-005 |
| Ẩn giá vốn | DTO trả về được làm sạch theo quyền `COST:VIEW` ở một chỗ dùng chung (serializer), áp cho cả API và file Excel | US-005 AC 9, CA-12 |
| Phân hệ tắt | `ModuleGuard` (interceptor) chặn API của phân hệ đang tắt, trả `MODULE_DISABLED` | US-007 AC 7 |
| Bí mật | Chỉ từ biến môi trường / file secret của Docker; không có giá trị mặc định trong mã (sửa F-04) | — |
| Khác | Giới hạn số lần đăng nhập sai, CORS chỉ cho domain của bản cài đặt, header bảo mật ở Nginx, HTTPS bắt buộc | — |

### 5.2 Giao dịch kho, đồng thời và sổ giao dịch

**Một điểm vào duy nhất cho mọi thay đổi tồn:** `InventoryPostingService.post(PostingCommand)`. Mọi story (nhận, soạn, chuyển, xuất, tách, kiểm kê, giao hàng) đều gọi qua đây.

```mermaid
sequenceDiagram
    participant UC as Use case (vd. thực xuất)
    participant P as InventoryPostingService
    participant DB as PostgreSQL
    participant V as ValuationService
    UC->>P: post(lệnh: kiện, SL, loại, chứng từ)
    P->>DB: SELECT ... FROM lot WHERE id IN (...) ORDER BY id FOR UPDATE
    P->>P: Kiểm tra khả dụng (K1–K6), kỳ khóa, kiểm kê vị trí
    P->>DB: UPDATE lot (remain, reserve, picking)
    P->>V: tính giá vốn (cùng transaction)
    V->>DB: SELECT ... FROM item_valuation WHERE item_id = ? FOR UPDATE
    V->>DB: UPDATE item_valuation (SL, giá trị, giá BQ)
    P->>DB: INSERT inventory_transaction (SL, đơn giá vốn, giá trị, số dư sau)
    P-->>UC: kết quả
    Note over UC,DB: Commit một lần: tồn + sổ + giá vốn
```

| Quy tắc | Chi tiết |
|---|---|
| Khóa bi quan mức kiện | `SELECT … FOR UPDATE` các kiện liên quan, **luôn theo thứ tự id tăng dần** để tránh deadlock (sửa F-03) |
| Khóa giá trị theo item | Khóa dòng `item_valuation` của item khi ghi giá vốn; nhiều item thì khóa theo thứ tự id |
| Khóa lạc quan chứng từ | `@Version` trên mọi chứng từ (PO, phiếu nhập, đơn bán…) để đáp ứng CA-05 |
| Sổ bất biến | Bảng `inventory_transaction` chỉ INSERT; trigger CSDL từ chối UPDATE/DELETE (R-07). Đảo giao dịch bằng bản ghi ngược |
| Tính lại giá vốn khi ghi lùi ngày | Job nền theo item, giữ `pg_advisory_xact_lock(item_id)` trong lúc tính; đánh dấu item "đang tính lại" (US-151 AC 4) |
| Khả dụng | Một hàm dùng chung tính K1–K6 và trừ giữ chỗ item của đơn bán (US-122), dùng cho mọi gợi ý, kiểm tra và màn tồn |
| Kiểm kê | Bảng khóa vị trí theo lệnh kiểm kê; `InventoryPostingService` từ chối thao tác trên vị trí đang khóa (D-11) |

### 5.3 Dữ liệu

| Hạng mục | Thiết kế |
|---|---|
| CSDL | Một PostgreSQL, **mỗi module một schema**: `core`, `orchestration`, `warehouse`, `sales`, `finance`. Khóa ngoại chỉ trỏ từ schema tầng trên xuống tầng dưới |
| Migration | Flyway, mỗi module một thư mục `db/migration/<module>`; chạy tự động khi khởi động (nâng cấp phiên bản, D-08) |
| Đặt tên | Bảng và cột `snake_case` chữ thường (bản cũ dùng chữ hoa) |
| Cột chung | `id BIGINT GENERATED ALWAYS AS IDENTITY`, `created_at`, `created_by`, `updated_at`, `updated_by`, `version`. Không có cờ `active` chung; dùng trạng thái nghiệp vụ (D-03) |
| Kiểu số | Số lượng `NUMERIC(19,3)`; đơn giá vốn `NUMERIC(19,4)`; tiền `NUMERIC(19,2)` (VND hiển thị 0 số lẻ). Java dùng `BigDecimal`, làm tròn `HALF_UP` theo dòng (CA-12) |
| Thời gian | Lưu `TIMESTAMPTZ` theo UTC; "ngày nghiệp vụ" tính theo múi giờ của bản cài đặt (US-008) |
| Bảng lớn | `inventory_transaction`, `audit_log`: chỉ mục theo (item, thời điểm), (kiện), (chứng từ); bật phân vùng theo năm khi vượt ~10 triệu dòng |

**Mô hình lõi của kho và giá vốn:**

```mermaid
erDiagram
    ITEM ||--o{ ORIGINAL_LOT : "lô NSX/NCC"
    ORIGINAL_LOT ||--o{ LOT : "kiện (serial)"
    LOT }o--|| LOCATION : "đang ở"
    LOCATION }o--|| WAREHOUSE : thuộc
    WAREHOUSE }o--|| BRANCH : thuộc
    LOT ||--o{ LOT : "cha–con (tách)"
    LOT ||--o{ INVENTORY_TRANSACTION : "mọi biến động"
    ITEM ||--|| ITEM_VALUATION : "SL, giá trị, giá BQ"
    ITEM ||--o{ ITEM_UOM : "ĐVT quy đổi"
    ITEM ||--o{ ITEM_RESERVATION : "giữ chỗ đơn bán (item × kho)"
    INVENTORY_TRANSACTION }o--|| DOCUMENT_REF : "chứng từ gốc"
```

`LOT` lưu SL theo ĐVT cơ sở (R-08) và SL phụ cho item hai ĐVT (US-017); hai trục trạng thái `lifecycle_status`, `qc_status` (D-01).

### 5.4 Các thành phần dùng chung khác

| Thành phần | Thiết kế | Story |
|---|---|---|
| Audit | Hibernate Envers cho lịch sử thay đổi entity (trước/sau) + bảng `audit_event` cho sự kiện nghiệp vụ, thao tác bị từ chối quyền, bật/tắt phân hệ. Không có API sửa/xóa | US-004, CA-02 |
| Luồng duyệt | Bảng `approval_request` gắn (loại chứng từ, id), lưu **bản chụp** các bước khi gửi; mỗi chứng từ cài `ApprovableDocument`; khi duyệt xong phát `ApprovalCompleted` | US-006 |
| Sinh mã | Bảng `document_sequence` theo (loại, chi nhánh, chu kỳ), lấy số bằng `UPDATE … RETURNING` trong transaction — không trùng khi đồng thời | US-003 |
| Thông báo | Sự kiện nghiệp vụ → bảng outbox → `NotificationDispatcher` (scheduler) → bảng thông báo in-app + email SMTP, thử lại 3 lần; không làm hỏng giao dịch chính | US-102, EV-01…EV-27 |
| Job định kỳ | Quartz JDBC (giữ từ bản cũ): cảnh báo hạn dùng, tồn an toàn, tái kiểm, chốt sổ tháng, nhắc nợ, dọn file/thông báo hết hạn, tính lại giá vốn | US-041, US-092, US-100, US-140, US-151 |
| File | Interface `FileStorage`: cài đặt thư mục cục bộ (on-premise) và S3-compatible (cloud). Dùng cho file xuất Excel (giữ 30 ngày), PDF/XML hóa đơn, ảnh biên bản giao | US-093, US-123, US-133 |
| Excel/CSV | Apache POI chế độ streaming (SXSSF) cho file xuất lớn; OpenCSV cho import; import theo nguyên tắc "tất cả hoặc không" (R-04) | US-021, US-036, US-145 |
| In tem | Sinh **PDF đúng khổ tem** (mặc định 50×30 mm, nhãn thùng 100×100 mm) và PDF A4 nhiều tem; in qua trình duyệt. In ZPL trực tiếp ra máy in nhiệt: spike SP-06 (có thể cần một agent in cục bộ) | US-011, US-032, US-132 |
| API | REST `/api/v1/…`; bao gói `ApiResponse` (giữ từ bản cũ); lỗi trả mã chuỗi + danh sách lỗi theo trường; tài liệu OpenAPI bằng springdoc | CA-08 |
| Đa ngôn ngữ | Thông báo lỗi và email theo `messages_vi` / `messages_en`; frontend tự dịch giao diện | US-008 |
| Quan sát | Actuator (`/actuator/health`), Micrometer + Prometheus (tùy chọn khi cloud), log JSON có mã tương quan request | — |

---

## 6. Frontend và PDA

| Hạng mục | Thiết kế |
|---|---|
| Nền tảng | React + TypeScript, Vite, cấu trúc **feature-first** theo quy ước có sẵn trong workspace (`.claude/rules/react/*`) |
| Dữ liệu từ server | TanStack Query; một API client dùng chung xử lý bao gói `ApiResponse`, làm mới token, mã lỗi → thông báo |
| Form | React Hook Form + Zod; quy tắc kiểm tra tương ứng định nghĩa màn hình trong story |
| Thư viện giao diện | **Đề xuất** Ant Design (bảng dữ liệu, form, cây danh mục phù hợp phần mềm doanh nghiệp). Cần chủ dự án duyệt trước khi dùng (theo quy ước workspace) |
| Phân quyền giao diện | Menu và nút ẩn theo mã quyền và phân hệ đang bật lấy từ API `/me`; backend vẫn là nơi kiểm tra cuối cùng |
| PDA | Cùng ứng dụng, nhóm route `/pda/*` với bố cục một tay, chữ lớn. Máy quét PDA nhập như bàn phím (keyboard wedge): ô quét luôn được focus, nhận ký tự kết thúc Enter. Âm thanh/rung khác nhau cho thành công và lỗi (CA-09). Cài như PWA trên màn hình chính |
| Mất mạng | Không chạy offline (FD-9). Thao tác quét chưa gửi được giữ trong IndexedDB, hiện "Mất kết nối", gửi lại khi có mạng; mỗi lần quét có khóa chống trùng để server không ghi nhận hai lần (CA-09) |

---

## 7. Triển khai và vận hành

| Hạng mục | On-premise | Cloud riêng |
|---|---|---|
| Đóng gói | Hai image: `wms-app` (JRE 21) và `wms-web` (Nginx + file tĩnh). **Cùng image cho mọi khách hàng** | Như on-premise |
| Chạy | Docker Compose: `nginx`, `app`, `postgres` | Docker Compose trên một VM, hoặc một namespace Kubernetes cho mỗi khách hàng |
| Lưu file | Volume cục bộ | Dịch vụ lưu trữ tương thích S3 |
| Sao lưu | `pg_dump` hằng đêm + sao lưu volume file; giữ theo chính sách khách hàng | Như on-premise, đẩy bản sao lưu sang lưu trữ khác vùng |
| Nâng cấp | Kéo image mới → khởi động lại → Flyway tự migration. Luôn sao lưu trước khi nâng cấp | Như on-premise |
| Cấu hình riêng | Biến môi trường (`.env` / secret): CSDL, SMTP, khóa ký JWT, đường dẫn lưu file | Như on-premise |
| Quy mô | Một instance ứng dụng là đủ cho R1. Ứng dụng không giữ trạng thái phiên, Quartz chạy chế độ cluster, nên chạy 2 instance được khi cần | — |

**CI (đề xuất):** build + test (unit, Testcontainers PostgreSQL, ArchUnit) → quét bí mật và phụ thuộc → build 2 image → gắn tag theo phiên bản. Nền tảng CI chưa chọn (OQ-03).

---

## 8. Đáp ứng yêu cầu phi chức năng

| Yêu cầu | Cách đáp ứng | Cách kiểm chứng |
|---|---|---|
| Quét PDA < 1 giây | API quét chỉ khóa vài dòng; chỉ mục theo serial, vị trí; không gọi dịch vụ ngoài | Test tải trên dữ liệu 100k kiện (M9) |
| Không tồn âm | §5.2: khóa mức kiện + kiểm tra trong cùng transaction | Test đồng thời: 50 luồng cùng xuất một kiện |
| Giá vốn đúng | Tính đồng bộ khi xuất; tính lại theo item khi ghi lùi ngày | Ví dụ kiểm thử trong E16; SP-07 đo hiệu năng tính lại |
| Audit 10 năm | Bảng audit riêng, phân vùng theo năm | Kiểm tra dung lượng ước tính khi M9 |
| Bảo mật | §5.1 | Test phân quyền tự động cho mọi endpoint; quét OWASP dependency-check |
| Nâng cấp không chỉnh dữ liệu tay | Flyway; migration chỉ thêm, có test chạy migration từ bản trước | Diễn tập nâng cấp ở M9 |

---

## 9. Quyết định kiến trúc (ADR tóm tắt)

| ADR | Quyết định | Phương án đã loại | Lý do |
|---|---|---|---|
| ADR-01 | Modular monolith (AD-01) | Microservices như bản cũ; 2–3 service thô | Một người phát triển; cài on-premise; giao dịch tồn + giá vốn + công nợ cần nhất quán; tách service sau vẫn được nhờ ranh giới module |
| ADR-02 | Chỉ PostgreSQL (AD-02) | PostgreSQL + MSSQL | Một bộ migration; miễn phí cho on-premise |
| ADR-03 | Bỏ Eureka/Config/Feign/Kafka; dùng interface + sự kiện trong tiến trình + outbox | Giữ Kafka | Không còn nhiều service; các topic cũ phục vụ tích hợp sản xuất (R3) |
| ADR-04 | Java 21 LTS + Spring Boot 3.5.x (kiểm tra lại bản GA mới nhất khi bắt đầu; cân nhắc 4.x nếu thư viện đã hỗ trợ) | Giữ Java 8 / Boot 2.5 | Bản cũ hết hỗ trợ; springfox, `javax.*` không dùng được trên Boot 3 |
| ADR-05 | Khóa bi quan mức kiện + khóa lạc quan cho chứng từ | Chỉ khóa lạc quan; khóa cả kho | Quét PDA đồng thời trên cùng kiện cần chặn ngay, không thử lại |
| ADR-06 | Giá vốn nằm trong `wms-warehouse`, tính cùng transaction | Module finance tính bất đồng bộ | C-04, D-04 |
| ADR-07 | Giữ Quartz JDBC | `@Scheduled` + ShedLock | Đổi lịch khi đang chạy (US-100 AC 7), đã quen từ bản cũ |
| ADR-08 | Xác thực nội bộ bằng Spring Security + JWT ngắn hạn + refresh cookie | Session phía server; service UAA riêng | Q-08; SPA + PWA; không cần thêm thành phần |
| ADR-09 | React + TypeScript, PDA là PWA (AD-03, AD-04) | App Android native | Một mã nguồn giao diện |
| ADR-10 | Bỏ tầng DAO; package theo tầng giống MES (`controller`, `service`, `data.entity`, `data.repository`, `configuration`, `model`) — **sửa 2026-11-16**, trước đó gom theo tính năng trong `internal/` | Gom package theo tính năng | Cấu trúc quen thuộc như `mes-api-warehouse`, dễ tìm file theo loại; ranh giới module vẫn do ArchUnit kiểm (chỉ `api` được dùng chéo) |
| ADR-11 | Mỗi module một schema PostgreSQL | Chung một schema | Ranh giới module rõ ở mức dữ liệu |
| ADR-12 | Hibernate Envers + bảng `audit_event` | Thư viện audit nội bộ cũ (`mes-core-audit`) | Không phụ thuộc jar ngoài repo (F-06) |

---

## 10. Truy vết M0 (nền móng kỹ thuật)

| Hạng mục M0 ([lộ trình](../../backlog-planning/mes-api-warehouse/build-roadmap.md)) | Phần tài liệu |
|---|---|
| SP-01 Khung ứng dụng, bật/tắt phân hệ, migration | §4, §5.1 `ModuleGuard`, §5.3, §7 |
| SP-02 Đóng gói on-premise + cloud, sao lưu/khôi phục | §7 |
| SP-03 Sổ giao dịch, khóa mức kiện, giá vốn cùng transaction | §5.2, ADR-05, ADR-06 |
| SP-04 Phân quyền, phạm vi dữ liệu, ẩn giá vốn | §5.1 |
| SP-05 PDA: ô quét, âm báo, mất mạng | §6 |
| SP-06 In tem | §5.4 In tem |
| SP-07 Hiệu năng tính lại giá vốn | §5.2, §8 |

---

## 11. Rủi ro và câu hỏi mở

| # | Nội dung | Ảnh hưởng | Đề xuất |
|---|---|---|---|
| OQ-01 | In trực tiếp ra máy in nhiệt từ trình duyệt/PWA bị hạn chế | Thao tác in tem chậm nếu chỉ in PDF | SP-06 thử in PDF đúng khổ trước; nếu không đạt, thêm agent in cục bộ (ZPL) |
| OQ-02 | Mục tiêu sao lưu: mất tối đa bao nhiêu dữ liệu (RPO), khôi phục trong bao lâu (RTO) | Chọn `pg_dump` hằng đêm hay sao lưu liên tục (WAL) | Mặc định: RPO 24 giờ, RTO 4 giờ; xác nhận với khách hàng đầu tiên |
| OQ-03 | Nền tảng CI và nơi lưu image (GitHub Actions, GitLab CI…) | Cấu hình pipeline | Chọn khi tạo repo |
| OQ-04 | Thư viện giao diện (đề xuất Ant Design) | Thống nhất giao diện | Chủ dự án duyệt trước khi bắt đầu M1 |
| OQ-05 | Nhà cung cấp cloud cho phương án cloud riêng | Lưu trữ file, sao lưu | Giữ trung lập: chỉ dùng Docker + S3-compatible |
| R-01 | Modular monolith dễ "rò" ranh giới module khi phát triển nhanh | Khó tách service về sau | ArchUnit chạy trong mọi lần build |
| R-02 | Tính lại giá vốn trên dữ liệu lớn | Chậm báo cáo | SP-07 đo sớm; khóa sổ kỳ giới hạn phạm vi tính lại |

---

## 12. Bước tiếp theo

1. Duyệt tài liệu này, đặc biệt ADR-01 → ADR-12 và OQ-04 (thư viện giao diện).
2. Tạo repo `wms-backend` và `wms-web` theo cấu trúc §4.1 và §6.
3. Làm M0 theo thứ tự SP-01 → SP-03 → SP-04 → SP-05 → SP-06 → SP-02 → SP-07; với mỗi SP, lập kế hoạch triển khai chi tiết trước khi viết mã.
