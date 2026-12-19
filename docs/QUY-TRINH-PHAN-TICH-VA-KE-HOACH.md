# Quy trình phân tích thiết kế và lập kế hoạch

Tài liệu này mô tả chuẩn sơ đồ đang dùng trong QLDA: vẽ để làm gì, ký hiệu nào, AI ghi bằng công cụ nào, và dữ liệu nằm ở đâu. Việc còn lại nằm ở [`docs/issues/01-phan-tich-thiet-ke-va-ke-hoach.md`](issues/01-phan-tich-thiet-ke-va-ke-hoach.md).

## Hệ thống đang chạy

- Giao diện: React 19, Vite 6, Tailwind 4, thư mục `app/client`. Dev server `http://localhost:5173`.
- API: Express, thư mục `app/server`. Cổng `http://127.0.0.1:4000`. Vite chuyển `/api` sang cổng này.
- Dữ liệu mặc định: SQLite `app/server/data/qlda.sqlite`, một blob JSON. Schema MySQL ở `app/server/src/db/schema.sql` là đường tùy chọn qua `.env`.
- Ba vai demo dùng chung mật khẩu trong seed người dùng của server: Ban quản lý `admin@qlda.vn`, Công nghệ `tech@qlda.vn`, Pháp chế `phapche@qlda.vn`.
- Phòng ban chỉ thấy dự án của phòng mình, không thấy tab Kiến trúc & ERD, không vào cấu hình AI. Chỉ Ban quản lý gọi được `/api/reset`.

## Phân tích thiết kế

Vẽ đúng sơ đồ cho câu hỏi đang cần trả lời. Không vẽ ERD khi mới đang hỏi ai làm gì. Không gom cả hệ thống vào một sequence.

| Bước | Sơ đồ | Mục đích | Ký hiệu |
| --- | --- | --- | --- |
| 1 | Use case | Ai được làm việc gì | Người que là tác nhân. Elip là ca sử dụng, tên là động từ. Nét liền nối tác nhân với ca. Nét đứt «include» là ca bắt buộc gọi ca khác. Nét đứt «extend» là ca tùy chọn. Không nối hai tác nhân. |
| 2 | Luồng hoạt động | Thứ tự và nhánh Có/Không | Một nút tròn đặc để bắt đầu. Chữ nhật bo là việc. Thoi là quyết định và có đúng hai lối ra. Tròn đôi là kết thúc, ít nhất một nút. Mũi tên một chiều. |
| 3 | Swimlane | Ai cầm từng bước | Ba làn: phòng ban, hệ thống, công nghệ. Công cụ `update_swimlane`. |
| 4 | Sequence | Thông điệp của một kịch bản | Mỗi bên một hộp và đường sống nét đứt. Mũi tên liền là gọi (`sync`). Mũi tên đứt là trả về (`return`). `from` và `to` phải là thành phần có trong sơ đồ. |
| 5 | ERD | Dữ liệu, khóa, quan hệ | Hộp là thực thể. Đúng một khóa chính, gạch chân. Khóa ngoại ghi bảng đích. Một gạch là một bản ghi, chân quạ là nhiều. Tiền dùng `DECIMAL`. Cấm `FLOAT` và `DOUBLE`. |
| 6 | MVC hoặc 4 tầng | Chỗ đặt giao diện, luật, dữ liệu | View chỉ gọi Controller. Controller gọi Model. Model không gọi View. Bốn tầng đi Giao diện → Ứng dụng → Nghiệp vụ → Dữ liệu. Tầng Ứng dụng được vắng. Mũi tên chỉ đi tới tầng kế tiếp trong số tầng đang có. |
| 7 | Wireframe | Màn hình để phòng ban kiểm | Công cụ `update_wireframe`. |

Chỗ trên màn hình, module **2. Phân tích, Sơ đồ & Kiến trúc**:

- Tab Luồng Swimlane vẽ use case và luồng hoạt động. Phòng ban nhìn thấy.
- Tab Kiến trúc & ERD vẽ Crow’s foot, sequence và khối MVC/4 tầng, rồi tới thẻ kiến trúc chữ và thẻ ERD sửa tay. Phòng ban không thấy tab này.
- Component vẽ: `app/client/src/components/DesignModelBoard.jsx`.

## Lập kế hoạch

| Bước | Biểu | Mục đích | Quy tắc |
| --- | --- | --- | --- |
| 1 | Phạm vi `F-xx` | Việc gì nằm trong bản này | Chưa có mã chức năng thì chưa phân rã đầu việc. |
| 2 | WBS / đầu việc | Việc giao được, 1–5 ngày | Gắn feature, phía `tech` hoặc `dept`, người nhận và ngày. Công cụ `create_tasks`. |
| 3 | RACI | Ai làm, ai duyệt, ai góp ý, ai được biết | R được nhiều người. A đúng một người trên mỗi việc. C là góp ý. I là được biết. RACI không thay đầu việc trên Gantt. |
| 4 | Gantt | Phụ thuộc và đường găng | Công cụ `update_tasks` và `rebalance_sprint`. Đường găng là chuỗi `dep` dài nhất. |
| 5 | Mốc | Cổng bàn giao | Design Freeze → RC → UAT → Go-Live. Hạn đã qua thì ghi số ngày trễ. |

Bảng RACI nằm ở module **3. Đầu việc, Phân công & Gantt**, tab RACI. Ngày dùng chung `app/client/src/dates.js`.

## AI ghi mô hình bằng công cụ

Skill đang bật:

- BA/SA: `ba_sa/analysis-design-notation.v1` trong `app/server/src/db/expertPlaybooks.js`.
- Planner: `planner/planning-artifacts.v1`.

Công cụ trong `app/server/src/aiTools.js`:

| Công cụ | Vai | Việc ghi |
| --- | --- | --- |
| `upsert_use_cases` | BA | Tác nhân và use case |
| `upsert_activity` | BA | Luồng có nhánh |
| `update_swimlane` | BA | Ba làn |
| `upsert_sequence` | BA | Một kịch bản |
| `upsert_erd_tables` | BA | Bảng, cột, quan hệ |
| `upsert_architecture` | BA | MVC hoặc 4 tầng |
| `update_wireframe` | BA | Khung màn hình |
| `create_tasks` | Planner | Đầu việc WBS |
| `upsert_raci` | Planner | Bảng RACI |
| `update_tasks`, `rebalance_sprint` | Planner | Phụ thuộc và lịch |

`normalizeAiRoles` trong `app/server/src/db/database.js` gắn công cụ mặc định mới vào vai đã lưu khi đọc state. Tắt một công cụ bằng `disabledTools`. Xóa id khỏi mảng `tools` rồi không đưa vào `disabledTools` thì lần đọc sau công cụ xuất hiện lại.

Chat chỉ được coi là đã vẽ khi có `tool_calls` đúng tên và công cụ trả `ok: true`. Câu mô tả suông không ghi vào dự án. Công cụ không tự gán `signedOff`.

## Dữ liệu

Không thêm bảng SQL. Mô hình mới nằm trên dự án:

```json
{
  "models": {
    "useCases": { "actors": [], "cases": [] },
    "activity": { "title": "", "nodes": [], "edges": [] },
    "sequence": { "title": "", "participants": [], "messages": [] },
    "architecture": { "style": "mvc", "boxes": [], "links": [] },
    "erd": { "entities": [], "relations": [] },
    "raci": { "roles": [], "rows": [] }
  }
}
```

Thẻ cũ `project.erd[] = { head, body }` vẫn là chỗ sửa tay. Head có dạng `ten_bang (id, cot_khac FK)`. Khi chưa có `models.erd`, bảng vẽ đọc các head này. Cột tên `id` được gạch chân nếu head không ghi chữ PK. Quan hệ chỉ nối khi khóa ngoại khớp một bảng khác đang có. Không tạo bảng mới cho đủ quan hệ.

PRJ-01 đang vẽ ba bảng có sẵn và một quan hệ: `contracts` một gạch, `contract_chunks` chân quạ, qua `contract_id`. `qa_audit_logs.user_id` không nối vì chưa có bảng người dùng.

## Việc còn mở

Chi tiết và tiêu chí kiểm tra: [`docs/issues/01-phan-tich-thiet-ke-va-ke-hoach.md`](issues/01-phan-tich-thiet-ke-va-ke-hoach.md).

Tóm tắt: nối nút AI Architect và Planner vào công cụ mới, thêm form sửa tay, bảng từ điển dữ liệu, hàng mốc, tô đường găng, và test Node cho luật từ chối của công cụ. Không gọi `/api/reset`. Không seed sơ đồ giả vào SQLite. Không sửa bộ slide đã lưu của PRJ-01.
