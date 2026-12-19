# Kiến trúc "Văn phòng Công nghệ AI" bên trong Hệ thống QLDA

> **Định hướng cốt lõi:**  
> - **Con người (Đội Công nghệ + Đối tác/KH + Ban quản lý)** giữ 2 vai trò quyết định: **(1) Nghiên cứu & Lên ý tưởng gốc** và **(2) Góp ý, Kiểm duyệt & Bấm Chốt**.  
> - **Các AI Bots trong hệ thống (như nhân sự của một Phòng Công nghệ)** đảm nhiệm toàn bộ khâu đọc tài liệu nạp vào, suy luận, phân tích, trình bày trực quan cho các bên, tổng hợp góp ý, lập tài liệu thiết kế chuẩn quy trình, lập kế hoạch/Gantt và theo dõi nghiệm thu.

---

## 1. Luồng vận hành 2 Chặng (Vòng lặp Ý tưởng → Quy trình Chính thức)

```mermaid
flowchart TD
    subgraph P1["CHẶNG 1: TIẾP NHẬN & CHỐT Ý TƯỞNG (IDEATION LOOP)"]
        K1["1. Đối tác / KH gửi nhu cầu giải quyết vấn đề X"]
        K2["2. Đội Công nghệ nghiên cứu & lên Ý tưởng (dùng AI bên ngoài)"]
        K3["3. Nạp tài liệu Ý tưởng vào hệ thống QLDA"]
        K4["4. AI Bot Phân tích & Trình bày: chuyển thành tài liệu, sơ đồ, tính năng, cách dùng trực quan"]
        K5["5. Đối tác / Ban quản lý xem & gửi ý kiến điều chỉnh"]
        K6["6. AI Bot Tổng hợp góp ý trả về cho Đội Công nghệ"]
        G1{"Các bên đã CHỐT Ý tưởng?"}
        K1 --> K2 --> K3 --> K4 --> K5 --> K6 --> G1
        G1 -- "Chưa chốt (Cần sửa)" --> K2
    end

    subgraph P2["CHẶNG 2: QUY TRÌNH PHÁT TRIỂN CHÍNH THỨC (OFFICIAL SDLC)"]
        P2_1["7. Nạp bản Ý tưởng đã chốt vào Project chính thức"]
        P2_2["8. AI BA & SA Bot: Phân tích thiết kế hệ thống chuẩn (BRD, AC, Wireframe, Swimlane, Kiến trúc, ERD)"]
        G2{"Con người duyệt Thiết kế"}
        P2_3["9. AI PM Bot: Lập Kế hoạch, chia Sprint, Đầu việc, Phụ thuộc & Biểu đồ Gantt"]
        G3{"Con người duyệt Kế hoạch"}
        P2_4["10. Phát triển, Tech Test, UAT (AI QA Bot sinh Test Case & phân loại 5 nhãn)"]
        P2_5["11. Ký Nghiệm thu V1, Bàn giao, Hotfix & Cải tiến V1.1/V2"]
        P2_1 --> P2_2 --> G2 --> P2_3 --> G3 --> P2_4 --> P2_5
    end

    G1 -- "ĐÃ CHỐT Ý TƯỞNG ✓" --> P2_1
```

---

## 2. Bộ Kỹ năng (Skills) cho từng "Nhân sự AI" trong Văn phòng

### 1. AI Bot Trình bày & Tổng hợp Góp ý (`ai-ideation-analyst`) — *Chặng 1*
- **Nhiệm vụ:** Đứng giữa Đội Công nghệ và Đối tác/KH ở giai đoạn ý tưởng.
- **Bộ kỹ năng (Skills):**
  - `idea-ingestion`: Đọc bản ý tưởng thô/tài liệu mà Đội Công nghệ nạp từ bên ngoài vào.
  - `visual-pitch-builder`: Biến ý tưởng kỹ thuật thành **hồ sơ trình bày dễ hiểu cho người ngoài ngành** (*Hệ thống làm gì? Giải quyết vấn đề gì? Gồm những tính năng nào? Người dùng thao tác ra sao? Sơ đồ minh họa trực quan*).
  - `feedback-synthesizer`: Đọc toàn bộ bình luận/điều chỉnh rời rạc của nhiều bên (KH, Pháp chế, Sếp...) → gom nhóm thành **Bản tổng hợp góp ý có ưu tiên** (trùng lặp, mâu thuẫn, điểm cần sửa) gửi gọn lại cho Đội Công nghệ.
- **Cổng con người:** Đội Công nghệ cập nhật ý tưởng v2 → Đối tác/Ban quản lý bấm **Chốt Ý tưởng**.

### 2. AI Bot Phân tích & Thiết kế Hệ thống (`ai-ba-sa`) — *Chặng 2 (Bước 1)*
- **Nhiệm vụ:** Đọc bản Ý tưởng đã chốt và thực hiện trọn vẹn quy trình Phân tích & Thiết kế hệ thống theo chuẩn (thay cho việc làm thủ công).
- **Bộ kỹ năng (Skills):**
  - `brd-prd-authoring`: Chuẩn hóa bài toán, phân rã danh sách Chức năng (`F-01`, `F-02`...) theo phiên bản (`V1/V1.1/V2`) và viết **Tiêu chí nghiệm thu đo được (AC)**.
  - `wireframe-ux-design`: Phác thảo giao diện mẫu (Wireframe) cho phòng ban kiểm chứng trực quan.
  - `process-and-architecture`: Vẽ **use case, luồng hoạt động, Swimlane 3 làn, sequence một kịch bản, MVC hoặc 4 tầng, ERD Crow’s foot**. Ký hiệu và công cụ ghi mô hình: [`docs/QUY-TRINH-PHAN-TICH-VA-KE-HOACH.md`](../docs/QUY-TRINH-PHAN-TICH-VA-KE-HOACH.md).
- **Cổng con người:** Tech Lead duyệt kỹ thuật; Đối tác duyệt Scope & Giao diện mẫu.

### 3. AI Bot Lập kế hoạch & Quản lý Dự án (`ai-pm`) — *Chặng 2 (Bước 2 & Xuyên suốt)*
- **Nhiệm vụ:** Chuyển hóa Thiết kế đã duyệt thành kế hoạch thực thi cụ thể và giám sát tiến độ.
- **Bộ kỹ năng (Skills):**
  - `wbs-and-sprint-planning`: Chia nhỏ từng Chức năng thành đầu việc cho cả 2 phía (*Công nghệ* và *Phòng ban*), gắn phụ thuộc và ước lượng. Sau WBS thì lập **RACI**, mỗi việc đúng một người duyệt (A).
  - `gantt-and-kanban-sync`: Tự động tính ngày bắt đầu/kết thúc, vẽ **Biểu đồ Gantt** và đồng bộ **Bảng Kanban**.
  - `sla-and-reporting`: Theo dõi *Bóng đang ở bên nào*, cảnh báo quá hạn (tự đóng băng SLA khi `On Hold`), gửi link nhắc duyệt Zalo/Email và xuất **Báo cáo tuần** cho Ban quản lý.
- **Cổng con người:** Quản lý / Tech Lead bấm **Duyệt Kế hoạch & Phân công**.

### 4. AI Bot Kiểm thử & Kiểm soát Chất lượng (`ai-qa`) — *Chặng 2 (Kiểm thử & Nghiệm thu)*
- **Nhiệm vụ:** Đảm bảo sản phẩm bàn giao khớp 100% với cam kết ban đầu, không bị phình phạm vi.
- **Bộ kỹ năng (Skills):**
  - `uat-testcase-generator`: Tự động sinh kịch bản kiểm thử từ Tiêu chí nghiệm thu (AC).
  - `feedback-5-label-triage`: Phân loại phản hồi UAT vào 5 nhãn chuẩn — tự tạo **đầu việc sửa lỗi** (nếu là lỗi V1) hoặc **Change Request** (nếu là yêu cầu mới cho V2).
  - `signoff-gate-verifier`: Kiểm tra đủ 100% AC V1 đạt & 0 lỗi nghiêm trọng mới mở cổng **Ký Nghiệm thu V1**.
- **Cổng con người:** Đối tác bấm **Đạt ✓ / Báo lỗi** và **Ký Nghiệm thu V1**.

---

## 3. Quy tắc kỹ thuật để AI làm việc chính xác & minh bạch

1. **Structured-First Storage:** Tài liệu nạp vào được AI bóc tách thành JSON/SQL chuẩn hóa để web tự động vẽ sơ đồ, bảng chức năng, Gantt, Kanban (không chỉ lưu file đính kèm chết).
2. **Versioning từng vòng lặp:** Mỗi lần Đội Công nghệ nạp lại bản Ý tưởng v1 → v2 → v3 sau khi nhận góp ý đều lưu lịch sử phiên bản để đối chiếu.
3. **Human Approval Gates:** Mọi đầu ra của AI đều ở trạng thái `AI Đề xuất — Chờ Con người duyệt` và ghi rõ `[AI Bot]` trong Audit Log; chỉ Con người mới có quyền bấm **Chốt Ý tưởng**, **Duyệt Thiết kế**, **Duyệt Kế hoạch** và **Ký Nghiệm thu**.
