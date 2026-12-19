import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import {
  initDatabase,
  getDbMode,
  loadState,
  saveState,
  resetState
} from './db/database.js';
import {
  AI_PROVIDER_PRESETS,
  defaultAiConfig,
  defaultAiLimits,
  defaultAiProviders,
  defaultAiRoles,
  defaultAiUsage
} from './db/seedData.js';
import {
  getAiEngineMode,
  resolveAgentProfile,
  generateAgentChatReply,
  shouldGeneratePresentation,
  generatePresentationDeck,
  sanitizeChatHistory,
  testAiConnection,
  testProviderConnection,
  analyzeTrainingFile,
  buildMultiAgentDebate,
  generateWarRoomReplies,
  parseNaturalCommands,
  isSafeExternalUrl,
  sendWebhookAlert
} from './aiEngine.js';
import {
  AI_TOOL_CATALOG,
  getEnabledToolsForRole,
  executeToolCall
} from './aiTools.js';

const PORT = Number(process.env.PORT || 4000);
const app = express();

app.use(cors());
app.use(express.json({ limit: '5mb' }));

const sessions = new Map();

function issueSession(user) {
  const token = crypto.randomBytes(24).toString('hex');
  sessions.set(token, { user, at: Date.now() });
  return token;
}

function readSession(req) {
  const header = String(req.headers.authorization || '');
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return null;
  return sessions.get(token) || null;
}

app.use((req, res, next) => {
  if (!req.path.startsWith('/api')) return next();
  if (req.path === '/api/health' || req.path === '/api/login') return next();
  const session = readSession(req);
  if (!session) {
    return res.status(401).json({ error: 'Cần đăng nhập.' });
  }
  req.qldaUser = session.user;
  if (req.path.startsWith('/api/settings') && session.user.role === 'dept') {
    return res.status(403).json({ error: 'Phòng ban không được vào cấu hình AI.' });
  }
  if (req.path === '/api/reset' && session.user.role !== 'manager') {
    return res.status(403).json({ error: 'Chỉ Ban quản lý được khôi phục dữ liệu mẫu.' });
  }
  next();
});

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

function maskSecretKey(rawKey) {
  const key = String(rawKey || '').trim();
  if (!key) return '';
  if (key.length <= 8) return `••••${key.slice(-2)}`;
  return `${key.slice(0, 4)}••••${key.slice(-4)}`;
}

function sanitizeAiConfigForClient(cfg = {}) {
  const defaults = defaultAiConfig();
  const geminiKey = String(cfg?.geminiKey || '').trim();
  const openaiKey = String(cfg?.openaiKey || '').trim();
  const customKey = String(cfg?.customKey || '').trim();
  const envGemini = String(process.env.GEMINI_API_KEY || '').trim();
  const envOpenai = String(process.env.OPENAI_API_KEY || '').trim();

  return {
    provider: cfg?.provider || defaults.provider,
    model: cfg?.model || defaults.model,
    temperature:
      typeof cfg?.temperature === 'number' && Number.isFinite(cfg.temperature)
        ? cfg.temperature
        : defaults.temperature,
    customBaseUrl: String(cfg?.customBaseUrl || '').trim(),
    hasGeminiKey: Boolean(geminiKey || envGemini),
    hasOpenaiKey: Boolean(openaiKey || envOpenai),
    hasCustomKey: Boolean(customKey),
    geminiKeyMask: geminiKey ? maskSecretKey(geminiKey) : envGemini ? 'ENV (••••)' : '',
    openaiKeyMask: openaiKey ? maskSecretKey(openaiKey) : envOpenai ? 'ENV (••••)' : '',
    customKeyMask: customKey ? maskSecretKey(customKey) : ''
  };
}

function nowFullStamp() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${mi}`;
}

function sanitizeAiProvidersForClient(providers) {
  const list = Array.isArray(providers) && providers.length > 0 ? providers : defaultAiProviders();
  return list.map((p) => {
    const rawKey = String(p?.apiKey || '').trim();
    const { apiKey: _stripped, ...rest } = p || {};
    return {
      ...rest,
      hasKey: Boolean(rawKey),
      keyTail: rawKey.length >= 8 ? rawKey.slice(-4) : ''
    };
  });
}

function recordAiUsage(state, entry) {
  if (!state || !entry) return;
  state.aiUsage = Array.isArray(state.aiUsage) ? state.aiUsage : [];
  const costVnd = Number.isFinite(Number(entry.costVnd)) ? Math.max(0, Math.round(Number(entry.costVnd))) : 0;
  const usageId = `USG-${Date.now().toString(36).toUpperCase().slice(-6)}`;
  state.aiUsage.unshift({
    id: usageId,
    at: nowFullStamp(),
    projectCode: String(entry.projectCode || '').trim(),
    agentId: String(entry.agentId || '').trim(),
    agentName: String(entry.agentName || entry.agentId || 'AI').trim(),
    providerId: entry.providerId ? String(entry.providerId).trim() : null,
    providerName: String(entry.providerName || 'QLDA Local Engine').trim(),
    model: String(entry.model || 'QLDA Local Engine').trim(),
    engineMode: String(entry.engineMode || 'local').trim(),
    tokensIn: Number.isFinite(Number(entry.tokensIn)) ? Math.max(0, Math.round(Number(entry.tokensIn))) : 0,
    tokensOut: Number.isFinite(Number(entry.tokensOut)) ? Math.max(0, Math.round(Number(entry.tokensOut))) : 0,
    costVnd,
    action: String(entry.action || '').trim().slice(0, 140)
  });
  if (state.aiUsage.length > 500) {
    state.aiUsage = state.aiUsage.slice(0, 500);
  }
  if (entry.providerId && costVnd > 0 && Array.isArray(state.aiProviders)) {
    const prov = state.aiProviders.find((p) => p && p.id === entry.providerId);
    if (prov) {
      prov.usedMonthVnd = Math.max(0, Math.round(Number(prov.usedMonthVnd || 0) + costVnd));
    }
  }
}

function buildPublicState(state, extra = {}) {
  const usageList = Array.isArray(state?.aiUsage) ? state.aiUsage : defaultAiUsage();
  return {
    dbMode: getDbMode(),
    aiEngine: getAiEngineMode(state?.aiConfig, state?.aiProviders),
    aiConfig: sanitizeAiConfigForClient(state?.aiConfig),
    aiProviders: sanitizeAiProvidersForClient(state?.aiProviders),
    aiProviderPresets: AI_PROVIDER_PRESETS,
    aiLimits: state?.aiLimits || defaultAiLimits(),
    aiUsage: usageList.slice(0, 100),
    aiRoles: Array.isArray(state?.aiRoles) ? state.aiRoles : defaultAiRoles(),
    aiToolCatalog: AI_TOOL_CATALOG,
    intakeRequests: state.intakeRequests,
    projects: state.projects,
    warRoomThreads: Array.isArray(state.warRoomThreads) ? state.warRoomThreads : [],
    webhookConfig: state.webhookConfig || { url: '', enabled: false },
    ...extra
  };
}

const formatStateResponse = buildPublicState;

function isCriticalUatIssue(issue) {
  if (!issue || typeof issue !== 'object') return false;
  const label = String(issue.label || '').toLowerCase();
  const desc = String(issue.desc || '').toLowerCase();
  return label.includes('lỗi nghiêm trọng') || desc.includes('lỗi nghiêm trọng');
}

function detectAutoEscalation(prevProject, nextProject) {
  const prevUat = Array.isArray(prevProject?.uat) ? prevProject.uat : [];
  const nextUat = Array.isArray(nextProject?.uat) ? nextProject.uat : [];
  const prevUatById = new Map(prevUat.map((u) => [String(u.id || ''), u]));

  for (const issue of nextUat) {
    if (!isCriticalUatIssue(issue)) continue;
    const prevIssue = prevUatById.get(String(issue.id || ''));
    if (!prevIssue || !isCriticalUatIssue(prevIssue)) {
      return {
        reason: 'critical_uat',
        title: `Auto-Escalation UAT nghiêm trọng (${issue.id || 'UAT'}): ${String(issue.desc || 'Lỗi nghiêm trọng mới phát sinh').slice(0, 90)}`
      };
    }
  }

  const prevItems = Array.isArray(prevProject?.items) ? prevProject.items : [];
  const nextItems = Array.isArray(nextProject?.items) ? nextProject.items : [];
  const prevItemsById = new Map(prevItems.map((t) => [String(t.id || ''), t]));

  for (const item of nextItems) {
    if (String(item.status || '').toLowerCase() !== 'blocked') continue;
    const prevItem = prevItemsById.get(String(item.id || ''));
    if (!prevItem || String(prevItem.status || '').toLowerCase() !== 'blocked') {
      return {
        reason: 'blocked_task',
        title: `Auto-Escalation Task bị chặn (${item.id || 'Task'}): ${String(item.title || 'Hạng mục chuyển sang trạng thái Blocked').slice(0, 90)}`
      };
    }
  }

  return null;
}

async function dispatchWebhookIfEnabled(state, payload) {
  const cfg = state?.webhookConfig;
  if (!cfg || !cfg.enabled || !String(cfg.url || '').trim()) {
    return { delivered: false, detail: 'Webhook chưa bật hoặc chưa cấu hình URL.' };
  }
  return sendWebhookAlert(cfg.url, payload);
}

const ALLOWED_TASK_STATUSES = new Set(['backlog', 'doing', 'review', 'waiting', 'blocked', 'done']);

async function executeAiActions(
  state,
  project,
  { actions = [], notifyGroup = false, notifyReason = '', actorName = 'Trợ lý AI QLDA' } = {}
) {
  project.items = Array.isArray(project.items) ? project.items : [];
  project.uat = Array.isArray(project.uat) ? project.uat : [];
  project.scope = Array.isArray(project.scope) ? project.scope : [];
  project.logs = Array.isArray(project.logs) ? project.logs : [];
  state.warRoomThreads = Array.isArray(state.warRoomThreads) ? state.warRoomThreads : [];

  const actor = String(actorName || 'Trợ lý AI QLDA').trim();
  const stamp = nowStamp();
  const appliedSummaries = [];
  const actionList = Array.isArray(actions) ? actions : [];

  for (const action of actionList) {
    if (!action || typeof action !== 'object') continue;

    if (typeof action.tool === 'string' && action.tool.trim()) {
      const toolRes = executeToolCall(action, {
        state,
        project,
        actor,
        stamp,
        helpers: {
          nextCode,
          formatDateISO,
          buildMultiAgentDebate,
          dispatchWebhookIfEnabled
        }
      });
      if (toolRes?.ok && toolRes.summary) {
        appliedSummaries.push(toolRes.summary);
      }
      continue;
    }

    if (action.type === 'update_task_status') {
      const targetId = String(action.taskId || '').trim();
      const nextStatus = String(action.status || '').trim().toLowerCase();
      if (!targetId || !ALLOWED_TASK_STATUSES.has(nextStatus)) continue;

      const task = project.items.find(
        (t) => String(t.id || '').toLowerCase() === targetId.toLowerCase()
      );
      if (task) {
        task.status = nextStatus;
        appliedSummaries.push(`${task.id} → ${nextStatus}`);
      }
    } else if (action.type === 'add_task') {
      const title = String(action.title || '').trim();
      if (!title) continue;

      const tCode = nextCode(
        'T',
        project.items.map((t) => t.id),
        1
      );
      const firstFeature = project.scope[0]?.id || 'F-01';
      const duration = Number(action.durationDays) > 0 ? Number(action.durationDays) : 5;
      const start = action.start && /^\d{4}-\d{2}-\d{2}$/.test(action.start) ? action.start : formatDateISO(0);
      const end = action.end && /^\d{4}-\d{2}-\d{2}$/.test(action.end) ? action.end : formatDateISO(duration);
      const assignee = String(action.assignee || project.techLead || 'Tech Lead').trim();

      project.items.push({
        id: tCode,
        feature: firstFeature,
        sprint: String(action.sprint || 'Sprint AI').trim(),
        title,
        assignee,
        side: 'tech',
        start,
        end,
        pts: Number(action.pts) > 0 ? Number(action.pts) : 3,
        status: 'backlog',
        dep: ''
      });
      appliedSummaries.push(`Thêm ${tCode} ("${title}")`);
    } else if (action.type === 'add_uat_issue') {
      const desc = String(action.desc || '').trim();
      if (!desc) continue;

      const uatCode = nextCode(
        'UAT',
        project.uat.map((u) => u.id),
        1
      );
      const severity = String(action.severity || action.label || 'Lỗi thông thường').trim();
      const isCrit = severity.toLowerCase().includes('nghiêm trọng');

      project.uat.push({
        id: uatCode,
        desc,
        label: severity,
        lCls: isCrit ? 'err' : 'warn',
        action: isCrit
          ? 'Ưu tiên xử lý ngay trước mốc nghiệm thu V1.'
          : 'Ghi nhận kiểm tra và sửa trong Sprint hiện tại.'
      });
      appliedSummaries.push(`Báo ${severity} ${uatCode}`);
    } else if (action.type === 'add_feature' || action.type === 'add_scope_feature') {
      const name = String(action.name || '').trim();
      if (!name) continue;

      const fCode = nextCode(
        'F',
        project.scope.map((f) => f.id),
        1
      );
      const ver = String(action.ver || 'V1.1').trim();

      project.scope.push({
        id: fCode,
        name,
        ac: `Đáp ứng đầy đủ nghiệp vụ "${name}" cho ${project.dept || 'phòng ban'}, hoàn tất UAT trước khi phát hành ${ver}.`,
        ver,
        uat: 'Chưa UAT'
      });
      appliedSummaries.push(`Thêm chức năng ${fCode} (${ver})`);
    } else if (action.type === 'add_change_request') {
      const desc = String(action.desc || '').trim();
      if (!desc) continue;
      project.crs = Array.isArray(project.crs) ? project.crs : [];
      const crCode = nextCode(
        'CR',
        project.crs.map((c) => c.id),
        1
      );
      const target = String(action.target || 'V1.1').trim();
      project.crs.unshift({
        id: crCode,
        desc,
        impact: String(action.impact || action.effort || '+2 ngày dev').trim(),
        target,
        status: 'Chờ duyệt CR',
        pending: true
      });
      appliedSummaries.push(`Tạo ${crCode} (${target})`);
    } else if (action.type === 'save_presentation') {
      if (!action.presentation || typeof action.presentation !== 'object') continue;
      project.idea = project.idea && typeof project.idea === 'object' ? project.idea : {};
      project.idea.presentation = action.presentation;
      if (action.presentation.summary) {
        project.idea.aiSummary = action.presentation.summary;
      }
      appliedSummaries.push('Cập nhật bộ Slide thuyết trình vào tab Ý tưởng & Trình bày');
    }
  }

  if (appliedSummaries.length > 0) {
    project.logs.unshift(
      `[${stamp}] [AI Auto-Update] ${actor} cập nhật dự án: ${appliedSummaries.join(' · ')}.`
    );
  }

  let escalatedThreadId = null;
  if (notifyGroup === true) {
    const reasonText = String(
      notifyReason || 'Phát hiện rủi ro tiến độ/chất lượng cần cả nhóm phối hợp xử lý ngay.'
    ).trim();
    escalatedThreadId = nextCode(
      'WR',
      state.warRoomThreads.map((t) => t.id),
      1
    );
    const threadTitle = `AI Cảnh báo nhóm (${project.code}): ${reasonText.slice(0, 110)}`;
    const thread = {
      id: escalatedThreadId,
      projectCode: project.code,
      projectName: project.name,
      title: threadTitle,
      severity: 'critical',
      status: 'open',
      raisedBy: `${actor} (AI Smart Escalation)`,
      createdAt: stamp,
      suggestedAction: 'create_task',
      resolvedBy: null,
      resolvedAt: null,
      executedAction: null,
      messages: buildMultiAgentDebate(threadTitle, project, `${actor} (AI Smart Escalation)`)
    };

    state.warRoomThreads.unshift(thread);
    project.logs.unshift(
      `[${stamp}] [AI Smart Escalation] Đã mở War Room ${escalatedThreadId} thông báo nhóm: ${reasonText}`
    );

    await dispatchWebhookIfEnabled(state, {
      event: 'qlda.ai.group_escalation',
      threadId: escalatedThreadId,
      projectCode: project.code,
      projectName: project.name,
      severity: 'critical',
      reason: reasonText,
      appliedSummaries,
      timestamp: new Date().toISOString()
    });
  }

  return {
    appliedCount: appliedSummaries.length,
    appliedSummaries,
    escalatedThreadId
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
app.get(
  '/api/health',
  asyncHandler(async (_req, res) => {
    const state = await loadState();
    res.json({
      ok: true,
      dbMode: getDbMode(),
      aiEngine: getAiEngineMode(state.aiConfig, state.aiProviders)
    });
  })
);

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

  return res.json({ ok: true, token: issueSession(account.user), user: { ...account.user } });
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
    const { status, cls, templateMode, note } = req.body || {};
    if (req.qldaUser?.role === 'dept') {
      return res.status(403).json({ error: 'Phòng ban không được thẩm định yêu cầu.' });
    }

    const state = await loadState();
    const intake = state.intakeRequests.find(
      (r) => String(r.id).toLowerCase() === String(id).toLowerCase()
    );

    if (!intake) {
      return res.status(404).json({ error: `Không tìm thấy yêu cầu ${id}.` });
    }

    if (status) intake.status = String(status);
    if (cls) intake.cls = String(cls);
    if (note !== undefined) intake.note = String(note || '').trim().slice(0, 500);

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
    // Security hardening: prevent client from wiping or tampering with audit logs; only server-side prepending is allowed
    delete safePatch.logs;

    const updated = {
      ...current,
      ...safePatch,
      logs: Array.isArray(current.logs) ? [...current.logs] : []
    };

    // Security hardening: V1 Sign-off Gate — verify all V1 features in project.scope passed UAT
    if (safePatch.signedOff === true) {
      const scopeList = Array.isArray(updated.scope) ? updated.scope : [];
      const v1Features = scopeList.filter((f) => {
        const v = String(f?.ver || '').trim().toLowerCase();
        return v === 'v1' || v === 'v1.0';
      });
      const allV1Passed = v1Features.every((f) => {
        const u = String(f?.uat || '').trim().toLowerCase();
        return (
          (u.includes('đạt') && !u.includes('chưa đạt') && !u.includes('không đạt')) ||
          u === 'passed' ||
          u === 'pass'
        );
      });
      if (!allV1Passed) {
        return res.status(400).json({ error: 'Chưa đạt đủ 100% tiêu chí nghiệm thu V1.' });
      }
    }

    if (logMessage && String(logMessage).trim()) {
      const msg = String(logMessage).trim();
      const formatted = msg.startsWith('[') ? msg : `[${nowStamp()}] ${msg}`;
      updated.logs = [formatted, ...updated.logs];
    }

    state.projects[idx] = updated;
    state.warRoomThreads = Array.isArray(state.warRoomThreads) ? state.warRoomThreads : [];

    let autoEscalated = false;
    let escalatedThreadId = null;
    const escalation = detectAutoEscalation(current, updated);

    if (escalation) {
      autoEscalated = true;
      escalatedThreadId = nextCode(
        'WR',
        state.warRoomThreads.map((t) => t.id),
        1
      );
      const thread = {
        id: escalatedThreadId,
        projectCode: updated.code,
        projectName: updated.name,
        title: escalation.title,
        severity: 'critical',
        status: 'open',
        raisedBy: 'Pulse AI (Auto-Escalation)',
        createdAt: nowStamp(),
        suggestedAction: 'create_task',
        resolvedBy: null,
        resolvedAt: null,
        executedAction: null,
        messages: buildMultiAgentDebate(escalation.title, updated, 'Pulse AI (Auto-Escalation)')
      };

      state.warRoomThreads.unshift(thread);
      updated.logs.unshift(
        `[${nowStamp()}] [Pulse AI Auto-Escalation] Đã tự động mở War Room ${escalatedThreadId}: ${escalation.title}`
      );

      await dispatchWebhookIfEnabled(state, {
        event: 'qlda.warroom.auto_escalated',
        threadId: escalatedThreadId,
        projectCode: updated.code,
        projectName: updated.name,
        severity: 'critical',
        reason: escalation.reason,
        title: escalation.title,
        timestamp: new Date().toISOString()
      });
    }

    await saveState(state);

    res.json(
      formatStateResponse(state, {
        autoEscalated,
        ...(escalatedThreadId ? { escalatedThreadId } : {})
      })
    );
  })
);

// 6a. 4-Stage Auto Handoff Pipeline: BA -> Architect -> Planner -> QA
app.post(
  '/api/projects/:code/ai/pipeline',
  asyncHandler(async (req, res) => {
    const { code } = req.params;
    const state = await loadState();
    const project = state.projects.find(
      (p) => String(p.code).toLowerCase() === String(code).toLowerCase()
    );

    if (!project) {
      return res.status(404).json({ error: `Không tìm thấy dự án ${code}.` });
    }

    project.scope = Array.isArray(project.scope) ? project.scope : [];
    project.erd = Array.isArray(project.erd) ? project.erd : [];
    project.items = Array.isArray(project.items) ? project.items : [];
    project.uat = Array.isArray(project.uat) ? project.uat : [];
    project.logs = Array.isArray(project.logs) ? project.logs : [];
    project.idea = project.idea && typeof project.idea === 'object' ? project.idea : {};

    const handoffSteps = [];
    const stamp = nowStamp();

    // Stage 1 (AI BA): Sync new idea.extractedReqs into project.scope or add refined V1/V1.1 feature + AC
    const extractedReqs = Array.isArray(project.idea.extractedReqs)
      ? project.idea.extractedReqs
      : [];
    const existingNames = new Set(
      project.scope.map((f) => String(f.name || '').trim().toLowerCase())
    );

    const syncedFeatures = [];
    for (const rawReq of extractedReqs) {
      const reqName =
        typeof rawReq === 'string'
          ? rawReq.trim()
          : String(rawReq?.name || rawReq?.title || rawReq?.text || '').trim();
      if (!reqName) continue;
      if (existingNames.has(reqName.toLowerCase())) continue;

      const fCode = nextCode(
        'F',
        project.scope.map((f) => f.id),
        1
      );
      const reqAc =
        typeof rawReq === 'object' && rawReq?.ac
          ? String(rawReq.ac).trim()
          : `Đáp ứng đầy đủ nghiệp vụ "${reqName}" cho ${project.dept}, ghi nhận nhật ký kiểm toán và kiểm tra phân quyền hợp lệ.`;
      const reqVer =
        typeof rawReq === 'object' && rawReq?.ver
          ? String(rawReq.ver).trim()
          : project.version && String(project.version).startsWith('v1')
            ? 'v1.1'
            : 'v1.0';

      const newFeature = {
        id: fCode,
        name: reqName,
        ac: reqAc,
        ver: reqVer,
        uat: 'Chưa UAT'
      };
      project.scope.push(newFeature);
      existingNames.add(reqName.toLowerCase());
      syncedFeatures.push(newFeature);
    }

    let primaryFeature = syncedFeatures[0] || project.scope[0] || null;
    if (!primaryFeature) {
      const fCode = nextCode(
        'F',
        project.scope.map((f) => f.id),
        1
      );
      const refinedVer = project.signedOff || String(project.version || '').includes('1.0') ? 'v1.1' : 'v1.0';
      primaryFeature = {
        id: fCode,
        name: `Theo dõi kiểm toán & cảnh báo SLA tự động (${fCode})`,
        ac: `Ghi nhận 100% thao tác thay đổi trạng thái của ${project.dept}, cảnh báo quá hạn SLA trước 24h và xuất báo cáo đối soát trong < 3 giây.`,
        ver: refinedVer,
        uat: 'Chưa UAT'
      };
      project.scope.push(primaryFeature);
      syncedFeatures.push(primaryFeature);
    }

    handoffSteps.push({
      stage: 1,
      agentId: 'ba_sa',
      agentName: 'AI BA',
      role: 'Phân tích Nghiệp vụ',
      targetTab: 'scope',
      artifactId: primaryFeature.id,
      status: 'completed',
      time: stamp,
      summary:
        syncedFeatures.length > 1
          ? `Đã đồng bộ ${syncedFeatures.length} yêu cầu từ Ý tưởng vào Phạm vi (${syncedFeatures.map((f) => f.id).join(', ')}), trọng tâm ${primaryFeature.id}.`
          : `Đã chốt chức năng ${primaryFeature.id} ("${primaryFeature.name}", ${primaryFeature.ver}) kèm tiêu chí AC vào Phạm vi.`
    });

    // Stage 2 (AI Kiến trúc): Ensure an audit/tracking table exists in project.erd for the new feature
    const tblPrefix = project.code.toLowerCase().replace(/[^a-z0-9]/g, '_');
    const featureTag = primaryFeature.id.toLowerCase().replace(/[^a-z0-9]/g, '_');
    const expectedTableName = `${tblPrefix}_${featureTag}_audit`;
    const existingErd = project.erd.find((e) =>
      String(e.head || '').toLowerCase().startsWith(expectedTableName)
    );

    let erdTableName = expectedTableName;
    if (!existingErd) {
      project.erd.push({
        head: `${expectedTableName} (id, feature_code, entity_id FK, actor_id, event_type, sla_flag, payload_json, created_at)`,
        body: `Bảng kiểm toán & theo dõi hiệu năng dành riêng cho chức năng ${primaryFeature.id} (${primaryFeature.name}), đánh chỉ mục theo (feature_code, created_at).`
      });
    } else {
      erdTableName = String(existingErd.head || expectedTableName).split('(')[0].trim();
    }

    handoffSteps.push({
      stage: 2,
      agentId: 'ba_sa',
      agentName: 'AI Kiến trúc',
      role: 'Kiến trúc Hệ thống & ERD',
      targetTab: 'design',
      artifactId: erdTableName,
      status: 'completed',
      time: stamp,
      summary: existingErd
        ? `Đã xác nhận bảng theo dõi '${erdTableName}' đã sẵn sàng trên ERD cho ${primaryFeature.id}.`
        : `Đã bổ sung bảng kiểm toán & theo dõi '${erdTableName}' vào ERD để phục vụ ${primaryFeature.id}.`
    });

    // Stage 3 (AI Lập kế hoạch): Add linked Sprint task (ST-xx) depending on latest task onto project.items
    const latestTask = project.items[project.items.length - 1];
    const depCode = latestTask ? latestTask.id : '';
    const stCode = nextCode(
      'ST',
      project.items.map((t) => t.id),
      1
    );

    const newTask = {
      id: stCode,
      feature: primaryFeature.id,
      sprint: 'Sprint AI Handoff',
      title: `Triển khai ${primaryFeature.id}: ${primaryFeature.name}`,
      assignee: project.techLead || 'Tech Lead',
      side: 'tech',
      start: formatDateISO(1),
      end: formatDateISO(6),
      pts: 5,
      status: 'doing',
      dep: depCode
    };
    project.items.push(newTask);

    handoffSteps.push({
      stage: 3,
      agentId: 'planner',
      agentName: 'AI Lập kế hoạch',
      role: 'Sprint, Đầu việc & Gantt',
      targetTab: 'tasks',
      artifactId: stCode,
      status: 'completed',
      time: stamp,
      summary: `Đã tạo đầu việc ${stCode} gắn chức năng ${primaryFeature.id}${depCode ? ` (phụ thuộc ${depCode})` : ''} giao ${newTask.assignee} trên Kanban & Gantt.`
    });

    // Stage 4 (AI Kiểm thử): Add linked UAT Test Case (TC-xx) verifying the synced feature's AC onto project.uat
    const tcCode = nextCode(
      'TC',
      project.uat.map((u) => u.id),
      1
    );
    const newTestCase = {
      id: tcCode,
      desc: `[AC Testcase · ${primaryFeature.id}] Xác minh tiêu chí AC cho "${primaryFeature.name}": ${primaryFeature.ac}`,
      label: 'AC Testcase (AI)',
      lCls: 'info',
      action: `Chạy kiểm thử trên Staging ngay sau khi hoàn tất ${stCode} để sẵn sàng Cổng ký V1.`
    };
    project.uat.push(newTestCase);

    handoffSteps.push({
      stage: 4,
      agentId: 'qa',
      agentName: 'AI Kiểm thử',
      role: 'Test Case theo AC & UAT',
      targetTab: 'uat',
      artifactId: tcCode,
      status: 'completed',
      time: stamp,
      summary: `Đã sinh kịch bản kiểm thử ${tcCode} bám sát AC của ${primaryFeature.id} vào danh sách UAT.`
    });

    project.logs.unshift(
      `[${stamp}] [AI Handoff Pipeline] Hoàn tất chuỗi 4 bước BA → Kiến trúc → Lập kế hoạch → Kiểm thử: ${primaryFeature.id} → ${erdTableName} → ${stCode}${depCode ? ` (dep ${depCode})` : ''} → ${tcCode}.`
    );

    await saveState(state);
    res.json(formatStateResponse(state, { handoffSteps }));
  })
);

// 6b. Apply Proposed AI Actions to a Project (with optional Smart Group Escalation)
app.post(
  '/api/projects/:code/ai/apply-actions',
  asyncHandler(async (req, res) => {
    const { code } = req.params;
    const { actions, notifyGroup, notifyReason, actorName } = req.body || {};

    const state = await loadState();
    const project = state.projects.find(
      (p) => String(p.code).toLowerCase() === String(code).toLowerCase()
    );

    if (!project) {
      return res.status(404).json({ error: `Không tìm thấy dự án ${code}.` });
    }

    const actionList = Array.isArray(actions) ? actions : [];
    if (actionList.length === 0 && !notifyGroup) {
      return res.status(400).json({ error: 'Không có hành động hợp lệ nào để thực thi.' });
    }

    const result = await executeAiActions(state, project, {
      actions: actionList,
      notifyGroup: Boolean(notifyGroup),
      notifyReason,
      actorName: actorName || 'Trợ lý AI QLDA'
    });

    await saveState(state);

    res.json(
      formatStateResponse(state, {
        notifiedGroup: Boolean(notifyGroup),
        appliedSummaries: result.appliedSummaries,
        ...(result.escalatedThreadId ? { escalatedThreadId: result.escalatedThreadId } : {})
      })
    );
  })
);

// 6b-2. AI Presenter — Generate Interactive Slide Deck & Save to project.idea.presentation
app.post(
  '/api/projects/:code/ai/present',
  asyncHandler(async (req, res) => {
    const { code } = req.params;
    const { rawIdea, fileName, fileText, prompt, audienceMode } = req.body || {};

    const state = await loadState();
    const project = state.projects.find(
      (p) => String(p.code).toLowerCase() === String(code).toLowerCase()
    );

    if (!project) {
      return res.status(404).json({ error: `Không tìm thấy dự án ${code}.` });
    }

    project.idea = project.idea && typeof project.idea === 'object' ? project.idea : {};
    project.logs = Array.isArray(project.logs) ? project.logs : [];

    const cleanRawIdea = String(rawIdea || project.idea.rawIdea || project.why?.problem || '').trim();
    const cleanPrompt = String(prompt || '').trim();
    const cleanFileText = String(fileText || '').trim();
    const cleanFileName = String(fileName || '').trim();

    const slideRequestMessage =
      cleanPrompt || `Tạo bộ slide thuyết trình chuyên sâu cho dự án ${project.code} (${project.name}).`;
    const sourceText = [cleanFileText, cleanRawIdea ? `Ý tưởng / bài toán gốc:\n${cleanRawIdea.slice(0, 1400)}` : '']
      .filter(Boolean)
      .join('\n\n');

    const deck = await generatePresentationDeck({
      message: slideRequestMessage,
      fileText: sourceText,
      fileName: cleanFileName || (cleanRawIdea ? 'y-tuong.txt' : ''),
      audienceMode,
      project,
      allProjects: state.projects,
      aiConfig: state.aiConfig,
      aiRoles: state.aiRoles,
      aiProviders: state.aiProviders
    });

    project.idea.presentation = deck.presentation;
    if (deck.presentation?.summary) {
      project.idea.aiSummary = deck.presentation.summary;
    }

    const agentProfile = resolveAgentProfile('presenter', state.aiRoles);
    recordAiUsage(state, {
      projectCode: project.code,
      agentId: agentProfile.id,
      agentName: agentProfile.name,
      providerId: deck.providerId,
      providerName: deck.providerName,
      model: deck.modelUsed,
      engineMode: deck.engineMode,
      tokensIn: deck.tokensIn,
      tokensOut: deck.tokensOut,
      costVnd: deck.costVnd,
      action: `Slide Deck: ${String(deck.presentation?.title || project.name).slice(0, 90)}`
    });

    const slideCount = Array.isArray(deck.presentation?.slides) ? deck.presentation.slides.length : 0;
    project.logs.unshift(
      `[${nowStamp()}] [AI Thuyết trình] Đã tạo bộ Slide "${deck.presentation?.title || project.name}" (${slideCount} slide · ${deck.modelUsed}) và lưu vào tab Ý tưởng & Trình bày.`
    );

    await saveState(state);

    res.json(
      buildPublicState(state, {
        presentation: deck.presentation,
        engineMode: deck.engineMode,
        modelUsed: deck.modelUsed,
        providerName: deck.providerName
      })
    );
  })
);

// 6c. Execute AI Virtual Tech Office Bot action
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
      const already = project.scope.find((feature) =>
        /báo cáo tổng hợp & cảnh báo sla tự động/i.test(String(feature?.name || ''))
      );
      if (already) {
        project.logs.unshift(
          `[${nowStamp()}] [AI BA Bot] Đã có ${already.id}. Không tạo thêm chức năng và BRD trùng.`
        );
      } else {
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
      }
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

// 7. AI Office Chat (with Natural Command & Progress File Parser + optional Auto-Apply)
app.post(
  '/api/ai/chat',
  asyncHandler(async (req, res) => {
    const { agentId, message, projectCode, fileText, fileName, autoApply, audienceMode, history } = req.body || {};
    const chatHistory = sanitizeChatHistory(history);
    const cleanMsg = String(message || '').trim();
    const cleanFileText = String(fileText || '').trim();
    if (!cleanMsg && !cleanFileText) {
      return res.status(400).json({ ok: false, error: 'Thiếu nội dung tin nhắn (message) hoặc tệp tiến độ (fileText).' });
    }

    const state = await loadState();
    const project = projectCode
      ? state.projects.find(
          (p) => String(p.code).toLowerCase() === String(projectCode).trim().toLowerCase()
        ) || null
      : null;

    const effectivePrompt = cleanFileText
      ? `${cleanMsg ? `${cleanMsg}\n\n` : ''}[Nội dung tệp tiến độ: ${String(fileName || 'progress.txt').trim()}]\n${cleanFileText.slice(0, 1500)}`
      : cleanMsg;

    const isPresentationRequest = shouldGeneratePresentation(agentId, cleanMsg, cleanFileText, chatHistory);

    if (isPresentationRequest) {
      const deck = await generatePresentationDeck({
        message: cleanMsg,
        fileText: cleanFileText,
        fileName: String(fileName || '').trim(),
        audienceMode,
        history: chatHistory,
        project,
        allProjects: state.projects,
        aiConfig: state.aiConfig,
        aiRoles: state.aiRoles,
        aiProviders: state.aiProviders
      });

      const agentProfile = resolveAgentProfile(agentId || 'presenter', state.aiRoles);
      const enabledTools = getEnabledToolsForRole(agentProfile);
      recordAiUsage(state, {
        projectCode: project?.code || '',
        agentId: agentProfile.id,
        agentName: agentProfile.name,
        providerId: deck.providerId,
        providerName: deck.providerName,
        model: deck.modelUsed,
        engineMode: deck.engineMode,
        tokensIn: deck.tokensIn,
        tokensOut: deck.tokensOut,
        costVnd: deck.costVnd,
        action: cleanMsg ? `Slide: ${cleanMsg.slice(0, 90)}` : `Slide từ tệp ${fileName || 'tài liệu'}`
      });

      const parsed = parseNaturalCommands({
        message: cleanMsg,
        fileText: cleanFileText,
        project
      });

      const proposedActions = project
        ? [
            {
              type: 'save_presentation',
              label: 'Lưu bộ Slide vào tab Ý tưởng & Trình bày',
              presentation: deck.presentation
            },
            ...parsed.actions
          ]
        : [...parsed.actions];

      if (autoApply && proposedActions.length > 0 && project) {
        const execRes = await executeAiActions(state, project, {
          actions: proposedActions,
          notifyGroup: parsed.notifyGroup,
          notifyReason: parsed.notifyReason,
          actorName: agentProfile.name || 'AI Thuyết trình'
        });
        await saveState(state);

        return res.json({
          ok: true,
          reply: deck.reply,
          presentation: deck.presentation,
          engine: deck.engine,
          engineMode: deck.engineMode,
          modelUsed: deck.modelUsed,
          providerId: deck.providerId,
          providerName: deck.providerName,
          tokensIn: deck.tokensIn,
          tokensOut: deck.tokensOut,
          costVnd: deck.costVnd,
          proposedActions,
          appliedSummaries: execRes.appliedSummaries,
          handoff: null,
          enabledToolsCount: enabledTools.length,
          notifyGroup: parsed.notifyGroup,
          notifyReason: parsed.notifyReason,
          autoApplied: true,
          state: formatStateResponse(state)
        });
      }

      await saveState(state);

      return res.json({
        ok: true,
        reply: deck.reply,
        presentation: deck.presentation,
        engine: deck.engine,
        engineMode: deck.engineMode,
        modelUsed: deck.modelUsed,
        providerId: deck.providerId,
        providerName: deck.providerName,
        tokensIn: deck.tokensIn,
        tokensOut: deck.tokensOut,
        costVnd: deck.costVnd,
        proposedActions,
        handoff: null,
        enabledToolsCount: enabledTools.length,
        notifyGroup: parsed.notifyGroup,
        notifyReason: parsed.notifyReason,
        autoApplied: false
      });
    }

    const aiResult = await generateAgentChatReply({
      agentId: agentId || 'pulse',
      message: effectivePrompt,
      recentMessages: chatHistory,
      project,
      allProjects: state.projects,
      aiConfig: state.aiConfig,
      aiRoles: state.aiRoles,
      aiProviders: state.aiProviders
    });
    const {
      reply,
      toolCalls = [],
      handoff = null,
      engine,
      engineMode,
      modelUsed,
      providerId,
      providerName,
      tokensIn,
      tokensOut,
      costVnd
    } = aiResult;

    const agentProfile = resolveAgentProfile(agentId || 'pulse', state.aiRoles);
    const enabledTools = getEnabledToolsForRole(agentProfile);
    recordAiUsage(state, {
      projectCode: project?.code || '',
      agentId: agentProfile.id,
      agentName: agentProfile.name,
      providerId,
      providerName,
      model: modelUsed,
      engineMode,
      tokensIn,
      tokensOut,
      costVnd,
      action: cleanMsg ? `Chat: ${cleanMsg.slice(0, 90)}` : `Phân tích tệp ${fileName || 'tiến độ'}`
    });

    const parsed = parseNaturalCommands({
      message: cleanMsg,
      fileText: cleanFileText,
      project
    });

    const normalizedToolCalls = Array.isArray(toolCalls)
      ? toolCalls.map((tc, idx) => ({
          id: tc.id || `tc_${Date.now().toString(36)}_${idx + 1}`,
          tool: String(tc.tool || '').trim(),
          label: String(tc.label || tc.tool || '').trim(),
          preview: String(tc.preview || '').trim(),
          params: tc.params && typeof tc.params === 'object' ? tc.params : {}
        })).filter((tc) => tc.tool)
      : [];

    const proposedActions =
      normalizedToolCalls.length > 0 ? normalizedToolCalls : parsed.actions;

    if (autoApply && proposedActions.length > 0 && project) {
      const execRes = await executeAiActions(state, project, {
        actions: proposedActions,
        notifyGroup: parsed.notifyGroup,
        notifyReason: parsed.notifyReason,
        actorName: agentProfile.name || 'AI Auto-Update'
      });
      await saveState(state);

      return res.json({
        ok: true,
        reply,
        engine,
        engineMode,
        modelUsed,
        providerId,
        providerName,
        tokensIn,
        tokensOut,
        costVnd,
        proposedActions,
        appliedSummaries: execRes.appliedSummaries,
        handoff: handoff || null,
        enabledToolsCount: enabledTools.length,
        notifyGroup: parsed.notifyGroup,
        notifyReason: parsed.notifyReason,
        autoApplied: true,
        state: formatStateResponse(state)
      });
    }

    await saveState(state);

    res.json({
      ok: true,
      reply,
      engine,
      engineMode,
      modelUsed,
      providerId,
      providerName,
      tokensIn,
      tokensOut,
      costVnd,
      proposedActions,
      handoff: handoff || null,
      enabledToolsCount: enabledTools.length,
      notifyGroup: parsed.notifyGroup,
      notifyReason: parsed.notifyReason,
      autoApplied: false
    });
  })
);

// 8. War Room — Create thread
app.post(
  '/api/warroom',
  asyncHandler(async (req, res) => {
    const { projectCode, title, severity, raisedBy, suggestedAction, chatContext } = req.body || {};
    const cleanTitle = String(title || '').trim();
    if (!cleanTitle) {
      return res.status(400).json({ error: 'Thiếu tiêu đề phiên War Room (title).' });
    }

    const state = await loadState();
    state.warRoomThreads = Array.isArray(state.warRoomThreads) ? state.warRoomThreads : [];

    const project =
      state.projects.find(
        (p) => String(p.code).toLowerCase() === String(projectCode || '').trim().toLowerCase()
      ) || state.projects[0] || null;

    const createdThreadId = nextCode(
      'WR',
      state.warRoomThreads.map((t) => t.id),
      1
    );
    const actor = String(raisedBy || 'Ban quản lý').trim();
    const allowedActions = ['create_task', 'create_cr', 'comment_only'];
    const normalizedAction = allowedActions.includes(suggestedAction)
      ? suggestedAction
      : 'create_task';

    const newThread = {
      id: createdThreadId,
      projectCode: project ? project.code : String(projectCode || 'GENERAL'),
      projectName: project ? project.name : 'Danh mục QLDA',
      title: cleanTitle,
      severity: String(severity || 'high').toLowerCase(),
      status: 'open',
      raisedBy: actor,
      createdAt: nowStamp(),
      suggestedAction: normalizedAction,
      resolvedBy: null,
      resolvedAt: null,
      executedAction: null,
      messages: buildMultiAgentDebate(cleanTitle, project, actor, chatContext)
    };

    state.warRoomThreads.unshift(newThread);

    if (project) {
      project.logs = Array.isArray(project.logs) ? project.logs : [];
      project.logs.unshift(
        `[${nowStamp()}] [War Room ${createdThreadId}] ${actor} mở phiên xử lý: ${cleanTitle}`
      );
    }

    await saveState(state);

    const webhookResult = await dispatchWebhookIfEnabled(state, {
      event: 'qlda.warroom.created',
      threadId: createdThreadId,
      projectCode: newThread.projectCode,
      projectName: newThread.projectName,
      severity: newThread.severity,
      raisedBy: actor,
      title: cleanTitle,
      timestamp: new Date().toISOString()
    });

    res.status(201).json(formatStateResponse(state, { createdThreadId, webhookResult }));
  })
);

// 9. War Room — Human reply + AI follow-up
app.post(
  '/api/warroom/:id/reply',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { senderName, text, agentId } = req.body || {};
    const cleanText = String(text || '').trim();
    if (!cleanText) {
      return res.status(400).json({ error: 'Thiếu nội dung phản hồi (text).' });
    }

    const state = await loadState();
    state.warRoomThreads = Array.isArray(state.warRoomThreads) ? state.warRoomThreads : [];

    const thread = state.warRoomThreads.find(
      (t) => String(t.id).toLowerCase() === String(id).toLowerCase()
    );
    if (!thread) {
      return res.status(404).json({ error: `Không tìm thấy phiên War Room ${id}.` });
    }

    thread.messages = Array.isArray(thread.messages) ? thread.messages : [];
    const stamp = nowStamp();
    const humanSender = String(senderName || 'Ban quản lý').trim();

    thread.messages.push({
      id: `MSG-${Date.now()}-H`,
      agentId: 'human',
      sender: humanSender,
      role: 'Người điều hành',
      time: stamp,
      isHuman: true,
      text: cleanText
    });

    const project =
      state.projects.find(
        (p) => String(p.code).toLowerCase() === String(thread.projectCode || '').toLowerCase()
      ) || null;

    const aiReplies = await generateWarRoomReplies({
      thread,
      humanText: cleanText,
      project,
      allProjects: state.projects,
      aiConfig: state.aiConfig,
      aiRoles: state.aiRoles,
      aiProviders: state.aiProviders
    });

    for (const replyMsg of aiReplies) {
      thread.messages.push(replyMsg);
      recordAiUsage(state, {
        projectCode: thread.projectCode || project?.code || '',
        agentId: replyMsg.agentId,
        agentName: replyMsg.sender,
        providerId: replyMsg.providerId || null,
        providerName: replyMsg.providerName || 'QLDA Local Engine',
        model: replyMsg.modelUsed || 'QLDA Local Engine',
        engineMode: replyMsg.engine || 'local',
        tokensIn: replyMsg.tokensIn || 0,
        tokensOut: replyMsg.tokensOut || 0,
        costVnd: replyMsg.costVnd || 0,
        action: `War Room ${thread.id}: ${cleanText.slice(0, 80)}`
      });
    }

    await saveState(state);
    res.json(formatStateResponse(state, { aiReplies }));
  })
);

// 10. War Room — Resolve & Execute Action
app.post(
  '/api/warroom/:id/resolve',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { actorName, executeAction } = req.body || {};
    const allowedActions = ['create_task', 'create_cr', 'comment_only'];
    const action = allowedActions.includes(executeAction) ? executeAction : 'comment_only';
    const actor = String(actorName || 'Ban quản lý').trim();

    const state = await loadState();
    state.warRoomThreads = Array.isArray(state.warRoomThreads) ? state.warRoomThreads : [];

    const thread = state.warRoomThreads.find(
      (t) => String(t.id).toLowerCase() === String(id).toLowerCase()
    );
    if (!thread) {
      return res.status(404).json({ error: `Không tìm thấy phiên War Room ${id}.` });
    }

    const stamp = nowStamp();
    thread.status = 'resolved';
    thread.resolvedBy = actor;
    thread.resolvedAt = stamp;
    thread.executedAction = action;
    thread.messages = Array.isArray(thread.messages) ? thread.messages : [];

    const project =
      state.projects.find(
        (p) => String(p.code).toLowerCase() === String(thread.projectCode || '').toLowerCase()
      ) || null;

    let actionSummary = 'Ghi nhận quyết định & đóng phiên War Room.';
    let createdItemId = null;

    if (project) {
      project.comments = Array.isArray(project.comments) ? project.comments : [];
      project.logs = Array.isArray(project.logs) ? project.logs : [];
      project.items = Array.isArray(project.items) ? project.items : [];
      project.crs = Array.isArray(project.crs) ? project.crs : [];

      if (action === 'create_task') {
        const stCode = nextCode(
          'ST',
          project.items.map((t) => t.id),
          1
        );
        createdItemId = stCode;
        const firstFeature = project.scope?.[0]?.id || 'F-01';
        project.items.unshift({
          id: stCode,
          feature: firstFeature,
          sprint: 'War Room Hotfix',
          title: `[Ưu tiên War Room ${thread.id}] ${thread.title}`,
          assignee: project.techLead || 'Tech Lead',
          side: 'tech',
          start: formatDateISO(0),
          end: formatDateISO(4),
          pts: 5,
          status: 'doing',
          dep: ''
        });
        actionSummary = `Đã tạo task ưu tiên ${stCode} (trạng thái Doing, giao ${project.techLead || 'Tech Lead'}) trên Kanban & Gantt.`;
      } else if (action === 'create_cr') {
        const crCode = nextCode(
          'CR',
          project.crs.map((c) => c.id),
          1
        );
        createdItemId = crCode;
        project.crs.unshift({
          id: crCode,
          desc: `[Từ War Room ${thread.id}] ${thread.title}`,
          impact: 'Đề xuất từ War Room — chuyển sang phạm vi V2 để bảo vệ mốc Go-Live hiện tại.',
          target: 'V2',
          status: 'Chờ duyệt CR',
          pending: true
        });
        actionSummary = `Đã khởi tạo Change Request ${crCode} (đích V2, chờ duyệt) trong danh sách CR của ${project.code}.`;
      }

      project.comments.unshift({
        author: `${actor} (War Room ${thread.id})`,
        time: `Hôm nay · ${stamp.split(' ')[1] || stamp}`,
        tag: 'War Room',
        location: `War Room › ${thread.id}`,
        moduleId: action === 'create_task' ? 'tasks' : action === 'create_cr' ? 'scope' : 'overview',
        text: `Đã chốt xử lý "${thread.title}". ${actionSummary}`
      });

      project.logs.unshift(
        `[${stamp}] [War Room ${thread.id} Resolved] ${actor} chốt phương án (${action}): ${actionSummary}`
      );
    }

    thread.messages.push({
      id: `MSG-${Date.now()}-RES`,
      agentId: 'pulse',
      sender: 'Hệ thống War Room',
      role: 'Kết luận phiên',
      time: stamp,
      isHuman: false,
      text: `${actor} đã đóng phiên ${thread.id}. ${actionSummary}`
    });

    await saveState(state);
    res.json(formatStateResponse(state, { resolvedThreadId: thread.id, createdItemId }));
  })
);

// 11. Webhook Settings — Update
app.patch(
  '/api/settings/webhook',
  asyncHandler(async (req, res) => {
    const { url, enabled } = req.body || {};
    const state = await loadState();
    state.webhookConfig = {
      url: String(url || '').trim(),
      enabled: Boolean(enabled)
    };
    await saveState(state);
    res.json(formatStateResponse(state));
  })
);

// 12. Webhook Settings — Test delivery
app.post(
  '/api/settings/webhook/test',
  asyncHandler(async (req, res) => {
    const state = await loadState();
    const targetUrl = String(req.body?.url ?? state.webhookConfig?.url ?? '').trim();

    if (!targetUrl) {
      return res.json({
        ok: true,
        delivered: false,
        detail: 'Chưa nhập URL Webhook. Đã xác thực cấu hình ở chế độ cảnh báo nội bộ (chưa gửi ra ngoài).'
      });
    }

    const result = await sendWebhookAlert(targetUrl, {
      event: 'qlda.webhook.test',
      message: 'Tin nhắn kiểm tra kết nối Webhook từ Văn phòng Công nghệ QLDA.',
      aiEngine: getAiEngineMode(state.aiConfig, state.aiProviders),
      dbMode: getDbMode(),
      timestamp: new Date().toISOString()
    });

    res.json({
      ok: true,
      delivered: result.delivered,
      detail: result.detail
    });
  })
);

function normalizeRoleSkills(skills, roleId = 'ai') {
  if (!Array.isArray(skills)) return [];
  const allowedTiers = new Set(['cheap', 'standard', 'reasoning']);
  return skills
    .map((s, idx) => {
      if (typeof s === 'string') {
        const name = s.trim();
        return name
          ? {
              id: `sk_${roleId}_${Date.now().toString(36)}_${idx}`,
              ref: `QLDA-${String(roleId).toUpperCase().slice(0, 4)}-${String(idx + 1).padStart(2, '0')}`,
              name,
              desc: '',
              body: '',
              status: 'active',
              tier: 'standard',
              isDefault: false,
              enabled: true,
              version: 1,
              source: 'Tùy chỉnh'
            }
          : null;
      }
      if (s && typeof s === 'object') {
        const name = String(s.name || '').trim();
        const desc = String(s.desc || '').trim();
        if (!name && !desc) return null;
        const enabled = s.enabled !== undefined ? Boolean(s.enabled) : s.status !== 'disabled';
        const rawTier = String(s.tier || 'standard').toLowerCase();
        return {
          id: String(s.id || `sk_${roleId}_${idx + 1}`).trim(),
          ref: String(
            s.ref || `QLDA-${String(roleId).toUpperCase().slice(0, 4)}-${String(idx + 1).padStart(2, '0')}`
          ).trim(),
          name: name || 'Kỹ năng chuyên môn',
          desc,
          body: String(s.body ?? desc).trim(),
          status: s.status === 'disabled' || !enabled ? 'disabled' : String(s.status || 'active'),
          tier: allowedTiers.has(rawTier) ? rawTier : 'standard',
          isDefault: Boolean(s.isDefault),
          enabled,
          version: Number.isFinite(Number(s.version)) && Number(s.version) > 0 ? Math.round(Number(s.version)) : 1,
          source: String(s.source || 'QLDA Playbook v1.0').trim()
        };
      }
      return null;
    })
    .filter(Boolean);
}

function normalizeRoleLessons(lessons, roleId = 'ai') {
  if (!Array.isArray(lessons)) return [];
  const stamp = nowFullStamp();
  return lessons
    .map((l, idx) => {
      if (typeof l === 'string') {
        const text = l.trim();
        return text
          ? { id: `ls_${roleId}_${idx + 1}`, text, source: 'manual', active: true, at: stamp }
          : null;
      }
      if (l && typeof l === 'object' && String(l.text || '').trim()) {
        return {
          id: String(l.id || `ls_${roleId}_${idx + 1}`).trim(),
          text: String(l.text).trim(),
          source: String(l.source || 'manual').trim(),
          active: l.active !== false,
          at: String(l.at || stamp).trim()
        };
      }
      return null;
    })
    .filter(Boolean);
}

function normalizeRoleDocs(docs, roleId = 'ai') {
  if (!Array.isArray(docs)) return [];
  const stamp = nowFullStamp();
  return docs
    .filter((d) => d && typeof d === 'object' && (String(d.title || '').trim() || String(d.body || '').trim()))
    .map((d, idx) => ({
      id: String(d.id || `doc_${roleId}_${idx + 1}`).trim(),
      title: String(d.title || `Tài liệu #${idx + 1}`).trim(),
      body: String(d.body || '').trim(),
      at: String(d.at || stamp).trim()
    }));
}

function normalizeRoleModelRef(ref) {
  if (ref === null) return null;
  if (ref && typeof ref === 'object') {
    const providerId = String(ref.providerId || '').trim();
    const model = String(ref.model || '').trim();
    if (providerId && model) {
      return { providerId, model };
    }
  }
  return null;
}

function normalizeProviderModels(models, fallback = []) {
  if (!Array.isArray(models)) return structuredClone(fallback);
  const allowedTiers = new Set(['cheap', 'standard', 'reasoning']);
  return models
    .filter((m) => m && typeof m === 'object' && String(m.id || '').trim())
    .map((m) => {
      const id = String(m.id).trim();
      const tier = allowedTiers.has(String(m.tier || '').toLowerCase())
        ? String(m.tier).toLowerCase()
        : 'standard';
      return {
        id,
        name: String(m.name || id).trim(),
        tier,
        context: String(m.context || '128K').trim(),
        enabled: m.enabled !== false
      };
    });
}

function normalizeStringList(list) {
  if (!Array.isArray(list)) return [];
  return list.map((item) => String(item || '').trim()).filter(Boolean);
}

function slugifyRoleId(input) {
  const base = String(input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 36);
  return base || `ai_role_${Date.now().toString(36)}`;
}

// 12a. AI Model Config — Update (Legacy compatibility)
app.patch(
  '/api/settings/ai-config',
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const state = await loadState();
    const current = { ...defaultAiConfig(), ...(state.aiConfig || {}) };

    const allowedProviders = new Set(['auto', 'gemini', 'openai', 'custom', 'local']);
    if (body.provider !== undefined) {
      const nextProvider = String(body.provider || '').trim().toLowerCase();
      if (!allowedProviders.has(nextProvider)) {
        return res.status(400).json({
          error: 'Nhà cung cấp AI không hợp lệ. Chỉ hỗ trợ: auto, gemini, openai, custom, local.'
        });
      }
      current.provider = nextProvider;
    }

    if (body.model !== undefined) {
      const nextModel = String(body.model || '').trim();
      if (nextModel) {
        current.model = nextModel;
      }
    }

    if (body.temperature !== undefined) {
      const parsedTemp = Number(body.temperature);
      if (Number.isFinite(parsedTemp)) {
        current.temperature = Math.max(0, Math.min(1.5, Math.round(parsedTemp * 100) / 100));
      }
    }

    if (body.customBaseUrl !== undefined) {
      const nextUrl = String(body.customBaseUrl || '').trim();
      if (nextUrl && !isSafeExternalUrl(nextUrl)) {
        return res.status(400).json({
          error: 'Custom Base URL không hợp lệ hoặc bị chặn bởi chính sách chống SSRF (chặn localhost và dải IP nội bộ).'
        });
      }
      current.customBaseUrl = nextUrl;
    }

    if (body.clearGeminiKey === true) {
      current.geminiKey = '';
    } else if (typeof body.geminiKey === 'string' && body.geminiKey.trim()) {
      current.geminiKey = body.geminiKey.trim();
    }

    if (body.clearOpenaiKey === true) {
      current.openaiKey = '';
    } else if (typeof body.openaiKey === 'string' && body.openaiKey.trim()) {
      current.openaiKey = body.openaiKey.trim();
    }

    if (body.clearCustomKey === true) {
      current.customKey = '';
    } else if (typeof body.customKey === 'string' && body.customKey.trim()) {
      current.customKey = body.customKey.trim();
    }

    state.aiConfig = current;
    await saveState(state);
    res.json(buildPublicState(state));
  })
);

// 12b. AI Model Config — Test Connection (Legacy compatibility)
app.post(
  '/api/settings/ai-config/test',
  asyncHandler(async (req, res) => {
    const state = await loadState();
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const effectiveConfig = { ...defaultAiConfig(), ...(state.aiConfig || {}) };

    if (body.provider && ['auto', 'gemini', 'openai', 'custom', 'local'].includes(String(body.provider).toLowerCase())) {
      effectiveConfig.provider = String(body.provider).toLowerCase();
    }
    if (typeof body.model === 'string' && body.model.trim()) {
      effectiveConfig.model = body.model.trim();
    }
    if (body.temperature !== undefined && Number.isFinite(Number(body.temperature))) {
      effectiveConfig.temperature = Number(body.temperature);
    }
    if (typeof body.customBaseUrl === 'string' && body.customBaseUrl.trim()) {
      effectiveConfig.customBaseUrl = body.customBaseUrl.trim();
    }
    if (typeof body.geminiKey === 'string' && body.geminiKey.trim()) {
      effectiveConfig.geminiKey = body.geminiKey.trim();
    }
    if (typeof body.openaiKey === 'string' && body.openaiKey.trim()) {
      effectiveConfig.openaiKey = body.openaiKey.trim();
    }
    if (typeof body.customKey === 'string' && body.customKey.trim()) {
      effectiveConfig.customKey = body.customKey.trim();
    }

    const result = await testAiConnection(effectiveConfig);
    res.json(result);
  })
);

// 12p-1. AI Providers — Create account
app.post(
  '/api/settings/ai-providers',
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const presetKey = String(body.preset || body.kind || 'custom').trim().toLowerCase();
    const preset = AI_PROVIDER_PRESETS[presetKey] || AI_PROVIDER_PRESETS.custom;
    const name = String(body.name || preset.label || '').trim();
    if (!name) {
      return res.status(400).json({ error: 'Thiếu tên tài khoản nhà cung cấp AI (name).' });
    }

    const baseUrl = String(body.baseUrl ?? preset.baseUrl ?? '').trim();
    if (baseUrl && !isSafeExternalUrl(baseUrl)) {
      return res.status(400).json({
        error: 'Base URL không hợp lệ hoặc bị chặn bởi chính sách chống SSRF (chỉ cho phép URL công khai http/https, chặn localhost/IP nội bộ).'
      });
    }

    const state = await loadState();
    state.aiProviders =
      Array.isArray(state.aiProviders) && state.aiProviders.length > 0
        ? state.aiProviders
        : defaultAiProviders();

    let id = body.id ? slugifyRoleId(body.id) : `prov_${preset.id}_${Date.now().toString(36)}`;
    if (state.aiProviders.some((p) => String(p.id).toLowerCase() === id.toLowerCase())) {
      id = `${id}_${Date.now().toString(36).slice(-4)}`;
    }

    const allowedKinds = new Set(['gemini', 'openai', 'anthropic', 'openai_compat']);
    const rawKind = String(body.kind || preset.kind || 'openai_compat').trim().toLowerCase();
    const kind = allowedKinds.has(rawKind) ? rawKind : preset.kind;

    const newProvider = {
      id,
      name,
      preset: AI_PROVIDER_PRESETS[presetKey] ? presetKey : 'custom',
      kind,
      baseUrl,
      apiKey: typeof body.apiKey === 'string' ? body.apiKey.trim() : '',
      enabled: body.enabled !== false,
      monthlyBudgetVnd: Number.isFinite(Number(body.monthlyBudgetVnd))
        ? Math.max(0, Math.round(Number(body.monthlyBudgetVnd)))
        : 2000000,
      usedMonthVnd: 0,
      models: Array.isArray(body.models) && body.models.length > 0
        ? normalizeProviderModels(body.models, preset.models)
        : structuredClone(preset.models || []),
      customModels: normalizeStringList(body.customModels),
      lastTestOk: null,
      lastTestMessage: '',
      lastTestedAt: null,
      modelsSyncedAt: nowFullStamp()
    };

    state.aiProviders.push(newProvider);
    await saveState(state);
    res.status(201).json(buildPublicState(state, { createdProviderId: newProvider.id }));
  })
);

// 12p-2. AI Providers — Sync model catalog for all enabled providers
app.post(
  '/api/settings/ai-providers/sync',
  asyncHandler(async (_req, res) => {
    const state = await loadState();
    state.aiProviders =
      Array.isArray(state.aiProviders) && state.aiProviders.length > 0
        ? state.aiProviders
        : defaultAiProviders();

    const stamp = nowFullStamp();
    let syncedCount = 0;

    for (const prov of state.aiProviders) {
      if (!prov || prov.enabled === false) continue;
      const preset = AI_PROVIDER_PRESETS[prov.preset] || AI_PROVIDER_PRESETS.custom;
      const existingById = new Map((prov.models || []).map((m) => [m.id, m]));
      const merged = (preset.models || []).map((pm) => {
        const prev = existingById.get(pm.id);
        return prev ? { ...pm, enabled: prev.enabled } : { ...pm };
      });
      // Keep any custom entries already in prov.models
      for (const m of prov.models || []) {
        if (!merged.some((x) => x.id === m.id)) {
          merged.push(m);
        }
      }
      prov.models = merged;
      prov.modelsSyncedAt = stamp;
      syncedCount += 1;
    }

    await saveState(state);
    res.json(buildPublicState(state, { syncedCount, syncedAt: stamp }));
  })
);

// 12p-3. AI Providers — Update account
app.patch(
  '/api/settings/ai-providers/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const body = req.body || {};
    const state = await loadState();
    state.aiProviders =
      Array.isArray(state.aiProviders) && state.aiProviders.length > 0
        ? state.aiProviders
        : defaultAiProviders();

    const idx = state.aiProviders.findIndex(
      (p) => String(p.id || '').toLowerCase() === String(id || '').trim().toLowerCase()
    );
    if (idx === -1) {
      return res.status(404).json({ error: `Không tìm thấy nhà cung cấp AI '${id}'.` });
    }

    const current = state.aiProviders[idx];
    const updated = { ...current };

    if (body.name !== undefined) {
      const nextName = String(body.name || '').trim();
      if (!nextName) {
        return res.status(400).json({ error: 'Tên tài khoản nhà cung cấp AI không được để trống.' });
      }
      updated.name = nextName;
    }

    if (body.baseUrl !== undefined) {
      const nextUrl = String(body.baseUrl || '').trim();
      if (nextUrl && !isSafeExternalUrl(nextUrl)) {
        return res.status(400).json({
          error: 'Base URL không hợp lệ hoặc bị chặn bởi chính sách chống SSRF (chỉ cho phép URL công khai http/https, chặn localhost/IP nội bộ).'
        });
      }
      updated.baseUrl = nextUrl;
    }

    if (body.enabled !== undefined) {
      updated.enabled = Boolean(body.enabled);
    }

    if (body.monthlyBudgetVnd !== undefined) {
      const n = Number(body.monthlyBudgetVnd);
      if (Number.isFinite(n)) {
        updated.monthlyBudgetVnd = Math.max(0, Math.round(n));
      }
    }

    if (body.models !== undefined) {
      updated.models = normalizeProviderModels(body.models, current.models || []);
    }

    if (body.customModels !== undefined) {
      updated.customModels = normalizeStringList(body.customModels);
    }

    if (body.clearApiKey === true) {
      updated.apiKey = '';
      updated.lastTestOk = null;
      updated.lastTestMessage = '';
    } else if (typeof body.apiKey === 'string' && body.apiKey.trim()) {
      updated.apiKey = body.apiKey.trim();
    }

    state.aiProviders[idx] = updated;
    await saveState(state);
    res.json(buildPublicState(state));
  })
);

// 12p-4. AI Providers — Delete account & clear dangling role refs
app.delete(
  '/api/settings/ai-providers/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const state = await loadState();
    state.aiProviders =
      Array.isArray(state.aiProviders) && state.aiProviders.length > 0
        ? state.aiProviders
        : defaultAiProviders();

    const idx = state.aiProviders.findIndex(
      (p) => String(p.id || '').toLowerCase() === String(id || '').trim().toLowerCase()
    );
    if (idx === -1) {
      return res.status(404).json({ error: `Không tìm thấy nhà cung cấp AI '${id}'.` });
    }

    const removedId = state.aiProviders[idx].id;
    state.aiProviders.splice(idx, 1);

    if (Array.isArray(state.aiRoles)) {
      for (const role of state.aiRoles) {
        if (role?.primaryModel?.providerId === removedId) {
          role.primaryModel = null;
        }
        if (role?.fallbackModel?.providerId === removedId) {
          role.fallbackModel = null;
        }
      }
    }

    await saveState(state);
    res.json(buildPublicState(state, { deletedProviderId: removedId }));
  })
);

// 12p-5. AI Providers — Test connection
app.post(
  '/api/settings/ai-providers/:id/test',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const state = await loadState();
    state.aiProviders =
      Array.isArray(state.aiProviders) && state.aiProviders.length > 0
        ? state.aiProviders
        : defaultAiProviders();

    const idx = state.aiProviders.findIndex(
      (p) => String(p.id || '').toLowerCase() === String(id || '').trim().toLowerCase()
    );
    if (idx === -1) {
      return res.status(404).json({ error: `Không tìm thấy nhà cung cấp AI '${id}'.` });
    }

    const prov = state.aiProviders[idx];
    const effectiveProvider = {
      ...prov,
      ...(typeof body.apiKey === 'string' && body.apiKey.trim() ? { apiKey: body.apiKey.trim() } : {}),
      ...(typeof body.baseUrl === 'string' && body.baseUrl.trim() ? { baseUrl: body.baseUrl.trim() } : {})
    };

    if (effectiveProvider.baseUrl && !isSafeExternalUrl(effectiveProvider.baseUrl)) {
      return res.status(400).json({
        ok: false,
        message: 'Base URL không hợp lệ hoặc bị chặn bởi chính sách chống SSRF.'
      });
    }

    const result = await testProviderConnection(effectiveProvider, String(body.model || '').trim());
    prov.lastTestOk = Boolean(result.ok);
    prov.lastTestMessage = String(result.message || '').trim();
    prov.lastTestedAt = nowFullStamp();

    await saveState(state);
    res.json({
      ok: result.ok,
      message: result.message,
      latencyMs: result.latencyMs,
      model: result.model,
      state: buildPublicState(state)
    });
  })
);

// 12l. AI Limits — Update budgets & thresholds
app.patch(
  '/api/settings/ai-limits',
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const state = await loadState();
    const current = { ...defaultAiLimits(), ...(state.aiLimits || {}) };

    const updateInt = (field, min = 0) => {
      if (body[field] !== undefined) {
        const n = Number(body[field]);
        if (Number.isFinite(n)) {
          current[field] = Math.max(min, Math.round(n));
        }
      }
    };

    updateInt('maxRepairRounds', 1);
    updateInt('sessionBudgetVnd', 0);
    updateInt('monthThresholdVnd', 0);
    updateInt('perRunThresholdVnd', 0);

    state.aiLimits = current;
    await saveState(state);
    res.json(buildPublicState(state));
  })
);

// 12c. AI Roles & Skills — Create custom role (Full AutoSEO Studio)
app.post(
  '/api/settings/ai-roles',
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const name = String(body.name || '').trim();
    if (!name) {
      return res.status(400).json({ error: 'Thiếu tên vai trò AI (name).' });
    }

    const state = await loadState();
    state.aiRoles =
      Array.isArray(state.aiRoles) && state.aiRoles.length > 0
        ? state.aiRoles
        : defaultAiRoles();

    const id = slugifyRoleId(body.id || name);
    const exists = state.aiRoles.some(
      (r) => String(r.id || '').toLowerCase() === id.toLowerCase()
    );
    if (exists) {
      return res.status(409).json({ error: `Vai trò AI với mã '${id}' đã tồn tại.` });
    }

    const allowedTiers = new Set(['cheap', 'standard', 'reasoning']);
    const rawTier = String(body.tier || 'standard').toLowerCase();
    const tier = allowedTiers.has(rawTier) ? rawTier : 'standard';
    const title = String(body.title || body.role || name).trim();
    const roleDesc = String(body.role || title || 'Trợ lý AI chuyên trách').trim();
    const goal = String(body.goal || roleDesc).trim();
    const traits =
      Array.isArray(body.traits) && body.traits.length > 0
        ? normalizeStringList(body.traits)
        : ['Chính xác', 'Thực tế', 'Súc tích'];
    const persona = String(
      body.persona || body.systemPrompt || `Bạn là ${name} trong Văn phòng Công nghệ QLDA.`
    ).trim();
    const instructions = String(
      body.instructions ||
        '### Nguyên tắc phản hồi\n- Trả lời tiếng Việt ngắn gọn, đúng chuyên môn và bám sát dữ liệu dự án.'
    ).trim();
    const systemPrompt = String(body.systemPrompt || `${persona}\n\n${instructions}`).trim();
    const stamp = nowFullStamp();

    const newRole = {
      id,
      name,
      short: String(body.short || name).trim(),
      title,
      role: roleDesc,
      goal,
      active: body.active !== false,
      switchable: body.switchable !== false,
      isDefault: false,
      tier,
      traits,
      persona,
      instructions,
      systemPrompt,
      history: [
        {
          version: 1,
          summary: 'Tạo mới vai trò tùy chỉnh',
          by: String(body.updatedBy || 'Quản trị viên').trim(),
          at: stamp,
          name,
          title,
          traits: [...traits],
          persona,
          instructions
        }
      ],
      primaryModel:
        normalizeRoleModelRef(body.primaryModel) || {
          providerId: 'prov_gemini_main',
          model: 'gemini-2.5-flash'
        },
      fallbackModel:
        normalizeRoleModelRef(body.fallbackModel) || {
          providerId: 'prov_openai_main',
          model: 'gpt-4o-mini'
        },
      skills: normalizeRoleSkills(body.skills, id),
      lessons: normalizeRoleLessons(body.lessons, id),
      docs: normalizeRoleDocs(body.docs, id),
      imports: Array.isArray(body.imports) ? body.imports : [],
      rubric: normalizeStringList(body.rubric),
      guardrails: normalizeStringList(body.guardrails),
      pipelineStages: normalizeStringList(body.pipelineStages),
      tools: normalizeStringList(body.tools),
      disabledTools: normalizeStringList(body.disabledTools),
      quickPrompts: normalizeStringList(body.quickPrompts)
    };

    state.aiRoles.push(newRole);
    await saveState(state);
    res.status(201).json(buildPublicState(state, { createdRoleId: newRole.id }));
  })
);

// 12d. AI Roles & Skills — Update role (with Versioning, Restore, Routing, Lessons, Docs, Skills)
app.patch(
  '/api/settings/ai-roles/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const body = req.body || {};
    const state = await loadState();
    state.aiRoles =
      Array.isArray(state.aiRoles) && state.aiRoles.length > 0
        ? state.aiRoles
        : defaultAiRoles();

    const idx = state.aiRoles.findIndex(
      (r) => String(r.id || '').toLowerCase() === String(id || '').trim().toLowerCase()
    );
    if (idx === -1) {
      return res.status(404).json({ error: `Không tìm thấy vai trò AI '${id}'.` });
    }

    const current = state.aiRoles[idx];
    const updated = {
      ...current,
      history: Array.isArray(current.history) ? [...current.history] : []
    };

    // Restore a previous profile version if requested
    if (body.restoreVersion !== undefined && body.restoreVersion !== null) {
      const targetVer = Number(body.restoreVersion);
      const snap = updated.history.find((h) => Number(h.version) === targetVer);
      if (!snap) {
        return res.status(404).json({ error: `Không tìm thấy phiên bản v${targetVer} trong lịch sử.` });
      }
      updated.name = String(snap.name || updated.name).trim();
      updated.title = String(snap.title || updated.title).trim();
      updated.traits = Array.isArray(snap.traits) ? [...snap.traits] : updated.traits;
      updated.persona = String(snap.persona ?? updated.persona).trim();
      updated.instructions = String(snap.instructions ?? updated.instructions).trim();
      updated.systemPrompt = `${updated.persona}\n\n${updated.instructions}`.trim();
      const nextVer =
        updated.history.reduce((max, h) => Math.max(max, Number(h.version) || 0), 0) + 1;
      updated.history.unshift({
        version: nextVer,
        summary: `Khôi phục từ phiên bản v${targetVer}`,
        by: String(body.updatedBy || 'Quản trị viên').trim(),
        at: nowFullStamp(),
        name: updated.name,
        title: updated.title,
        traits: [...(updated.traits || [])],
        persona: updated.persona,
        instructions: updated.instructions
      });

      state.aiRoles[idx] = updated;
      await saveState(state);
      return res.json(buildPublicState(state, { restoredVersion: targetVer }));
    }

    let profileChanged = false;

    if (body.name !== undefined) {
      const nextName = String(body.name || '').trim();
      if (!nextName) {
        return res.status(400).json({ error: 'Tên vai trò AI không được để trống.' });
      }
      if (nextName !== current.name) profileChanged = true;
      updated.name = nextName;
    }
    if (body.short !== undefined) {
      updated.short = String(body.short || updated.name).trim();
    }
    if (body.title !== undefined) {
      const nextTitle = String(body.title || '').trim();
      if (nextTitle !== current.title) profileChanged = true;
      updated.title = nextTitle;
    }
    if (body.role !== undefined) {
      updated.role = String(body.role || '').trim();
    }
    if (body.goal !== undefined) {
      updated.goal = String(body.goal || '').trim();
    }
    if (body.active !== undefined) {
      updated.active = Boolean(body.active);
    }
    if (body.switchable !== undefined) {
      updated.switchable = Boolean(body.switchable);
    }
    if (body.tier !== undefined) {
      const t = String(body.tier || '').toLowerCase();
      if (['cheap', 'standard', 'reasoning'].includes(t)) {
        updated.tier = t;
      }
    }
    if (body.traits !== undefined) {
      const nextTraits = normalizeStringList(body.traits);
      if (JSON.stringify(nextTraits) !== JSON.stringify(current.traits || [])) {
        profileChanged = true;
      }
      updated.traits = nextTraits;
    }
    if (body.persona !== undefined) {
      const nextPersona = String(body.persona || '').trim();
      if (nextPersona !== (current.persona || '')) profileChanged = true;
      updated.persona = nextPersona;
    }
    if (body.instructions !== undefined) {
      const nextInst = String(body.instructions || '').trim();
      if (nextInst !== (current.instructions || '')) profileChanged = true;
      updated.instructions = nextInst;
    }
    if (body.systemPrompt !== undefined) {
      updated.systemPrompt = String(body.systemPrompt || '').trim();
    } else if (body.persona !== undefined || body.instructions !== undefined) {
      updated.systemPrompt = [updated.persona, updated.instructions].filter(Boolean).join('\n\n');
    }

    if (body.primaryModel !== undefined) {
      updated.primaryModel = normalizeRoleModelRef(body.primaryModel);
    }
    if (body.fallbackModel !== undefined) {
      updated.fallbackModel = normalizeRoleModelRef(body.fallbackModel);
    }
    if (body.skills !== undefined) {
      updated.skills = normalizeRoleSkills(body.skills, updated.id);
    }
    if (body.lessons !== undefined) {
      updated.lessons = normalizeRoleLessons(body.lessons, updated.id);
    }
    if (body.docs !== undefined) {
      updated.docs = normalizeRoleDocs(body.docs, updated.id);
    }
    if (body.imports !== undefined && Array.isArray(body.imports)) {
      updated.imports = body.imports.filter((im) => im && typeof im === 'object');
    }
    if (body.rubric !== undefined) {
      updated.rubric = normalizeStringList(body.rubric);
    }
    if (body.guardrails !== undefined) {
      updated.guardrails = normalizeStringList(body.guardrails);
    }
    if (body.pipelineStages !== undefined) {
      updated.pipelineStages = normalizeStringList(body.pipelineStages);
    }
    if (body.tools !== undefined) {
      updated.tools = normalizeStringList(body.tools);
    }
    if (body.disabledTools !== undefined) {
      updated.disabledTools = normalizeStringList(body.disabledTools);
    }
    if (body.quickPrompts !== undefined) {
      updated.quickPrompts = normalizeStringList(body.quickPrompts);
    }

    if (body.saveProfileVersion === true || profileChanged) {
      const nextVer =
        updated.history.reduce((max, h) => Math.max(max, Number(h.version) || 0), 0) + 1;
      updated.history.unshift({
        version: nextVer,
        summary: String(body.versionSummary || 'Cập nhật hồ sơ & chỉ dẫn').trim(),
        by: String(body.updatedBy || 'Quản trị viên').trim(),
        at: nowFullStamp(),
        name: updated.name,
        title: updated.title,
        traits: [...(updated.traits || [])],
        persona: updated.persona,
        instructions: updated.instructions
      });
      if (updated.history.length > 30) {
        updated.history = updated.history.slice(0, 30);
      }
    }

    state.aiRoles[idx] = updated;
    await saveState(state);
    res.json(buildPublicState(state));
  })
);

// 12e. AI Roles & Skills — Delete non-default role
app.delete(
  '/api/settings/ai-roles/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const state = await loadState();
    state.aiRoles =
      Array.isArray(state.aiRoles) && state.aiRoles.length > 0
        ? state.aiRoles
        : defaultAiRoles();

    const idx = state.aiRoles.findIndex(
      (r) => String(r.id || '').toLowerCase() === String(id || '').trim().toLowerCase()
    );
    if (idx === -1) {
      return res.status(404).json({ error: `Không tìm thấy vai trò AI '${id}'.` });
    }

    if (state.aiRoles[idx].isDefault) {
      return res.status(400).json({ error: 'Không thể xóa vai trò AI mặc định của hệ thống.' });
    }

    state.aiRoles.splice(idx, 1);
    await saveState(state);
    res.json(buildPublicState(state));
  })
);

// 12f. AI Roles — Analyze uploaded training file (.csv, .md, .txt, .json)
app.post(
  '/api/settings/ai-roles/:id/analyze-file',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { fileName, content } = req.body || {};
    const cleanContent = String(content || '').trim();
    if (!cleanContent) {
      return res.status(400).json({ error: 'Thiếu nội dung tệp huấn luyện (content).' });
    }

    const state = await loadState();
    state.aiRoles =
      Array.isArray(state.aiRoles) && state.aiRoles.length > 0
        ? state.aiRoles
        : defaultAiRoles();

    const roleProfile = state.aiRoles.find(
      (r) => String(r.id || '').toLowerCase() === String(id || '').trim().toLowerCase()
    );
    if (!roleProfile) {
      return res.status(404).json({ error: `Không tìm thấy vai trò AI '${id}'.` });
    }

    const result = await analyzeTrainingFile({
      fileName: String(fileName || 'training.md').trim(),
      content: cleanContent,
      roleProfile,
      aiProviders: state.aiProviders,
      aiRoles: state.aiRoles
    });

    if (result.providerId && result.costVnd > 0) {
      recordAiUsage(state, {
        projectCode: '',
        agentId: roleProfile.id,
        agentName: roleProfile.name,
        providerId: result.providerId,
        providerName: result.providerName || result.providerId,
        model: result.model || '',
        engineMode: 'analyze',
        tokensIn: result.tokensIn || 0,
        tokensOut: result.tokensOut || 0,
        costVnd: result.costVnd,
        action: `Phân tích tệp huấn luyện: ${result.file}`
      });
      await saveState(state);
    }

    res.json({ ok: true, ...result });
  })
);

// 13. Reset database to seed state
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

function pruneAiClones(state) {
  let changed = false;
  const cloneName =
    /^(Báo cáo tổng hợp & Cảnh báo SLA tự động|Theo dõi kiểm toán & cảnh báo SLA tự động) \(F-\d+\)$/i;
  const cloneDoc = /^BRD bổ sung \(F-\d+\)/i;
  for (const project of state.projects || []) {
    const scope = Array.isArray(project.scope) ? project.scope : [];
    const nextScope = scope.filter((feature) => !cloneName.test(String(feature?.name || '').trim()));
    if (nextScope.length !== scope.length) {
      project.scope = nextScope;
      changed = true;
    }
    const docs = Array.isArray(project.docs) ? project.docs : [];
    const nextDocs = docs.filter((doc) => !cloneDoc.test(String(doc?.title || '').trim()));
    if (nextDocs.length !== docs.length) {
      project.docs = nextDocs;
      changed = true;
    }
  }
  return changed;
}

async function start() {
  const mode = await initDatabase();
  const state = await loadState();
  if (pruneAiClones(state)) {
    await saveState(state);
    console.log('[QLDA Server] Đã gỡ chức năng và BRD trùng do AI tạo lặp.');
  }
  app.listen(PORT, () => {
    console.log(`[QLDA Server] Listening on http://localhost:${PORT}`);
    console.log(`[QLDA Server] Database mode: ${mode}`);
  });
}

start().catch((err) => {
  console.error('[QLDA Server] Failed to start:', err);
  process.exit(1);
});
