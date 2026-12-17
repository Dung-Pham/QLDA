import express from 'express';
import cors from 'cors';
import {
  initDatabase,
  getDbMode,
  loadState,
  saveState,
  resetState
} from './db/database.js';

const PORT = Number(process.env.PORT || 4000);
const app = express();

app.use(cors());
app.use(express.json({ limit: '5mb' }));

const SEEDED_USERS = [
  {
    email: 'admin@qlda.vn',
    password: '123456',
    user: {
      email: 'admin@qlda.vn',
      name: 'Nguyễn Minh Tuấn',
      role: 'manager',
      roleLabel: 'Ban quản lý',
      dept: 'Ban Giám đốc'
    }
  },
  {
    email: 'tech@qlda.vn',
    password: '123456',
    user: {
      email: 'tech@qlda.vn',
      name: 'Phạm Dũng',
      role: 'tech',
      roleLabel: 'Phòng Công nghệ',
      dept: 'Phòng Công nghệ'
    }
  },
  {
    email: 'phapche@qlda.vn',
    password: '123456',
    user: {
      email: 'phapche@qlda.vn',
      name: 'Lê Thu Hà',
      role: 'dept',
      roleLabel: 'Phòng Pháp chế',
      dept: 'Phòng Pháp chế'
    }
  }
];

function nowStamp() {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm} ${hh}:${mi}`;
}

function formatDateISO(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

function nextCode(prefix, existingCodes, startNum = 1) {
  let maxNum = startNum - 1;
  const regex = new RegExp(`^${prefix}-(\\d+)$`, 'i');
  for (const code of existingCodes) {
    const match = String(code || '').match(regex);
    if (match) {
      const n = Number(match[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  return `${prefix}-${String(maxNum + 1).padStart(2, '0')}`;
}

function formatStateResponse(state, extra = {}) {
  return {
    dbMode: getDbMode(),
    intakeRequests: state.intakeRequests,
    projects: state.projects,
    ...extra
  };
}

function buildProjectFromIntake(intake, code, templateMode) {
  const isQuick = templateMode === 'quick';
  const deadline = formatDateISO(isQuick ? 21 : 45);
  const startDate = formatDateISO(0);
  const sprintEnd = formatDateISO(isQuick ? 7 : 14);
  const ownerName = intake.owner || `Đại diện ${intake.dept}`;
  const problemText =
    intake.problem ||
    `Cần số hóa và chuẩn hóa quy trình cho ${intake.dept} nhằm giảm thao tác thủ công và tăng tốc độ xử lý.`;

  return {
    code,
    name: intake.title,
    dept: intake.dept || 'Phòng Ban',
    coDepts: [],
    template: isQuick ? 'quick' : 'standard',
    onHold: false,
    uiApproved: false,
    swimlaneApproved: false,
    signedOff: false,
    techLead: 'Nguyễn Minh Quân (Tech Lead)',
    deptLead: ownerName,
    deadline,
    stageIdx: 0,
    status: isQuick ? 'Khởi tạo (Quick Track)' : 'Khởi tạo & Chốt ý tưởng',
    statusClass: 'info',
    waiting: `Chờ ${intake.dept || 'Phòng ban'} chốt phạm vi v1.0`,
    waitingClass: 'warn',
    version: 'v0.1',
    archStack: isQuick
      ? 'React 19 · Node.js 26 · MySQL 8'
      : 'React 19 · Node.js 26 · MySQL 8 · AI Workflow',
    archCore: isQuick
      ? 'Công cụ nội bộ gọn nhẹ + Đồng bộ dữ liệu tự động + Nhật ký kiểm toán'
      : 'Kiến trúc module hóa + Phân quyền RBAC + Tích hợp dữ liệu liên phòng ban',
    why: {
      problem: problemText,
      solution: `Xây dựng giải pháp ${intake.title} theo quy trình ${isQuick ? 'Quick Track (3 tuần)' : 'Chuẩn (Standard)'} với phạm vi rõ ràng và nghiệm thu theo từng mốc.`,
      goal: `Giảm tối thiểu 60% thời gian thao tác thủ công tại ${intake.dept || 'phòng ban'} và chuẩn hóa dữ liệu tập trung trên MySQL.`
    },
    swimlane: {
      user: [
        `1. ${ownerName} cung cấp dữ liệu mẫu & xác nhận phạm vi cốt lõi`,
        '3. Kiểm thử nhanh giao diện và luồng nghiệp vụ trên môi trường Staging'
      ],
      sys: [
        '2. Xử lý dữ liệu tập trung, kiểm tra hợp lệ và lưu vết trạng thái',
        '4. Xuất báo cáo tổng hợp & gửi cảnh báo tự động theo lịch'
      ],
      tech: [
        'Thiết kế CSDL chuẩn hóa, phân quyền truy cập và log audit',
        'Đảm bảo hiệu năng phản hồi < 2 giây và sao lưu tự động'
      ]
    },
    wireframe: {
      title: `Màn hình chính: ${intake.title}`,
      leftTitle: 'Khu vực Nhập liệu / Bộ lọc & Trạng thái',
      leftBody: `Cho phép người dùng ${intake.dept || 'phòng ban'} thao tác nhanh theo danh sách ưu tiên, lọc theo trạng thái và theo dõi tiến độ xử lý.`,
      rightTitle: 'Chi tiết xử lý & Nhật ký phê duyệt',
      rightBody: 'Hiển thị thông tin chi tiết bản ghi, lịch sử thay đổi và nút xác nhận/xuất báo cáo 1 chạm.'
    },
    erd: [
      {
        head: `${code.toLowerCase().replace('-', '_')}_records (id, record_code, dept_name, owner_name, status, created_at)`,
        body: `Bảng lõi lưu trữ hồ sơ nghiệp vụ cho dự án ${intake.title}.`
      },
      {
        head: `${code.toLowerCase().replace('-', '_')}_audit_logs (id, record_id FK, actor, action, note, created_at)`,
        body: 'Lưu vết kiểm toán toàn bộ thao tác phê duyệt và thay đổi dữ liệu.'
      }
    ],
    idea: {
      version: 'v0.1 (Mới khởi tạo)',
      rawIdea: problemText,
      preset: isQuick ? 'Quick Automation Tool' : 'Standard Enterprise App',
      activeBlocks: [
        'Chuẩn hóa dữ liệu đầu vào',
        'Phân quyền & Nhật ký thao tác',
        'Dashboard theo dõi & Xuất báo cáo'
      ],
      feedbacks: [],
      aiSummary: `Khởi tạo từ yêu cầu ${intake.id} (${intake.dept}). Đề xuất chốt sớm 2-3 tính năng MVP v1.0 trước khi chuyển sang thiết kế UI & ERD.`,
      approved: false
    },
    scope: [
      {
        id: 'F-01',
        name: `Khung nghiệp vụ cốt lõi: ${intake.title}`,
        ac: `Đáp ứng đầy đủ luồng chính do ${ownerName} xác nhận; dữ liệu được lưu trữ bền vững và có log kiểm toán.`,
        ver: 'v1.0',
        uat: 'Chưa UAT'
      }
    ],
    members: [
      { name: 'Nguyễn Minh Quân', role: 'Tech Lead', side: 'tech', perm: 'Admin' },
      { name: ownerName, role: `Đại diện ${intake.dept || 'Phòng ban'} (PO)`, side: 'dept', perm: 'Approve' }
    ],
    items: [
      {
        id: 'T-01',
        feature: 'F-01',
        sprint: 'Sprint 1',
        title: `Khảo sát chi tiết & chốt phạm vi MVP cho ${intake.title}`,
        assignee: 'Nguyễn Minh Quân',
        side: 'tech',
        start: startDate,
        end: sprintEnd,
        pts: 5,
        status: 'doing',
        dep: ''
      }
    ],
    docs: [
      {
        title: `${isQuick ? 'Quick Brief' : 'BRD'} - ${intake.title}`,
        type: isQuick ? 'Quick Brief' : 'BRD',
        ver: 'v0.1',
        approver: ownerName,
        status: 'Chờ duyệt',
        cls: 'warn',
        pending: true
      }
    ],
    uat: [],
    releases: [
      {
        ver: 'v0.1',
        desc: `Khởi tạo dự án từ yêu cầu ${intake.id} (${isQuick ? 'Quick Track' : 'Standard Track'}).`,
        st: 'Đang khởi tạo',
        cls: 'info'
      }
    ],
    crs: [],
    comments: [
      {
        author: 'Hệ thống QLDA',
        time: `Hôm nay · ${nowStamp().split(' ')[1]}`,
        tag: 'Khởi tạo',
        location: 'Tổng quan › Chức năng F-01',
        moduleId: 'overview',
        text: `Dự án ${code} đã được khởi tạo từ yêu cầu ${intake.id} theo mẫu ${isQuick ? 'Dự án nhanh (Quick)' : 'Chuẩn (Standard)'}.`
      }
    ],
    report: {
      waitTech: 1,
      waitDept: 1,
      overdue: 0
    },
    logs: [
      `[${nowStamp()}] Khởi tạo dự án ${code} từ yêu cầu ${intake.id} (${isQuick ? 'Quick Track' : 'Standard Track'}).`
    ]
  };
}

function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

// 1. Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, dbMode: getDbMode() });
});

// 1b. Authentication
app.post('/api/login', (req, res) => {
  const { email, password } = req.body || {};
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const rawPassword = String(password ?? '');

  const account = SEEDED_USERS.find(
    (acc) => acc.email.toLowerCase() === normalizedEmail && acc.password === rawPassword
  );

  if (!account) {
    return res.status(401).json({ ok: false, error: 'Sai email hoặc mật khẩu' });
  }

  return res.json({ ok: true, user: { ...account.user } });
});

// 2. Get full application state
app.get(
  '/api/state',
  asyncHandler(async (_req, res) => {
    const state = await loadState();
    res.json(formatStateResponse(state));
  })
);

// 3. Create new intake request
app.post(
  '/api/intake',
  asyncHandler(async (req, res) => {
    const { title, dept, problem, owner } = req.body || {};
    if (!title || !String(title).trim()) {
      return res.status(400).json({ error: 'Thiếu tiêu đề yêu cầu (title).' });
    }

    const state = await loadState();
    const newId = nextCode(
      'REQ',
      state.intakeRequests.map((r) => r.id),
      11
    );

    const newIntake = {
      id: newId,
      title: String(title).trim(),
      dept: String(dept || 'Phòng Ban').trim(),
      owner: String(owner || 'Người đề xuất').trim(),
      problem: String(problem || 'Chưa mô tả chi tiết vấn đề.').trim(),
      status: 'Chờ đánh giá',
      cls: 'warn',
      createdAt: formatDateISO(0)
    };

    state.intakeRequests.unshift(newIntake);
    await saveState(state);

    res.status(201).json(formatStateResponse(state));
  })
);

// 4. Decide on intake request (approve -> create project, or reject/hold)
app.post(
  '/api/intake/:id/decide',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { status, cls, templateMode } = req.body || {};

    const state = await loadState();
    const intake = state.intakeRequests.find(
      (r) => String(r.id).toLowerCase() === String(id).toLowerCase()
    );

    if (!intake) {
      return res.status(404).json({ error: `Không tìm thấy yêu cầu ${id}.` });
    }

    if (status) intake.status = String(status);
    if (cls) intake.cls = String(cls);

    let createdProjectCode = null;
    if (templateMode === 'standard' || templateMode === 'quick') {
      createdProjectCode = nextCode(
        'PRJ',
        state.projects.map((p) => p.code),
        1
      );
      const newProject = buildProjectFromIntake(intake, createdProjectCode, templateMode);
      state.projects.unshift(newProject);
      intake.createdProjectCode = createdProjectCode;
    }

    await saveState(state);
    res.json(formatStateResponse(state, { createdProjectCode }));
  })
);

// 5. Patch project & append audit log
app.patch(
  '/api/projects/:code',
  asyncHandler(async (req, res) => {
    const { code } = req.params;
    const { patch, logMessage } = req.body || {};

    const state = await loadState();
    const idx = state.projects.findIndex(
      (p) => String(p.code).toLowerCase() === String(code).toLowerCase()
    );

    if (idx === -1) {
      return res.status(404).json({ error: `Không tìm thấy dự án ${code}.` });
    }

    const current = state.projects[idx];
    const safePatch = patch && typeof patch === 'object' ? { ...patch } : {};
    delete safePatch.code;

    const updated = {
      ...current,
      ...safePatch
    };

    if (!Array.isArray(updated.logs)) {
      updated.logs = [];
    }

    if (logMessage && String(logMessage).trim()) {
      const msg = String(logMessage).trim();
      const formatted = msg.startsWith('[') ? msg : `[${nowStamp()}] ${msg}`;
      updated.logs = [formatted, ...updated.logs];
    }

    state.projects[idx] = updated;
    await saveState(state);

    res.json(formatStateResponse(state));
  })
);

// 6. Execute AI Virtual Tech Office Bot action
app.post(
  '/api/projects/:code/ai/:agent',
  asyncHandler(async (req, res) => {
    const { code, agent } = req.params;
    const normalizedAgent = String(agent || '').toLowerCase();

    if (!['ba', 'architect', 'pm', 'qa'].includes(normalizedAgent)) {
      return res.status(400).json({
        error: `AI Agent không hợp lệ: '${agent}'. Chỉ hỗ trợ: ba, architect, pm, qa.`
      });
    }

    const state = await loadState();
    const project = state.projects.find(
      (p) => String(p.code).toLowerCase() === String(code).toLowerCase()
    );

    if (!project) {
      return res.status(404).json({ error: `Không tìm thấy dự án ${code}.` });
    }

    project.scope = Array.isArray(project.scope) ? project.scope : [];
    project.docs = Array.isArray(project.docs) ? project.docs : [];
    project.erd = Array.isArray(project.erd) ? project.erd : [];
    project.items = Array.isArray(project.items) ? project.items : [];
    project.uat = Array.isArray(project.uat) ? project.uat : [];
    project.logs = Array.isArray(project.logs) ? project.logs : [];

    if (normalizedAgent === 'ba') {
      const fCode = nextCode(
        'F',
        project.scope.map((f) => f.id),
        1
      );
      const featureName = `Báo cáo tổng hợp & Cảnh báo SLA tự động (${fCode})`;
      project.scope.push({
        id: fCode,
        name: featureName,
        ac: `Tự động tổng hợp KPI của ${project.dept} theo ngày/tuần; xuất Excel/PDF trong < 3 giây; gửi cảnh báo khi có hạng mục quá hạn SLA.`,
        ver: project.version || 'v1.0',
        uat: 'Chưa UAT'
      });

      const docVer = `v1.${project.docs.length + 1}`;
      project.docs.unshift({
        title: `BRD bổ sung (${fCode}) - ${project.name}`,
        type: 'BRD (AI Draft)',
        ver: docVer,
        approver: project.deptLead || project.dept,
        status: 'Chờ duyệt',
        cls: 'warn',
        pending: true
      });

      project.logs.unshift(
        `[${nowStamp()}] [AI BA Bot] Đã sinh tính năng ${fCode} kèm tiêu chí AC và khởi tạo bản nháp BRD ${docVer}.`
      );
    } else if (normalizedAgent === 'architect') {
      const tableIdx = project.erd.length + 1;
      const tblPrefix = project.code.toLowerCase().replace(/[^a-z0-9]/g, '_');
      const tableName = `${tblPrefix}_sla_metrics_${tableIdx}`;
      project.erd.push({
        head: `${tableName} (id, ref_entity_id FK, metric_date, sla_status, latency_ms, payload_json, created_at)`,
        body: `Bảng chuyên dụng do AI Architect đề xuất để tách tải truy vấn báo cáo, đánh index theo (metric_date, sla_status) và lưu vết hiệu năng.`
      });

      project.logs.unshift(
        `[${nowStamp()}] [AI Architect Bot] Đã bổ sung bảng ERD '${tableName}' tối ưu chỉ mục cho ${project.code}.`
      );
    } else if (normalizedAgent === 'pm') {
      const tCode = nextCode(
        'T',
        project.items.map((t) => t.id),
        1
      );
      const latestTask = project.items[project.items.length - 1];
      const latestFeature = project.scope[project.scope.length - 1];
      const depCode = latestTask ? latestTask.id : '';
      const featureCode = latestFeature ? latestFeature.id : 'F-01';

      project.items.push({
        id: tCode,
        feature: featureCode,
        sprint: 'Sprint AI',
        title: `Triển khai & tích hợp kiểm thử tự động cho ${featureCode}`,
        assignee: project.techLead || 'Tech Lead',
        side: 'tech',
        start: formatDateISO(1),
        end: formatDateISO(6),
        pts: 5,
        status: 'backlog',
        dep: depCode
      });

      project.logs.unshift(
        `[${nowStamp()}] [AI PM Bot] Đã tách task ${tCode} (${featureCode})${depCode ? ` phụ thuộc ${depCode}` : ''} vào Backlog.`
      );
    } else if (normalizedAgent === 'qa') {
      const uatCode = nextCode(
        'UAT',
        project.uat.map((u) => u.id),
        1
      );
      const targetFeature = project.scope[project.scope.length - 1];
      const fLabel = targetFeature ? `${targetFeature.id} - ${targetFeature.name}` : project.name;

      project.uat.push({
        id: uatCode,
        desc: `[AC Testcase] Kiểm thử biên phân quyền, tải đồng thời 20 người dùng và đối chiếu dữ liệu đầu ra cho ${fLabel}.`,
        label: 'AC Testcase (AI)',
        lCls: 'info',
        action: 'Sẵn sàng chạy trên môi trường Staging trước mốc ký UAT.'
      });

      project.logs.unshift(
        `[${nowStamp()}] [AI QA Bot] Đã sinh kịch bản kiểm thử ${uatCode} bám sát AC cho ${project.code}.`
      );
    }

    await saveState(state);
    res.json(formatStateResponse(state));
  })
);

// 7. Reset database to seed state
app.post(
  '/api/reset',
  asyncHandler(async (_req, res) => {
    const state = await resetState();
    res.json(formatStateResponse(state));
  })
);

// 404 for unknown API routes
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint không tồn tại.' });
});

// Global error handler
app.use((err, _req, res, _next) => {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'JSON request body không hợp lệ.' });
  }
  console.error('[QLDA Server Error]', err);
  res.status(500).json({ error: err?.message || 'Lỗi nội bộ máy chủ.' });
});

async function start() {
  const mode = await initDatabase();
  app.listen(PORT, () => {
    console.log(`[QLDA Server] Listening on http://localhost:${PORT}`);
    console.log(`[QLDA Server] Database mode: ${mode}`);
  });
}

start().catch((err) => {
  console.error('[QLDA Server] Failed to start:', err);
  process.exit(1);
});
