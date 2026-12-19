export const AI_TOOL_CATALOG = [
  // === PRESENTER (3) ===
  {
    id: 'generate_slide_deck',
    name: 'Tạo bộ 6 Slide & Biểu đồ ROI',
    desc: 'Tạo & lưu bộ 6 Slide + Biểu đồ ROI vào tab Ý tưởng & Trình bày.',
    roleIds: ['presenter'],
    paramsHint:
      '{ title, subtitle?, summary?, slides: [{ title, tag?, bullets: string[], highlight? }], roi?: { months: string[], savings: number[], cost?: number[] } }'
  },
  {
    id: 'update_idea_brief',
    name: 'Cập nhật Ý tưởng & 3 mục Why',
    desc: 'Cập nhật Ý tưởng gốc, Tóm tắt AI, Khối tính năng & 3 mục Why (problem, solution, goal).',
    roleIds: ['presenter'],
    paramsHint:
      '{ rawIdea?, aiSummary?, activeBlocks?: string[], version?, preset?, why?: { problem?, solution?, goal? }, problem?, solution?, goal? }'
  },
  {
    id: 'add_idea_feedback',
    name: 'Ghi nhận góp ý Ý tưởng',
    desc: 'Ghi nhận ý kiến góp ý của Sếp / Phòng ban vào mục Ý tưởng (idea.feedbacks).',
    roleIds: ['presenter'],
    paramsHint: '{ author: string, note: string }'
  },

  // === BA & SA (6) ===
  {
    id: 'upsert_features',
    name: 'Thêm / Cập nhật Chức năng & AC',
    desc: 'Thêm mới hoặc sửa hàng loạt Chức năng (scope[]) kèm module, tiêu chí ac, ver (v1.0/v1.1/v2.0).',
    roleIds: ['ba_sa'],
    paramsHint:
      '{ features: [{ id?: "F-xx", name: string, module?: string, ac: string, ver?: "v1.0"|"v1.1"|"v2.0" }] }'
  },
  {
    id: 'delete_feature',
    name: 'Xóa chức năng thừa',
    desc: 'Xóa chức năng thừa theo mã id (F-xx).',
    roleIds: ['ba_sa'],
    paramsHint: '{ id: "F-xx" }'
  },
  {
    id: 'update_swimlane',
    name: 'Cập nhật Sơ đồ Swimlane',
    desc: 'Cập nhật Sơ đồ Swimlane 3 làn (user[], sys[], tech[]).',
    roleIds: ['ba_sa'],
    paramsHint: '{ user?: string[], sys?: string[], tech?: string[] }'
  },
  {
    id: 'update_wireframe',
    name: 'Cập nhật Wireframe & Kiến trúc',
    desc: 'Cập nhật Wireframe (title, leftTitle, leftBody, rightTitle, rightBody) và Kiến trúc (archStack, archCore).',
    roleIds: ['ba_sa'],
    paramsHint:
      '{ title?, leftTitle?, leftBody?, rightTitle?, rightBody?, archStack?, archCore? }'
  },
  {
    id: 'upsert_erd_tables',
    name: 'Thêm / Cập nhật bảng ERD MySQL',
    desc: 'Thêm hoặc cập nhật bảng dữ liệu ERD MySQL (erd[]: { head, body }).',
    roleIds: ['ba_sa'],
    paramsHint:
      '{ tables: [{ head?: "table_name (id PK, col FK)", name?: string, columns?: [{ name, type?, key?: "PK"|"FK", ref?: "other_table" }], body?: string }], relations?: [{ from, to, fromCard?: "1"|"*", toCard?: "1"|"*" }] }'
  },
  {
    id: 'upsert_use_cases',
    name: 'Ghi sơ đồ Use case',
    desc: 'Ghi tác nhân và use case UML. Mỗi ca gắn ít nhất một tác nhân. include/extend trỏ id ca khác.',
    roleIds: ['ba_sa'],
    paramsHint:
      '{ actors: [{ id?: "A1", name: string }], cases: [{ id?: "UC-01", name: string, actors: ["A1"], include?: ["UC-02"], extend?: ["UC-03"] }] }'
  },
  {
    id: 'upsert_activity',
    name: 'Ghi sơ đồ luồng hoạt động',
    desc: 'Ghi activity: 1 nút start, ít nhất 1 end, task là việc, decision có đúng 2 nhánh ra.',
    roleIds: ['ba_sa'],
    paramsHint:
      '{ title?: string, nodes: [{ id, type: "start"|"task"|"decision"|"end", label: string }], edges: [{ from, to, label?: "Có"|"Không" }] }'
  },
  {
    id: 'upsert_sequence',
    name: 'Ghi sơ đồ sequence',
    desc: 'Ghi một kịch bản trao đổi: participant và thông điệp sync hoặc return.',
    roleIds: ['ba_sa'],
    paramsHint:
      '{ title?: string, participants: ["Người dùng", "API", "CSDL"], messages: [{ from, to, label, kind?: "sync"|"return" }] }'
  },
  {
    id: 'upsert_architecture',
    name: 'Ghi kiến trúc MVC hoặc 4 tầng',
    desc: 'MVC gồm view, controller, model. 4 tầng gồm presentation, application, domain, data. Không nhảy cóc.',
    roleIds: ['ba_sa'],
    paramsHint:
      '{ style: "mvc"|"layers", boxes: [{ id, name, layer, note?: string }], links?: [{ from, to, label?: string }] }'
  },
  {
    id: 'create_document',
    name: 'Tạo tài liệu đặc tả',
    desc: 'Tạo tài liệu đặc tả (title, type: BRD|Tech Spec|API Doc|User Guide, ver, approver, content) vào docs[] với trạng thái Chờ duyệt.',
    roleIds: ['ba_sa'],
    paramsHint:
      '{ title: string, type?: "BRD"|"Tech Spec"|"API Doc"|"User Guide", ver?: "v1.0", approver?: string, content?: string }'
  },

  // === PLANNER (5) ===
  {
    id: 'create_tasks',
    name: 'Tạo hàng loạt Đầu việc',
    desc: 'Tạo hàng loạt đầu việc (T-xx) vào Sprint/Kanban/Gantt (title, feature, sprint, assignee, side: tech|dept, start, end, pts, status, dep).',
    roleIds: ['planner'],
    paramsHint:
      '{ tasks: [{ title: string, feature?: "F-01", sprint?: "Sprint 1", assignee?: string, side?: "tech"|"dept", start?: "YYYY-MM-DD", end?: "YYYY-MM-DD", pts?: number, status?: "backlog"|"doing"|"review"|"waiting"|"blocked"|"done", dep?: "" }] }'
  },
  {
    id: 'update_tasks',
    name: 'Cập nhật hàng loạt Đầu việc',
    desc: 'Cập nhật hàng loạt task hiện có theo id (đổi status, start, end, sprint, assignee, pts, dep, title).',
    roleIds: ['planner'],
    paramsHint:
      '{ tasks: [{ id: "T-xx", status?, start?, end?, sprint?, assignee?, pts?, dep?, title?, feature?, side? }] }'
  },
  {
    id: 'delete_tasks',
    name: 'Xóa / Hủy đầu việc',
    desc: 'Xóa/hủy các task theo danh sách ids[].',
    roleIds: ['planner'],
    paramsHint: '{ ids: ["T-xx"] }'
  },
  {
    id: 'rebalance_sprint',
    name: 'Cân bằng & Dời lịch Gantt',
    desc: 'Tự động dời/sắp xếp lại lịch Gantt (start/end) cho các task bị quá hạn hoặc trùng phụ thuộc dep.',
    roleIds: ['planner'],
    paramsHint: '{ shiftDays?: number, baseDate?: "YYYY-MM-DD", sprint?: string }'
  },
  {
    id: 'update_project_schedule',
    name: 'Cập nhật Deadline, Giai đoạn & Nhân sự',
    desc: 'Cập nhật deadline, stageIdx (0–5), hoặc thêm/sửa members[].',
    roleIds: ['planner'],
    paramsHint:
      '{ deadline?: "YYYY-MM-DD", stageIdx?: 0..5, members?: [{ name: string, role: string, side?: "tech"|"dept", perm?: "Admin"|"Edit"|"Approve"|"View" }] }'
  },
  {
    id: 'upsert_raci',
    name: 'Ghi bảng RACI',
    desc: 'Ghi trách nhiệm R/A/C/I. Mỗi việc đúng một người A.',
    roleIds: ['planner'],
    paramsHint:
      '{ roles: ["BA", "Dev"], rows: [{ work: string, cells: { "BA": "A", "Dev": "R" } }] }'
  },

  // === QA (4) ===
  {
    id: 'create_test_cases',
    name: 'Sinh hàng loạt Test Case theo AC',
    desc: 'Sinh hàng loạt Test Case bám sát AC vào uat[] (label: "AC Testcase (AI)").',
    roleIds: ['qa'],
    paramsHint: '{ testCases: [{ featureId?: "F-xx", desc: string, action?: string }] }'
  },
  {
    id: 'log_uat_issues',
    name: 'Ghi nhận lỗi UAT 5 nhãn chuẩn',
    desc: 'Ghi nhận lỗi UAT theo 5 nhãn chuẩn (Lỗi nghiêm trọng, Lỗi giao diện, Sai nghiệp vụ, Đề xuất cải tiến, AC Testcase) vào uat[].',
    roleIds: ['qa'],
    paramsHint:
      '{ issues: [{ desc: string, label: "Lỗi nghiêm trọng"|"Lỗi giao diện"|"Sai nghiệp vụ"|"Đề xuất cải tiến"|"AC Testcase", action?: string }] }'
  },
  {
    id: 'resolve_uat_issue',
    name: 'Cập nhật đã sửa / Re-test UAT',
    desc: 'Cập nhật trạng thái đã sửa / re-test cho mục UAT theo id (UAT-xx / TC-xx).',
    roleIds: ['qa'],
    paramsHint: '{ id: "UAT-xx", status?: string, action?: string }'
  },
  {
    id: 'update_feature_uat_status',
    name: 'Cập nhật trạng thái UAT chức năng',
    desc: 'Cập nhật uat của chức năng F-xx (Chưa UAT | Đang kiểm thử | Đạt UAT | Cần sửa). Không tự ký V1.',
    roleIds: ['qa'],
    paramsHint:
      '{ id: "F-xx", uat: "Chưa UAT"|"Đang kiểm thử"|"Đạt UAT"|"Cần sửa" } hoặc { updates: [{ id, uat }] }'
  },

  // === SCOPE & CR (3) ===
  {
    id: 'create_change_request',
    name: 'Tạo phiếu Change Request (CR)',
    desc: 'Tạo phiếu Change Request (CR-xx) với desc, target (V1.1|V2.0|V1.0), effort.',
    roleIds: ['scope'],
    paramsHint: '{ desc: string, target?: "V1.1"|"V2.0"|"V1.0", effort?: string, impact?: string }'
  },
  {
    id: 'decide_change_request',
    name: 'Thẩm định & Quyết định CR',
    desc: 'Ghi nhận thẩm định CR theo id (pending: false, cập nhật target, decision).',
    roleIds: ['scope'],
    paramsHint: '{ id: "CR-xx", target?: "V1.1"|"V2.0"|"V1.0", decision: string }'
  },
  {
    id: 'move_feature_version',
    name: 'Chuyển phiên bản chức năng',
    desc: 'Chuyển phiên bản ver (v1.0 / v1.1 / v2.0) của chức năng F-xx.',
    roleIds: ['scope'],
    paramsHint: '{ id: "F-xx", ver: "v1.0"|"v1.1"|"v2.0" }'
  },

  // === PULSE (3) ===
  {
    id: 'update_project_status',
    name: 'Cập nhật trạng thái & Điểm chờ dự án',
    desc: 'Cập nhật status, statusClass (ok|warn|info|danger), waiting, waitingClass, onHold.',
    roleIds: ['pulse'],
    paramsHint:
      '{ status?: string, statusClass?: "ok"|"warn"|"info"|"danger", waiting?: string, waitingClass?: "ok"|"warn"|"info"|"danger", onHold?: boolean }'
  },
  {
    id: 'open_war_room',
    name: 'Mở phòng họp khẩn War Room',
    desc: 'Mở phòng họp khẩn War Room triệu tập các AI tranh luận về một rủi ro (title, severity).',
    roleIds: ['pulse'],
    paramsHint:
      '{ title: string, severity?: "critical"|"high"|"medium", suggestedAction?: "create_task"|"create_cr"|"comment_only" }'
  },
  {
    id: 'add_project_log',
    name: 'Ghi bản tin tiến độ / Nhật ký',
    desc: 'Ghi bản tin tiến độ hằng ngày / quyết định quan trọng vào project.logs.',
    roleIds: ['pulse'],
    paramsHint: '{ message: string, tag?: string }'
  }
];

export const AI_TOOL_BY_ID = new Map(AI_TOOL_CATALOG.map((t) => [t.id, t]));

export function getDefaultToolsForRoleId(roleId) {
  const norm = String(roleId || '').trim().toLowerCase();
  return AI_TOOL_CATALOG.filter((t) => t.roleIds.includes(norm)).map((t) => t.id);
}

export function getEnabledToolsForRole(roleProfile) {
  if (!roleProfile || typeof roleProfile !== 'object') return [];
  const roleId = String(roleProfile.id || '').trim().toLowerCase();
  const disabledSet = new Set(
    (Array.isArray(roleProfile.disabledTools) ? roleProfile.disabledTools : [])
      .map((s) => String(s || '').trim().toLowerCase())
      .filter(Boolean)
  );

  const rawTools = Array.isArray(roleProfile.tools)
    ? roleProfile.tools.map((s) => String(s || '').trim()).filter(Boolean)
    : [];

  const validDeclared = rawTools.filter((id) => AI_TOOL_BY_ID.has(id));
  if (validDeclared.length > 0) {
    const allowedSet = new Set(validDeclared);
    return AI_TOOL_CATALOG.filter(
      (t) => allowedSet.has(t.id) && !disabledSet.has(t.id.toLowerCase())
    );
  }

  // Fallback to roleIds mapping when role.tools is empty or contains legacy tool IDs
  return AI_TOOL_CATALOG.filter(
    (t) => t.roleIds.includes(roleId) && !disabledSet.has(t.id.toLowerCase())
  );
}

export function buildToolSchemaPrompt(enabledTools = []) {
  if (!Array.isArray(enabledTools) || enabledTools.length === 0) return '';
  const lines = enabledTools.map(
    (t, idx) => `${idx + 1}. \`${t.id}\`: ${t.desc} | params: ${t.paramsHint}`
  );
  return `DANH SÁCH CÔNG CỤ ĐƯỢC PHÉP GỌI (${enabledTools.length} công cụ):\n${lines.join('\n')}`;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ALLOWED_TASK_STATUSES = new Set(['backlog', 'doing', 'review', 'waiting', 'blocked', 'done']);
const ALLOWED_DOC_TYPES = new Set(['BRD', 'Tech Spec', 'API Doc', 'User Guide']);
const ALLOWED_STATUS_CLASSES = new Set(['ok', 'warn', 'info', 'danger']);
const ALLOWED_UAT_STATUSES = new Set(['Chưa UAT', 'Đang kiểm thử', 'Đạt UAT', 'Cần sửa']);
const ALLOWED_UAT_LABELS = new Set([
  'Lỗi nghiêm trọng',
  'Lỗi giao diện',
  'Sai nghiệp vụ',
  'Đề xuất cải tiến',
  'AC Testcase'
]);

function addDaysISO(dateStr, days) {
  const base = ISO_DATE_RE.test(String(dateStr || '')) ? new Date(`${dateStr}T00:00:00Z`) : new Date();
  if (Number.isNaN(base.getTime())) return new Date().toISOString().slice(0, 10);
  base.setUTCDate(base.getUTCDate() + Math.round(days));
  return base.toISOString().slice(0, 10);
}

function diffDaysISO(startStr, endStr) {
  if (!ISO_DATE_RE.test(String(startStr || '')) || !ISO_DATE_RE.test(String(endStr || ''))) {
    return 4;
  }
  const s = new Date(`${startStr}T00:00:00Z`).getTime();
  const e = new Date(`${endStr}T00:00:00Z`).getTime();
  const diff = Math.round((e - s) / 86400000);
  return Number.isFinite(diff) && diff >= 1 ? diff : 4;
}

function normalizeFeatureVersion(raw, fallback = 'v1.0') {
  const v = String(raw || '').trim().toLowerCase();
  if (v === 'v1' || v === 'v1.0' || v === '1.0') return 'v1.0';
  if (v === 'v1.1' || v === '1.1') return 'v1.1';
  if (v === 'v2' || v === 'v2.0' || v === '2.0') return 'v2.0';
  return fallback;
}

function normalizeCrTarget(raw, fallback = 'V1.1') {
  const v = String(raw || '').trim().toUpperCase();
  if (v === 'V1' || v === 'V1.0') return 'V1.0';
  if (v === 'V1.1') return 'V1.1';
  if (v === 'V2' || v === 'V2.0') return 'V2.0';
  return fallback;
}

function defaultFormatDateISO(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

function defaultNextCode(prefix, existingCodes = [], startNum = 1) {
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

function ensureModels(project) {
  if (!project.models || typeof project.models !== 'object' || Array.isArray(project.models)) {
    project.models = {};
  }
  return project.models;
}

function clipText(value, max) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function asList(value) {
  return Array.isArray(value) ? value : [];
}

function normalizeErdColumn(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const name = clipText(raw.name, 40).replace(/\s+/g, '_');
  if (!name) return null;
  const keyRaw = String(raw.key || '').trim().toUpperCase();
  const key = keyRaw === 'PK' || keyRaw === 'FK' ? keyRaw : '';
  const type = clipText(raw.type, 24);
  if (/float|double/i.test(type)) return { error: 'float', name: name || 'cột' };
  const ref = clipText(raw.ref, 40);
  return { name, ...(type ? { type } : {}), ...(key ? { key } : {}), ...(ref ? { ref } : {}) };
}

export function executeToolCall(toolCall, { state, project, actor = 'Trợ lý AI QLDA', stamp = '', helpers = {} } = {}) {
  if (!toolCall || typeof toolCall !== 'object') {
    return { ok: false, summary: 'Lệnh gọi công cụ không hợp lệ.' };
  }

  const toolId = String(toolCall.tool || toolCall.id || '').trim();
  if (!AI_TOOL_BY_ID.has(toolId)) {
    return { ok: false, summary: `Công cụ '${toolId}' không tồn tại trong danh mục QLDA.` };
  }

  if (!project || typeof project !== 'object') {
    return { ok: false, summary: `Công cụ '${toolId}' yêu cầu ngữ cảnh một dự án cụ thể.` };
  }

  const params =
    toolCall.params && typeof toolCall.params === 'object' ? toolCall.params : {};
  const nextCode = typeof helpers.nextCode === 'function' ? helpers.nextCode : defaultNextCode;
  const formatDateISO =
    typeof helpers.formatDateISO === 'function' ? helpers.formatDateISO : defaultFormatDateISO;

  // Ensure standard arrays/objects exist on project
  project.idea = project.idea && typeof project.idea === 'object' ? project.idea : {};
  project.why = project.why && typeof project.why === 'object' ? project.why : {};
  project.swimlane = project.swimlane && typeof project.swimlane === 'object' ? project.swimlane : {};
  project.wireframe = project.wireframe && typeof project.wireframe === 'object' ? project.wireframe : {};
  project.scope = Array.isArray(project.scope) ? project.scope : [];
  project.erd = Array.isArray(project.erd) ? project.erd : [];
  ensureModels(project);
  project.docs = Array.isArray(project.docs) ? project.docs : [];
  project.items = Array.isArray(project.items) ? project.items : [];
  project.members = Array.isArray(project.members) ? project.members : [];
  project.uat = Array.isArray(project.uat) ? project.uat : [];
  project.crs = Array.isArray(project.crs) ? project.crs : [];
  project.logs = Array.isArray(project.logs) ? project.logs : [];

  // Guardrail snapshot: NEVER allow any tool to flip project.signedOff to true
  const originalSignedOff = Boolean(project.signedOff);

  try {
    let result = { ok: false, summary: `Chưa hỗ trợ công cụ '${toolId}'.` };

    switch (toolId) {
      // 1. generate_slide_deck
      case 'generate_slide_deck': {
        const deck =
          params.presentation && typeof params.presentation === 'object'
            ? params.presentation
            : params;
        const slides = Array.isArray(deck.slides) ? deck.slides.filter(Boolean) : [];
        if (slides.length === 0 && !deck.title) {
          return { ok: false, summary: 'Thiếu dữ liệu slide hoặc tiêu đề cho bộ thuyết trình.' };
        }
        const normalizedDeck = {
          title: String(deck.title || `Trình bày dự án ${project.name}`).trim(),
          subtitle: String(deck.subtitle || `${project.code} · ${project.dept || ''}`).trim(),
          summary: String(deck.summary || project.idea.aiSummary || '').trim(),
          slides: slides.slice(0, 8).map((s, idx) => ({
            id: s.id || `S-${idx + 1}`,
            title: String(s.title || `Slide ${idx + 1}`).trim(),
            tag: String(s.tag || `0${idx + 1}`).trim(),
            bullets: Array.isArray(s.bullets)
              ? s.bullets.map((b) => String(b || '').trim()).filter(Boolean)
              : [],
            highlight: String(s.highlight || '').trim()
          })),
          ...(deck.roi && typeof deck.roi === 'object' ? { roi: deck.roi } : {}),
          updatedAt: stamp || formatDateISO(0)
        };
        project.idea.presentation = normalizedDeck;
        if (normalizedDeck.summary) {
          project.idea.aiSummary = normalizedDeck.summary;
        }
        result = {
          ok: true,
          summary: `Đã lưu bộ Slide "${normalizedDeck.title}" (${normalizedDeck.slides.length} slide) vào tab Ý tưởng & Trình bày`
        };
        break;
      }

      // 2. update_idea_brief
      case 'update_idea_brief': {
        const changed = [];
        if (typeof params.rawIdea === 'string' && params.rawIdea.trim()) {
          project.idea.rawIdea = params.rawIdea.trim();
          changed.push('Ý tưởng gốc');
        }
        if (typeof params.aiSummary === 'string' && params.aiSummary.trim()) {
          project.idea.aiSummary = params.aiSummary.trim();
          changed.push('Tóm tắt AI');
        }
        if (Array.isArray(params.activeBlocks) && params.activeBlocks.length > 0) {
          project.idea.activeBlocks = params.activeBlocks
            .map((b) => String(b || '').trim())
            .filter(Boolean);
          changed.push(`${project.idea.activeBlocks.length} khối tính năng`);
        }
        if (typeof params.version === 'string' && params.version.trim()) {
          project.idea.version = params.version.trim();
          changed.push(`phiên bản ${project.idea.version}`);
        }
        if (typeof params.preset === 'string' && params.preset.trim()) {
          project.idea.preset = params.preset.trim();
        }
        const whySrc = params.why && typeof params.why === 'object' ? params.why : params;
        let whyUpdated = false;
        if (typeof whySrc.problem === 'string' && whySrc.problem.trim()) {
          project.why.problem = whySrc.problem.trim();
          whyUpdated = true;
        }
        if (typeof whySrc.solution === 'string' && whySrc.solution.trim()) {
          project.why.solution = whySrc.solution.trim();
          whyUpdated = true;
        }
        if (typeof whySrc.goal === 'string' && whySrc.goal.trim()) {
          project.why.goal = whySrc.goal.trim();
          whyUpdated = true;
        }
        if (whyUpdated) changed.push('3 mục Why');
        if (changed.length === 0) {
          return { ok: false, summary: 'Không có trường Ý tưởng/Why nào hợp lệ để cập nhật.' };
        }
        result = { ok: true, summary: `Cập nhật Ý tưởng: ${changed.join(', ')}` };
        break;
      }

      // 3. add_idea_feedback
      case 'add_idea_feedback': {
        const note = String(params.note || params.text || '').trim();
        if (!note) {
          return { ok: false, summary: 'Thiếu nội dung góp ý (note).' };
        }
        const author = String(params.author || project.deptLead || 'Ban Giám đốc').trim();
        project.idea.feedbacks = Array.isArray(project.idea.feedbacks)
          ? project.idea.feedbacks
          : [];
        project.idea.feedbacks.push({ author, note });
        result = { ok: true, summary: `Ghi nhận góp ý của ${author} vào Ý tưởng` };
        break;
      }

      // 4. upsert_features
      case 'upsert_features': {
        const list = Array.isArray(params.features)
          ? params.features
          : params.name
            ? [params]
            : [];
        if (list.length === 0) {
          return { ok: false, summary: 'Thiếu danh sách chức năng (features[]).' };
        }
        const added = [];
        const updated = [];
        for (const f of list) {
          if (!f || typeof f !== 'object') continue;
          const reqId = String(f.id || '').trim();
          const existing = reqId
            ? project.scope.find((s) => String(s.id || '').toLowerCase() === reqId.toLowerCase())
            : null;
          if (existing) {
            if (typeof f.name === 'string' && f.name.trim()) existing.name = f.name.trim();
            if (typeof f.module === 'string' && f.module.trim()) existing.module = f.module.trim();
            if (typeof f.ac === 'string' && f.ac.trim()) existing.ac = f.ac.trim();
            if (f.ver !== undefined) existing.ver = normalizeFeatureVersion(f.ver, existing.ver || 'v1.0');
            updated.push(existing.id);
          } else {
            const name = String(f.name || '').trim();
            if (!name) continue;
            const fCode = nextCode(
              'F',
              project.scope.map((s) => s.id),
              1
            );
            const ver = normalizeFeatureVersion(f.ver, 'v1.0');
            const ac =
              String(f.ac || '').trim() ||
              `Đáp ứng đầy đủ nghiệp vụ "${name}" cho ${project.dept || 'phòng ban'}, hoàn tất UAT trước khi phát hành ${ver}.`;
            const entry = {
              id: fCode,
              name,
              ...(typeof f.module === 'string' && f.module.trim() ? { module: f.module.trim() } : {}),
              ac,
              ver,
              uat: 'Chưa UAT'
            };
            project.scope.push(entry);
            added.push(fCode);
          }
        }
        if (added.length === 0 && updated.length === 0) {
          return { ok: false, summary: 'Không có chức năng hợp lệ nào được thêm hoặc cập nhật.' };
        }
        const parts = [];
        if (added.length > 0) parts.push(`Thêm ${added.join(', ')}`);
        if (updated.length > 0) parts.push(`Cập nhật ${updated.join(', ')}`);
        result = { ok: true, summary: `Phạm vi chức năng: ${parts.join(' · ')}` };
        break;
      }

      // 5. delete_feature
      case 'delete_feature': {
        const ids = Array.isArray(params.ids)
          ? params.ids.map((x) => String(x || '').trim().toLowerCase()).filter(Boolean)
          : params.id
            ? [String(params.id).trim().toLowerCase()]
            : [];
        if (ids.length === 0) {
          return { ok: false, summary: 'Thiếu mã chức năng (id) cần xóa.' };
        }
        const idSet = new Set(ids);
        const removed = [];
        project.scope = project.scope.filter((f) => {
          if (idSet.has(String(f.id || '').toLowerCase())) {
            removed.push(f.id);
            return false;
          }
          return true;
        });
        if (removed.length === 0) {
          return { ok: false, summary: `Không tìm thấy chức năng ${ids.join(', ')} để xóa.` };
        }
        result = { ok: true, summary: `Đã xóa chức năng ${removed.join(', ')}` };
        break;
      }

      // 6. update_swimlane
      case 'update_swimlane': {
        const updatedLanes = [];
        for (const lane of ['user', 'sys', 'tech']) {
          if (Array.isArray(params[lane]) && params[lane].length > 0) {
            project.swimlane[lane] = params[lane]
              .map((s) => String(s || '').trim())
              .filter(Boolean);
            updatedLanes.push(lane);
          }
        }
        if (updatedLanes.length === 0) {
          return { ok: false, summary: 'Thiếu dữ liệu làn Swimlane (user/sys/tech).' };
        }
        result = { ok: true, summary: `Cập nhật Sơ đồ Swimlane (${updatedLanes.join(', ')})` };
        break;
      }

      // 7. update_wireframe
      case 'update_wireframe': {
        const changed = [];
        const wfFields = ['title', 'leftTitle', 'leftBody', 'rightTitle', 'rightBody'];
        for (const key of wfFields) {
          if (typeof params[key] === 'string' && params[key].trim()) {
            project.wireframe[key] = params[key].trim();
            changed.push(key);
          }
        }
        if (typeof params.archStack === 'string' && params.archStack.trim()) {
          project.archStack = params.archStack.trim();
          changed.push('archStack');
        }
        if (typeof params.archCore === 'string' && params.archCore.trim()) {
          project.archCore = params.archCore.trim();
          changed.push('archCore');
        }
        if (changed.length === 0) {
          return { ok: false, summary: 'Không có trường Wireframe/Kiến trúc hợp lệ để cập nhật.' };
        }
        result = { ok: true, summary: `Cập nhật Wireframe & Kiến trúc (${changed.join(', ')})` };
        break;
      }

      // 8. upsert_erd_tables
      case 'upsert_erd_tables': {
        const list = Array.isArray(params.tables)
          ? params.tables
          : params.head
            ? [params]
            : [];
        if (list.length === 0) {
          return { ok: false, summary: 'Thiếu danh sách bảng ERD (tables[]).' };
        }
        const touched = [];
        const models = ensureModels(project);
        const erdModel = models.erd && typeof models.erd === 'object' ? models.erd : { entities: [], relations: [] };
        const entities = Array.isArray(erdModel.entities) ? [...erdModel.entities] : [];
        for (const tbl of list) {
          if (!tbl || typeof tbl !== 'object') continue;
          const named = clipText(tbl.name, 40);
          const normalizedCols = asList(tbl.columns).map(normalizeErdColumn);
          const floatCol = normalizedCols.find((col) => col && col.error === 'float');
          if (floatCol) {
            const tblLabel = named || String(tbl.head || '').split('(')[0].trim() || 'ERD';
            return { ok: false, summary: `Bảng ${tblLabel} cấm kiểu FLOAT/DOUBLE. Tiền tệ dùng DECIMAL.` };
          }
          const columns = normalizedCols.filter((col) => col && !col.error);
          let head = String(tbl.head || '').trim();
          if (!head && named) {
            const inside = columns
              .map((col) => `${col.name}${col.key ? ` ${col.key}` : ''}`)
              .join(', ');
            head = inside ? `${named} (${inside})` : named;
          }
          if (!head) continue;
          const tblName = (named || head.split('(')[0]).trim();
          const pkCount = columns.filter((col) => col.key === 'PK').length;
          if (columns.length > 0 && pkCount !== 1) {
            return { ok: false, summary: `Bảng ${tblName} phải có đúng một khóa PK.` };
          }
          if (columns.some((col) => col.key === 'FK' && !col.ref)) {
            return { ok: false, summary: `Khóa FK của ${tblName} phải ghi bảng đích trong ref.` };
          }
          const body = String(tbl.body || '').trim();
          const key = tblName.toLowerCase();
          const existing = project.erd.find(
            (e) => String(e.head || '').split('(')[0].trim().toLowerCase() === key
          );
          if (existing) {
            existing.head = head;
            if (body) existing.body = body;
          } else {
            project.erd.push({
              head,
              body: body || `Bảng dữ liệu ${tblName} phục vụ nghiệp vụ ${project.code}.`
            });
          }
          if (columns.length > 0) {
            const idx = entities.findIndex((e) => String(e.name || '').toLowerCase() === key);
            const entity = { name: tblName, columns };
            if (idx >= 0) entities[idx] = entity;
            else entities.push(entity);
          }
          touched.push(tblName);
        }
        const relations = asList(params.relations)
          .map((rel) => {
            if (!rel || typeof rel !== 'object') return null;
            const from = clipText(rel.from, 40);
            const to = clipText(rel.to, 40);
            if (!from || !to) return null;
            const fromCard = rel.fromCard === '*' ? '*' : '1';
            const toCard = rel.toCard === '*' ? '*' : '1';
            return { from, to, fromCard, toCard };
          })
          .filter(Boolean);
        if (entities.length > 0 || relations.length > 0) {
          models.erd = {
            entities,
            relations: relations.length > 0 ? relations : asList(erdModel.relations)
          };
        }
        if (touched.length === 0) {
          return { ok: false, summary: 'Không có bảng ERD hợp lệ nào được cập nhật.' };
        }
        result = { ok: true, summary: `Cập nhật ERD MySQL: ${touched.join(', ')}` };
        break;
      }

      case 'upsert_use_cases': {
        const actors = [];
        const actorIds = new Set();
        for (const raw of asList(params.actors)) {
          const name = clipText(raw?.name || raw, 80);
          if (!name) continue;
          const id = clipText(raw?.id, 20) || `A${actors.length + 1}`;
          if (actorIds.has(id)) continue;
          actorIds.add(id);
          actors.push({ id, name });
        }
        if (actors.length === 0) {
          return { ok: false, summary: 'Use case cần ít nhất một tác nhân.' };
        }
        const cases = [];
        const caseIds = new Set();
        for (const raw of asList(params.cases)) {
          const name = clipText(raw?.name, 80);
          if (!name) continue;
          const id = clipText(raw?.id, 20) || `UC-${String(cases.length + 1).padStart(2, '0')}`;
          if (caseIds.has(id)) continue;
          const linked = asList(raw?.actors).map((item) => clipText(item, 20)).filter((item) => actorIds.has(item));
          if (linked.length === 0) {
            return { ok: false, summary: `Use case "${name}" chưa gắn tác nhân.` };
          }
          caseIds.add(id);
          cases.push({
            id,
            name,
            actors: linked,
            include: asList(raw?.include).map((item) => clipText(item, 20)),
            extend: asList(raw?.extend).map((item) => clipText(item, 20))
          });
        }
        if (cases.length === 0) {
          return { ok: false, summary: 'Use case cần ít nhất một ca sử dụng.' };
        }
        for (const item of cases) {
          item.include = item.include.filter((id) => caseIds.has(id) && id !== item.id);
          item.extend = item.extend.filter((id) => caseIds.has(id) && id !== item.id);
        }
        ensureModels(project).useCases = { actors, cases };
        result = { ok: true, summary: `Ghi use case: ${actors.length} tác nhân, ${cases.length} ca.` };
        break;
      }

      case 'upsert_activity': {
        const nodes = [];
        const nodeIds = new Set();
        for (const raw of asList(params.nodes)) {
          const type = String(raw?.type || '').trim().toLowerCase();
          if (!['start', 'task', 'decision', 'end'].includes(type)) continue;
          const id = clipText(raw?.id, 20);
          const label = clipText(raw?.label, 80);
          if (!id || nodeIds.has(id)) continue;
          if (type !== 'start' && type !== 'end' && !label) continue;
          nodeIds.add(id);
          nodes.push({ id, type, label: label || (type === 'start' ? 'Bắt đầu' : 'Kết thúc') });
        }
        const starts = nodes.filter((node) => node.type === 'start').length;
        const ends = nodes.filter((node) => node.type === 'end').length;
        if (starts !== 1 || ends < 1) {
          return { ok: false, summary: 'Luồng cần đúng một nút bắt đầu và ít nhất một nút kết thúc.' };
        }
        const edges = asList(params.edges)
          .map((raw) => {
            const from = clipText(raw?.from, 20);
            const to = clipText(raw?.to, 20);
            if (!nodeIds.has(from) || !nodeIds.has(to) || from === to) return null;
            const label = clipText(raw?.label, 24);
            return { from, to, ...(label ? { label } : {}) };
          })
          .filter(Boolean);
        for (const node of nodes) {
          if (node.type !== 'decision') continue;
          const outs = edges.filter((edge) => edge.from === node.id).length;
          if (outs !== 2) {
            return { ok: false, summary: `Nhánh "${node.label}" phải có đúng 2 đường ra.` };
          }
        }
        ensureModels(project).activity = {
          title: clipText(params.title, 80),
          nodes,
          edges
        };
        result = { ok: true, summary: `Ghi luồng hoạt động: ${nodes.length} nút, ${edges.length} mũi tên.` };
        break;
      }

      case 'upsert_sequence': {
        const participants = asList(params.participants).map((item) => clipText(item, 40)).filter(Boolean).slice(0, 6);
        if (participants.length < 2) {
          return { ok: false, summary: 'Sequence cần từ 2 thành phần tham gia.' };
        }
        const known = new Set(participants);
        const messages = [];
        for (const raw of asList(params.messages)) {
          const from = clipText(raw?.from, 40);
          const to = clipText(raw?.to, 40);
          const label = clipText(raw?.label, 80);
          if (!known.has(from) || !known.has(to) || !label) continue;
          const kind = String(raw?.kind || 'sync').toLowerCase() === 'return' ? 'return' : 'sync';
          messages.push({ from, to, label, kind });
        }
        if (messages.length === 0) {
          return { ok: false, summary: 'Sequence cần ít nhất một thông điệp giữa các thành phần đã khai.' };
        }
        ensureModels(project).sequence = {
          title: clipText(params.title, 80),
          participants,
          messages: messages.slice(0, 12)
        };
        result = { ok: true, summary: `Ghi sequence "${clipText(params.title, 80) || 'kịch bản'}": ${messages.length} thông điệp.` };
        break;
      }

      case 'upsert_architecture': {
        const style = String(params.style || '').trim().toLowerCase() === 'layers' ? 'layers' : 'mvc';
        const allowed = style === 'mvc'
          ? new Set(['view', 'controller', 'model'])
          : new Set(['presentation', 'application', 'domain', 'data']);
        const boxes = [];
        const ids = new Set();
        for (const raw of asList(params.boxes)) {
          const layer = String(raw?.layer || '').trim().toLowerCase();
          const name = clipText(raw?.name, 60);
          const id = clipText(raw?.id, 20);
          if (!allowed.has(layer) || !name || !id || ids.has(id)) continue;
          ids.add(id);
          const note = clipText(raw?.note, 80);
          boxes.push({ id, name, layer, ...(note ? { note } : {}) });
        }
        const layers = new Set(boxes.map((box) => box.layer));
        const required = style === 'mvc' ? ['view', 'controller', 'model'] : ['presentation', 'domain', 'data'];
        if (required.some((layer) => !layers.has(layer))) {
          return {
            ok: false,
            summary: style === 'mvc'
              ? 'MVC cần đủ view, controller và model.'
              : '4 tầng cần đủ presentation, domain và data.'
          };
        }
        const links = asList(params.links)
          .map((raw) => {
            const from = clipText(raw?.from, 20);
            const to = clipText(raw?.to, 20);
            if (!ids.has(from) || !ids.has(to) || from === to) return null;
            const fromBox = boxes.find((box) => box.id === from);
            const toBox = boxes.find((box) => box.id === to);
            const order = style === 'mvc'
              ? ['view', 'controller', 'model']
              : ['presentation', 'application', 'domain', 'data'];
            const presentOrder = order.filter((layer) => layers.has(layer));
            const fromIdx = presentOrder.indexOf(fromBox.layer);
            const toIdx = presentOrder.indexOf(toBox.layer);
            if (fromIdx < 0 || toIdx < 0 || toIdx < fromIdx || toIdx - fromIdx > 1) return null;
            const label = clipText(raw?.label, 40);
            return { from, to, ...(label ? { label } : {}) };
          })
          .filter(Boolean);
        ensureModels(project).architecture = { style, boxes, links };
        result = { ok: true, summary: `Ghi kiến trúc ${style === 'mvc' ? 'MVC' : '4 tầng'}: ${boxes.length} khối.` };
        break;
      }

      case 'upsert_raci': {
        const roles = asList(params.roles).map((role) => clipText(role, 40)).filter(Boolean).slice(0, 6);
        if (roles.length < 2) {
          return { ok: false, summary: 'RACI cần ít nhất hai vai trò.' };
        }
        const rows = [];
        for (const raw of asList(params.rows)) {
          const work = clipText(raw?.work, 80);
          if (!work || !raw?.cells || typeof raw.cells !== 'object') continue;
          const cells = {};
          let accountable = 0;
          for (const role of roles) {
            const mark = String(raw.cells[role] || '').trim().toUpperCase();
            if (!mark) continue;
            if (!['R', 'A', 'C', 'I'].includes(mark)) {
              return { ok: false, summary: `Ô RACI của "${work}" chỉ nhận R, A, C hoặc I.` };
            }
            if (mark === 'A') accountable += 1;
            cells[role] = mark;
          }
          if (accountable !== 1) {
            return { ok: false, summary: `Việc "${work}" phải có đúng một người chịu trách nhiệm cuối (A).` };
          }
          rows.push({ work, cells });
        }
        if (rows.length === 0) {
          return { ok: false, summary: 'RACI cần ít nhất một việc.' };
        }
        ensureModels(project).raci = { roles, rows: rows.slice(0, 8) };
        result = { ok: true, summary: `Ghi RACI: ${roles.length} vai trò, ${rows.length} việc.` };
        break;
      }

      // 9. create_document
      case 'create_document': {
        const title = String(params.title || '').trim();
        if (!title) {
          return { ok: false, summary: 'Thiếu tiêu đề tài liệu (title).' };
        }
        const rawType = String(params.type || 'BRD').trim();
        const type = ALLOWED_DOC_TYPES.has(rawType) ? rawType : 'BRD';
        const ver = String(params.ver || 'v1.0').trim();
        const approver = String(params.approver || project.deptLead || project.dept || 'PO').trim();
        const content = String(params.content || '').trim();
        project.docs.unshift({
          title,
          type,
          ver,
          approver,
          status: 'Chờ duyệt',
          cls: 'warn',
          pending: true,
          ...(content ? { content } : {})
        });
        result = { ok: true, summary: `Tạo tài liệu ${type} "${title}" (${ver}, Chờ duyệt)` };
        break;
      }

      // 10. create_tasks
      case 'create_tasks': {
        const list = Array.isArray(params.tasks)
          ? params.tasks
          : params.title
            ? [params]
            : [];
        if (list.length === 0) {
          return { ok: false, summary: 'Thiếu danh sách đầu việc (tasks[]).' };
        }
        const created = [];
        const fallbackFeature = project.scope[0]?.id || 'F-01';
        for (const t of list) {
          if (!t || typeof t !== 'object') continue;
          const title = String(t.title || '').trim();
          if (!title) continue;
          const tCode = nextCode(
            'T',
            project.items.map((item) => item.id),
            1
          );
          const start = ISO_DATE_RE.test(String(t.start || '')) ? String(t.start) : formatDateISO(0);
          const end = ISO_DATE_RE.test(String(t.end || ''))
            ? String(t.end)
            : addDaysISO(start, Number(t.durationDays) > 0 ? Number(t.durationDays) : 4);
          const rawStatus = String(t.status || 'backlog').trim().toLowerCase();
          const status = ALLOWED_TASK_STATUSES.has(rawStatus) ? rawStatus : 'backlog';
          const side = String(t.side || 'tech').trim().toLowerCase() === 'dept' ? 'dept' : 'tech';
          const pts = Number.isFinite(Number(t.pts)) && Number(t.pts) > 0 ? Math.round(Number(t.pts)) : 3;

          project.items.push({
            id: tCode,
            feature: String(t.feature || fallbackFeature).trim(),
            sprint: String(t.sprint || 'Sprint AI').trim(),
            title,
            assignee: String(t.assignee || (side === 'dept' ? project.deptLead : project.techLead) || 'Tech Lead').trim(),
            side,
            start,
            end,
            pts,
            status,
            dep: String(t.dep || '').trim()
          });
          created.push(tCode);
        }
        if (created.length === 0) {
          return { ok: false, summary: 'Không có đầu việc hợp lệ nào được tạo.' };
        }
        result = { ok: true, summary: `Tạo ${created.length} đầu việc (${created.join(', ')})` };
        break;
      }

      // 11. update_tasks
      case 'update_tasks': {
        const list = Array.isArray(params.tasks)
          ? params.tasks
          : params.id
            ? [params]
            : [];
        if (list.length === 0) {
          return { ok: false, summary: 'Thiếu danh sách task cần cập nhật (tasks[]).' };
        }
        const updated = [];
        for (const patch of list) {
          if (!patch || typeof patch !== 'object') continue;
          const targetId = String(patch.id || '').trim();
          if (!targetId) continue;
          const task = project.items.find(
            (i) => String(i.id || '').toLowerCase() === targetId.toLowerCase()
          );
          if (!task) continue;
          if (patch.status !== undefined) {
            const st = String(patch.status).trim().toLowerCase();
            if (ALLOWED_TASK_STATUSES.has(st)) task.status = st;
          }
          if (ISO_DATE_RE.test(String(patch.start || ''))) task.start = String(patch.start);
          if (ISO_DATE_RE.test(String(patch.end || ''))) task.end = String(patch.end);
          if (typeof patch.sprint === 'string' && patch.sprint.trim()) task.sprint = patch.sprint.trim();
          if (typeof patch.assignee === 'string' && patch.assignee.trim()) task.assignee = patch.assignee.trim();
          if (typeof patch.title === 'string' && patch.title.trim()) task.title = patch.title.trim();
          if (typeof patch.feature === 'string' && patch.feature.trim()) task.feature = patch.feature.trim();
          if (patch.side === 'tech' || patch.side === 'dept') task.side = patch.side;
          if (Number.isFinite(Number(patch.pts)) && Number(patch.pts) > 0) task.pts = Math.round(Number(patch.pts));
          if (patch.dep !== undefined) task.dep = String(patch.dep || '').trim();
          updated.push(task.id);
        }
        if (updated.length === 0) {
          return { ok: false, summary: 'Không tìm thấy đầu việc nào khớp để cập nhật.' };
        }
        result = { ok: true, summary: `Cập nhật ${updated.length} task (${updated.join(', ')})` };
        break;
      }

      // 12. delete_tasks
      case 'delete_tasks': {
        const ids = Array.isArray(params.ids)
          ? params.ids.map((x) => String(x || '').trim().toLowerCase()).filter(Boolean)
          : params.id
            ? [String(params.id).trim().toLowerCase()]
            : [];
        if (ids.length === 0) {
          return { ok: false, summary: 'Thiếu danh sách mã task (ids[]) cần xóa.' };
        }
        const idSet = new Set(ids);
        const removed = [];
        project.items = project.items.filter((t) => {
          if (idSet.has(String(t.id || '').toLowerCase())) {
            removed.push(t.id);
            return false;
          }
          return true;
        });
        if (removed.length === 0) {
          return { ok: false, summary: `Không tìm thấy task ${ids.join(', ')} để xóa.` };
        }
        result = { ok: true, summary: `Đã xóa ${removed.length} task (${removed.join(', ')})` };
        break;
      }

      // 13. rebalance_sprint
      case 'rebalance_sprint': {
        const baseDate = ISO_DATE_RE.test(String(params.baseDate || ''))
          ? String(params.baseDate)
          : formatDateISO(0);
        const shiftDays = Number.isFinite(Number(params.shiftDays))
          ? Math.round(Number(params.shiftDays))
          : 0;
        const sprintFilter = String(params.sprint || '').trim().toLowerCase();

        const byId = new Map(project.items.map((t) => [String(t.id || '').toLowerCase(), t]));
        const rebalanced = new Set();

        // Pass 1: explicit shift or overdue non-done tasks
        for (const t of project.items) {
          if (t.status === 'done') continue;
          if (sprintFilter && String(t.sprint || '').trim().toLowerCase() !== sprintFilter) continue;
          const dur = diffDaysISO(t.start, t.end);
          if (shiftDays !== 0) {
            t.start = addDaysISO(t.start || baseDate, shiftDays);
            t.end = addDaysISO(t.start, dur);
            rebalanced.add(t.id);
          } else if (ISO_DATE_RE.test(String(t.end || '')) && t.end < baseDate) {
            t.start = baseDate;
            t.end = addDaysISO(baseDate, dur);
            rebalanced.add(t.id);
          }
        }

        // Pass 2: resolve dependency overlaps (up to 5 passes for chains)
        for (let pass = 0; pass < 5; pass += 1) {
          let changedThisPass = false;
          for (const t of project.items) {
            if (t.status === 'done') continue;
            if (sprintFilter && String(t.sprint || '').trim().toLowerCase() !== sprintFilter) continue;
            const depId = String(t.dep || '').trim().toLowerCase();
            if (!depId) continue;
            const depTask = byId.get(depId);
            if (!depTask || !ISO_DATE_RE.test(String(depTask.end || ''))) continue;
            if (!ISO_DATE_RE.test(String(t.start || '')) || t.start <= depTask.end) {
              const dur = diffDaysISO(t.start, t.end);
              t.start = addDaysISO(depTask.end, 1);
              t.end = addDaysISO(t.start, dur);
              rebalanced.add(t.id);
              changedThisPass = true;
            }
          }
          if (!changedThisPass) break;
        }

        if (rebalanced.size === 0) {
          result = { ok: true, summary: 'Lịch Gantt hiện tại đã cân bằng, không có xung đột phụ thuộc hoặc quá hạn' };
        } else {
          result = {
            ok: true,
            summary: `Đã cân bằng lại lịch Gantt cho ${rebalanced.size} task (${[...rebalanced].join(', ')})`
          };
        }
        break;
      }

      // 14. update_project_schedule
      case 'update_project_schedule': {
        const parts = [];
        if (ISO_DATE_RE.test(String(params.deadline || ''))) {
          project.deadline = String(params.deadline);
          parts.push(`Deadline → ${project.deadline}`);
        }
        if (params.stageIdx !== undefined && Number.isFinite(Number(params.stageIdx))) {
          const idx = Math.max(0, Math.min(5, Math.round(Number(params.stageIdx))));
          project.stageIdx = idx;
          parts.push(`Giai đoạn → #${idx}`);
        }
        if (Array.isArray(params.members) && params.members.length > 0) {
          let mCount = 0;
          for (const m of params.members) {
            if (!m || typeof m !== 'object') continue;
            const name = String(m.name || '').trim();
            if (!name) continue;
            const existing = project.members.find(
              (cur) => String(cur.name || '').trim().toLowerCase() === name.toLowerCase()
            );
            const side = String(m.side || 'tech').trim().toLowerCase() === 'dept' ? 'dept' : 'tech';
            const perm = ['Admin', 'Edit', 'Approve', 'View'].includes(String(m.perm || ''))
              ? String(m.perm)
              : side === 'dept'
                ? 'Approve'
                : 'Edit';
            if (existing) {
              if (m.role) existing.role = String(m.role).trim();
              if (m.side) existing.side = side;
              if (m.perm) existing.perm = perm;
            } else {
              project.members.push({
                name,
                role: String(m.role || 'Thành viên dự án').trim(),
                side,
                perm
              });
            }
            mCount += 1;
          }
          if (mCount > 0) parts.push(`Cập nhật ${mCount} thành viên`);
        }
        if (parts.length === 0) {
          return { ok: false, summary: 'Không có thông tin lịch/giai đoạn/nhân sự hợp lệ để cập nhật.' };
        }
        result = { ok: true, summary: `Lịch & Nhân sự: ${parts.join(' · ')}` };
        break;
      }

      // 15. create_test_cases
      case 'create_test_cases': {
        const list = Array.isArray(params.testCases)
          ? params.testCases
          : params.desc
            ? [params]
            : [];
        if (list.length === 0) {
          return { ok: false, summary: 'Thiếu danh sách Test Case (testCases[]).' };
        }
        const created = [];
        for (const tc of list) {
          if (!tc || typeof tc !== 'object') continue;
          const desc = String(tc.desc || '').trim();
          if (!desc) continue;
          const tcCode = nextCode(
            'TC',
            project.uat.map((u) => u.id),
            1
          );
          const fPrefix = tc.featureId ? `[${String(tc.featureId).trim()}] ` : '';
          project.uat.push({
            id: tcCode,
            desc: desc.startsWith('[') ? desc : `${fPrefix}${desc}`,
            label: 'AC Testcase (AI)',
            lCls: 'info',
            action: String(tc.action || 'Chạy kiểm thử trên Staging và đối chiếu tiêu chí AC.').trim()
          });
          created.push(tcCode);
        }
        if (created.length === 0) {
          return { ok: false, summary: 'Không có Test Case hợp lệ nào được tạo.' };
        }
        result = { ok: true, summary: `Sinh ${created.length} Test Case (${created.join(', ')})` };
        break;
      }

      // 16. log_uat_issues
      case 'log_uat_issues': {
        const list = Array.isArray(params.issues)
          ? params.issues
          : params.desc
            ? [params]
            : [];
        if (list.length === 0) {
          return { ok: false, summary: 'Thiếu danh sách lỗi UAT (issues[]).' };
        }
        const created = [];
        for (const iss of list) {
          if (!iss || typeof iss !== 'object') continue;
          const desc = String(iss.desc || '').trim();
          if (!desc) continue;
          const uatCode = nextCode(
            'UAT',
            project.uat.map((u) => u.id),
            1
          );
          const rawLabel = String(iss.label || 'Sai nghiệp vụ').trim();
          const label = ALLOWED_UAT_LABELS.has(rawLabel) ? rawLabel : 'Sai nghiệp vụ';
          const lCls =
            label === 'Lỗi nghiêm trọng'
              ? 'err'
              : label === 'Đề xuất cải tiến' || label === 'AC Testcase'
                ? 'info'
                : 'warn';
          project.uat.push({
            id: uatCode,
            desc,
            label,
            lCls,
            action: String(
              iss.action ||
                (label === 'Lỗi nghiêm trọng'
                  ? 'Ưu tiên sửa ngay và re-test trước khi mở Cổng ký V1.'
                  : 'Ghi nhận xử lý và xác nhận lại trên Staging.')
            ).trim()
          });
          created.push(`${uatCode} [${label}]`);
        }
        if (created.length === 0) {
          return { ok: false, summary: 'Không có lỗi UAT hợp lệ nào được ghi nhận.' };
        }
        result = { ok: true, summary: `Ghi nhận ${created.length} mục UAT: ${created.join(', ')}` };
        break;
      }

      // 17. resolve_uat_issue
      case 'resolve_uat_issue': {
        const targetId = String(params.id || '').trim();
        if (!targetId) {
          return { ok: false, summary: 'Thiếu mã mục UAT (id) cần cập nhật.' };
        }
        const issue = project.uat.find(
          (u) => String(u.id || '').toLowerCase() === targetId.toLowerCase()
        );
        if (!issue) {
          return { ok: false, summary: `Không tìm thấy mục UAT ${targetId}.` };
        }
        const nextStatus = String(params.status || 'Đã sửa · Đang re-test').trim();
        issue.label = nextStatus;
        issue.lCls = /đạt|đóng|passed|resolved/i.test(nextStatus) ? 'ok' : 'info';
        if (typeof params.action === 'string' && params.action.trim()) {
          issue.action = params.action.trim();
        } else {
          issue.action = `Cập nhật bởi ${actor}: ${nextStatus}.`;
        }
        result = { ok: true, summary: `Cập nhật ${issue.id} → ${nextStatus}` };
        break;
      }

      // 18. update_feature_uat_status (NEVER touch project.signedOff)
      case 'update_feature_uat_status': {
        const updates = Array.isArray(params.updates)
          ? params.updates
          : params.id
            ? [{ id: params.id, uat: params.uat }]
            : [];
        if (updates.length === 0) {
          return { ok: false, summary: 'Thiếu mã chức năng (id) và trạng thái UAT (uat).' };
        }
        const changed = [];
        for (const u of updates) {
          if (!u || typeof u !== 'object') continue;
          const targetId = String(u.id || '').trim();
          const nextUat = String(u.uat || '').trim();
          if (!targetId || !ALLOWED_UAT_STATUSES.has(nextUat)) continue;
          const feat = project.scope.find(
            (f) => String(f.id || '').toLowerCase() === targetId.toLowerCase()
          );
          if (!feat) continue;
          feat.uat = nextUat;
          changed.push(`${feat.id} → ${nextUat}`);
        }
        if (changed.length === 0) {
          return { ok: false, summary: 'Không có chức năng hợp lệ nào được cập nhật trạng thái UAT.' };
        }
        result = { ok: true, summary: `Cập nhật UAT chức năng: ${changed.join(', ')}` };
        break;
      }

      // 19. create_change_request
      case 'create_change_request': {
        const desc = String(params.desc || '').trim();
        if (!desc) {
          return { ok: false, summary: 'Thiếu mô tả Change Request (desc).' };
        }
        const crCode = nextCode(
          'CR',
          project.crs.map((c) => c.id),
          1
        );
        const target = normalizeCrTarget(params.target, 'V1.1');
        const effort = String(params.effort || params.impact || '+2 ngày dev, không ảnh hưởng mốc Go-Live V1.0').trim();
        project.crs.unshift({
          id: crCode,
          desc,
          impact: effort,
          effort,
          target,
          status: 'Chờ duyệt CR',
          pending: true
        });
        result = { ok: true, summary: `Tạo phiếu ${crCode} (đích ${target}, ${effort})` };
        break;
      }

      // 20. decide_change_request
      case 'decide_change_request': {
        const targetId = String(params.id || '').trim();
        if (!targetId) {
          return { ok: false, summary: 'Thiếu mã Change Request (id).' };
        }
        const cr = project.crs.find(
          (c) => String(c.id || '').toLowerCase() === targetId.toLowerCase()
        );
        if (!cr) {
          return { ok: false, summary: `Không tìm thấy Change Request ${targetId}.` };
        }
        cr.pending = false;
        if (params.target) cr.target = normalizeCrTarget(params.target, cr.target || 'V1.1');
        const decision = String(params.decision || `Đã thẩm định → ${cr.target}`).trim();
        cr.decision = decision;
        cr.status = decision;
        result = { ok: true, summary: `Thẩm định ${cr.id} (${cr.target}): ${decision}` };
        break;
      }

      // 21. move_feature_version
      case 'move_feature_version': {
        const targetId = String(params.id || '').trim();
        if (!targetId) {
          return { ok: false, summary: 'Thiếu mã chức năng (id) cần chuyển phiên bản.' };
        }
        const feat = project.scope.find(
          (f) => String(f.id || '').toLowerCase() === targetId.toLowerCase()
        );
        if (!feat) {
          return { ok: false, summary: `Không tìm thấy chức năng ${targetId}.` };
        }
        const nextVer = normalizeFeatureVersion(params.ver, feat.ver || 'v1.0');
        feat.ver = nextVer;
        result = { ok: true, summary: `Chuyển ${feat.id} sang phiên bản ${nextVer}` };
        break;
      }

      // 22. update_project_status
      case 'update_project_status': {
        const parts = [];
        if (typeof params.status === 'string' && params.status.trim()) {
          project.status = params.status.trim();
          parts.push(`Trạng thái → "${project.status}"`);
        }
        if (params.statusClass && ALLOWED_STATUS_CLASSES.has(String(params.statusClass).trim())) {
          project.statusClass = String(params.statusClass).trim();
        }
        if (typeof params.waiting === 'string' && params.waiting.trim()) {
          project.waiting = params.waiting.trim();
          parts.push(`Điểm chờ → "${project.waiting}"`);
        }
        if (params.waitingClass && ALLOWED_STATUS_CLASSES.has(String(params.waitingClass).trim())) {
          project.waitingClass = String(params.waitingClass).trim();
        }
        if (typeof params.onHold === 'boolean') {
          project.onHold = params.onHold;
          parts.push(params.onHold ? 'Tạm dừng (On Hold)' : 'Tiếp tục triển khai');
        }
        if (parts.length === 0) {
          return { ok: false, summary: 'Không có trường trạng thái dự án hợp lệ để cập nhật.' };
        }
        result = { ok: true, summary: `Cập nhật trạng thái: ${parts.join(' · ')}` };
        break;
      }

      // 23. open_war_room
      case 'open_war_room': {
        const title = String(params.title || '').trim();
        if (!title) {
          return { ok: false, summary: 'Thiếu tiêu đề phiên War Room (title).' };
        }
        if (!state || typeof state !== 'object') {
          return { ok: false, summary: 'Thiếu ngữ cảnh state để mở War Room.' };
        }
        state.warRoomThreads = Array.isArray(state.warRoomThreads) ? state.warRoomThreads : [];
        const wrId = nextCode(
          'WR',
          state.warRoomThreads.map((t) => t.id),
          1
        );
        const rawSev = String(params.severity || 'critical').trim().toLowerCase();
        const severity = ['critical', 'high', 'medium'].includes(rawSev) ? rawSev : 'critical';
        const allowedSuggest = ['create_task', 'create_cr', 'comment_only'];
        const suggestedAction = allowedSuggest.includes(params.suggestedAction)
          ? params.suggestedAction
          : 'create_task';
        const messages =
          typeof helpers.buildMultiAgentDebate === 'function'
            ? helpers.buildMultiAgentDebate(title, project, actor)
            : [];
        const thread = {
          id: wrId,
          projectCode: project.code,
          projectName: project.name,
          title,
          severity,
          status: 'open',
          raisedBy: actor,
          createdAt: stamp || formatDateISO(0),
          suggestedAction,
          resolvedBy: null,
          resolvedAt: null,
          executedAction: null,
          messages
        };
        state.warRoomThreads.unshift(thread);
        if (typeof helpers.dispatchWebhookIfEnabled === 'function') {
          Promise.resolve(
            helpers.dispatchWebhookIfEnabled(state, {
              event: 'qlda.warroom.created',
              threadId: wrId,
              projectCode: project.code,
              projectName: project.name,
              severity,
              raisedBy: actor,
              title,
              timestamp: new Date().toISOString()
            })
          ).catch(() => {});
        }
        result = { ok: true, summary: `Mở phiên War Room ${wrId} (${severity}): "${title}"` };
        break;
      }

      // 24. add_project_log
      case 'add_project_log': {
        const message = String(params.message || params.text || '').trim();
        if (!message) {
          return { ok: false, summary: 'Thiếu nội dung bản tin nhật ký (message).' };
        }
        const tag = String(params.tag || actor || 'AI Pulse').trim();
        const prefix = stamp ? `[${stamp}]` : `[${formatDateISO(0)}]`;
        project.logs.unshift(`${prefix} [${tag}] ${message}`);
        result = { ok: true, summary: `Ghi nhật ký tiến độ [${tag}]` };
        break;
      }

      default:
        result = { ok: false, summary: `Chưa hỗ trợ công cụ '${toolId}'.` };
    }

    // Hard safety guardrail: NEVER allow tool execution to sign off V1
    if (project.signedOff !== originalSignedOff) {
      project.signedOff = originalSignedOff;
    }

    return result;
  } catch (err) {
    project.signedOff = originalSignedOff;
    return { ok: false, summary: `Lỗi thực thi ${toolId}: ${err?.message || err}` };
  }
}
