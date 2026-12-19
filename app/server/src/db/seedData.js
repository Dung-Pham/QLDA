import { EXPERT_PLAYBOOKS_BY_ROLE, EXPERT_ROLE_UPGRADES } from './expertPlaybooks.js';

export const SEED_DATA = {
  intakeRequests: [
    {
      id: 'REQ-11',
      title: 'Tự động hóa báo cáo hiệu quả chiến dịch đa kênh (Ads & CRM)',
      dept: 'Phòng Marketing',
      owner: 'Chị Thảo Vy (Trưởng nhóm Performance)',
      problem:
        'Mỗi sáng thứ Hai team mất 4-5 giờ tổng hợp file Excel từ Facebook Ads, Google Ads và CRM để tính ROAS/CAC. Dữ liệu thường bị trễ 2 ngày và hay sai công thức khi so sánh theo chiến dịch.',
      status: 'Chờ đánh giá',
      cls: 'warn',
      createdAt: '2026-04-12'
    },
    {
      id: 'REQ-12',
      title: 'Cổng theo dõi & cảnh báo gia hạn giấy phép kinh doanh chi nhánh',
      dept: 'Phòng Pháp chế',
      owner: 'Anh Quốc Bảo (Chuyên viên Pháp chế)',
      problem:
        'Công ty có 42 giấy phép con và chứng nhận đủ điều kiện tại 14 chi nhánh, hiện theo dõi rời rạc trên Google Sheet nên có nguy cơ trễ hạn gia hạn và bị phạt hành chính.',
      status: 'Đang làm rõ phạm vi',
      cls: 'info',
      createdAt: '2026-04-14'
    }
  ],
  projects: [
    {
      code: 'PRJ-01',
      name: 'Trợ lý AI tra cứu hợp đồng',
      dept: 'Phòng Pháp chế',
      coDepts: ['Ban Giám đốc'],
      template: 'standard',
      onHold: false,
      uiApproved: true,
      swimlaneApproved: true,
      signedOff: false,
      techLead: 'Nguyễn Minh Quân (Tech Lead)',
      deptLead: 'Lê Thu Hà (Trưởng phòng Pháp chế)',
      deadline: '2026-05-15',
      stageIdx: 5,
      status: 'Đang UAT nghiệm thu',
      statusClass: 'warn',
      waiting: 'Chờ Pháp chế ký UAT v1.0',
      waitingClass: 'warn',
      version: 'v1.0-rc2',
      archStack: 'React 19 · Node.js 26 · MySQL 8 · Qdrant Vector · OpenAI RAG',
      archCore: 'RAG Hybrid Search + Trích dẫn điều khoản theo trang + RBAC theo phòng ban',
      why: {
        problem:
          'Kho lưu trữ hơn 3.200 hợp đồng PDF scan khiến chuyên viên Pháp chế và Ban Giám đốc mất trung bình 35-45 phút để tìm lại một điều khoản phạt vi phạm hoặc thời hạn gia hạn.',
        solution:
          'Xây dựng trợ lý AI nội bộ hỗ trợ OCR, bóc tách metadata hợp đồng, hỏi đáp ngôn ngữ tự nhiên kèm trích dẫn chính xác số trang & đoạn gốc.',
        goal:
          'Giảm thời gian tra cứu hợp đồng xuống dưới 2 phút, độ chính xác trích dẫn >= 95% trên bộ 50 câu hỏi chuẩn của Phòng Pháp chế.'
      },
      swimlane: {
        user: [
          '1. Chuyên viên Pháp chế tải PDF hợp đồng mới lên cổng',
          '4. Đặt câu hỏi bằng tiếng Việt về điều khoản, rủi ro, hạn thanh toán',
          '6. Kiểm tra trích dẫn trang gốc và xác nhận kết quả UAT'
        ],
        sys: [
          '2. OCR tiếng Việt + phân đoạn điều khoản + gắn nhãn đối tác/hiệu lực',
          '3. Lập chỉ mục Vector & Full-text trong Qdrant + MySQL',
          '5. Truy xuất RAG Hybrid và trả câu trả lời kèm link highlight PDF'
        ],
        tech: [
          'Giám sát độ trễ truy vấn < 3.5 giây & log audit truy cập theo RBAC',
          'Kiểm thử hồi quy bộ 50 câu hỏi vàng trước mỗi lần cập nhật prompt',
          'Sao lưu mã hóa kho hợp đồng hằng đêm và kiểm soát quyền Ban Giám đốc'
        ]
      },
      wireframe: {
        title: 'Màn hình chính: Hỏi đáp AI & Đối chiếu PDF Song song',
        leftTitle: 'Khung Chat AI & Bộ lọc Hợp đồng',
        leftBody:
          'Ô tìm kiếm ngữ nghĩa + bộ lọc theo Đối tác, Loại hợp đồng, Trạng thái hiệu lực. Mỗi câu trả lời hiển thị thẻ nguồn [HĐ-2025-089 · Trang 4 · Điều 7.2] có thể bấm trực tiếp.',
        rightTitle: 'Trình xem PDF gốc & Highlight Điều khoản',
        rightBody:
          'Tự động cuộn tới đúng trang và tô sáng đoạn văn bản trích dẫn. Cho phép chuyên viên gắn cờ "Trích dẫn sai" để đẩy thẳng về hàng đợi cải thiện cho đội Công nghệ.'
      },
      erd: [
        {
          head: 'contracts (id, contract_code, partner_name, dept_id, effective_from, effective_to, status)',
          body: 'Lưu thông tin hồ sơ hợp đồng, phân quyền truy cập theo phòng ban và trạng thái hiệu lực.'
        },
        {
          head: 'contract_chunks (id, contract_id FK, page_no, clause_ref, content_text, vector_id)',
          body: 'Phân đoạn từng điều khoản sau OCR để truy xuất RAG chính xác tới số trang và số điều.'
        },
        {
          head: 'qa_audit_logs (id, user_id FK, question, answer_summary, cited_chunk_ids, feedback_flag, created_at)',
          body: 'Nhật ký toàn bộ lượt tra cứu, phản hồi độ chính xác và dấu vết kiểm toán bảo mật.'
        }
      ],
      idea: {
        version: 'v1.2 (Đã chốt)',
        rawIdea:
          'Muốn có một trợ lý AI giống ChatGPT nhưng chỉ đọc kho hợp đồng nội bộ của công ty, hỏi điều khoản nào phải chỉ ra đúng trang PDF để Pháp chế kiểm chứng nhanh, tuyệt đối không tự bịa nội dung.',
        preset: 'AI Knowledge & Document Assistant',
        activeBlocks: [
          'OCR tiếng Việt cho PDF scan',
          'RAG kèm trích dẫn bắt buộc',
          'Phân quyền xem theo Phòng ban & Ban Giám đốc',
          'Cảnh báo hợp đồng sắp hết hạn 30 ngày'
        ],
        feedbacks: [
          {
            author: 'Lê Thu Hà (Pháp chế)',
            note: 'Bắt buộc phải hiển thị số trang PDF và nút mở bản gốc, nếu không tìm thấy phải trả lời rõ là không có trong kho.'
          },
          {
            author: 'Ban Giám đốc',
            note: 'Cần tách riêng quyền xem hợp đồng M&A và hợp đồng nhân sự cấp cao.'
          }
        ],
        aiSummary:
          'Đã chuẩn hóa thành 4 tính năng cốt lõi v1.0: Kho hợp đồng có RBAC, Pipeline OCR+Indexing, Hỏi đáp RAG có trích dẫn bắt buộc, và Nhật ký đánh giá chất lượng câu trả lời.',
        approved: true
      },
      scope: [
        {
          id: 'F-01',
          name: 'Tải lên & OCR tự động hợp đồng PDF scan',
          ac: 'Hỗ trợ PDF tới 50MB; nhận diện tiếng Việt đạt >= 97% ký tự rõ nét; tự bóc tách mã HĐ và ngày hiệu lực.',
          ver: 'v1.0',
          uat: 'Đạt UAT'
        },
        {
          id: 'F-02',
          name: 'Hỏi đáp AI kèm trích dẫn điều khoản & highlight PDF',
          ac: '100% câu trả lời có nguồn trang/điều khoản; khi thiếu dữ liệu phải từ chối an toàn, không suy diễn.',
          ver: 'v1.0',
          uat: 'Đang kiểm thử'
        },
        {
          id: 'F-03',
          name: 'Phân quyền RBAC Pháp chế & Ban Giám đốc',
          ac: 'Tài khoản thường không thể truy xuất hoặc nhận trích dẫn từ hợp đồng gắn nhãn Mật/HĐQT.',
          ver: 'v1.0',
          uat: 'Đạt UAT'
        },
        {
          id: 'F-04',
          name: 'Cảnh báo hợp đồng sắp hết hạn qua Email/Dashboard',
          ac: 'Tự động gửi danh sách hợp đồng còn <= 30 ngày hiệu lực vào 08:00 sáng thứ Hai hằng tuần.',
          ver: 'v1.1',
          uat: 'Chưa UAT'
        }
      ],
      members: [
        { name: 'Nguyễn Minh Quân', role: 'Tech Lead / AI Architect', side: 'tech', perm: 'Admin' },
        { name: 'Trần Hoàng Nam', role: 'Backend & RAG Engineer', side: 'tech', perm: 'Edit' },
        { name: 'Phạm Khánh Linh', role: 'QA / UAT Coordinator', side: 'tech', perm: 'Edit' },
        { name: 'Lê Thu Hà', role: 'Trưởng phòng Pháp chế (PO)', side: 'dept', perm: 'Approve' },
        { name: 'Đặng Minh Tú', role: 'Đại diện Ban Giám đốc', side: 'dept', perm: 'Approve' }
      ],
      items: [
        {
          id: 'T-01',
          feature: 'F-01',
          sprint: 'Sprint 1',
          title: 'Xây dựng pipeline OCR tiếng Việt & tách đoạn theo điều khoản',
          assignee: 'Trần Hoàng Nam',
          side: 'tech',
          start: '2026-03-10',
          end: '2026-03-20',
          pts: 8,
          status: 'done',
          dep: ''
        },
        {
          id: 'T-02',
          feature: 'F-02',
          sprint: 'Sprint 2',
          title: 'Cài đặt Hybrid RAG + kiểm soát chống ảo giác (citation guard)',
          assignee: 'Nguyễn Minh Quân',
          side: 'tech',
          start: '2026-03-21',
          end: '2026-04-02',
          pts: 8,
          status: 'done',
          dep: 'T-01'
        },
        {
          id: 'T-03',
          feature: 'F-03',
          sprint: 'Sprint 2',
          title: 'Phân quyền RBAC lọc vector theo nhóm Pháp chế / Ban Giám đốc',
          assignee: 'Trần Hoàng Nam',
          side: 'tech',
          start: '2026-04-03',
          end: '2026-04-10',
          pts: 5,
          status: 'done',
          dep: 'T-02'
        },
        {
          id: 'T-04',
          feature: 'F-02',
          sprint: 'Sprint 3',
          title: 'Tối ưu tốc độ highlight PDF trang lớn (>80 trang)',
          assignee: 'Nguyễn Minh Quân',
          side: 'tech',
          start: '2026-04-11',
          end: '2026-04-18',
          pts: 5,
          status: 'review',
          dep: 'T-02'
        },
        {
          id: 'T-05',
          feature: 'F-02',
          sprint: 'Sprint 3',
          title: 'Nghiệm thu 50 câu hỏi chuẩn & ký biên bản UAT v1.0',
          assignee: 'Lê Thu Hà',
          side: 'dept',
          start: '2026-04-15',
          end: '2026-04-22',
          pts: 3,
          status: 'waiting',
          dep: 'T-04'
        },
        {
          id: 'T-06',
          feature: 'F-04',
          sprint: 'Sprint 4',
          title: 'Lập lịch cảnh báo hợp đồng sắp hết hạn 30 ngày',
          assignee: 'Trần Hoàng Nam',
          side: 'tech',
          start: '2026-04-23',
          end: '2026-04-30',
          pts: 3,
          status: 'backlog',
          dep: 'T-03'
        }
      ],
      docs: [
        {
          title: 'BRD - Đặc tả nghiệp vụ Trợ lý AI Hợp đồng',
          type: 'BRD',
          ver: 'v1.2',
          approver: 'Lê Thu Hà',
          status: 'Đã duyệt',
          cls: 'ok',
          pending: false
        },
        {
          title: 'Kiến trúc RAG & Ma trận phân quyền bảo mật RBAC',
          type: 'Tech Spec',
          ver: 'v1.1',
          approver: 'Đặng Minh Tú',
          status: 'Đã duyệt',
          cls: 'ok',
          pending: false
        },
        {
          title: 'Biên bản nghiệm thu UAT v1.0 (50 câu hỏi vàng)',
          type: 'UAT Sign-off',
          ver: 'v1.0',
          approver: 'Lê Thu Hà',
          status: 'Chờ ký UAT',
          cls: 'warn',
          pending: true
        }
      ],
      uat: [
        {
          id: 'UAT-01',
          desc: 'File PDF scan nghiêng 15 độ bị mất dòng cuối bảng phụ lục giá trị hợp đồng.',
          label: 'Bug nhỏ (Minor)',
          lCls: 'warn',
          action: 'Đã thêm bước tự động xoay thẳng trang (deskew) trong bản v1.0-rc2.'
        },
        {
          id: 'UAT-02',
          desc: 'Câu hỏi so sánh 2 phụ lục gia hạn cùng đối tác cần liệt kê rõ ngày hiệu lực từng bản.',
          label: 'Đang re-test',
          lCls: 'info',
          action: 'Chờ Pháp chế xác nhận lại trên 5 hồ sơ mẫu.'
        }
      ],
      releases: [
        {
          ver: 'v0.9-beta',
          desc: 'Triển khai môi trường Staging với 500 hợp đồng mẫu cho Pháp chế dùng thử.',
          st: 'Hoàn tất',
          cls: 'ok'
        },
        {
          ver: 'v1.0-rc2',
          desc: 'Bản ứng viên Go-Live: bổ sung deskew OCR, highlight PDF và audit log đầy đủ.',
          st: 'Đang UAT',
          cls: 'warn'
        }
      ],
      crs: [
        {
          id: 'CR-01',
          desc: 'Bổ sung xuất nhanh bảng tóm tắt rủi ro hợp đồng ra file Word (.docx) cho Ban Giám đốc.',
          impact: '+3 ngày dev, không ảnh hưởng mốc Go-Live v1.0 nếu đưa vào v1.1',
          target: 'v1.1',
          status: 'Chờ duyệt CR',
          pending: true
        }
      ],
      comments: [
        {
          author: 'Lê Thu Hà (Pháp chế)',
          time: 'Hôm nay · 09:20',
          tag: 'UAT',
          location: 'Kiểm thử › UAT-02',
          moduleId: 'uat',
          text: 'Team đã test xong 42/50 câu hỏi chuẩn, tỷ lệ trích dẫn đúng trang hiện đạt 96%. Sẽ hoàn tất 8 câu còn lại trước 16h chiều nay.'
        },
        {
          author: 'Nguyễn Minh Quân (Tech)',
          time: 'Hôm qua · 17:45',
          tag: 'Release',
          location: 'Phát hành › v1.0-rc2',
          moduleId: 'release',
          text: 'Đã đẩy bản v1.0-rc2 lên Staging, xử lý xong lỗi PDF scan bị nghiêng và giảm độ trễ phản hồi trung bình xuống 2.4 giây.'
        }
      ],
      report: {
        waitTech: 1,
        waitDept: 2,
        overdue: 0
      },
      logs: [
        '[15/04 09:20] Lê Thu Hà cập nhật tiến độ nghiệm thu UAT: đạt 42/50 câu hỏi chuẩn.',
        '[14/04 17:45] Nguyễn Minh Quân phát hành bản v1.0-rc2 lên môi trường UAT.',
        '[10/04 14:10] Đặng Minh Tú đã phê duyệt tài liệu Ma trận phân quyền bảo mật RBAC v1.1.',
        '[02/04 10:00] Hoàn thành Sprint 2 — Đạt mốc kiểm thử tích hợp Hybrid RAG.'
      ]
    },
    {
      code: 'PRJ-02',
      name: 'Cổng quản lý đơn hàng B2B',
      dept: 'Phòng Kinh doanh',
      coDepts: ['Phòng Kho', 'Phòng Kế toán'],
      template: 'standard',
      onHold: false,
      uiApproved: false,
      swimlaneApproved: true,
      signedOff: false,
      techLead: 'Vũ Đức Anh (Solution Architect)',
      deptLead: 'Trần Quốc Hưng (Giám đốc Kinh doanh B2B)',
      deadline: '2026-06-30',
      stageIdx: 2,
      status: 'Đang thiết kế UI & ERD',
      statusClass: 'info',
      waiting: 'Chờ Kinh doanh duyệt Wireframe',
      waitingClass: 'warn',
      version: 'v0.3-design',
      archStack: 'React 19 · Node.js 26 · MySQL 8 · Redis · ERP Webhook',
      archCore: 'Đặt hàng theo bảng giá bậc thang + Kiểm tra tồn kho realtime + Khóa hạn mức công nợ',
      why: {
        problem:
          'Hơn 180 đại lý B2B vẫn đặt hàng qua Zalo và file Excel gửi Sales, dẫn đến sai giá chiết khấu, trùng đơn hoặc giao hàng vượt hạn mức công nợ mà Kế toán không kịp chặn.',
        solution:
          'Xây dựng cổng đặt hàng B2B tự phục vụ cho đại lý, đồng bộ tồn kho từ Phòng Kho và kiểm tra hạn mức công nợ tự động với Phòng Kế toán trước khi xác nhận đơn.',
        goal:
          '80% đơn hàng B2B đi qua cổng trong 60 ngày sau Go-Live, giảm 90% lỗi nhập tay đơn hàng và rút ngắn thời gian xác nhận đơn từ 3 giờ xuống 5 phút.'
      },
      swimlane: {
        user: [
          '1. Đại lý B2B đăng nhập, chọn SKU và áp dụng bảng giá chiết khấu riêng',
          '4. Sales xem xét ngoại lệ chiết khấu (nếu vượt khung)',
          '6. Đại lý theo dõi trạng thái xuất kho và hóa đơn điện tử'
        ],
        sys: [
          '2. Kiểm tra tồn kho khả dụng theo kho khu vực (Phòng Kho)',
          '3. Kiểm tra hạn mức công nợ & nợ quá hạn (Phòng Kế toán)',
          '5. Phát hành lệnh xuất kho & đồng bộ công nợ sang ERP'
        ],
        tech: [
          'Thiết kế cơ chế giữ chỗ tồn kho (inventory lock 15 phút) tránh bán âm kho',
          'Xây dựng API đồng bộ 2 chiều với phần mềm Kế toán & WMS kho',
          'Chuẩn hóa phân quyền đại lý, Sales khu vực, Thủ kho và Kế toán công nợ'
        ]
      },
      wireframe: {
        title: 'Màn hình Tạo đơn nhanh B2B & Thanh trạng thái Tồn kho / Công nợ',
        leftTitle: 'Bảng đặt hàng nhanh theo SKU & Bậc chiết khấu',
        leftBody:
          'Cho phép đại lý nhập nhanh mã SKU hoặc tải file Excel đặt hàng; hiển thị tồn kho realtime từng kho và tự tính chiết khấu sản lượng.',
        rightTitle: 'Khung tóm tắt Hạn mức Công nợ & Phê duyệt',
        rightBody:
          'Hiển thị rõ hạn mức còn lại của đại lý, cảnh báo đỏ nếu đơn vượt trần công nợ để chuyển luồng duyệt nhanh cho Kế toán trưởng.'
      },
      erd: [
        {
          head: 'b2b_accounts (id, tax_code, company_name, price_tier_id, credit_limit, current_debt, sales_owner_id)',
          body: 'Hồ sơ đại lý B2B, bậc giá chiết khấu và hạn mức công nợ được Kế toán phê duyệt.'
        },
        {
          head: 'sales_orders (id, order_code, account_id FK, warehouse_id, total_amount, debt_check_status, order_status)',
          body: 'Đơn hàng B2B liên kết trực tiếp trạng thái giữ tồn kho và trạng thái duyệt công nợ.'
        },
        {
          head: 'order_items (id, order_id FK, sku_code, qty, unit_price, discount_rate, reserved_stock_id)',
          body: 'Chi tiết dòng hàng, giá bậc thang tại thời điểm đặt và mã giữ chỗ tồn kho.'
        }
      ],
      idea: {
        version: 'v1.1 (Đã chốt)',
        rawIdea:
          'Cho đại lý tự đặt hàng online như sàn thương mại nhưng phải giữ đúng chính sách giá riêng từng đại lý, kiểm tra được tồn kho thật và chặn đơn nếu nợ quá hạn.',
        preset: 'B2B Commerce & ERP Workflow',
        activeBlocks: [
          'Bảng giá riêng theo hạng đại lý',
          'Kiểm tra tồn kho đa kho realtime',
          'Chặn/duyệt ngoại lệ hạn mức công nợ',
          'Theo dõi vận đơn & hóa đơn VAT'
        ],
        feedbacks: [
          {
            author: 'Phòng Kho',
            note: 'Cần cơ chế giữ chỗ tồn kho tối đa 15 phút, quá hạn chưa xác nhận thì tự nhả hàng.'
          },
          {
            author: 'Phòng Kế toán',
            note: 'Đơn vượt hạn mức vẫn cho tạo nháp nhưng phải khóa nút xuất kho cho tới khi Kế toán duyệt.'
          }
        ],
        aiSummary:
          'Phạm vi v1.0 tập trung vào 3 trụ cột liên phòng ban: Đặt hàng B2B tự phục vụ (Kinh doanh), Giữ tồn kho realtime (Kho) và Kiểm soát hạn mức công nợ (Kế toán).',
        approved: true
      },
      scope: [
        {
          id: 'F-01',
          name: 'Cổng đặt hàng nhanh theo SKU & bảng giá đại lý',
          ac: 'Hiển thị đúng 100% giá theo bậc đại lý; hỗ trợ import Excel tối đa 500 dòng SKU trong < 3 giây.',
          ver: 'v1.0',
          uat: 'Chưa UAT'
        },
        {
          id: 'F-02',
          name: 'Đồng bộ tồn kho & giữ chỗ 15 phút với Phòng Kho',
          ac: 'Không phát sinh đơn bán âm kho khi 20 đại lý đặt cùng 1 SKU đồng thời.',
          ver: 'v1.0',
          uat: 'Chưa UAT'
        },
        {
          id: 'F-03',
          name: 'Kiểm tra hạn mức công nợ & luồng duyệt ngoại lệ Kế toán',
          ac: 'Tự động khóa xuất kho nếu tổng nợ > hạn mức; gửi thông báo duyệt 1 chạm cho Kế toán trưởng.',
          ver: 'v1.0',
          uat: 'Chưa UAT'
        }
      ],
      members: [
        { name: 'Vũ Đức Anh', role: 'Solution Architect', side: 'tech', perm: 'Admin' },
        { name: 'Nguyễn Thảo Nhi', role: 'UI/UX Designer & BA', side: 'tech', perm: 'Edit' },
        { name: 'Trần Quốc Hưng', role: 'Giám đốc Kinh doanh B2B (PO)', side: 'dept', perm: 'Approve' },
        { name: 'Phạm Văn Long', role: 'Trưởng bộ phận Kho vận', side: 'dept', perm: 'Approve' },
        { name: 'Hoàng Bích Ngọc', role: 'Kế toán Công nợ', side: 'dept', perm: 'Approve' }
      ],
      items: [
        {
          id: 'T-01',
          feature: 'F-01',
          sprint: 'Sprint 1',
          title: 'Hoàn thiện lưu đồ Swimlane liên phòng ban Kinh doanh - Kho - Kế toán',
          assignee: 'Nguyễn Thảo Nhi',
          side: 'tech',
          start: '2026-04-01',
          end: '2026-04-08',
          pts: 5,
          status: 'done',
          dep: ''
        },
        {
          id: 'T-02',
          feature: 'F-01',
          sprint: 'Sprint 1',
          title: 'Thiết kế Wireframe màn hình đặt hàng nhanh & duyệt hạn mức',
          assignee: 'Nguyễn Thảo Nhi',
          side: 'tech',
          start: '2026-04-09',
          end: '2026-04-16',
          pts: 5,
          status: 'waiting',
          dep: 'T-01'
        },
        {
          id: 'T-03',
          feature: 'F-02',
          sprint: 'Sprint 2',
          title: 'Thiết kế ERD & đặc tả API đồng bộ tồn kho WMS',
          assignee: 'Vũ Đức Anh',
          side: 'tech',
          start: '2026-04-12',
          end: '2026-04-20',
          pts: 8,
          status: 'doing',
          dep: 'T-01'
        },
        {
          id: 'T-04',
          feature: 'F-03',
          sprint: 'Sprint 2',
          title: 'Cung cấp bộ quy tắc tính hạn mức & nợ quá hạn chuẩn',
          assignee: 'Hoàng Bích Ngọc',
          side: 'dept',
          start: '2026-04-14',
          end: '2026-04-19',
          pts: 3,
          status: 'blocked',
          dep: ''
        },
        {
          id: 'T-05',
          feature: 'F-02',
          sprint: 'Sprint 3',
          title: 'Xây dựng dịch vụ Inventory Lock bằng Redis Transaction',
          assignee: 'Vũ Đức Anh',
          side: 'tech',
          start: '2026-04-22',
          end: '2026-05-02',
          pts: 8,
          status: 'backlog',
          dep: 'T-03'
        }
      ],
      docs: [
        {
          title: 'Lưu đồ nghiệp vụ Swimlane (Kinh doanh - Kho - Kế toán)',
          type: 'Swimlane',
          ver: 'v1.0',
          approver: 'Trần Quốc Hưng',
          status: 'Đã duyệt',
          cls: 'ok',
          pending: false
        },
        {
          title: 'Wireframe Cổng đặt hàng B2B & Màn hình duyệt công nợ',
          type: 'Wireframe',
          ver: 'v0.3',
          approver: 'Trần Quốc Hưng',
          status: 'Chờ duyệt UI',
          cls: 'warn',
          pending: true
        },
        {
          title: 'Đặc tả tích hợp API Tồn kho WMS & Công nợ ERP',
          type: 'Tech Spec',
          ver: 'v0.2',
          approver: 'Phạm Văn Long',
          status: 'Đang soạn thảo',
          cls: 'info',
          pending: true
        }
      ],
      uat: [],
      releases: [
        {
          ver: 'v0.3-design',
          desc: 'Bản thiết kế tương tác Wireframe & mô hình dữ liệu ERD lõi.',
          st: 'Đang review',
          cls: 'info'
        }
      ],
      crs: [],
      comments: [
        {
          author: 'Nguyễn Thảo Nhi (UI/UX)',
          time: 'Hôm nay · 10:05',
          tag: 'Wireframe',
          location: 'Thiết kế › Wireframe v0.3',
          moduleId: 'design',
          text: 'Đã gửi bản Wireframe v0.3 có bổ sung cột tồn kho theo 3 miền Bắc-Trung-Nam, nhờ anh Hưng chốt để team chuyển sang code.'
        },
        {
          author: 'Hoàng Bích Ngọc (Kế toán)',
          time: 'Hôm qua · 16:30',
          tag: 'Blocked',
          location: 'Công việc › T-04',
          moduleId: 'tasks',
          text: 'Đang chờ Kế toán trưởng xác nhận lại ngưỡng ân hạn 5 ngày cho nhóm đại lý hạng Kim Cương trước khi chốt bảng quy tắc.'
        }
      ],
      report: {
        waitTech: 1,
        waitDept: 2,
        overdue: 1
      },
      logs: [
        '[15/04 10:05] Nguyễn Thảo Nhi gửi Wireframe v0.3 chờ Phòng Kinh doanh phê duyệt.',
        '[14/04 16:30] Task T-04 bị chặn (Blocked) do chờ xác nhận quy tắc ân hạn công nợ đại lý Kim Cương.',
        '[08/04 15:00] Trần Quốc Hưng và Phòng Kho đã ký duyệt lưu đồ Swimlane v1.0.'
      ]
    },
    {
      code: 'PRJ-04',
      name: 'Tự động hóa đối soát công nợ',
      dept: 'Phòng Kế toán',
      coDepts: [],
      template: 'quick',
      onHold: false,
      uiApproved: true,
      swimlaneApproved: true,
      signedOff: false,
      techLead: 'Bùi Thanh Tùng (Automation Engineer)',
      deptLead: 'Ngô Minh Châu (Kế toán trưởng)',
      deadline: '2026-04-30',
      stageIdx: 4,
      status: 'Đang xây dựng & Kiểm thử nhanh',
      statusClass: 'info',
      waiting: 'Đang chạy đối soát thử tháng 03',
      waitingClass: 'info',
      version: 'v0.8-beta',
      archStack: 'Node.js 26 · Python Pandas · MySQL 8 · Bank SFTP',
      archCore: 'Khớp sao kê ngân hàng tự động theo mã hóa đơn + Bảng chênh lệch 1 màn hình',
      why: {
        problem:
          'Cuối mỗi tuần Kế toán phải dò tay hơn 1.500 dòng sao kê từ 3 ngân hàng với sổ công nợ ERP, tốn 2 ngày công và dễ bỏ sót giao dịch chuyển khoản ghi sai cú pháp.',
        solution:
          'Tự động đọc file sao kê ngân hàng, chuẩn hóa nội dung chuyển khoản bằng quy tắc fuzzy-matching và xuất bảng đối soát phân loại Khớp 100% / Cần rà soát.',
        goal:
          'Tự động khớp tối thiểu 92% giao dịch ngay lần chạy đầu tiên, rút ngắn thời gian đối soát cuối tuần từ 16 giờ xuống còn 45 phút.'
      },
      swimlane: {
        user: [
          '1. Kế toán tải sao kê 3 ngân hàng (Excel/CSV) vào công cụ',
          '4. Rà soát nhanh danh sách ~8% giao dịch chưa khớp tự động',
          '5. Bấm xuất file hạch toán chuẩn để nạp vào ERP'
        ],
        sys: [
          '2. Chuẩn hóa cột dữ liệu và bóc tách mã hóa đơn/mã khách hàng',
          '3. Đối chiếu số tiền & hạn thanh toán với sổ công nợ ERP'
        ],
        tech: [
          'Cập nhật bộ regex/fuzzy rule cho các cú pháp chuyển khoản đặc thù',
          'Đảm bảo đối soát 5.000 dòng sao kê trong dưới 10 giây, lưu log không sửa xóa'
        ]
      },
      wireframe: {
        title: 'Màn hình Đối soát 1-Chạm & Xử lý Giao dịch Lệch',
        leftTitle: 'Khu vực Tải sao kê & Chỉ số Tỷ lệ khớp',
        leftBody:
          'Kéo thả file sao kê Vietcombank, Techcombank, BIDV; hiển thị tức thì 3 thẻ số: Khớp tự động, Lệch số tiền, Thiếu mã hóa đơn.',
        rightTitle: 'Bảng gợi ý khớp thông minh',
        rightBody:
          'Với giao dịch sai cú pháp, hệ thống gợi ý top 3 hóa đơn cùng số tiền/tên công ty để Kế toán bấm "Khớp" chỉ trong 1 cú click.'
      },
      erd: [
        {
          head: 'bank_statements (id, bank_code, txn_date, amount, description_raw, parsed_invoice_code, match_status)',
          body: 'Lưu từng giao dịch sao kê đã chuẩn hóa và trạng thái khớp công nợ.'
        },
        {
          head: 'reconciliation_batches (id, period_label, total_txns, auto_matched_pct, created_by, exported_at)',
          body: 'Quản lý từng đợt đối soát theo tuần/tháng để phục vụ kiểm toán nội bộ.'
        }
      ],
      idea: {
        version: 'v1.0 (Quick Track)',
        rawIdea:
          'Cần một công cụ nội bộ gọn nhẹ để Kế toán thả file sao kê 3 ngân hàng vào là tự khớp công nợ, chỉ lọc ra các dòng lệch để người kiểm tra.',
        preset: 'Quick Automation Tool',
        activeBlocks: [
          'Đọc mẫu sao kê 3 ngân hàng',
          'Fuzzy matching mã hóa đơn',
          'Xuất file Excel nhập ERP'
        ],
        feedbacks: [
          {
            author: 'Ngô Minh Châu (Kế toán)',
            note: 'Cần xử lý trường hợp khách hàng chuyển gộp 1 lần cho 2-3 hóa đơn liên tiếp.'
          }
        ],
        aiSummary:
          'Triển khai theo mẫu Dự án nhanh (Quick Track) trong 3 tuần: tập trung xử lý 3 mẫu sao kê chính, hỗ trợ khớp đơn lẻ và gợi ý khớp gộp hóa đơn.',
        approved: true
      },
      scope: [
        {
          id: 'F-01',
          name: 'Import & chuẩn hóa sao kê Vietcombank, Techcombank, BIDV',
          ac: 'Đọc đúng 100% cột ngày, số tiền, nội dung cho cả file .xlsx và .csv; báo lỗi rõ dòng sai định dạng.',
          ver: 'v1.0',
          uat: 'Đạt UAT'
        },
        {
          id: 'F-02',
          name: 'Thuật toán tự khớp hóa đơn & gợi ý chuyển khoản gộp',
          ac: 'Tỷ lệ khớp tự động >= 92% trên tập dữ liệu sao kê tháng 03/2026 (1.620 giao dịch).',
          ver: 'v1.0',
          uat: 'Đang kiểm thử'
        }
      ],
      members: [
        { name: 'Bùi Thanh Tùng', role: 'Automation Engineer', side: 'tech', perm: 'Admin' },
        { name: 'Ngô Minh Châu', role: 'Kế toán trưởng (PO)', side: 'dept', perm: 'Approve' },
        { name: 'Lý Hoài An', role: 'Kế toán thanh toán', side: 'dept', perm: 'Edit' }
      ],
      items: [
        {
          id: 'T-01',
          feature: 'F-01',
          sprint: 'Sprint 1',
          title: 'Xây dựng parser chuẩn hóa sao kê 3 ngân hàng chính',
          assignee: 'Bùi Thanh Tùng',
          side: 'tech',
          start: '2026-04-02',
          end: '2026-04-08',
          pts: 5,
          status: 'done',
          dep: ''
        },
        {
          id: 'T-02',
          feature: 'F-02',
          sprint: 'Sprint 1',
          title: 'Cài đặt thuật toán fuzzy-matching & gợi ý khớp gộp hóa đơn',
          assignee: 'Bùi Thanh Tùng',
          side: 'tech',
          start: '2026-04-09',
          end: '2026-04-17',
          pts: 8,
          status: 'doing',
          dep: 'T-01'
        },
        {
          id: 'T-03',
          feature: 'F-02',
          sprint: 'Sprint 2',
          title: 'Chạy thử nghiệm trên bộ sao kê thật tháng 03/2026',
          assignee: 'Lý Hoài An',
          side: 'dept',
          start: '2026-04-18',
          end: '2026-04-23',
          pts: 3,
          status: 'backlog',
          dep: 'T-02'
        }
      ],
      docs: [
        {
          title: 'Phiếu phạm vi nhanh (Quick Brief) - Đối soát công nợ',
          type: 'Quick Brief',
          ver: 'v1.0',
          approver: 'Ngô Minh Châu',
          status: 'Đã duyệt',
          cls: 'ok',
          pending: false
        }
      ],
      uat: [
        {
          id: 'UAT-01',
          desc: 'Giao dịch chuyển khoản gộp 3 hóa đơn có phí chuyển tiền bị lệch 11.000đ cần hiển thị cảnh báo phí ngân hàng.',
          label: 'Cải tiến UX',
          lCls: 'info',
          action: 'Đang bổ sung ngưỡng dung sai phí ngân hàng <= 22.000đ.'
        }
      ],
      releases: [
        {
          ver: 'v0.8-beta',
          desc: 'Chạy thử nghiệm nội bộ trên dữ liệu sao kê tháng 03/2026 (đạt 93.4% tự khớp).',
          st: 'Đang thử nghiệm',
          cls: 'info'
        }
      ],
      crs: [],
      comments: [
        {
          author: 'Bùi Thanh Tùng (Tech)',
          time: 'Hôm nay · 11:15',
          tag: 'Benchmark',
          location: 'Tổng quan › Chức năng F-02',
          moduleId: 'overview',
          text: 'Chạy thử trên 1.620 dòng sao kê tháng 03 đạt tỷ lệ tự khớp 93.4% trong 4.2 giây. Đang tinh chỉnh thêm ca chuyển gộp có trừ phí ngân hàng.'
        }
      ],
      report: {
        waitTech: 1,
        waitDept: 0,
        overdue: 0
      },
      logs: [
        '[15/04 11:15] Bùi Thanh Tùng chạy benchmark v0.8-beta: tự khớp 93.4% sao kê tháng 03.',
        '[08/04 16:00] Hoàn thành parser chuẩn hóa sao kê Vietcombank, Techcombank, BIDV.',
        '[01/04 09:00] Ngô Minh Châu phê duyệt Quick Brief v1.0 — Khởi chạy luồng Quick Track.'
      ]
    }
  ],
  warRoomThreads: [
    {
      id: 'WR-01',
      projectCode: 'PRJ-01',
      projectName: 'Trợ lý AI tra cứu hợp đồng',
      title: 'Cảnh báo trễ mốc UAT v1.0 & Lỗi OCR bảng phụ lục scan nghiêng',
      severity: 'critical',
      status: 'open',
      raisedBy: 'Pulse AI (SLA Monitor)',
      createdAt: '15/04 09:35',
      suggestedAction: 'create_task',
      resolvedBy: null,
      resolvedAt: null,
      executedAction: null,
      messages: [
        {
          id: 'WR01-M1',
          agentId: 'pulse',
          sender: 'Pulse AI',
          role: 'Giám sát SLA & Rủi ro',
          time: '15/04 09:35',
          isHuman: false,
          text: 'Phát hiện PRJ-01 còn 8/50 câu hỏi UAT chưa chốt và tồn tại lỗi UAT-01 (PDF scan nghiêng 15 độ bị sót dòng cuối phụ lục). Nếu không xử lý dứt điểm trong 48h, mốc ký nghiệm thu UAT v1.0 với Phòng Pháp chế có nguy cơ trễ 4 ngày.'
        },
        {
          id: 'WR01-M2',
          agentId: 'ba_sa',
          sender: 'BA / SA AI',
          role: 'Nghiệp vụ & Kiến trúc',
          time: '15/04 09:35',
          isHuman: false,
          text: 'Đã đối chiếu AC của F-01 & F-02: độ chính xác nhận diện bảng giá trị hợp đồng bắt buộc >= 97%. Bước deskew OCR trong v1.0-rc2 cần bổ sung kiểm tra biên lề dưới trước khi cắt chunk để tránh mất dòng tổng.'
        },
        {
          id: 'WR01-M3',
          agentId: 'planner',
          sender: 'Planner AI',
          role: 'Điều phối Sprint & Gantt',
          time: '15/04 09:36',
          isHuman: false,
          text: 'Đề xuất tạo ngay 01 task ưu tiên (Hotfix OCR Margin & Re-test 8 câu vàng) giao Nguyễn Minh Quân (Tech Lead) hoàn tất trong 2 ngày, song song giữ lịch ký UAT với chị Lê Thu Hà trước 15/05.'
        },
        {
          id: 'WR01-M4',
          agentId: 'scope',
          sender: 'Scope Guard AI',
          role: 'Kiểm soát Phạm vi & CR',
          time: '15/04 09:36',
          isHuman: false,
          text: 'Xác nhận đây là lỗi nằm trong phạm vi AC của v1.0 (không phải CR). Khuyến nghị Ban quản lý bấm "Tạo Task xử lý ngay" để đẩy thẳng vào Kanban & Gantt.'
        }
      ]
    },
    {
      id: 'WR-02',
      projectCode: 'PRJ-02',
      projectName: 'Cổng quản lý đơn hàng B2B',
      title: 'Quyết định phạm vi: Bổ sung cơ chế ân hạn công nợ đại lý Kim Cương & duyệt đa cấp',
      severity: 'high',
      status: 'open',
      raisedBy: 'Scope Guard AI',
      createdAt: '15/04 10:15',
      suggestedAction: 'create_cr',
      resolvedBy: null,
      resolvedAt: null,
      executedAction: null,
      messages: [
        {
          id: 'WR02-M1',
          agentId: 'pulse',
          sender: 'Pulse AI',
          role: 'Giám sát SLA & Rủi ro',
          time: '15/04 10:15',
          isHuman: false,
          text: 'Task T-04 tại PRJ-02 đang bị Blocked do Phòng Kế toán đề xuất thêm quy tắc ân hạn 5 ngày riêng cho đại lý hạng Kim Cương kèm luồng duyệt 2 cấp ngoài thiết kế Wireframe v0.3.'
        },
        {
          id: 'WR02-M2',
          agentId: 'ba_sa',
          sender: 'BA / SA AI',
          role: 'Nghiệp vụ & Kiến trúc',
          time: '15/04 10:15',
          isHuman: false,
          text: 'Nếu bổ sung duyệt công nợ 2 cấp ngay vào v1.0 sẽ phải mở rộng bảng sales_orders, thêm ma trận phân quyền ngoại lệ và cập nhật lại API đồng bộ ERP (+5 ngày thiết kế & dev).'
        },
        {
          id: 'WR02-M3',
          agentId: 'planner',
          sender: 'Planner AI',
          role: 'Điều phối Sprint & Gantt',
          time: '15/04 10:16',
          isHuman: false,
          text: 'Để không kéo lùi lịch duyệt Wireframe v0.3 và Sprint 2 của Vũ Đức Anh, nên giữ luồng duyệt 1 chạm cho v1.0 (chốt deadline 30/06) và tách quy tắc ân hạn đa cấp sang gói phát hành kế tiếp.'
        },
        {
          id: 'WR02-M4',
          agentId: 'scope',
          sender: 'Scope Guard AI',
          role: 'Kiểm soát Phạm vi & CR',
          time: '15/04 10:16',
          isHuman: false,
          text: 'Yêu cầu duyệt đa cấp vượt ngoài BRD v1.0 đã chốt. Khuyến nghị bấm "Tạo CR sang V2" để ghi nhận chính thức vào danh sách Change Request của PRJ-02 và mở khóa ngay Sprint hiện tại.'
        }
      ]
    }
  ]
};

export const AI_PROVIDER_PRESETS = {
  gemini: {
    id: 'gemini',
    label: 'Google Gemini',
    hint: 'Tốc độ cao, cửa sổ ngữ cảnh 1M token, tối ưu chi phí cho tiếng Việt.',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    kind: 'gemini',
    models: [
      { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash', tier: 'cheap', context: '1M', enabled: true },
      { id: 'gemini-2.5-pro', name: 'Gemini 2.5 Pro', tier: 'reasoning', context: '1M', enabled: true },
      { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash', tier: 'cheap', context: '1M', enabled: false }
    ]
  },
  openai: {
    id: 'openai',
    label: 'OpenAI',
    hint: 'Ổn định cho phân tích nghiệp vụ, chuẩn hóa JSON và dự phòng đa mô hình.',
    baseUrl: 'https://api.openai.com/v1',
    kind: 'openai',
    models: [
      { id: 'gpt-4o-mini', name: 'GPT-4o mini', tier: 'cheap', context: '128K', enabled: true },
      { id: 'gpt-4o', name: 'GPT-4o', tier: 'standard', context: '128K', enabled: true },
      { id: 'o3-mini', name: 'o3-mini (Reasoning)', tier: 'reasoning', context: '200K', enabled: false }
    ]
  },
  anthropic: {
    id: 'anthropic',
    label: 'Anthropic Claude',
    hint: 'Mạnh về viết đặc tả BRD/AC, phản biện kiến trúc và phân tích tài liệu dài.',
    baseUrl: 'https://api.anthropic.com/v1',
    kind: 'anthropic',
    models: [
      { id: 'claude-3-5-haiku-latest', name: 'Claude 3.5 Haiku', tier: 'cheap', context: '200K', enabled: true },
      { id: 'claude-3-7-sonnet-latest', name: 'Claude 3.7 Sonnet', tier: 'standard', context: '200K', enabled: true },
      { id: 'claude-sonnet-4-20250514', name: 'Claude Sonnet 4', tier: 'reasoning', context: '200K', enabled: false }
    ]
  },
  openrouter: {
    id: 'openrouter',
    label: 'OpenRouter (Đa nhà cung cấp)',
    hint: 'Một API Key gọi nhiều mô hình (Gemini, Claude, GPT, DeepSeek) qua chuẩn OpenAI.',
    baseUrl: 'https://openrouter.ai/api/v1',
    kind: 'openai_compat',
    models: [
      { id: 'google/gemini-2.5-flash', name: 'Gemini 2.5 Flash (OR)', tier: 'cheap', context: '1M', enabled: true },
      { id: 'anthropic/claude-3.7-sonnet', name: 'Claude 3.7 Sonnet (OR)', tier: 'standard', context: '200K', enabled: true },
      { id: 'deepseek/deepseek-r1', name: 'DeepSeek R1 (OR)', tier: 'reasoning', context: '128K', enabled: false }
    ]
  },
  custom: {
    id: 'custom',
    label: 'OpenAI-Compatible (Tùy chỉnh)',
    hint: 'Kết nối cổng proxy doanh nghiệp, Azure OpenAI, vLLM hoặc Gateway tương thích chuẩn OpenAI.',
    baseUrl: '',
    kind: 'openai_compat',
    models: [
      { id: 'gpt-4o-mini', name: 'Custom Fast Model', tier: 'cheap', context: '128K', enabled: true },
      { id: 'qwen2.5-72b-instruct', name: 'Qwen 2.5 72B Instruct', tier: 'standard', context: '128K', enabled: false }
    ]
  }
};

export function defaultAiConfig() {
  return {
    provider: 'auto',
    model: 'gemini-2.5-flash',
    temperature: 0.4,
    geminiKey: '',
    openaiKey: '',
    customBaseUrl: '',
    customKey: ''
  };
}

export function defaultAiProviders() {
  return [
    {
      id: 'prov_gemini_main',
      name: 'Google Gemini (Chính)',
      preset: 'gemini',
      kind: 'gemini',
      baseUrl: AI_PROVIDER_PRESETS.gemini.baseUrl,
      apiKey: String(process.env.GEMINI_API_KEY || '').trim(),
      enabled: true,
      monthlyBudgetVnd: 2000000,
      usedMonthVnd: 18400,
      models: structuredClone(AI_PROVIDER_PRESETS.gemini.models),
      customModels: [],
      lastTestOk: null,
      lastTestMessage: '',
      lastTestedAt: null,
      modelsSyncedAt: '2026-04-15 09:00'
    },
    {
      id: 'prov_openai_main',
      name: 'OpenAI (Dự phòng)',
      preset: 'openai',
      kind: 'openai',
      baseUrl: AI_PROVIDER_PRESETS.openai.baseUrl,
      apiKey: String(process.env.OPENAI_API_KEY || '').trim(),
      enabled: true,
      monthlyBudgetVnd: 3000000,
      usedMonthVnd: 6200,
      models: structuredClone(AI_PROVIDER_PRESETS.openai.models),
      customModels: [],
      lastTestOk: null,
      lastTestMessage: '',
      lastTestedAt: null,
      modelsSyncedAt: '2026-04-15 09:00'
    }
  ];
}

export function defaultAiLimits() {
  return {
    maxRepairRounds: 3,
    sessionBudgetVnd: 15000,
    monthThresholdVnd: 2000000,
    perRunThresholdVnd: 5000
  };
}

export function defaultAiUsage() {
  const ym = new Date().toISOString().slice(0, 7);
  return [
    {
      id: 'USG-001',
      at: `${ym}-14 09:15`,
      projectCode: 'PRJ-01',
      agentId: 'ba_sa',
      agentName: 'AI BA & Kiến trúc',
      providerId: 'prov_gemini_main',
      providerName: 'Google Gemini (Chính)',
      model: 'gemini-2.5-pro',
      engineMode: 'gemini',
      tokensIn: 2480,
      tokensOut: 690,
      costVnd: 9200,
      action: 'Rà soát tiêu chí AC & ERD kho hợp đồng RAG'
    },
    {
      id: 'USG-002',
      at: `${ym}-14 14:30`,
      projectCode: 'PRJ-01',
      agentId: 'qa',
      agentName: 'AI Kiểm thử',
      providerId: 'prov_gemini_main',
      providerName: 'Google Gemini (Chính)',
      model: 'gemini-2.5-flash',
      engineMode: 'gemini',
      tokensIn: 1850,
      tokensOut: 520,
      costVnd: 2100,
      action: 'Sinh kịch bản kiểm thử UAT 50 câu hỏi vàng'
    },
    {
      id: 'USG-003',
      at: `${ym}-15 08:45`,
      projectCode: 'PRJ-02',
      agentId: 'scope',
      agentName: 'AI Phạm vi & CR',
      providerId: 'prov_gemini_main',
      providerName: 'Google Gemini (Chính)',
      model: 'gemini-2.5-pro',
      engineMode: 'gemini',
      tokensIn: 2120,
      tokensOut: 580,
      costVnd: 7100,
      action: 'Thẩm định CR cơ chế ân hạn công nợ đại lý Kim Cương'
    },
    {
      id: 'USG-004',
      at: `${ym}-15 10:20`,
      projectCode: 'PRJ-02',
      agentId: 'planner',
      agentName: 'AI Lập kế hoạch',
      providerId: 'prov_openai_main',
      providerName: 'OpenAI (Dự phòng)',
      model: 'gpt-4o-mini',
      engineMode: 'openai',
      tokensIn: 1640,
      tokensOut: 490,
      costVnd: 6200,
      action: 'Phân tích đường găng Gantt & tháo gỡ task T-04 Blocked'
    }
  ];
}

function buildRoleWithHistory(cfg) {
  const systemPrompt = `${cfg.persona}\n\n${cfg.instructions}`.trim();
  return {
    ...cfg,
    disabledTools: Array.isArray(cfg.disabledTools) ? cfg.disabledTools : [],
    active: cfg.active !== false,
    isDefault: true,
    systemPrompt,
    history: [
      {
        version: 1,
        summary: 'Khởi tạo mặc định',
        by: 'Hệ thống',
        at: '2026-04-15 09:00',
        name: cfg.name,
        title: cfg.title,
        traits: [...cfg.traits],
        persona: cfg.persona,
        instructions: cfg.instructions
      }
    ],
    imports: []
  };
}

export function defaultAiRoles() {
  return [
    buildRoleWithHistory({
      id: 'presenter',
      name: 'AI Thuyết trình',
      short: 'Thuyết trình',
      role: 'Phân tích ý tưởng, biểu đồ ROI & trình bày trực quan',
      goal: 'Chuyển hóa ý tưởng nghiệp vụ thành đề xuất giá trị rõ số liệu ROI và khung slide thuyết phục Ban Giám đốc.',
      switchable: true,
      tier: 'standard',
      ...structuredClone(EXPERT_ROLE_UPGRADES.presenter),
      primaryModel: { providerId: 'prov_gemini_main', model: 'gemini-2.5-flash' },
      fallbackModel: { providerId: 'prov_openai_main', model: 'gpt-4o-mini' },
      skills: structuredClone(EXPERT_PLAYBOOKS_BY_ROLE.presenter),
      lessons: [
        {
          id: 'ls_presenter_1',
          text: 'Khi trình bày với Ban Giám đốc, luôn đặt con số giờ công tiết kiệm hoặc rủi ro tránh được lên câu đầu tiên trước khi mô tả công nghệ.',
          source: 'manual',
          active: true,
          at: '2026-04-15 09:00'
        }
      ],
      docs: [
        {
          id: 'doc_presenter_1',
          title: 'Khung Pitching 3 Slide chuẩn QLDA',
          body: 'Slide 1: Nỗi đau & Chi phí hiện trạng (giờ công/lỗi/trễ hạn).\nSlide 2: Giải pháp MVP v1.0 & Luồng vận hành chính.\nSlide 3: Lộ trình Go-Live, Cam kết KPI & Điểm cần phê duyệt.',
          at: '2026-04-15 09:00'
        }
      ],
      pipelineStages: ['Tiếp nhận yêu cầu', 'Ý tưởng & Phác thảo'],
      tools: ['generate_slide_deck', 'update_idea_brief', 'add_idea_feedback'],
      disabledTools: [],
      quickPrompts: [
        'Tóm tắt ý tưởng và ước tính ROI dự án này để trình Ban Giám đốc',
        'Đề xuất khung 3 slide thuyết trình giá trị Go-Live cho phòng ban',
        'So sánh hiệu quả đầu tư của các dự án đang mở trong danh mục'
      ]
    }),
    buildRoleWithHistory({
      id: 'ba_sa',
      name: 'AI BA & Kiến trúc',
      short: 'BA & Kiến trúc',
      role: 'Chức năng, AC, Wireframe, Swimlane & ERD',
      goal: 'Đảm bảo 100% tính năng có tiêu chí nghiệm thu (AC) đo lường được và thiết kế ERD/RBAC nhất quán, không phát sinh lỗi hồi quy.',
      switchable: false,
      tier: 'reasoning',
      ...structuredClone(EXPERT_ROLE_UPGRADES.ba_sa),
      primaryModel: { providerId: 'prov_gemini_main', model: 'gemini-2.5-pro' },
      fallbackModel: { providerId: 'prov_openai_main', model: 'gpt-4o-mini' },
      skills: structuredClone(EXPERT_PLAYBOOKS_BY_ROLE.ba_sa),
      lessons: [
        {
          id: 'ls_basa_1',
          text: 'Các dự án liên phòng ban (như Kinh doanh - Kho - Kế toán) bắt buộc phải có bước khóa trạng thái trung gian (lock/pending) trong ERD để tránh tranh chấp dữ liệu.',
          source: 'manual',
          active: true,
          at: '2026-04-15 09:00'
        },
        {
          id: 'ls_basa_2',
          text: 'Luôn kiểm tra quyền xem dữ liệu mật (Pháp chế, Ban Giám đốc) ngay ở tầng truy vấn dữ liệu, không chỉ ẩn ở giao diện.',
          source: 'manual',
          active: true,
          at: '2026-04-15 09:00'
        }
      ],
      docs: [
        {
          id: 'doc_basa_1',
          title: 'Checklist Rà soát Thiết kế trước khi Code',
          body: '1. Swimlane đã chốt giữa các phòng ban liên quan.\n2. Wireframe màn hình chính đã được PO duyệt.\n3. ERD có đầy đủ FK, index cho trường tra cứu và bảng audit_logs.\n4. Mỗi chức năng v1.0 đều có AC đo lường được.',
          at: '2026-04-15 09:00'
        }
      ],
      pipelineStages: ['Ý tưởng & Phác thảo', 'Phân tích & Thiết kế'],
      tools: [
        'upsert_features',
        'delete_feature',
        'update_swimlane',
        'update_wireframe',
        'upsert_erd_tables',
        'upsert_use_cases',
        'upsert_activity',
        'upsert_sequence',
        'upsert_architecture',
        'create_document'
      ],
      disabledTools: [],
      quickPrompts: [
        'Rà soát tiêu chí AC và bảng ERD hiện tại của dự án xem có thiếu sót gì không',
        'Đề xuất bổ sung phân quyền RBAC và bảng audit log cho chức năng mới',
        'Phân tích tác động kiến trúc nếu mở rộng quy trình liên phòng ban'
      ]
    }),
    buildRoleWithHistory({
      id: 'planner',
      name: 'AI Lập kế hoạch',
      short: 'Lập kế hoạch',
      role: 'Sprint, Đầu việc, Phụ thuộc & Biểu đồ Gantt',
      goal: 'Giữ nhịp Sprint ổn định, phát hiện sớm điểm tắc đường găng và đề xuất phương án tháo gỡ task Blocked trước khi trễ hạn.',
      switchable: true,
      tier: 'standard',
      ...structuredClone(EXPERT_ROLE_UPGRADES.planner),
      primaryModel: { providerId: 'prov_gemini_main', model: 'gemini-2.5-flash' },
      fallbackModel: { providerId: 'prov_openai_main', model: 'gpt-4o-mini' },
      skills: structuredClone(EXPERT_PLAYBOOKS_BY_ROLE.planner),
      lessons: [
        {
          id: 'ls_planner_1',
          text: 'Các đầu việc phụ thuộc dữ liệu hoặc quy tắc từ phòng ban (`side: dept`) phải được đặt mốc hoàn thành sớm hơn ít nhất 3 ngày so với task code phụ thuộc.',
          source: 'manual',
          active: true,
          at: '2026-04-15 09:00'
        }
      ],
      docs: [
        {
          id: 'doc_planner_1',
          title: 'Quy tắc Điều phối Sprint QLDA',
          body: '- Không nhồi quá 20 story points/tuần cho 1 kỹ sư.\n- Task Blocked > 24h tự động gắn cờ ưu tiên xử lý.\n- Mọi thay đổi chèn vào Sprint đang chạy cần có đánh đổi hoặc CR.',
          at: '2026-04-15 09:00'
        }
      ],
      pipelineStages: ['Lập kế hoạch & Sprint'],
      tools: [
        'create_tasks',
        'update_tasks',
        'delete_tasks',
        'rebalance_sprint',
        'update_project_schedule',
        'upsert_raci'
      ],
      disabledTools: [],
      quickPrompts: [
        'Kiểm tra các task bị chặn (Blocked) và nguy cơ trượt deadline trên Gantt',
        'Đề xuất lịch phân bổ Sprint tuần này cho Tech Lead và Phòng ban',
        'Nếu chèn thêm 1 đầu việc gấp 3 ngày thì ảnh hưởng đường găng thế nào?'
      ]
    }),
    buildRoleWithHistory({
      id: 'pulse',
      name: 'AI Hiệu suất',
      short: 'Hiệu suất',
      role: 'Giám sát SLA, điểm sức khỏe & tiến độ hằng ngày',
      goal: 'Theo dõi sức khỏe dự án theo thời gian thực, phát hiện sớm nút thắt SLA và tóm lược 1–2 hành động ưu tiên trong 24h.',
      switchable: false,
      tier: 'cheap',
      ...structuredClone(EXPERT_ROLE_UPGRADES.pulse),
      primaryModel: { providerId: 'prov_gemini_main', model: 'gemini-2.5-flash' },
      fallbackModel: { providerId: 'prov_openai_main', model: 'gpt-4o-mini' },
      skills: structuredClone(EXPERT_PLAYBOOKS_BY_ROLE.pulse),
      lessons: [
        {
          id: 'ls_pulse_1',
          text: 'Khi Health Score dưới 70 hoặc có lỗi UAT nghiêm trọng mới phát sinh, luôn đề xuất kích hoạt phiên War Room thay vì chỉ gửi nhận xét thường.',
          source: 'manual',
          active: true,
          at: '2026-04-15 09:00'
        }
      ],
      docs: [
        {
          id: 'doc_pulse_1',
          title: 'Ngưỡng Cảnh báo SLA Văn phòng Công nghệ',
          body: '- Xanh (>=80đ): Đúng nhịp.\n- Vàng (60–79đ): Có điểm chờ cần nhắc SLA.\n- Đỏ (<60đ hoặc có lỗi UAT nghiêm trọng): Cần họp War Room trong 24h.',
          at: '2026-04-15 09:00'
        }
      ],
      pipelineStages: ['Lập kế hoạch & Sprint', 'Bàn giao & Vận hành'],
      tools: ['update_project_status', 'open_war_room', 'add_project_log'],
      disabledTools: [],
      quickPrompts: [
        'Chấm điểm sức khỏe SLA hiện tại và nêu 2 hành động ưu tiên trong 24h tới',
        'Tổng hợp nhanh các nút thắt đang chờ Phòng ban và Công nghệ xử lý',
        'Soạn bản tin tiến độ hằng ngày gửi Ban Giám đốc'
      ]
    }),
    buildRoleWithHistory({
      id: 'qa',
      name: 'AI Kiểm thử',
      short: 'Kiểm thử',
      role: 'Test Case theo AC, phân loại lỗi UAT 5 nhãn & Cổng ký V1',
      goal: 'Đảm bảo chất lượng phát hành không lỗi nghiêm trọng, phân loại đúng 5 nhãn UAT và kiểm soát chặt Cổng ký nghiệm thu V1.',
      switchable: true,
      tier: 'standard',
      ...structuredClone(EXPERT_ROLE_UPGRADES.qa),
      primaryModel: { providerId: 'prov_gemini_main', model: 'gemini-2.5-flash' },
      fallbackModel: { providerId: 'prov_openai_main', model: 'gpt-4o-mini' },
      skills: structuredClone(EXPERT_PLAYBOOKS_BY_ROLE.qa),
      lessons: [
        {
          id: 'ls_qa_1',
          text: 'Với các dự án có OCR/Import file (Excel/PDF), luôn thêm ca kiểm thử file lỗi định dạng, file scan nghiêng và file dung lượng lớn sát ngưỡng.',
          source: 'manual',
          active: true,
          at: '2026-04-15 09:00'
        }
      ],
      docs: [
        {
          id: 'doc_qa_1',
          title: 'Tiêu chuẩn 5 Nhãn Lỗi UAT & Cổng ký V1',
          body: '1. Lỗi nghiêm trọng: Chặn Go-Live, bắt buộc sửa và re-test.\n2. Sai nghiệp vụ: Sai khác AC đã chốt.\n3. Lỗi giao diện: Bố cục/hiển thị.\n4. Đề xuất cải tiến: Không chặn V1, đưa vào V1.1.\n5. AC Testcase: Kịch bản đối chiếu nghiệm thu.',
          at: '2026-04-15 09:00'
        }
      ],
      pipelineStages: ['Kiểm thử & UAT', 'Bàn giao & Vận hành'],
      tools: [
        'create_test_cases',
        'log_uat_issues',
        'resolve_uat_issue',
        'update_feature_uat_status'
      ],
      disabledTools: [],
      quickPrompts: [
        'Đánh giá điều kiện mở khóa Cổng ký nghiệm thu V1 của dự án',
        'Phân loại các lỗi UAT đang mở và đề xuất thứ tự re-test trên Staging',
        'Sinh thêm 3 kịch bản kiểm thử biên cho chức năng trọng tâm của dự án'
      ]
    }),
    buildRoleWithHistory({
      id: 'scope',
      name: 'AI Phạm vi & CR',
      short: 'Phạm vi & CR',
      role: 'Kiểm soát Scope Freeze & đánh giá Change Request',
      goal: 'Bảo vệ kỷ luật Scope Freeze v1.0 và mốc Go-Live bằng cách thẩm định Change Request minh bạch, phân luồng hợp lý sang V1.1/V2.',
      switchable: true,
      tier: 'reasoning',
      ...structuredClone(EXPERT_ROLE_UPGRADES.scope),
      primaryModel: { providerId: 'prov_gemini_main', model: 'gemini-2.5-pro' },
      fallbackModel: { providerId: 'prov_openai_main', model: 'gpt-4o-mini' },
      skills: structuredClone(EXPERT_PLAYBOOKS_BY_ROLE.scope),
      lessons: [
        {
          id: 'ls_scope_1',
          text: 'Các yêu cầu xuất báo cáo mở rộng (Word/PDF tùy chỉnh) hoặc duyệt đa cấp phát sinh ở giai đoạn UAT hầu hết nên đẩy sang V1.1 để không làm trễ Go-Live V1.0.',
          source: 'manual',
          active: true,
          at: '2026-04-15 09:00'
        }
      ],
      docs: [
        {
          id: 'doc_scope_1',
          title: 'Ma trận Phân luồng Change Request (CR)',
          body: '- Lỗi chặn nghiệm thu AC: Giữ V1.0 (Hotfix).\n- Tính năng nhỏ không đổi ERD (< 3 ngày): Đưa vào V1.1.\n- Thay đổi luồng duyệt/kiến trúc lớn: Đưa vào V2.0.',
          at: '2026-04-15 09:00'
        }
      ],
      pipelineStages: ['Phân tích & Thiết kế', 'Kiểm thử & UAT', 'Bàn giao & Vận hành'],
      tools: ['create_change_request', 'decide_change_request', 'move_feature_version'],
      disabledTools: [],
      quickPrompts: [
        'Thẩm định các Change Request (CR) đang chờ duyệt: nên giữ V1 hay đẩy V1.1/V2?',
        'Đánh giá rủi ro nếu phòng ban yêu cầu bổ sung tính năng mới sát hạn Go-Live',
        'Lập luận giữ kỷ luật Scope Freeze v1.0 cho buổi họp War Room'
      ]
    })
  ];
}

export function createSeedState() {
  const cloned = structuredClone(SEED_DATA);
  const envWebhookUrl = String(process.env.ALERT_WEBHOOK_URL || '').trim();
  cloned.webhookConfig = {
    url: envWebhookUrl,
    enabled: Boolean(envWebhookUrl)
  };
  cloned.aiConfig = defaultAiConfig();
  cloned.aiProviders = defaultAiProviders();
  cloned.aiLimits = defaultAiLimits();
  cloned.aiUsage = defaultAiUsage();
  cloned.aiRoles = defaultAiRoles();
  return cloned;
}
