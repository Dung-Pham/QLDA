# Chuẩn hóa sơ đồ phân tích thiết kế và biểu kế hoạch

Dùng issue này khi một AI khác tiếp tục QLDA. Đọc hết phần “Đã có” trước khi sửa. Không làm lại phần đã chạy, không khôi phục dữ liệu mẫu.

## Mục tiêu

AI phân tích (BA/SA) và AI kế hoạch (Planner) phải chọn đúng biểu, vẽ đúng ký hiệu, và ghi mô hình lên dự án đang mở. Người dùng nhìn thấy ký hiệu thật trên màn hình, không chỉ một đoạn chữ mô tả.

Hai trình tự bắt buộc:

Phân tích thiết kế:

1. Tác nhân và use case: ai được làm việc gì.
2. Luồng hoạt động: thứ tự và nhánh Có/Không.
3. Swimlane: ai cầm từng bước.
4. Sequence: một kịch bản trao đổi giữa người, dịch vụ và dữ liệu.
5. ERD: dữ liệu lưu được, khóa và quan hệ.
6. MVC hoặc 4 tầng: chỗ đặt giao diện, luật nghiệp vụ và dữ liệu.
7. Wireframe: màn hình.

Lập kế hoạch:

1. Phạm vi đã có mã `F-xx` thì mới phân rã.
2. WBS: mỗi việc 1–5 ngày, gắn feature, phía `tech` hoặc `dept`.
3. RACI: R làm, A duyệt, C góp ý, I được biết. Đúng một A trên mỗi việc.
4. Phụ thuộc và đường găng trên Gantt.
5. Mốc Design Freeze, RC, UAT, Go-Live.

## Đã có

Đừng viết lại các phần này. Hãy nối tiếp.

- Skill `ba_sa/analysis-design-notation.v1` và `planner/planning-artifacts.v1` trong `app/server/src/db/expertPlaybooks.js`. Skill mới được gắn vào vai đang lưu trong SQLite lúc đọc state, không cần `/api/reset`.
- Công cụ trong `app/server/src/aiTools.js`: `upsert_use_cases`, `upsert_activity`, `upsert_sequence`, `upsert_architecture`, `upsert_erd_tables`, `upsert_raci`.
- Công cụ từ chối dữ liệu sai: use case không có tác nhân, `include`/`extend` trỏ ca không tồn tại bị bỏ, decision không có đúng 2 cạnh ra, sequence có thành phần lạ bị bỏ, MVC thiếu view/controller/model, 4 tầng thiếu presentation/domain/data, mũi tên đi ngược hoặc nhảy qua một tầng đang có bị bỏ, RACI có hai A hoặc ký hiệu lạ, cột `FLOAT`/`DOUBLE`.
- ERD có `columns` thì mỗi bảng đúng một PK và mọi FK phải có `ref`. Lời gọi cũ chỉ có `head`/`body` vẫn ghi thẻ chữ, không xóa `project.models.erd`.
- `normalizeAiRoles` trong `app/server/src/db/database.js` hợp công cụ mặc định mới vào vai đã lưu. Muốn tắt một công cụ thì đưa id vào `disabledTools`. Chỉ xóa khỏi mảng `tools` thì lần đọc state sau công cụ sẽ trở lại.
- Bảng vẽ `app/client/src/components/DesignModelBoard.jsx`.
  - Tab Luồng Swimlane: trình tự 7 bước, ký hiệu use case/activity, và hai sơ đồ khi `project.models` có dữ liệu. Phòng ban nhìn thấy tab này.
  - Tab Kiến trúc & ERD: ký hiệu Crow’s foot, sequence, MVC/4 tầng. Phòng ban không thấy tab này.
  - Tab Đầu việc, mục RACI: bốn chữ R/A/C/I và trình tự lập kế hoạch. Phòng ban nhìn thấy, không cần quyền sửa.
- ERD vẽ từ `project.models.erd` nếu có. Chưa có model thì đọc `project.erd[].head` dạng `ten_bang (cot, cot_khac FK)`. Cột tên `id` được gạch chân thành PK khi head không ghi chữ PK. Quan hệ chỉ nối khi cột `*_id` hoặc FK khớp một bảng khác đang có: tên trùng `stem`, `stem` + `s`, hoặc kết thúc bằng `_stem` / `_stems`. Không tạo bảng mới để cho đủ quan hệ.
- PRJ-01 hiện vẽ đúng 3 bảng sẵn có và một quan hệ `contracts` 1 — `*` `contract_chunks` qua `contract_id`. `qa_audit_logs.user_id` đứng riêng vì không có bảng người dùng.
- Ba dự án đang chạy chưa có `project.models`. Đừng seed sơ đồ giả vào SQLite.

## Dữ liệu

Mọi mô hình nằm trên JSON của dự án, không thêm bảng SQL.

```json
{
  "models": {
    "useCases": {
      "actors": [{ "id": "A1", "name": "Pháp chế" }],
      "cases": [{ "id": "UC-01", "name": "Hỏi điều khoản", "actors": ["A1"], "include": [], "extend": [] }]
    },
    "activity": {
      "title": "",
      "nodes": [{ "id": "s", "type": "start|task|decision|end", "label": "" }],
      "edges": [{ "from": "s", "to": "t", "label": "Có" }]
    },
    "sequence": {
      "title": "",
      "participants": ["Pháp chế", "API"],
      "messages": [{ "from": "Pháp chế", "to": "API", "label": "Hỏi", "kind": "sync|return" }]
    },
    "architecture": {
      "style": "mvc|layers",
      "boxes": [{ "id": "v", "name": "Cổng", "layer": "view", "note": "" }],
      "links": [{ "from": "v", "to": "c", "label": "" }]
    },
    "erd": {
      "entities": [{ "name": "contracts", "columns": [{ "name": "id", "type": "BIGINT", "key": "PK", "ref": "" }] }],
      "relations": [{ "from": "contracts", "to": "contract_chunks", "fromCard": "1", "toCard": "*" }]
    },
    "raci": {
      "roles": ["BA", "Dev"],
      "rows": [{ "work": "Chốt ERD", "cells": { "BA": "A", "Dev": "R" } }]
    }
  }
}
```

Tầng MVC: `view`, `controller`, `model`. Bốn tầng: `presentation`, `application`, `domain`, `data`. `application` được phép vắng. Liên kết chỉ đi tới tầng kế tiếp trong số tầng đang có.

Thẻ ERD cũ `project.erd[] = { head, body }` vẫn là nguồn sửa bằng tay. Đừng xóa các nút Thêm bảng / Sửa / Xóa.

## Việc cần làm

1. Nối lối một lần của kiến trúc và kế hoạch vào công cụ mới.
   - `app/server/src/index.js`, nhánh `normalizedAgent === 'architect'` khoảng dòng 1288, hiện chỉ `push` thêm một bảng ERD dạng chữ `..._sla_metrics_N`.
   - Khi chạy architect, cập nhật `project.models.erd` từ các head đang có, giữ quan hệ suy ra được, và chỉ thêm bảng audit khi đúng quy tắc bảng theo dõi đã có ở pipeline handoff. Không bịa bảng `users` hay bảng nghiệp vụ ngoài phạm vi.
   - Nút “Tự chia đầu việc” của Planner, sau khi đã có task, phải có thể ghi RACI. Mỗi hàng đúng một A. A lấy từ lead thật của dự án (`techLead`, `deptLead` hoặc thành viên trong `members`), không đặt tên người mới.
2. Thêm chỗ sửa tay cho use case, activity, sequence, kiến trúc và RACI, cùng kiểu nút với swimlane và ERD. Phòng ban không được sửa kiến trúc, sequence, ERD. Sửa tay phải đi qua cùng luật với công cụ: một PK, FK có ref, một nút start, decision có hai lối ra, một A.
3. Thêm bảng từ điển dữ liệu ngay dưới sơ đồ Crow’s foot. Mỗi cột một dòng: tên, kiểu, khóa, bảng đích, mô tả. Kiểu và mô tả chỉ hiện khi dữ liệu đã có trong `columns` hoặc `body`. Head cũ không có kiểu thì để trống, không điền VARCHAR/INT bịa.
4. Thêm hàng mốc trên tab kế hoạch: Design Freeze, RC, UAT, Go-Live. Ngày lấy từ giai đoạn và `deadline` thật. Hạn đã qua thì ghi số ngày trễ bằng `app/client/src/dates.js`. Không ghi trạng thái đúng hạn khi hạn đã qua.
5. Tô đường găng trên Gantt: chuỗi phụ thuộc `dep` dài nhất trong `project.items`. Chỉ đổi màu thanh. Không dời `start`/`end` nếu người dùng chưa yêu cầu cân lịch.
6. Thêm test Node cho `executeToolCall`, file nằm trong `app/server`, không import SQLite và không gọi `/api/reset`. Các ca tối thiểu:
   - Use case thiếu tác nhân thì `ok: false`.
   - Decision có một cạnh ra thì `ok: false`.
   - RACI hai chữ A thì `ok: false`.
   - Cột FLOAT thì `ok: false` và không ghi bảng.
   - MVC thiếu model thì `ok: false`.
   - 4 tầng có presentation, domain, data: link presentation → data bị bỏ, presentation → domain và domain → data được giữ.
   - Ca đúng ghi `project.models`, vẫn giữ `erd[].head/body`, và không đặt `signedOff`.
7. Khi người dùng yêu cầu vẽ trong chat BA hoặc Planner, câu trả lời phải có `tool_calls` đúng tên công cụ. Sau khi thực thi, sơ đồ hiện ở tab tương ứng. Câu chữ suông không được coi là đã vẽ.

## Cách kiểm tra

- API `http://127.0.0.1:4000`, client `http://localhost:5173`. Vite proxy `/api`. Đừng tắt hai process đang chạy nếu chúng còn sống.
- Đăng nhập nhanh: Ban quản lý `admin@qlda.vn`, Công nghệ `tech@qlda.vn`, Pháp chế `phapche@qlda.vn`. Mật khẩu demo nằm trong seed người dùng của server.
- PRJ-01, tab Kiến trúc & ERD: ba thực thể `contracts`, `contract_chunks`, `qa_audit_logs`, đúng một chân quạ, `id` gạch chân. Không có bảng `users`.
- Phòng Pháp chế mở cùng dự án: không có nút “Kiến trúc & ERD”; tab Luồng Swimlane có bảng ký hiệu; tab Đầu việc có RACI.
- `node --check` các file server vừa sửa. Trình duyệt: mở tab, đọc sơ đồ, bấm sang tab kế bên rồi quay lại. Ảnh chụp một khung không đủ.
- Hạn V1 của PRJ-01 là 2026-05-15. Tính đến 2026-12-19 là 218 ngày trễ. F-02 vẫn đang kiểm thử. 95% và dưới 2 phút là mục tiêu, chưa phải kết quả đo.

## Ngoài phạm vi

- Đừng gọi `/api/reset` và đừng bấm khôi phục dữ liệu mẫu.
- Đừng đổi bộ slide đã lưu của PRJ-01, đừng bấm lưu bài thuyết trình.
- Khung xem slide thường giữ rộng. Chỉ chế độ phóng to thu ngang khoảng 920px và rail khoảng 112px.
- Đừng đổi luật chữ slide: tiêu đề tối đa 12 từ, các trường còn lại tối đa 8 từ, không viết đoạn văn dưới canvas.
- `executeToolCall` không được tự gán `signedOff`.
- App đang chạy là React + Express. Tài liệu cũ có chỗ còn ghi Laravel + Filament. Đừng đưa code về stack đó.
