# Bản Thiết kế Hệ thống Quản lý Dự án & Văn phòng Công nghệ AI (QLDA)

> **Tài liệu trình bày Đối tác & Ban quản lý**  
> - **Bản Thiết kế & Demo Tương tác (mở trên trình duyệt):** [`docs/thiet-ke-he-thong-QLDA.html`](./thiet-ke-he-thong-QLDA.html)  
> - **Kiến trúc Bộ Kỹ năng Văn phòng AI:** [`ai-agents/AI-SKILLS-ARCHITECTURE.md`](../ai-agents/AI-SKILLS-ARCHITECTURE.md)  
> - **Quy trình sơ đồ phân tích và kế hoạch đang chạy:** [`docs/QUY-TRINH-PHAN-TICH-VA-KE-HOACH.md`](./QUY-TRINH-PHAN-TICH-VA-KE-HOACH.md)

---

## 1. Hệ thống này là gì?

**QLDA (Technology Project & Product Management System)** là nền tảng quản lý toàn bộ vòng đời phát triển sản phẩm công nghệ kết hợp mô hình **"Văn phòng Công nghệ AI"**:
- **Con người** (Đội Công nghệ, Đối tác/KH, Ban quản lý) giữ 2 vai trò quyết định: **(1) Nghiên cứu & Lên ý tưởng gốc** và **(2) Góp ý, Kiểm duyệt & Bấm Chốt**.
- **Các AI Bots trong hệ thống** đảm nhiệm toàn bộ khâu đọc tài liệu nạp vào, phân tích, trình bày trực quan cho đối tác, tổng hợp góp ý, sinh hồ sơ thiết kế chuẩn quy trình (BRD, AC, Wireframe, Swimlane, Kiến trúc, ERD), chia đầu việc, lập Gantt và hỗ trợ UAT.

---

## 2. Hệ thống giải quyết 6 vấn đề cốt lõi

| Vấn đề hiện tại | Giải pháp của QLDA |
| :--- | :--- |
| Thiếu nơi quản lý tập trung tiến độ & trạng thái dự án | **Dashboard Tổng quan + Việc của tôi** gom mọi dự án & điểm nghẽn theo phân quyền |
| Yêu cầu mơ hồ, hiểu khác nhau phải sửa đi sửa lại | **Vòng lặp Chốt Ý tưởng (Ideation)** + **Scope Freeze + Wireframe + Tiêu chí AC** gắn từng chức năng |
| Công nghệ và phòng ban chờ nhau, đổ lỗi khi trễ | **Hệ thống Trạng thái 2 Trục** (*Bước quy trình* + *Bóng đang ở bên nào / SLA*) + **Nhắc Zalo/Email** |
| Chờ sản phẩm hoàn hảo 100% mới đưa vào dùng | **Bàn giao theo phiên bản (`V1` → `V1.0.1 Hotfix` → `V1.1` → `V2`)** |
| Gộp lỗi kỹ thuật với yêu cầu mới khi UAT | **Tách Tech Test & UAT** + **5 nhãn phân loại** (Lỗi V1 → tự tạo task sửa; Yêu cầu mới → CR V2) |
| Đội Công nghệ nhỏ (2 người) quá tải tài liệu & kế hoạch | **Văn phòng AI Bots** tự sinh hồ sơ trình bày, thiết kế chuẩn, đầu việc & Gantt + **Mẫu Nhanh/Chuẩn** |

---

## 3. Luồng vận hành 2 Chặng (Ý tưởng → Quy trình Chính thức)

1. **Chặng 1 — Tiếp nhận & Vòng lặp Chốt Ý tưởng (`Ideation Hub`):**
   - Đối tác/KH gửi nhu cầu → Đội Công nghệ nghiên cứu & lên ý tưởng (với AI bên ngoài) → **Nạp bản Ý tưởng** vào hệ thống.
   - **AI Bot Trình bày** chuyển thành hồ sơ trực quan (*Mục tiêu, Tính năng, Cách dùng*) cho các bên xem và góp ý.
   - **AI Bot Tổng hợp** gom toàn bộ góp ý trả về cho Đội Công nghệ chỉnh sửa & nạp bản `v2` cho đến khi **Con người bấm Chốt Ý tưởng**.
2. **Chặng 2 — Quy trình Phát triển Chính thức (Official SDLC):**
   - Nạp Ý tưởng đã chốt vào **Project chính thức** trên Cây Dự án.
   - **AI BA & SA Bot** tự sinh *BRD, Chức năng + AC, Wireframe, Swimlane 3 làn, Kiến trúc 4 tầng, ERD riêng dự án* → **Con người duyệt Thiết kế**.
   - **AI PM Bot** tự chia *Sprint, Đầu việc, Phụ thuộc, Phân công & Biểu đồ Gantt* → **Con người duyệt Kế hoạch**.
   - **Phát triển → Tech Test → UAT (AI QA sinh Test Case từ AC) → Ký Nghiệm thu & Bàn giao V1 → Hotfix / V1.1 / V2**.

---

## 4. Hệ thống Trạng thái 2 Trục (State Machine)

- **Trục 1 — 10 Trạng thái Dự án (kèm Cổng chuyển bước Next Gate):**
  `1. Mới tiếp nhận` → `2. Đang phân tích` → `3. Chờ xác nhận Scope` → `4. Thiết kế & Kế hoạch` → `5. Đang phát triển` → `6. Tech Test` → `7. Kiểm thử UAT` → `8. Chờ ký nghiệm thu` → `9. Đã bàn giao` → `10. Tạm dừng (đóng băng SLA) / Đã đóng`.
- **Trục 2 — Ai đang giữ bóng (SLA):** `Công nghệ` / `Phòng ban` / `Ban quản lý` / `Bên thứ ba` / `Đóng băng SLA`.
- **6 Trạng thái Đầu việc (Task):** `Cần làm (Backlog)` → `Đang làm` → `Chờ Review / Tech Test` → `Chờ phản hồi` → `Bị chặn (Blocked)` → `Hoàn thành (Done)`.

---

## 5. Kiến trúc Giao diện Phân cấp (Cây Dự án + Tab Ngang)

```text
QLDA Portal
├── Toàn hệ thống
│   ├── Dashboard Tổng quan (tự lọc theo quyền + Nhắc Zalo/Email)
│   ├── Việc của tôi (gom toàn bộ đầu việc cá nhân từ mọi dự án)
│   ├── Tiếp nhận Yêu cầu KH (Duyệt tạo Dự án Mẫu Chuẩn / Mẫu Nhanh)
│   └── Danh sách Dự án
└── Cây Dự án (Mọi thứ gói gọn 100% bên trong từng dự án)
    ├── 0. Ý tưởng & Trình bày AI (Nạp ý tưởng → AI trình bày → Thu & tổng hợp góp ý → Chốt)
    ├── 1. Tổng quan & Chức năng (Why/What/Goal • Chức năng + AC • Next Gate • On Hold)
    ├── 2. Phân tích, Sơ đồ & Kiến trúc (Wireframe • Use case • Luồng • Swimlane • Sequence • MVC/4 tầng • ERD Crow’s foot • Scope)
    ├── 3. Đầu việc, Phân công & Gantt (Đầu việc • Gantt phụ thuộc • Kanban • Nhân sự • RACI)
    ├── 4. Kiểm thử & Nghiệm thu (Checklist 1-1 theo AC • Ký Nghiệm thu V1 • Hotfix V1.0.1 • Lỗi 5 nhãn)
    ├── 5. Phiên bản & Change Req (V1 / V1.0.1 / V1.1 / V2 • Tạo & Duyệt CR nối ngược Chức năng)
    └── 6. Báo cáo, Trao đổi & Lịch sử (KPI chờ • Bình luận & Quyết định • Audit Log chỉ đọc)
```

---

## 6. Công nghệ & Lộ trình triển khai

- **Tech stack đang chạy:** React 19 + Vite 6 + Tailwind 4 (`app/client`) và Express (`app/server`). Dữ liệu mặc định là SQLite `app/server/data/qlda.sqlite`. Schema MySQL nằm ở `app/server/src/db/schema.sql` và chỉ dùng khi `.env` chọn MySQL.
- Bản nháp đầu từng ghi Laravel + Filament. Code trong repo không dùng stack đó.
- **Lộ trình:**
  - **Giai đoạn 1 (Sprint 1 ngày — MVP):** Đăng nhập, 4 nhóm quyền, Dashboard, Cây Dự án, Đầu việc/Kanban/Gantt cơ bản, Tài liệu & Xác nhận, UAT 5 nhãn, Audit Log.
  - **Giai đoạn 2:** Cổng Nạp Ý tưởng & AI Bots (BA/SA/PM/QA), Mẫu Nhanh/Chuẩn, Hotfix, Đa phòng ban phối hợp, Nhắc việc Zalo/Email.
  - **Giai đoạn 3:** Báo cáo tuần tự động & AI Coding Agent đồng bộ tiến độ trực tiếp qua API/MCP.
