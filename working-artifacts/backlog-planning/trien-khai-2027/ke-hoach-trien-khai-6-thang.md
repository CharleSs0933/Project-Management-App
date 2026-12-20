# Kế hoạch triển khai ERP 6 tháng (01/2027 – 06/2027)

| Mục | Nội dung |
|---|---|
| Dự án | Triển khai hệ thống quản lý kho theo lô/serial + mua hàng + bán hàng + công nợ + giá vốn + điều phối giao hàng + CRM, kết nối MISA |
| Thời gian | **04/01/2027 → 30/06/2027** (13 sprint × 2 tuần) · Go-live **01/06/2027** · Nghiệm thu **30/06/2027** |
| Đối tượng đọc | Ban lãnh đạo và đầu mối dự án phía khách hàng; đội triển khai (2 PO, 2 Dev) |
| Đầu vào | [planning_draft.md](../../planning_draft.md) · [Lộ trình R1](../mes-api-warehouse/build-roadmap.md) · [User Stories](../../user-stories/mes-api-warehouse/README.md) · [Kiến trúc](../../architecture/mes-api-warehouse/solution-architecture.md) · [Hướng dẫn cài đặt](../../operations/install-guide.md) |
| Theo dõi | Dự án **ERP** trong mini-jira, nạp bằng `cd server && npm run seed:erp` (§15) |
| Phiên bản / Ngày | v1.0 / 2026-12-19 · **Draft — chờ duyệt ở buổi kick-off 04/01/2027** |

---

## 0. Bản này khác bản nháp ở đâu

| # | Bản nháp | Bản này |
|---|---|---|
| 1 | Coi tháng 2–3 là "xây" lõi kho | Phần mềm **đã viết mã đủ** R1 + E17, CRM đã có phần lớn (§3). Việc của 6 tháng là **cấu hình, hoàn thiện gap, kiểm chứng, chuyển dữ liệu, đào tạo, go-live**, không phải xây từ đầu |
| 2 | Mỗi giai đoạn một tháng, không có ngày cụ thể | 13 sprint có ngày bắt đầu/kết thúc, **6 cổng kiểm soát G1–G6** có điều kiện qua cổng và người ký (§5) |
| 3 | Việc của khách hàng không có hạn | **27 việc của khách hàng có hạn chót** và hệ quả nếu trễ (§8) |
| 4 | "Đấu nối MISA" chung chung ở tháng 5 | Tích hợp MISA đi xuyên suốt: phân tích (T1) → danh mục, kho, mua (T2–3) → bán, thu chi (T4) → đối chiếu (T5–6) (§9) |
| 5 | Deploy và go-live chưa có kịch bản | 2 lần diễn tập dữ liệu, ngày vận hành thử 20/05, Go/No-Go 27/05, cut-over theo giờ 29–31/05, kế hoạch rollback (§10) |
| 6 | Không tính nghỉ Tết, nghỉ lễ | Đã trừ Tết (S3 chỉ ~5 ngày), Giỗ Tổ, 30/4–1/5 (Phụ lục A) |
| 7 | Không có nguồn lực, rủi ro, quy trình thay đổi | Năng lực từng người theo sprint (§14), quỹ dự phòng CR ~15%, sổ rủi ro (§16) |
| 8 | Nghiệm thu chưa có tiêu chí | KPI go-live và nghiệm thu đo được (§1) |

---

## 1. Mục tiêu và tiêu chí thành công

**Mục tiêu:** từ **01/06/2027**, toàn bộ nghiệp vụ mua hàng, kho, bán hàng, giao hàng, công nợ và chăm sóc khách hàng/đại lý chạy trên hệ thống mới; MISA chỉ còn làm kế toán tổng hợp và nhận dữ liệu từ hệ thống mới; **không dùng Excel song song**.

| # | KPI | Mục tiêu | Đo lúc |
|---|---|---|---|
| K1 | Chứng từ kho (nhập, xuất, chuyển, kiểm kê) lập trên hệ thống | 100% | Hằng tuần từ 01/06 |
| K2 | Độ chính xác tồn kho khi kiểm kê chọn mẫu | ≥ 98% số kiện | Tuần 3 sau go-live |
| K3 | Chênh lệch tồn, giá trị tồn, công nợ giữa hệ thống và MISA | 0 (có giải thích từng dòng lệch) | Đối chiếu hằng tuần |
| K4 | Đơn bán đi hết luồng đơn → giao → hóa đơn → thu tiền trên hệ thống | 100% | Hằng tuần |
| K5 | Lỗi Critical/Major còn mở | 0 khi ký nghiệm thu | 30/06 |
| K6 | Người dùng đã đào tạo trước go-live | ≥ 90% | Go/No-Go 27/05 |
| K7 | Thao tác quét trên PDA | < 1 giây | Đo NFR S6, S10 |

## 2. Phạm vi

**Trong phạm vi go-live 01/06:**

| Phân hệ | Story | Ghi chú |
|---|---|---|
| Nền tảng & danh mục | E01, E02 (US-001…017) | US-017 giai đoạn B (hai ĐVT) chỉ làm nếu fit-gap xác nhận cần |
| Mua hàng, nhập kho, QC, điều chuyển, xuất nội bộ, xử lý lô, kiểm kê, tồn & báo cáo, cảnh báo | E03–E11 | |
| Khách hàng & giá bán (gồm giá theo cấp đại lý, chiết khấu) | E12 (US-110…113) | US-111, US-113 đã có mã, đưa vào go-live vì bản nháp yêu cầu giá đại lý và lịch sử chăm sóc |
| Bán hàng, hóa đơn (ghi số thủ công), xuất kho theo đơn, công nợ, giá vốn | E13–E16 | |
| Điều phối giao hàng | E17 (US-170…179) | |
| CRM đợt 1 + GLOBAL_NO | E18 (US-180…188), E19 (US-189) | Còn phải làm US-185, 187, 188 |
| Tích hợp MISA | Mới (§9) | Xuất file theo mẫu nhập của MISA |
| Gap từ fit-gap | Quỹ CR (§15) | Chỉ những gap được duyệt ở G1/G2/G3 |

**Ngoài phạm vi 6 tháng** (đã có ticket ở epic *Giai đoạn sau*): HRM (E20, HRM-1 đã có mã, bật sau nghiệm thu) · kết nối API hóa đơn điện tử · CRM-2 (khiếu nại, mục tiêu doanh số, phân khúc) · ngoại tệ · phân bổ chi phí mua · kế toán tổng hợp (vẫn ở MISA, Q-21) · đồng bộ MISA qua API.

## 3. Điểm xuất phát (hiện trạng sản phẩm 19/12/2026)

| Hạng mục | Trạng thái | Việc còn lại trong kế hoạch này |
|---|---|---|
| 79 story E01–E16 + E17 | Đã viết mã; backend 1.200/1.200 test, web 86/86 | Kiểm chứng trên trình duyệt (M1–M8), trên PDA và máy in thật |
| CRM E18 | 6/9 story có mã | US-185 (S2), US-187, US-188 (S8) |
| GLOBAL_NO E19 | Có mã | Unit test (S1); PO chốt Q-189.2/3 ở CRP-1 |
| Đóng gói, cài đặt, sao lưu (SP-02) | Mã có, chưa thử đủ | Build + cài sạch (S1), nâng cấp trên DB có dữ liệu (S2), Staging (S2), Production (S9) |
| NFR (quét < 1 s, NXT 5.000 item, 2.000 lần giao) | Chưa đo | S6 (kho), S10 (toàn hệ thống) |

Vì sản phẩm đã có, cả 5 giai đoạn đều dựa trên **demo và chạy thử bằng dữ liệu của khách hàng** thay vì đặc tả trên giấy.

---

## 4. Lộ trình tổng thể

```mermaid
gantt
    dateFormat YYYY-MM-DD
    axisFormat %d/%m
    title Triển khai ERP 04/01 – 30/06/2027
    section GĐ1 Khảo sát & To-Be
    Khảo sát As-Is, phân tích MISA      :a1, 2027-01-04, 12d
    CRP-1, SOP, To-Be, fit-gap          :a2, 2027-01-18, 12d
    G1 Thiết kế To-Be được duyệt        :milestone, g1, 2027-01-29, 0d
    section GĐ2 Lõi & Kho
    Cấu hình, Master Data vòng 1 (Tết)  :b1, 2027-02-01, 26d
    Thiết bị, chạy thử kho vòng 1–2     :b2, 2027-03-01, 26d
    G2 Kho sẵn sàng                     :milestone, g2, 2027-03-26, 0d
    section GĐ3 Bán hàng & CRM
    Giá đại lý, bán hàng, công nợ       :c1, 2027-03-29, 12d
    CRM, giao hàng, chạy thử bán hàng   :c2, 2027-04-12, 12d
    G3 Bán hàng & CRM sẵn sàng          :milestone, g3, 2027-04-23, 0d
    section GĐ4 Tích hợp, UAT, Deploy
    SIT, Production, diễn tập dữ liệu 1 :d1, 2027-04-26, 12d
    UAT 2 vòng, diễn tập dữ liệu 2      :d2, 2027-05-10, 12d
    G4 Go/No-Go                         :milestone, g4, 2027-05-27, 0d
    Cut-over                            :crit, d3, 2027-05-29, 3d
    section GĐ5 Go-live & nghiệm thu
    G5 Go-live                          :milestone, g5, 2027-06-01, 0d
    Hypercare 4 tuần                    :e1, 2027-06-01, 30d
    G6 Nghiệm thu                       :milestone, g6, 2027-06-30, 0d
    section Tích hợp MISA
    Phân tích & đặc tả                  :m1, 2027-01-04, 26d
    Danh mục, kho, mua hàng             :m2, 2027-02-15, 26d
    Bán hàng, HĐ, thu chi, đối chiếu    :m3, 2027-03-29, 26d
    Đối chiếu hằng tuần                 :m4, 2027-06-01, 30d
```

| Giai đoạn | Thời gian | Sprint | Trọng tâm | Đầu ra bắt buộc | Cổng |
|---|---|---|---|---|---|
| **GĐ1** Khảo sát & thiết kế To-Be | 04/01 – 29/01 | S1–S2 | Khảo sát As-Is, phân tích MISA, CRP-1 trên dữ liệu KH, SOP, To-Be, fit-gap | Tài liệu phân tích MISA, SOP đã ký, Workflow To-Be đã duyệt, danh sách gap đã phân loại, đặc tả tích hợp MISA, Staging chạy được | **G1** 29/01 |
| **GĐ2** Lõi hệ thống & Kho | 01/02 – 26/03 | S3–S6 | Cấu hình, Master Data 2 vòng, thiết bị kho, mẫu chứng từ, chạy thử kho 2 vòng, MISA đợt 1 | Master Data sạch đã import, PDA + máy in hoạt động, mẫu chứng từ đã xác nhận, biên bản chạy thử kho, chứng từ kho/mua nhập được vào MISA | **G2** 26/03 |
| **GĐ3** Bán hàng, CRM & NCC | 29/03 – 23/04 | S7–S8 | Bảng giá cấp đại lý, chiết khấu, hạn mức, bán – giao – hóa đơn – thu tiền, CRM, MISA đợt 2 | Bảng giá đại lý đã duyệt, biên bản chạy thử bán hàng & CRM, HĐ bán và thu chi nhập được vào MISA | **G3** 23/04 |
| **GĐ4** Tích hợp, UAT & Deploy | 26/04 – 31/05 | S9–S11 | SIT end-to-end, Production, 2 lần diễn tập dữ liệu, đào tạo, UAT 2 vòng, cut-over | Biên bản UAT, Production đã khôi phục thử, người dùng đã đào tạo, số dư đầu kỳ đã ký | **G4** 27/05 |
| **GĐ5** Go-live, Hypercare & nghiệm thu | 01/06 – 30/06 | S11–S13 | Vận hành thật, hypercare, đối chiếu MISA hằng tuần, bàn giao | Báo cáo vận hành 4 tuần, tài liệu, bàn giao vận hành, biên bản nghiệm thu | **G5** 01/06 · **G6** 30/06 |

**Vì sao go-live 01/06:** trùng đầu kỳ kế toán, nên tồn đầu kỳ và công nợ đầu kỳ chốt ngày 31/05 khớp với số dư cuối tháng 5 trên MISA. Nếu Go/No-Go không đạt, go-live lùi sang **01/07** (đầu kỳ kế tiếp), không go-live giữa tháng.

## 5. Cổng kiểm soát

| Cổng | Ngày | Điều kiện qua cổng | Ký |
|---|---|---|---|
| **G1** Thiết kế To-Be | Thứ Sáu 29/01 | SOP đã ký · Workflow To-Be và danh sách gap đã ký · đặc tả tích hợp MISA đã duyệt · đã chốt on-premise/cloud và RPO/RTO · Staging chạy được | Đầu mối KH, PO |
| **G2** Kho sẵn sàng | Thứ Sáu 26/03 | Master Data bản cuối đã import · PDA và máy in hoạt động ở kho · kịch bản kho vòng 1–2 đạt trên dữ liệu thật · 0 lỗi Critical · chứng từ kho/mua nhập được vào MISA | Trưởng kho, kế toán, PO |
| **G3** Bán hàng & CRM sẵn sàng | Thứ Sáu 23/04 | Bảng giá đại lý đã duyệt · luồng báo giá → đơn → giao → hóa đơn → thu tiền đạt trên dữ liệu thật · HĐ bán và thu chi nhập được vào MISA | Trưởng kinh doanh, kế toán, PO |
| **G4** Go/No-Go | Thứ Năm 27/05 | UAT đã ký · 0 lỗi Critical, lỗi Major có cách xử lý tạm · diễn tập dữ liệu lần 2 lệch 0 với MISA · Production đã khôi phục thử · kiểm tra bảo mật đạt · ≥ 90% người dùng đã đào tạo | Ban chỉ đạo hai bên |
| **G5** Go-live | Thứ Ba 01/06 | Số dư đầu kỳ đã ký 31/05 · hệ thống mở cho người dùng 07:00 | PO, đầu mối KH |
| **G6** Nghiệm thu | Thứ Tư 30/06 | 4 tuần vận hành đạt KPI §1 · 0 lỗi Critical/Major mở · đối chiếu tuần với MISA khớp · tài liệu và đào tạo đã bàn giao | Ban lãnh đạo KH, PO |

Cổng trễ quá **5 ngày làm việc** thì PO đưa ra ban chỉ đạo quyết định: cắt phạm vi, thêm người hoặc lùi go-live.

---

## 6. Kế hoạch chi tiết theo sprint

Ký hiệu người: **PO** (Loan Trương – trưởng dự án), **PO2** (Nhật Minh – PO phụ trách nghiệp vụ), **D1** (Đức Minh – backend & MISA), **D2** (Anh Quân – web/PDA & hạ tầng), **KH** (khách hàng). Chi tiết từng việc, điểm và hạn ở mini-jira.

| Sprint | Ngày | Mục tiêu | Đội triển khai | Khách hàng |
|---|---|---|---|---|
| **S1** | 04/01 – 15/01 | Khởi động & khảo sát hiện trạng | PO: kick-off 05/01, charter, RACI, quản trị dự án, chốt on-premise/cloud · PO2: khảo sát As-Is kho, mua, bán, đại lý, giao hàng, công nợ; luồng hạch toán MISA · D1: phân tích cấu trúc MISA; test E19 · D2: khảo sát hiện trường kho; build và cài sạch (SP-02) | Cử đầu mối + key user (06/01) · quyền MISA + dữ liệu mẫu (08/01) · SOP hiện hành (15/01) |
| **S2** | 18/01 – 29/01 | SOP, To-Be & fit-gap — **G1** | PO2: CRP-1 (22/01), Workflow To-Be, SOP → cấu hình · PO: danh sách gap, G1 · D1: dữ liệu demo, đặc tả tích hợp MISA, US-185 · D2: Staging, thử nâng cấp, template Master Data, danh sách thiết bị | Chốt AMIS/SME + mẫu nhập (22/01) · ký SOP (27/01) · ký To-Be và gap (29/01) |
| **S3** | 01/02 – 12/02 | Cấu hình & dữ liệu vòng 1 (**Tết**, ~5 ngày) | D1: khởi tạo hệ thống, gap kho đợt 1 · PO2: vai trò, quyền, luồng duyệt · D2: công cụ kiểm tra dữ liệu, sơ đồ mã vị trí và tem | Đặt mua thiết bị (05/02) · làm sạch Master Data vòng 1 (19/02) |
| **S4** | 15/02 – 26/02 | Import dữ liệu, mẫu chứng từ, thiết bị | D2: import vòng 1, mẫu in, kiểm chứng M1–M2 · D1: gap kho đợt 2, xuất danh mục sang MISA · PO2: kịch bản test kho, configuration workbook, hướng dẫn key user | Lắp thiết bị + Wi-Fi (26/02) · xác nhận mẫu chứng từ (26/02) · chính sách giá đại lý, danh sách KH/NCC (05/03) |
| **S5** | 01/03 – 12/03 | Thiết bị kho & chạy thử luồng nhập | D2: PDA + máy in tại kho, kiểm chứng PDA thật, template đầu kỳ · D1: xuất chứng từ kho và mua sang MISA, kiểm chứng M3–M5 · PO2: chạy thử kho vòng 1, phân tích giá đại lý | Cử thủ kho chạy thử (03/03) · Master Data vòng 2 (12/03) |
| **S6** | 15/03 – 26/03 | Hoàn thiện luồng kho — **G2** | D2: import vòng 2, US-017 B (nếu cần) · D1: sửa lỗi, đo NFR kho · PO2: chạy thử kho vòng 2, kịch bản test bán hàng · PO: G2 | Xác nhận kết quả chạy thử kho (26/03) |
| **S7** | 29/03 – 09/04 | Bán hàng, giá đại lý & công nợ | PO2: bảng giá cấp đại lý, chiết khấu, hạn mức, luồng duyệt đơn; E17 · D2: import KH/bảng giá, kiểm chứng M7–M8, mẫu in bán hàng · D1: gap bán hàng, xuất HĐ và thu chi sang MISA | Review nghiệp vụ bán hàng (09/04) · số dư công nợ mẫu (09/04) |
| **S8** | 12/04 – 23/04 | CRM & giao hàng — **G3** | D1: US-187, US-188, báo cáo đối chiếu MISA · D2: kiểm chứng CRM + E17, sửa lỗi · PO2: cấu hình CRM, chạy thử bán hàng end-to-end · PO: G3 | Duyệt luồng CRM và bán hàng (23/04) |
| **S9** | 26/04 – 07/05 | SIT & Production (lễ 30/4–3/5) | D1: SIT end-to-end · D2: Production, diễn tập dữ liệu lần 1 · PO2: đào tạo key user, HDSD theo vai trò · PO: kế hoạch cut-over và rollback | Máy chủ Production (28/04) · dữ liệu chốt 30/04 (04/05) · key user đi đào tạo (07/05) |
| **S10** | 10/05 – 21/05 | UAT & diễn tập dữ liệu | PO2: UAT vòng 1 (10–14/05), vòng 2 (17–20/05), tài liệu người dùng cuối · D1, D2: sửa lỗi UAT, đo NFR, diễn tập dữ liệu lần 2 + ngày vận hành thử 20/05 · PO: báo cáo sẵn sàng | Chạy UAT (20/05) · ký UAT (21/05) |
| **S11** | 24/05 – 04/06 | Go/No-Go, cut-over, **Go-live 01/06** | D1: kiểm tra bảo mật (24–26/05), đối chiếu đầu kỳ, hypercare · D2: cut-over, hypercare kho · PO2: đào tạo người dùng cuối, bàn trợ giúp · PO: **G4** 27/05, **G5** 01/06 | Kiểm kê toàn kho (29–30/05) · ký số dư (31/05) · vận hành 100% từ 01/06 |
| **S12** | 07/06 – 18/06 | Hypercare & tinh chỉnh | D1, D2: xử lý lỗi, đối chiếu MISA hằng tuần, tài liệu vận hành · PO2: theo dõi tuân thủ, đào tạo bổ sung, hoàn thiện tài liệu · PO: KPI hằng tuần | Báo lỗi theo mẫu |
| **S13** | 21/06 – 30/06 | Bàn giao & nghiệm thu — **G6** | D1, D2: hypercare tuần 4, đối chiếu cuối tháng, bàn giao phiên bản · PO2: rút kinh nghiệm, backlog giai đoạn sau · PO: báo cáo vận hành, **G6** 30/06 | Ký nghiệm thu (30/06) |

## 7. Phân công trách nhiệm

**Nguyên tắc:** đội triển khai chịu trách nhiệm kỹ thuật và hệ thống; khách hàng chịu trách nhiệm nghiệp vụ, dữ liệu nguồn, phần cứng, nhân sự tham gia và phê duyệt. Dữ liệu sai do nguồn thì khách hàng sửa ở nguồn rồi gửi lại; đội triển khai không sửa tay dữ liệu.

| Giai đoạn | Đội triển khai | Khách hàng |
|---|---|---|
| **GĐ1** (T1) | • Đọc cấu trúc dữ liệu, luồng hạch toán MISA; đặc tả tích hợp.<br>• Khảo sát As-Is, demo hệ thống trên dữ liệu KH (CRP-1), lập danh sách gap.<br>• Tư vấn, phản biện, chuẩn hóa SOP thành cấu hình phần mềm.<br>• Vẽ Workflow As-Is và To-Be.<br>• Dựng Staging. | • Cử đầu mối và key user (≥ 30% thời gian).<br>• Cấp quyền MISA, tài liệu, dữ liệu mẫu; chốt AMIS hay SME.<br>• Soạn và ký SOP.<br>• Chốt on-premise/cloud, RPO/RTO.<br>• Ký duyệt To-Be và gap trước 29/01. |
| **GĐ2** (T2–T3) | • Template Master Data, công cụ kiểm tra, import 2 vòng.<br>• Cấu hình hệ thống, quyền, luồng duyệt; mẫu chứng từ theo mẫu KH.<br>• Cấu hình PDA, máy in, in tem vị trí; kiểm chứng trên thiết bị thật.<br>• Phát triển gap kho đã duyệt; xuất danh mục, chứng từ kho/mua sang MISA.<br>• Hỗ trợ chạy thử tại kho 2 vòng. | • Làm sạch và cung cấp Master Data (SKU, ĐVT, kho/vị trí, NCC, mã lý do) đúng hạn.<br>• Mua và lắp thiết bị, Wi-Fi kho trước 26/02.<br>• Cử thủ kho chạy thử; xác nhận mẫu chứng từ/tem.<br>• Xác nhận kết quả chạy thử kho. |
| **GĐ3** (T4) | • Cấu hình bảng giá theo cấp đại lý, chiết khấu, hạn mức, duyệt đơn, giao hàng.<br>• Hoàn thiện CRM (US-185, 187, 188), cấu hình phễu và chăm sóc đại lý.<br>• Xuất HĐ bán, HĐ mua, thu chi sang MISA; báo cáo đối chiếu. | • Cung cấp chính sách giá đại lý, chiết khấu, danh sách KH/đại lý/NCC.<br>• Review nghiệp vụ bán hàng, chiết khấu, hạn mức; duyệt luồng CRM.<br>• Cung cấp số dư công nợ mẫu. |
| **GĐ4** (T5) | • SIT end-to-end MISA ↔ mua ↔ kho ↔ bán ↔ CRM, sửa lỗi.<br>• Dựng Production, sao lưu, giám sát.<br>• 2 lần diễn tập dữ liệu; kế hoạch cut-over và rollback.<br>• Đào tạo key user; hỗ trợ đào tạo người dùng cuối.<br>• Điều phối UAT, sửa lỗi. | • Bàn giao máy chủ Production.<br>• Key user học và đào tạo lại người dùng cuối.<br>• Chạy UAT theo kịch bản, báo lỗi theo mẫu, ký UAT.<br>• Đối chiếu số liệu giữa các bộ phận; kiểm kê và ký số dư đầu kỳ. |
| **GĐ5** (T6) | • Hypercare (trực tại chỗ tuần 1, từ xa tuần 2–4) theo SLA §13.<br>• Đối chiếu MISA hằng tuần.<br>• Hoàn thiện tài liệu, bàn giao vận hành cho IT KH.<br>• Báo cáo vận hành, đóng dự án. | • Vận hành 100% trên hệ thống mới, dừng Excel song song.<br>• Báo lỗi theo mẫu.<br>• Xác nhận hoàn thành và ký nghiệm thu. |

**RACI các đầu ra chính** (R làm · A chịu trách nhiệm cuối · C tham vấn · I được thông báo):

| Đầu ra | PO | PO2 | D1 | D2 | Đầu mối KH | Key user | Kế toán KH |
|---|---|---|---|---|---|---|---|
| SOP vận hành | C | R | I | I | A | R | C |
| Workflow To-Be, danh sách gap | A | R | C | C | C | C | C |
| Đặc tả tích hợp MISA | A | C | R | I | I | I | C |
| Master Data | I | C | I | R (import) | A | R (làm sạch) | C |
| Thiết bị kho | I | I | I | R (cấu hình) | A (mua, lắp) | C | I |
| Cấu hình hệ thống | A | R | R | C | C | C | C |
| Kịch bản kiểm thử, UAT | A | R | C | C | C | R (chạy) | C |
| Diễn tập dữ liệu, cut-over | A | C | R | R | C | R (kiểm kê) | R (ký số dư) |
| Đào tạo | A | R | I | C | I | R (đào tạo lại) | I |
| Nghiệm thu | R | C | I | I | A | C | C |

## 8. Việc khách hàng phải giao và hạn chót

Đây là đường găng phía khách hàng. PO nhắc trước hạn 3 ngày làm việc; trễ hạn ghi vào sổ vấn đề và báo ở họp tuần.

| Hạn | Việc | Nếu trễ |
|---|---|---|
| 06/01 | Cử đầu mối dự án và key user các bộ phận | Khảo sát và CRP-1 lùi, rủi ro trễ G1 |
| 08/01 | Quyền truy cập MISA, tài liệu, dữ liệu mẫu 3 tháng | Không kịp đặc tả tích hợp MISA |
| 15/01 | SOP hiện hành (bản nháp) | To-Be thiếu căn cứ |
| 15/01 | Chốt on-premise / cloud, RPO/RTO | Không kịp chuẩn bị máy chủ Production |
| 22/01 | Chốt AMIS hay SME, file mẫu nhập/xuất | Lùi toàn bộ luồng MISA |
| 27/01 | Ký SOP vận hành | G1 trễ |
| 29/01 | Ký Workflow To-Be và danh sách gap | G1 trễ, gap chưa được phát triển |
| 05/02 | Đặt mua thiết bị kho | Chạy thử tại kho (S5) không có thiết bị thật |
| 19/02 | Master Data vòng 1 | Import và kiểm chứng S4 lùi |
| 26/02 | Thiết bị + Wi-Fi lắp xong; xác nhận mẫu chứng từ/tem | G2 trễ |
| 03/03 | Cử thủ kho chạy thử | Chạy thử vòng 1 lùi |
| 05/03 | Chính sách giá đại lý, chiết khấu, danh sách KH/đại lý/NCC | Cấu hình bán hàng S7 không có dữ liệu thật, G3 trễ |
| 12/03 | Master Data vòng 2 (bản cuối) | G2 trễ |
| 26/03 | Xác nhận chạy thử kho | G2 trễ |
| 09/04 | Review nghiệp vụ bán hàng; số dư công nợ mẫu | G3 trễ |
| 23/04 | Duyệt luồng CRM và bán hàng | G3 trễ |
| 28/04 | Bàn giao máy chủ Production | Diễn tập dữ liệu và Production lùi |
| 04/05 | Dữ liệu tồn và công nợ chốt 30/04 | Diễn tập lần 1 lùi |
| 07/05 | Key user hoàn thành đào tạo | Không có người chạy UAT |
| 20/05 · 21/05 | Chạy UAT · ký UAT | G4 không đạt → go-live lùi 01/07 |
| 29–30/05 | Kiểm kê toàn bộ kho | Không có tồn đầu kỳ đúng |
| 31/05 | Ký số dư tồn kho và công nợ đầu kỳ | Không go-live được 01/06 |
| 01/06 | Vận hành 100% trên hệ thống mới | KPI K1, K4 không đạt |
| 30/06 | Ký nghiệm thu | Dự án không đóng được |

## 9. Tích hợp MISA

**Nguyên tắc:** hệ thống mới là **nguồn gốc** của chứng từ kho, mua, bán, công nợ theo chứng từ và giá vốn; MISA là nguồn gốc của kế toán tổng hợp, hệ thống tài khoản và hóa đơn điện tử (cho tới khi có kết nối HĐĐT). Kênh tích hợp mặc định là **file Excel theo mẫu nhập của MISA**; dùng API nếu bản MISA của khách hàng hỗ trợ và hai bên đồng ý (ghi ở đặc tả, chốt ở G1).

| Luồng | Chiều | Tần suất | Sprint làm | Đối chiếu |
|---|---|---|---|---|
| Danh mục: vật tư hàng hóa, KH, NCC, kho | Hệ thống mới → MISA | Khi tạo/sửa, xuất theo ngày | S4 | Số bản ghi, mã |
| Phiếu nhập, phiếu xuất, phiếu chuyển kho | → MISA | Cuối ngày | S5 | Số lượng, giá trị theo kho |
| PO, phiếu nhập mua, HĐ mua (đối chiếu 3 chiều) | → MISA | Cuối ngày | S5, S7 | Công nợ phải trả theo NCC |
| HĐ bán (ghi số HĐĐT thủ công từ MISA) | → MISA | Cuối ngày | S7 | Doanh thu, thuế |
| Phiếu thu, phiếu chi, cấn trừ | → MISA | Cuối ngày | S7 | Công nợ phải thu/trả |
| Tồn đầu kỳ, công nợ đầu kỳ | MISA → hệ thống mới | Một lần lúc cut-over (+ 2 lần diễn tập) | S5 (template), S9–S11 | Ký số dư 31/05 |
| Báo cáo đối chiếu (tồn, giá trị tồn, công nợ, doanh thu) | Hai chiều | Hằng tuần sau go-live | S8 | Lệch = 0 hoặc có giải thích |

**Câu hỏi phải chốt ở GĐ1:** AMIS hay SME; HĐĐT phát hành ở MISA hay nơi khác; giá vốn hạch toán theo số của hệ thống mới hay MISA tự tính (đề xuất: theo hệ thống mới, MISA chỉ nhận); ai được nhập chứng từ kho trực tiếp vào MISA sau go-live (đề xuất: không ai).

## 10. Chuyển đổi dữ liệu và cut-over

| Bước | Thời gian | Nội dung |
|---|---|---|
| Master Data vòng 1 | KH giao 19/02, import S4 | Kiểm tra chất lượng, trả báo cáo lỗi |
| Master Data vòng 2 (bản cuối) | KH giao 12/03, import S6 | Đối chiếu số bản ghi với nguồn |
| KH, đại lý, bảng giá | S7 | Theo chính sách giá đã duyệt |
| Diễn tập lần 1 | S9, số liệu chốt 30/04 | Nạp tồn (US-036) và công nợ (US-145) vào bản sạch, đối chiếu MISA, ghi thời gian từng bước |
| Diễn tập lần 2 + ngày vận hành thử | S10, 20/05 | Chạy đúng kịch bản cut-over; một ngày làm việc giả lập toàn bộ nghiệp vụ |
| Go/No-Go | Thứ Năm 27/05 | Theo điều kiện G4 |
| **Cut-over** | 29/05 → 01/06 | Xem bên dưới |

**Kịch bản cut-over:**

| Thời điểm | Việc | Người |
|---|---|---|
| Thứ Bảy 29/05, 12:00 | Đóng băng chứng từ kho theo quy trình cũ | KH, PO |
| 29–30/05 | Kiểm kê toàn bộ kho, nhập số đếm | Thủ kho, D2 |
| Thứ Hai 31/05 | Giao dịch phát sinh trong ngày ghi tay, nhập lại ngày 01/06 · nạp tồn đầu kỳ và công nợ đầu kỳ chốt 31/05 · đối chiếu với MISA · kế toán ký số dư | D1, D2, kế toán KH |
| Thứ Ba 01/06, 07:00 | Mở hệ thống cho người dùng, bàn trợ giúp tại chỗ | Cả đội |

**Rollback:** nếu đến 18:00 ngày 31/05 số dư đầu kỳ chưa khớp và không giải thích được, ban chỉ đạo quyết định giữ quy trình cũ thêm một tháng và go-live 01/07. Sau 01/06 không quay lại quy trình cũ; lỗi xử lý bằng hypercare.

## 11. Kiểm thử

| Mức | Khi nào | Ai | Tiêu chí ra |
|---|---|---|---|
| Kiểm chứng sản phẩm (M1–M8, PDA, máy in) | S4–S8 | D1, D2 | Cột Kết quả trong `docs/kich-ban-kiem-chung-m1-m8.md` đầy đủ |
| Chạy thử tại kho / bán hàng (CRP) | S5, S6, S8 | PO2 + key user | Biên bản chạy thử, 0 lỗi Critical |
| SIT end-to-end + bảo mật | S9, S11 (24–26/05) | D1 | Toàn luồng chạy, MISA nhập được file, CA-01 đạt |
| NFR | S6, S10 | D1 | Quét < 1 s; NXT 5.000 item; 2.000 lần giao; audit |
| UAT vòng 1 + vòng 2 hồi quy | 10–14/05, 17–20/05 | Key user, PO2 điều phối | Biên bản UAT ký 21/05 |

**Mức lỗi:** Critical = dừng nghiệp vụ hoặc sai số liệu tồn/tiền · Major = sai chức năng, có cách làm tạm · Minor = bất tiện · Trivial = giao diện. Lỗi do khách hàng báo dùng mẫu: màn hình, các bước, kết quả mong đợi, ảnh chụp.

## 12. Đào tạo

| Đợt | Thời gian | Đối tượng | Hình thức | Tài liệu |
|---|---|---|---|---|
| Làm quen | S4 | Key user kho | Sandbox trên Staging | Hướng dẫn nhanh |
| Train-the-trainer | S9 (26/04 – 07/05) | Key user mọi bộ phận | Theo vai trò, thực hành trên Staging | HDSD theo vai trò |
| Người dùng cuối | S10–S11 (tới 28/05) | Toàn bộ người dùng | Key user đào tạo, PO2 hỗ trợ | Video ngắn, thẻ thao tác PDA |
| Bổ sung | S12 | Người dùng hay sai quy trình | Tại chỗ | Theo lỗi thực tế |
| Quản trị hệ thống | S12 | IT khách hàng | Bàn giao | Hướng dẫn cài đặt, sao lưu/khôi phục, nâng cấp |

## 13. Hypercare và hỗ trợ

| Tuần | Hình thức | Người |
|---|---|---|
| 1 (01/06 – 04/06) | Trực tại chỗ: D1 tại văn phòng, D2 tại kho, PO2 ở bàn trợ giúp; họp 16:30 hằng ngày | Cả đội |
| 2–3 (07/06 – 18/06) | Từ xa + đến kho khi cần; họp 3 lần/tuần | D1, D2, PO2 |
| 4 (21/06 – 30/06) | Từ xa; chuẩn bị nghiệm thu và khóa sổ tháng 6 | D1, D2 |

| Mức lỗi | Phản hồi | Khắc phục hoặc có cách làm tạm |
|---|---|---|
| Critical | 1 giờ | 4 giờ làm việc |
| Major | 4 giờ | 2 ngày làm việc |
| Minor / Trivial | 1 ngày | Theo bản phát hành kế tiếp |

Khóa sổ tháng 6 lần đầu trên hệ thống mới diễn ra đầu tháng 7, ngay sau nghiệm thu: đội triển khai hỗ trợ trong thời gian bảo hành.

## 14. Nguồn lực và năng lực

| Vai trò | Người | Phụ trách chính |
|---|---|---|
| PO – Trưởng dự án (Loan Trương) | 1 | Kế hoạch, ban chỉ đạo, quản lý gap/CR, việc của KH, cổng G1–G6 |
| PO2 – PO phụ trách nghiệp vụ (Nhật Minh) | 1 | Khảo sát, SOP, To-Be, cấu hình, kịch bản test, chạy thử, UAT, đào tạo, tài liệu |
| Dev 1 – Backend & MISA (Đức Minh) | 1 | Phân tích và tích hợp MISA, gap backend, CRM, SIT, đối chiếu, hypercare |
| Dev 2 – Web/PDA & hạ tầng (Anh Quân) | 1 | Môi trường, đóng gói, thiết bị, dữ liệu, mẫu in, kiểm chứng giao diện, cut-over |

**Năng lực:** ~120 ngày làm việc trong 6 tháng (đã trừ ~8 ngày lễ), lấy 80% cho việc có kế hoạch → **~97 ngày công/người**. Story point trong mini-jira = ngày công.

| Sprint | S1 | S2 | S3 | S4 | S5 | S6 | S7 | S8 | S9 | S10 | S11 | S12 | S13 | **Tổng** |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Năng lực/người | 8 | 8 | 5 | 8 | 8 | 8 | 8 | 7 | 6 | 8 | 8 | 8 | 7 | **97** |
| PO | 6 | 3 | 1 | 1 | 1 | 1 | 1 | 1 | 3 | 2 | 3 | 1 | 4 | **28** |
| PO2 | 8 | 8 | 3 | 6 | 6 | 6 | 5 | 5 | 5 | 7 | 5 | 5 | 2 | **71** |
| Dev 1 | 7 | 8 | 5 | 8 | 8 | 7 | 8 | **8** | 5 | 8 | 7 | 7 | 5 | **91** (+8 quỹ CR) |
| Dev 2 | 5 | 8 | 4 | 8 | 8 | 7 | 8 | 6 | 6 | 7 | 5 | 7 | 4 | **83** |

- PO chỉ ghi điểm cho đầu ra cụ thể; ~50% thời gian còn lại dành cho họp, theo dõi việc KH và xử lý vấn đề.
- Dev 1 ở S8 vượt 1 ngày (Giỗ Tổ); Dev 1 gần đầy cả kỳ, nên **gap backend vượt quỹ CR phải được cắt hoặc đổi lấy việc khác**, không chồng thêm.
- Dev 2 và PO2 còn dư ~14–26 ngày: dùng cho gap giao diện/mẫu in, hỗ trợ dữ liệu và đào tạo khi khách hàng trễ.

## 15. Quản trị dự án

| Hoạt động | Tần suất | Thành phần | Đầu ra |
|---|---|---|---|
| Họp đầu sprint / cuối sprint (review + demo) | 2 tuần | Đội triển khai + đầu mối KH | Mục tiêu sprint, demo, cập nhật mini-jira |
| Họp tuần | Thứ Hai | PO, PO2, đầu mối KH, key user khi cần | Báo cáo tuần: tiến độ, việc KH sắp đến hạn, rủi ro |
| Ban chỉ đạo | Đầu tháng (ticket "Báo cáo tháng") | Lãnh đạo hai bên | Quyết định phạm vi, nguồn lực, cổng |
| Đứng hằng ngày nội bộ | Hằng ngày 15 phút | Đội triển khai | Cập nhật bảng sprint |

**Yêu cầu thay đổi (CR):** mọi gap ngoài cấu hình đi theo quy trình: KH đề xuất → PO2 phân tích → Dev ước lượng (ngày công) → PO duyệt nếu còn quỹ CR, vượt quỹ thì ban chỉ đạo duyệt. **Quỹ CR ~26 ngày công (~15% năng lực dev):** gap kho đợt 1–2 (S3–S4, 8 ngày), gap bán hàng (S7, 5 ngày), US-017 B (S6, 5 ngày, đổi thành CR nếu không cần), 8 ngày chưa phân bổ. Sau G3 (23/04) chỉ nhận CR mức Critical.

**Trong mini-jira** (dự án **ERP**, nạp bằng `npm run seed:erp`, xóa dữ liệu cũ):
- 13 sprint S01–S13, 14 epic theo luồng công việc, 140 ticket + 12 sub-task, WBS 27 node theo giai đoạn (ước lượng = tổng điểm ticket liên kết).
- Ticket `[KH] …` = việc của khách hàng, tag `khach-hang`, giao PO theo dõi, không tính điểm. Lọc theo tag để xem đường găng phía KH.
- Tag `cong` = cổng G1–G6. Hạn (dueDate) của ticket = hạn trong kế hoạch này, mặc định là ngày cuối sprint.
- Tài khoản: `po`, `ba`, `dev1`, `dev2`, mật khẩu `password123`; đổi tên người thật ở trang Người dùng.

## 16. Rủi ro và giả định

| # | Rủi ro | Khả năng / Ảnh hưởng | Cách giảm | Người theo dõi |
|---|---|---|---|---|
| R1 | Master Data của KH chậm hoặc bẩn | Cao / Cao | Template + công cụ kiểm tra từ S2–S3; 2 vòng import; hạn chót trong §8; báo ban chỉ đạo khi trễ > 5 ngày | PO |
| R2 | Key user không đủ thời gian | Cao / Cao | Cam kết ≥ 30% thời gian ở kick-off; lịch chạy thử, UAT báo trước 2 tuần | PO |
| R3 | Gap lớn hơn quỹ CR (đặc biệt chính sách giá đại lý, mẫu chứng từ) | Trung bình / Cao | CRP-1 sớm (22/01); phân loại gap ở G1; sau G3 chỉ nhận Critical | PO |
| R4 | MISA không nhập được file hoặc bản MISA hạn chế | Trung bình / Cao | Chốt AMIS/SME 22/01; thử nhập file thật ngay S4; đối chiếu hằng tuần | D1 |
| R5 | Thiết bị kho về muộn hoặc khác danh sách | Trung bình / Trung bình | Danh sách thiết bị đã thử; đặt mua 05/02; dự phòng in PDF A4 (Q-04) | D2 |
| R6 | Wi-Fi kho yếu làm PDA chập chờn | Trung bình / Trung bình | Khảo sát S1; CA-09 giữ thao tác quét khi mất mạng | D2 |
| R7 | Tết làm mất nhịp tháng 2 | Chắc chắn / Thấp | S3 chỉ xếp ~5 ngày việc; KH làm sạch dữ liệu trong và sau Tết | PO |
| R8 | Lỗi tồn/giá vốn khi thao tác đồng thời ở số liệu thật | Thấp / Cao | Test đồng thời đã có (SP-03); diễn tập 2 lần; đối chiếu MISA hằng tuần | D1 |
| R9 | Đội 4 người, một người nghỉ là trễ | Trung bình / Cao | Mỗi Dev biết luồng của người kia (review chéo); tài liệu trong repo; PO2/D2 còn dư năng lực | PO |
| R10 | Người dùng quay lại Excel sau go-live | Trung bình / Cao | KPI K1, K4 đo hằng tuần; lãnh đạo KH ra quyết định dừng Excel từ 01/06 | Đầu mối KH |

**Giả định:** khách hàng có một pháp nhân (Q-34) và chỉ dùng VND (Q-22) · số kho và SKU nằm trong giới hạn NFR (100k+ kiện, vài triệu giao dịch/năm) · Production chạy on-premise hoặc cloud riêng theo [hướng dẫn cài đặt](../../operations/install-guide.md) · đội triển khai được đến kho khi cần · lịch nghỉ lễ 2027 theo Phụ lục A.

---

## Phụ lục A. Lịch nghỉ lễ 2027 (dự kiến, cần đối chiếu lịch chính thức)

| Ngày lễ | Ngày dự kiến | Sprint | Ảnh hưởng |
|---|---|---|---|
| Tết Dương lịch | Thứ Sáu 01/01 | Trước S1 | Dự án bắt đầu thứ Hai 04/01 |
| Tết Nguyên đán (mùng 1 = 06/02) | ~04/02 – 10/02 | S3 | S3 còn ~5 ngày làm việc |
| Giỗ Tổ Hùng Vương (10/3 âm lịch) | ~Thứ Sáu 16/04 | S8 | Năng lực S8 = 7 |
| 30/4 và 1/5 | Thứ Sáu 30/04, nghỉ bù thứ Hai 03/05 | S9 | Năng lực S9 = 6 |

## Phụ lục B. Truy vết bản nháp → kế hoạch

| Đầu ra trong bản nháp | Nằm ở |
|---|---|
| Tài liệu phân tích MISA | S1 (D1, PO2), §9 |
| Bộ SOP chuẩn (từ KH), sơ đồ Workflow được duyệt | S1–S2, G1 |
| Bộ Master Data sạch | S2–S6 (§10) |
| Thiết bị kho hoạt động | S1 (khảo sát), S2 (danh sách), S5 (cấu hình), G2 |
| Mẫu chứng từ chuẩn | S4 (kho), S7 (bán hàng) |
| Luồng kho chạy thử thành công | S5–S6, G2 |
| Module CRM (giá đại lý, KH đại lý, lịch sử chăm sóc, NCC) | S5 (phân tích giá), S7–S8, G3 |
| Hệ thống tích hợp end-to-end, Staging/Production | S2 (Staging), S9 (SIT, Production) |
| Báo cáo vận hành, tài liệu hướng dẫn, biên bản nghiệm thu | S12–S13, G6 |
