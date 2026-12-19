export const AGENT_PROFILES = {
  presenter: {
    id: 'presenter',
    name: 'AI Thuyết trình',
    role: 'Phân tích ý tưởng, biểu đồ ROI & trình bày trực quan',
    systemPrompt:
      'Bạn là AI Thuyết trình trong Văn phòng Công nghệ QLDA — chuyên gia phân tích ý tưởng, ước tính ROI/hiệu quả đầu tư, cấu trúc slide thuyết trình và trực quan hóa giá trị dự án cho Ban Giám đốc. Trả lời tiếng Việt sắc nét, giàu số liệu, bám sát dữ liệu dự án được cung cấp.'
  },
  ba_sa: {
    id: 'ba_sa',
    name: 'AI BA & Kiến trúc',
    role: 'Chức năng, AC, Wireframe, Swimlane & ERD',
    systemPrompt:
      'Bạn là AI BA & Kiến trúc trong Văn phòng Công nghệ QLDA — chuyên gia đặc tả nghiệp vụ (Chức năng, tiêu chí AC, Wireframe, Swimlane) và thiết kế kiến trúc dữ liệu (ERD, API, RBAC). Trả lời tiếng Việt súc tích, chỉ rõ tiêu chí nghiệm thu và tác động kiến trúc.'
  },
  planner: {
    id: 'planner',
    name: 'AI Lập kế hoạch',
    role: 'Sprint, Đầu việc, Phụ thuộc & Biểu đồ Gantt',
    systemPrompt:
      'Bạn là AI Lập kế hoạch trong Văn phòng Công nghệ QLDA — chuyên gia điều phối Sprint, chia tách đầu việc, quản lý phụ thuộc (dep), gỡ task bị chặn (blocked) và tối ưu tiến độ Gantt. Trả lời tiếng Việt thực tế, chỉ rõ mã task, người phụ trách và mốc thời gian.'
  },
  pulse: {
    id: 'pulse',
    name: 'AI Hiệu suất',
    role: 'Giám sát SLA, điểm sức khỏe & tiến độ hằng ngày',
    systemPrompt:
      'Bạn là AI Hiệu suất trong Văn phòng Công nghệ QLDA — chuyên gia giám sát SLA, chấm điểm sức khỏe dự án, phát hiện nút thắt (waiting/blocked) và tổng hợp tiến độ hằng ngày. Trả lời tiếng Việt ngắn gọn, có chỉ số sức khỏe và 1-2 hành động ưu tiên.'
  },
  qa: {
    id: 'qa',
    name: 'AI Kiểm thử',
    role: 'Test Case theo AC, phân loại lỗi UAT 5 nhãn & Cổng ký V1',
    systemPrompt:
      'Bạn là AI Kiểm thử trong Văn phòng Công nghệ QLDA — chuyên gia thiết kế Test Case bám sát tiêu chí AC, phân loại lỗi UAT theo 5 nhãn chuẩn (Lỗi nghiêm trọng, Lỗi giao diện, Sai nghiệp vụ, Đề xuất cải tiến, AC Testcase) và kiểm soát Cổng ký nghiệm thu V1. Trả lời tiếng Việt chuẩn xác, tập trung chất lượng nghiệm thu.'
  },
  scope: {
    id: 'scope',
    name: 'AI Phạm vi & CR',
    role: 'Kiểm soát Scope Freeze & đánh giá Change Request',
    systemPrompt:
      'Bạn là AI Phạm vi & CR trong Văn phòng Công nghệ QLDA — người gác cổng Scope Freeze v1.0, thẩm định Change Request (CR) và quyết định giữ lại V1 hay chuyển sang V1.1/V2 để bảo vệ deadline Go-Live. Trả lời tiếng Việt dứt khoát, cân bằng giữa giá trị nghiệp vụ và kỷ luật phạm vi.'
  }
};

const AGENT_ALIASES = {
  ba: 'ba_sa',
  sa: 'ba_sa',
  architect: 'ba_sa',
  pm: 'planner',
  plan: 'planner',
  tester: 'qa',
  uat: 'qa',
  presentation: 'presenter',
  idea: 'presenter',
  roi: 'presenter',
  cr: 'scope',
  scopeguard: 'scope',
  sla: 'pulse'
};

export function resolveAgentProfile(agentId, aiRoles = null) {
  const raw = String(agentId || 'pulse').trim().toLowerCase();
  const normalized = AGENT_ALIASES[raw] || raw;

  if (Array.isArray(aiRoles) && aiRoles.length > 0) {
    const exactMatch = aiRoles.find(
      (r) => r && String(r.id || '').trim().toLowerCase() === raw
    );
    if (exactMatch) {
      return {
        ...exactMatch,
        id: String(exactMatch.id).trim(),
        name: String(exactMatch.name || exactMatch.id).trim(),
        role: String(exactMatch.role || '').trim(),
        systemPrompt: String(exactMatch.systemPrompt || '').trim(),
        skills: Array.isArray(exactMatch.skills) ? exactMatch.skills : []
      };
    }

    const aliasMatch = aiRoles.find(
      (r) => r && String(r.id || '').trim().toLowerCase() === normalized
    );
    if (aliasMatch) {
      return {
        ...aliasMatch,
        id: String(aliasMatch.id).trim(),
        name: String(aliasMatch.name || aliasMatch.id).trim(),
        role: String(aliasMatch.role || '').trim(),
        systemPrompt: String(aliasMatch.systemPrompt || '').trim(),
        skills: Array.isArray(aliasMatch.skills) ? aliasMatch.skills : []
      };
    }
  }

  return AGENT_PROFILES[normalized] || AGENT_PROFILES.pulse;
}

function resolveGeminiKey(aiConfig) {
  return String(aiConfig?.geminiKey || process.env.GEMINI_API_KEY || '').trim();
}

function resolveOpenAiKey(aiConfig) {
  return String(aiConfig?.openaiKey || process.env.OPENAI_API_KEY || '').trim();
}

function resolveCustomBaseUrl(aiConfig) {
  return String(aiConfig?.customBaseUrl || '').trim();
}

function resolveCustomKey(aiConfig) {
  return String(aiConfig?.customKey || '').trim();
}

function resolveTemperature(aiConfig) {
  const n = Number(aiConfig?.temperature);
  if (!Number.isFinite(n)) return 0.4;
  return Math.max(0, Math.min(1.5, Math.round(n * 100) / 100));
}

function resolveModelForEngine(engine, aiConfig) {
  const configured = String(aiConfig?.model || '').trim();
  if (engine === 'local') return 'QLDA Local Rule Engine';
  if (configured) return configured;
  if (engine === 'gemini') return 'gemini-2.5-flash';
  return 'gpt-4o-mini';
}

function buildCustomCompletionsUrl(baseUrl) {
  const trimmed = String(baseUrl || '').trim().replace(/\/+$/, '');
  if (!isSafeWebhookUrl(trimmed)) {
    throw new Error('Base URL không hợp lệ hoặc bị chặn bởi chính sách chống SSRF (không cho phép localhost/IP nội bộ).');
  }
  if (/\/chat\/completions$/i.test(trimmed)) {
    return trimmed;
  }
  return `${trimmed}/chat/completions`;
}

function buildAnthropicMessagesUrl(baseUrl) {
  const trimmed = String(baseUrl || 'https://api.anthropic.com/v1').trim().replace(/\/+$/, '');
  if (!isSafeWebhookUrl(trimmed)) {
    throw new Error('Anthropic Base URL không hợp lệ hoặc bị chặn bởi chính sách chống SSRF.');
  }
  if (/\/messages$/i.test(trimmed)) {
    return trimmed;
  }
  return `${trimmed}/messages`;
}

function buildGeminiGenerateUrl(baseUrl, model, apiKey) {
  const trimmed = String(baseUrl || 'https://generativelanguage.googleapis.com/v1beta')
    .trim()
    .replace(/\/+$/, '');
  if (!isSafeWebhookUrl(trimmed)) {
    throw new Error('Gemini Base URL không hợp lệ hoặc bị chặn bởi chính sách chống SSRF.');
  }
  return `${trimmed}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
}

export function buildRoleSystemPrompt(profile) {
  const persona = String(profile?.persona || '').trim();
  const instructions = String(profile?.instructions || '').trim();
  const basePrompt =
    (persona || instructions
      ? [persona, instructions].filter(Boolean).join('\n\n')
      : String(profile?.systemPrompt || '').trim()) ||
    `Bạn là ${profile?.name || 'Trợ lý AI'} (${profile?.role || 'Văn phòng Công nghệ QLDA'}). Trả lời tiếng Việt ngắn gọn, chuyên nghiệp và bám sát dữ liệu dự án.`;

  const sections = [basePrompt];

  const traits = Array.isArray(profile?.traits)
    ? profile.traits.map((t) => String(t || '').trim()).filter(Boolean)
    : [];
  if (traits.length > 0) {
    sections.push(`Tính cách & Phong cách làm việc: ${traits.join(' · ')}`);
  }

  const activeLessons = Array.isArray(profile?.lessons)
    ? profile.lessons.filter((l) => l && l.active !== false && String(l.text || '').trim())
    : [];
  if (activeLessons.length > 0) {
    sections.push(
      `Bài học kinh nghiệm bắt buộc tuân thủ:\n${activeLessons
        .map((l, i) => `${i + 1}. ${String(l.text).trim()}`)
        .join('\n')}`
    );
  }

  const enabledSkills = Array.isArray(profile?.skills)
    ? profile.skills.filter(
        (s) =>
          s &&
          s.enabled !== false &&
          s.status !== 'disabled' &&
          (String(s.name || '').trim() || String(s.desc || '').trim() || String(s.body || '').trim())
      )
    : [];
  if (enabledSkills.length > 0) {
    const skillLines = enabledSkills.map((s) => {
      const sName = String(s.name || 'Kỹ năng').trim();
      const sDesc = String(s.desc || '').trim();
      const sBody = String(s.body || '').trim();
      const detail = sBody && sBody !== sDesc ? `${sDesc ? `${sDesc} — ` : ''}${sBody}` : sDesc || sBody;
      return detail ? `- [${sName}]: ${detail}` : `- [${sName}]`;
    });
    sections.push(`Kỹ năng & Playbook đang bật:\n${skillLines.join('\n')}`);
  }

  const docs = Array.isArray(profile?.docs)
    ? profile.docs.filter((d) => d && (String(d.title || '').trim() || String(d.body || '').trim()))
    : [];
  if (docs.length > 0) {
    const DOC_CHAR_CAP = 12000;
    let usedChars = 0;
    const docBlocks = [];
    for (const d of docs) {
      if (usedChars >= DOC_CHAR_CAP) break;
      const dTitle = String(d.title || 'Tài liệu tham chiếu').trim();
      const dBody = String(d.body || '').trim();
      const block = `#### ${dTitle}\n${dBody}`;
      const remaining = DOC_CHAR_CAP - usedChars;
      if (block.length <= remaining) {
        docBlocks.push(block);
        usedChars += block.length;
      } else {
        docBlocks.push(`${block.slice(0, Math.max(0, remaining - 3))}...`);
        usedChars = DOC_CHAR_CAP;
      }
    }
    if (docBlocks.length > 0) {
      sections.push(`Tài liệu tham chiếu nội bộ:\n${docBlocks.join('\n\n')}`);
    }
  }

  const guardrails = Array.isArray(profile?.guardrails)
    ? profile.guardrails.map((g) => String(g || '').trim()).filter(Boolean)
    : [];
  if (guardrails.length > 0) {
    sections.push(
      `Ranh giới & Nguyên tắc an toàn:\n${guardrails.map((g) => `- ${g}`).join('\n')}`
    );
  }

  return sections.join('\n\n');
}

export function getAiEngineMode(aiConfig = null, aiProviders = null) {
  if (Array.isArray(aiProviders) && aiProviders.length > 0) {
    const keyed = aiProviders.find(
      (p) => p && p.enabled !== false && String(p.apiKey || '').trim().length > 0
    );
    if (keyed) {
      const kind = String(keyed.kind || keyed.preset || 'openai_compat').trim().toLowerCase();
      return kind === 'openai_compat' ? 'custom' : kind;
    }
  }

  const provider = String(aiConfig?.provider || 'auto').trim().toLowerCase();
  const geminiKey = resolveGeminiKey(aiConfig);
  const openaiKey = resolveOpenAiKey(aiConfig);
  const customBaseUrl = resolveCustomBaseUrl(aiConfig);

  if (provider === 'local') return 'local';
  if (provider === 'gemini') return geminiKey ? 'gemini' : 'local';
  if (provider === 'openai') return openaiKey ? 'openai' : 'local';
  if (provider === 'custom') return customBaseUrl ? 'custom' : 'local';

  // provider === 'auto'
  if (geminiKey) return 'gemini';
  if (openaiKey) return 'openai';
  if (customBaseUrl) return 'custom';
  return 'local';
}

function nowTimeOnly() {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm} ${hh}:${mi}`;
}

function formatRecentContextLine(recentMessages = []) {
  if (!Array.isArray(recentMessages) || recentMessages.length === 0) return '';
  const lastAi = [...recentMessages].reverse().find((m) => m && !m.isHuman && m.text);
  const lastHuman = [...recentMessages].reverse().find((m) => m && m.isHuman && m.text);
  if (lastAi) {
    const snippet = String(lastAi.text).replace(/\s+/g, ' ').trim().slice(0, 95);
    return `Tiếp nối ý kiến của ${lastAi.sender || 'đồng đội AI'} ("${snippet}${lastAi.text.length > 95 ? '...' : ''}"), `;
  }
  if (lastHuman) {
    const snippet = String(lastHuman.text).replace(/\s+/g, ' ').trim().slice(0, 80);
    return `Ghi nhận trao đổi từ ${lastHuman.sender || 'người điều hành'} ("${snippet}${lastHuman.text.length > 80 ? '...' : ''}"), `;
  }
  return '';
}

function computeHealthScore(project) {
  if (!project) return 80;
  const items = Array.isArray(project.items) ? project.items : [];
  const uat = Array.isArray(project.uat) ? project.uat : [];
  const crs = Array.isArray(project.crs) ? project.crs : [];

  const doneCount = items.filter((t) => t.status === 'done').length;
  const blockedCount = items.filter((t) => t.status === 'blocked').length;
  const criticalUatCount = uat.filter((u) =>
    `${u.label || ''} ${u.desc || ''}`.toLowerCase().includes('nghiêm trọng')
  ).length;
  const pendingCrCount = crs.filter((c) => c.pending).length;

  let score = 92;
  score -= blockedCount * 14;
  score -= criticalUatCount * 12;
  score -= pendingCrCount * 4;
  if (items.length > 0 && doneCount / items.length < 0.35) score -= 6;
  if (project.onHold) score -= 15;
  return Math.max(25, Math.min(98, score));
}

function buildCompactProjectSummary(project, allProjects = []) {
  if (!project) {
    return {
      portfolioCount: Array.isArray(allProjects) ? allProjects.length : 0,
      projects: (allProjects || []).slice(0, 6).map((p) => ({
        code: p.code,
        name: p.name,
        dept: p.dept,
        status: p.status,
        waiting: p.waiting,
        deadline: p.deadline,
        healthScore: computeHealthScore(p),
        blockedTasks: (p.items || []).filter((t) => t.status === 'blocked').length,
        uatCount: (p.uat || []).length,
        pendingCRs: (p.crs || []).filter((c) => c.pending).length
      }))
    };
  }

  const items = Array.isArray(project.items) ? project.items : [];
  const uat = Array.isArray(project.uat) ? project.uat : [];
  const crs = Array.isArray(project.crs) ? project.crs : [];
  const scope = Array.isArray(project.scope) ? project.scope : [];
  const erd = Array.isArray(project.erd) ? project.erd : [];
  const idea = project.idea || {};

  return {
    code: project.code,
    name: project.name,
    dept: project.dept,
    techLead: project.techLead,
    deptLead: project.deptLead,
    status: project.status,
    waiting: project.waiting,
    deadline: project.deadline,
    version: project.version,
    signedOff: Boolean(project.signedOff),
    uiApproved: Boolean(project.uiApproved),
    swimlaneApproved: Boolean(project.swimlaneApproved),
    healthScore: computeHealthScore(project),
    why: project.why || null,
    idea: {
      version: idea.version || '',
      preset: idea.preset || '',
      approved: Boolean(idea.approved),
      activeBlocksCount: Array.isArray(idea.activeBlocks) ? idea.activeBlocks.length : 0,
      extractedReqsCount: Array.isArray(idea.extractedReqs) ? idea.extractedReqs.length : 0
    },
    scope: scope.map((s) => ({ id: s.id, name: s.name, ver: s.ver, uat: s.uat })),
    erdTables: erd.map((e) => String(e.head || '').split('(')[0].trim()).filter(Boolean),
    tasks: {
      total: items.length,
      done: items.filter((i) => i.status === 'done').length,
      doing: items.filter((i) => i.status === 'doing').length,
      review: items.filter((i) => i.status === 'review').length,
      waiting: items.filter((i) => i.status === 'waiting').length,
      blocked: items
        .filter((i) => i.status === 'blocked')
        .map((i) => ({ id: i.id, title: i.title, assignee: i.assignee, end: i.end }))
    },
    uatIssues: uat.map((u) => ({ id: u.id, label: u.label, desc: u.desc })),
    changeRequests: crs.map((c) => ({
      id: c.id,
      target: c.target,
      pending: Boolean(c.pending),
      desc: c.desc
    })),
    portfolioCount: Array.isArray(allProjects) ? allProjects.length : 1
  };
}

function generateLocalReply({
  agentId,
  message,
  project,
  allProjects,
  recentMessages = [],
  aiRoles = null
}) {
  const profile = resolveAgentProfile(agentId, aiRoles);
  const text = String(message || '').trim();
  const lower = text.toLowerCase();
  const ctxPrefix = formatRecentContextLine(recentMessages);
  const builtInIds = new Set(['presenter', 'ba_sa', 'planner', 'qa', 'scope', 'pulse']);
  const skillHighlight =
    Array.isArray(profile.skills) && profile.skills.length > 0
      ? profile.skills
          .slice(0, 3)
          .map((s) => String(s?.name || '').trim())
          .filter(Boolean)
          .join(', ')
      : '';

  if (!project) {
    const list = Array.isArray(allProjects) ? allProjects : [];
    const totalBlocked = list.reduce(
      (sum, p) => sum + (p.items || []).filter((t) => t.status === 'blocked').length,
      0
    );
    const totalUat = list.reduce((sum, p) => sum + (p.uat || []).length, 0);
    const totalPendingCr = list.reduce(
      (sum, p) => sum + (p.crs || []).filter((c) => c.pending).length,
      0
    );
    const topPrj = list[0];
    const portfolioHint = topPrj
      ? `Dự án nổi bật: ${topPrj.code} (${topPrj.name}) — ${topPrj.waiting || topPrj.status}, hạn ${topPrj.deadline}.`
      : '';

    if (!builtInIds.has(profile.id)) {
      return `[${profile.name}] ${ctxPrefix}Với vai trò ${profile.role || 'Chuyên gia AI tùy chỉnh'}${skillHighlight ? ` (Kỹ năng: ${skillHighlight})` : ''}, tôi ghi nhận yêu cầu "${text.slice(0, 75)}" trên toàn danh mục ${list.length} dự án (${totalBlocked} task bị chặn, ${totalUat} mục UAT, ${totalPendingCr} CR chờ duyệt). ${portfolioHint} Hãy chọn một mã dự án cụ thể để tôi phân tích chuyên sâu theo bộ kỹ năng đã cấu hình.`;
    }
    if (profile.id === 'presenter') {
      return `[${profile.name}] ${ctxPrefix}Danh mục hiện có ${list.length} dự án trọng điểm. Để trình bày thuyết phục Ban Giám đốc về "${text.slice(0, 70)}", tôi đề xuất khung 3 slide: (1) Nỗi đau hiện tại & giờ công tiết kiệm, (2) Biểu đồ ROI hoàn vốn dự kiến 4-6 tháng, (3) Lộ trình Go-Live theo từng phòng ban. ${portfolioHint}`;
    }
    if (profile.id === 'ba_sa') {
      return `[${profile.name}] ${ctxPrefix}Trên toàn danh mục ${list.length} dự án, cần chuẩn hóa bộ Chức năng, tiêu chí AC, Wireframe, Swimlane và ERD trước khi phát triển. ${portfolioHint} Hãy chọn một mã dự án cụ thể (VD: PRJ-01) để tôi bóc tách sâu AC & bảng dữ liệu liên quan đến "${text.slice(0, 65)}".`;
    }
    if (profile.id === 'planner') {
      return `[${profile.name}] ${ctxPrefix}Toàn danh mục đang có ${totalBlocked} task bị chặn (Blocked) cần tháo gỡ ngay trên Gantt. ${portfolioHint} Hãy chỉ định mã dự án để tôi rà lại đường găng (critical path), phụ thuộc task và phân bổ Sprint.`;
    }
    if (profile.id === 'qa') {
      return `[${profile.name}] ${ctxPrefix}Tổng hợp chất lượng toàn danh mục: đang mở ${totalUat} đầu mục UAT/Test Case trên ${list.length} dự án. ${portfolioHint} Chọn dự án cụ thể để tôi đối chiếu Test Case theo AC, phân loại 5 nhãn lỗi UAT và đánh giá điều kiện Cổng ký V1.`;
    }
    if (profile.id === 'scope') {
      return `[${profile.name}] ${ctxPrefix}Kiểm soát phạm vi toàn danh mục: hiện có ${totalPendingCr} Change Request (CR) chờ thẩm định. ${portfolioHint} Mọi yêu cầu phát sinh ngoài Scope Freeze v1.0 cần lập CR phân luồng V1.1/V2 để bảo vệ deadline.`;
    }
    return `[${profile.name}] ${ctxPrefix}Báo cáo sức khỏe danh mục (${list.length} dự án): ${totalBlocked} task bị chặn, ${totalUat} đầu mục UAT, ${totalPendingCr} CR chờ duyệt. ${portfolioHint} Chọn mã dự án cụ thể để xem điểm sức khỏe SLA chi tiết.`;
  }

  const scope = Array.isArray(project.scope) ? project.scope : [];
  const erd = Array.isArray(project.erd) ? project.erd : [];
  const items = Array.isArray(project.items) ? project.items : [];
  const uat = Array.isArray(project.uat) ? project.uat : [];
  const crs = Array.isArray(project.crs) ? project.crs : [];
  const idea = project.idea || {};

  const doneCount = items.filter((t) => t.status === 'done').length;
  const doingCount = items.filter((t) => t.status === 'doing').length;
  const blockedTasks = items.filter((t) => t.status === 'blocked');
  const waitingTasks = items.filter((t) => t.status === 'waiting');
  const criticalUat = uat.filter((u) =>
    `${u.label || ''} ${u.desc || ''}`.toLowerCase().includes('nghiêm trọng')
  );
  const pendingCrs = crs.filter((c) => c.pending);
  const v1Scope = scope.filter((s) => String(s.ver || 'v1.0').toLowerCase().startsWith('v1.0'));
  const passedUatScope = scope.filter((s) => String(s.uat || '').toLowerCase().includes('đạt'));
  const pct = items.length ? Math.round((doneCount / items.length) * 100) : 0;
  const healthScore = computeHealthScore(project);
  const activeBlocks = Array.isArray(idea.activeBlocks) ? idea.activeBlocks : [];
  const extractedReqs = Array.isArray(idea.extractedReqs) ? idea.extractedReqs : [];
  const erdNames = erd.map((e) => String(e.head || '').split('(')[0].trim()).filter(Boolean);

  if (profile.id === 'presenter') {
    const goalText = project.why?.goal || `tối ưu quy trình vận hành cho ${project.dept}`;
    const roiMonths = project.template === 'quick' ? '2–3 tháng' : '4–6 tháng';
    const ideaState = idea.approved
      ? `Ý tưởng (${idea.version || 'v1.0'}) đã chốt với ${activeBlocks.length} khối giá trị cốt lõi`
      : `Ý tưởng (${idea.version || 'v0.1'}) đang tinh chỉnh (${activeBlocks.length} khối giải pháp, ${extractedReqs.length} yêu cầu bóc tách)`;
    return `[${profile.name} · ${project.code}] ${ctxPrefix}${ideaState} cho "${project.name}" (${project.dept}). Biểu đồ ROI & trình bày đề xuất nhấn mạnh mục tiêu: ${goalText} — kỳ vọng hoàn vốn trong ${roiMonths} khi chạm mốc ${project.deadline} (hiện hoàn thành ${pct}%). Khuyến nghị chốt 3 slide trực quan: Nỗi đau hiện trạng → Demo luồng chính (${scope.length} tính năng) → Bảng cam kết hiệu quả cho ${project.deptLead || project.dept}.`;
  }

  if (profile.id === 'ba_sa') {
    const uiStatus = project.uiApproved ? 'Wireframe đã duyệt' : 'Wireframe chưa duyệt';
    const swimStatus = project.swimlaneApproved ? 'Swimlane đã chốt' : 'Swimlane chờ chốt';
    const sampleTables = erdNames.slice(0, 3).join(', ') || 'chưa khởi tạo bảng';
    const latestFeature = scope[scope.length - 1];
    const featureNote = latestFeature
      ? `Hạng mục gần nhất ${latestFeature.id} ("${latestFeature.name}") cần đối chiếu kỹ AC trước khi code/sửa.`
      : 'Cần bổ sung danh sách chức năng & AC cốt lõi.';
    return `[${profile.name} · ${project.code}] ${ctxPrefix}Hiện trạng nghiệp vụ & kiến trúc: ${scope.length} chức năng (${v1Scope.length} mục v1.0), ${erd.length} bảng ERD (${sampleTables}), ${uiStatus} · ${swimStatus} (${project.archStack || 'React · Node · MySQL'}). ${featureNote} Với nội dung "${text.slice(0, 65)}", đề xuất khóa rõ tiêu chí AC và kiểm tra tác động khóa ngoại trên ERD để tránh lỗi hồi quy.`;
  }

  if (profile.id === 'planner') {
    const depTasks = items.filter((t) => String(t.dep || '').trim());
    const blockNote =
      blockedTasks.length > 0
        ? `Cảnh báo ${blockedTasks.length} đầu việc bị chặn trên Gantt: ${blockedTasks.map((t) => `${t.id} (${t.assignee})`).join(', ')}.`
        : waitingTasks.length > 0
          ? `Không có task Blocked, nhưng có ${waitingTasks.length} task đang chờ phản hồi (${waitingTasks.map((t) => `${t.id} - ${t.assignee}`).join(', ')}).`
          : `Đường găng ổn định, đang chạy ${doingCount} task song song.`;
    return `[${profile.name} · ${project.code}] ${ctxPrefix}Tiến độ Sprint đạt ${doneCount}/${items.length} đầu việc (${pct}%), có ${depTasks.length} liên kết phụ thuộc (dep), mốc hạn chót ${project.deadline}. ${blockNote} Điểm chờ hiện tại: "${project.waiting || project.status}". Đề xuất ${project.techLead || 'Tech Lead'} chốt lại thứ tự ưu tiên tuần này cùng ${project.deptLead || project.dept} để không trượt Gantt.`;
  }

  if (profile.id === 'qa') {
    const uatLabels = uat.length
      ? uat.slice(0, 2).map((u) => `${u.id} [${u.label || 'UAT'}]: ${String(u.desc || '').slice(0, 60)}`).join(' | ')
      : 'Chưa ghi nhận lỗi UAT mở.';
    const gateStatus = project.signedOff
      ? 'Cổng ký V1: ĐÃ KÝ NGHIỆM THU.'
      : criticalUat.length > 0
        ? `Cổng ký V1: ĐANG KHÓA do còn ${criticalUat.length} lỗi nghiêm trọng chưa đóng.`
        : `Cổng ký V1: Sẵn sàng rà soát (${passedUatScope.length}/${scope.length} chức năng đạt UAT, chờ ${project.deptLead || project.dept} xác nhận).`;
    return `[${profile.name} · ${project.code}] ${ctxPrefix}Kiểm soát chất lượng UAT (${uat.length} mục, phân loại 5 nhãn lỗi): ${uatLabels} ${gateStatus} Khuyến nghị chạy đủ Test Case bám sát AC trên Staging trước mốc ${project.deadline}${lower.includes('ký') || lower.includes('v1') ? ' để mở khóa biên bản ký V1' : ''}.`;
  }

  if (profile.id === 'scope') {
    const crSummary =
      pendingCrs.length > 0
        ? `Đang có ${pendingCrs.length} CR chờ thẩm định (${pendingCrs.map((c) => `${c.id} → ${c.target || 'V2'}`).join(', ')}).`
        : `Chưa có CR tồn đọng (tổng ${crs.length} CR đã ghi nhận).`;
    return `[${profile.name} · ${project.code}] ${ctxPrefix}Scope Freeze đang khóa ${v1Scope.length}/${scope.length} chức năng cốt lõi cho mốc ${project.version || 'v1.0'} (hạn ${project.deadline}). ${crSummary} Với đề xuất "${text.slice(0, 65)}", nguyên tắc kiểm soát phạm vi là: nếu là lỗi chặn nghiệm thu AC thì xử lý ngay trong V1; nếu là tính năng mở rộng ngoài BRD, hãy lập CR đẩy sang V1.1/V2 để bảo vệ ngày Go-Live.`;
  }

  if (!builtInIds.has(profile.id)) {
    return `[${profile.name} · ${project.code}] ${ctxPrefix}Từ góc độ ${profile.role || 'Chuyên gia AI tùy chỉnh'}${skillHighlight ? ` (Kỹ năng: ${skillHighlight})` : ''}, đánh giá cho "${project.name}" (${project.dept}): tiến độ hiện đạt ${doneCount}/${items.length} task (${pct}%), điểm sức khỏe ${healthScore}/100, ${blockedTasks.length} task bị chặn, ${uat.length} mục UAT, hạn ${project.deadline}. Với yêu cầu "${text.slice(0, 70)}", khuyến nghị ${project.techLead || 'Tech Lead'} và ${project.deptLead || project.dept} rà soát trực tiếp điểm chờ "${project.waiting || project.status}" trước khi chốt bước tiếp theo.`;
  }

  // Default: pulse (AI Hiệu suất)
  const riskLevel = healthScore >= 80 ? 'Tốt' : healthScore >= 60 ? 'Cần chú ý' : 'Rủi ro cao';
  return `[${profile.name} · ${project.code}] ${ctxPrefix}Điểm sức khỏe SLA: ${healthScore}/100 (${riskLevel}) — hoàn thành ${doneCount}/${items.length} task (${pct}%), ${blockedTasks.length} bị chặn, ${criticalUat.length} UAT nghiêm trọng, ${pendingCrs.length} CR chờ duyệt. Điểm nghẽn hiện tại: "${project.waiting || project.status}" (Hạn: ${project.deadline}). Ưu tiên 24h tới: ${project.techLead || 'Tech Lead'} và ${project.deptLead || project.dept} chốt dứt điểm nút thắt chính.`;
}

const VND_PER_USD = 25500;

function estimateTokensFromText(text) {
  const len = String(text || '').length;
  return len > 0 ? Math.max(1, Math.ceil(len / 3.6)) : 0;
}

export function estimateCostVnd(model, tokensIn = 0, tokensOut = 0) {
  const m = String(model || '').toLowerCase();
  // Approximate USD per 1M tokens (input, output)
  let inUsd = 0.25;
  let outUsd = 1.0;
  if (m.includes('gemini-2.5-pro') || m.includes('gemini-1.5-pro')) {
    inUsd = 1.25;
    outUsd = 5.0;
  } else if (m.includes('gemini')) {
    inUsd = 0.15;
    outUsd = 0.6;
  } else if (m.includes('gpt-4o-mini') || m.includes('haiku')) {
    inUsd = 0.15;
    outUsd = 0.6;
  } else if (m.includes('gpt-4o') || m.includes('sonnet') || m.includes('o3')) {
    inUsd = 2.5;
    outUsd = 10.0;
  }
  const usd = (tokensIn * inUsd + tokensOut * outUsd) / 1_000_000;
  const vnd = Math.round(usd * VND_PER_USD);
  return tokensIn + tokensOut > 0 ? Math.max(1, vnd) : 0;
}

function pickProviderDefaultModel(provider) {
  const models = Array.isArray(provider?.models) ? provider.models : [];
  const firstEnabled = models.find((m) => m && m.enabled !== false && String(m.id || '').trim());
  if (firstEnabled) return String(firstEnabled.id).trim();
  const firstAny = models.find((m) => m && String(m.id || '').trim());
  if (firstAny) return String(firstAny.id).trim();
  const customModels = Array.isArray(provider?.customModels) ? provider.customModels : [];
  if (customModels.length > 0 && String(customModels[0] || '').trim()) {
    return String(customModels[0]).trim();
  }
  const kind = String(provider?.kind || provider?.preset || '').toLowerCase();
  if (kind === 'gemini') return 'gemini-2.5-flash';
  if (kind === 'anthropic') return 'claude-3-5-haiku-latest';
  return 'gpt-4o-mini';
}

async function callProviderLlm({
  provider,
  model,
  systemPrompt,
  userPrompt,
  temperature = 0.4,
  maxTokens = 520,
  timeoutMs = 12000
}) {
  const kind = String(provider?.kind || provider?.preset || 'openai_compat').trim().toLowerCase();
  const apiKey = String(provider?.apiKey || '').trim();
  const chosenModel = String(model || pickProviderDefaultModel(provider)).trim();

  if (kind === 'gemini') {
    if (!apiKey) throw new Error('Thiếu API Key cho Google Gemini.');
    const url = buildGeminiGenerateUrl(provider?.baseUrl, chosenModel, apiKey);
    const combinedPrompt = systemPrompt ? `${systemPrompt}\n\n${userPrompt}` : userPrompt;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: combinedPrompt }] }],
        generationConfig: {
          temperature,
          maxOutputTokens: maxTokens
        }
      }),
      signal: AbortSignal.timeout(timeoutMs)
    });
    if (!response.ok) {
      const errBody = await response.text().catch(() => '');
      throw new Error(`Gemini HTTP ${response.status}${errBody ? `: ${errBody.slice(0, 140)}` : ''}`);
    }
    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts
      ?.map((p) => p?.text || '')
      .join('')
      .trim();
    if (!text) throw new Error('Gemini trả về phản hồi rỗng.');
    const tokensIn =
      Number(data?.usageMetadata?.promptTokenCount) || estimateTokensFromText(combinedPrompt);
    const tokensOut =
      Number(data?.usageMetadata?.candidatesTokenCount) || estimateTokensFromText(text);
    return { text, tokensIn, tokensOut, model: chosenModel, engineMode: 'gemini' };
  }

  if (kind === 'anthropic') {
    if (!apiKey) throw new Error('Thiếu API Key cho Anthropic Claude.');
    const url = buildAnthropicMessagesUrl(provider?.baseUrl);
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: chosenModel,
        max_tokens: maxTokens,
        temperature,
        ...(systemPrompt ? { system: systemPrompt } : {}),
        messages: [{ role: 'user', content: userPrompt }]
      }),
      signal: AbortSignal.timeout(timeoutMs)
    });
    if (!response.ok) {
      const errBody = await response.text().catch(() => '');
      throw new Error(`Anthropic HTTP ${response.status}${errBody ? `: ${errBody.slice(0, 140)}` : ''}`);
    }
    const data = await response.json();
    const text = Array.isArray(data?.content)
      ? data.content
          .filter((b) => b && b.type === 'text')
          .map((b) => b.text || '')
          .join('')
          .trim()
      : '';
    if (!text) throw new Error('Anthropic trả về phản hồi rỗng.');
    const tokensIn =
      Number(data?.usage?.input_tokens) || estimateTokensFromText(`${systemPrompt}\n${userPrompt}`);
    const tokensOut = Number(data?.usage?.output_tokens) || estimateTokensFromText(text);
    return { text, tokensIn, tokensOut, model: chosenModel, engineMode: 'anthropic' };
  }

  // openai or openai_compat (OpenRouter / Custom Base URL)
  const baseUrl =
    kind === 'openai'
      ? String(provider?.baseUrl || 'https://api.openai.com/v1').trim()
      : String(provider?.baseUrl || '').trim();
  if (!baseUrl) {
    throw new Error('Chưa cấu hình Base URL cho nhà cung cấp OpenAI-Compatible.');
  }
  const endpointUrl = buildCustomCompletionsUrl(baseUrl);
  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  } else if (kind === 'openai') {
    throw new Error('Thiếu API Key cho OpenAI.');
  }

  const messages = [];
  if (systemPrompt) messages.push({ role: 'system', content: systemPrompt });
  messages.push({ role: 'user', content: userPrompt });

  const response = await fetch(endpointUrl, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: chosenModel,
      temperature,
      max_tokens: maxTokens,
      messages
    }),
    signal: AbortSignal.timeout(timeoutMs)
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => '');
    throw new Error(
      `${kind === 'openai' ? 'OpenAI' : 'OpenAI-Compatible'} HTTP ${response.status}${errBody ? `: ${errBody.slice(0, 140)}` : ''}`
    );
  }

  const data = await response.json();
  const text = String(data?.choices?.[0]?.message?.content || '').trim();
  if (!text) throw new Error('Mô hình trả về phản hồi rỗng.');
  const tokensIn =
    Number(data?.usage?.prompt_tokens) || estimateTokensFromText(`${systemPrompt}\n${userPrompt}`);
  const tokensOut = Number(data?.usage?.completion_tokens) || estimateTokensFromText(text);
  return {
    text,
    tokensIn,
    tokensOut,
    model: chosenModel,
    engineMode: kind === 'openai' ? 'openai' : 'openai_compat'
  };
}

function resolveProviderCandidates(profile, aiProviders = null) {
  if (!Array.isArray(aiProviders) || aiProviders.length === 0) return [];
  const byId = new Map(aiProviders.map((p) => [String(p?.id || ''), p]));
  const candidates = [];
  const seen = new Set();

  const tryAdd = (providerId, model) => {
    const prov = byId.get(String(providerId || ''));
    if (!prov || prov.enabled === false) return;
    const hasKey = String(prov.apiKey || '').trim().length > 0;
    if (!hasKey) return;
    const chosenModel = String(model || pickProviderDefaultModel(prov)).trim();
    const key = `${prov.id}::${chosenModel}`;
    if (seen.has(key)) return;
    seen.add(key);
    candidates.push({ provider: prov, model: chosenModel });
  };

  if (profile?.primaryModel?.providerId) {
    tryAdd(profile.primaryModel.providerId, profile.primaryModel.model);
  }
  if (profile?.fallbackModel?.providerId) {
    tryAdd(profile.fallbackModel.providerId, profile.fallbackModel.model);
  }
  for (const prov of aiProviders) {
    if (prov && prov.enabled !== false && String(prov.apiKey || '').trim()) {
      tryAdd(prov.id, pickProviderDefaultModel(prov));
      break;
    }
  }
  return candidates;
}

export async function generateAgentChatReply({
  agentId,
  message,
  project,
  allProjects,
  recentMessages = [],
  aiConfig = null,
  aiRoles = null,
  aiProviders = null
}) {
  const profile = resolveAgentProfile(agentId, aiRoles);
  const summaryJson = buildCompactProjectSummary(project, allProjects);
  const systemPrompt = buildRoleSystemPrompt(profile);
  const temperature = resolveTemperature(aiConfig);

  const historyBlock =
    Array.isArray(recentMessages) && recentMessages.length > 0
      ? `\n\nLịch sử trao đổi gần nhất:\n${recentMessages
          .slice(-5)
          .map((m) => `- ${m.sender || m.agentId} (${m.role || ''}): ${m.text}`)
          .join('\n')}`
      : '';

  const userPrompt = `Dữ liệu dự án thời gian thực (JSON):\n${JSON.stringify(summaryJson)}${historyBlock}\n\nCâu hỏi / yêu cầu từ người dùng: ${message}\n\nHãy trả lời ngắn gọn 3-5 câu bằng tiếng Việt tự nhiên, đúng chuyên môn vai trò của bạn và bám sát dữ liệu thực tế (có dẫn mã dự án/task/UAT/CR nếu có).`;

  // 1. Multi-provider routing: primaryModel -> fallbackModel -> first enabled keyed provider
  const candidates = resolveProviderCandidates(profile, aiProviders);
  for (const cand of candidates) {
    try {
      const res = await callProviderLlm({
        provider: cand.provider,
        model: cand.model,
        systemPrompt,
        userPrompt,
        temperature,
        maxTokens: 480,
        timeoutMs: 12000
      });
      const costVnd = estimateCostVnd(res.model, res.tokensIn, res.tokensOut);
      return {
        reply: res.text,
        engine: res.engineMode,
        engineMode: res.engineMode,
        modelUsed: res.model,
        providerId: cand.provider.id,
        providerName: cand.provider.name || cand.provider.id,
        tokensIn: res.tokensIn,
        tokensOut: res.tokensOut,
        costVnd
      };
    } catch (err) {
      console.warn(
        `[AI Engine] Provider ${cand.provider.id} (${cand.model}) failed, trying next:`,
        err?.message || err
      );
    }
  }

  // 2. Legacy aiConfig fallback if no aiProviders had keys
  const legacyMode = getAiEngineMode(aiConfig, null);
  if (legacyMode !== 'local') {
    const legacyProvider =
      legacyMode === 'gemini'
        ? {
            id: 'legacy_gemini',
            name: 'Google Gemini (Legacy)',
            kind: 'gemini',
            baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
            apiKey: resolveGeminiKey(aiConfig)
          }
        : legacyMode === 'openai'
          ? {
              id: 'legacy_openai',
              name: 'OpenAI (Legacy)',
              kind: 'openai',
              baseUrl: 'https://api.openai.com/v1',
              apiKey: resolveOpenAiKey(aiConfig)
            }
          : {
              id: 'legacy_custom',
              name: 'Custom LLM (Legacy)',
              kind: 'openai_compat',
              baseUrl: resolveCustomBaseUrl(aiConfig),
              apiKey: resolveCustomKey(aiConfig)
            };
    try {
      const res = await callProviderLlm({
        provider: legacyProvider,
        model: resolveModelForEngine(legacyMode, aiConfig),
        systemPrompt,
        userPrompt,
        temperature,
        maxTokens: 480,
        timeoutMs: 12000
      });
      const costVnd = estimateCostVnd(res.model, res.tokensIn, res.tokensOut);
      return {
        reply: res.text,
        engine: legacyMode,
        engineMode: res.engineMode,
        modelUsed: res.model,
        providerId: legacyProvider.id,
        providerName: legacyProvider.name,
        tokensIn: res.tokensIn,
        tokensOut: res.tokensOut,
        costVnd
      };
    } catch (err) {
      console.warn('[AI Engine] Legacy provider fallback to local:', err?.message || err);
    }
  }

  // 3. Zero-cost QLDA Local Rule Engine
  return {
    reply: generateLocalReply({
      agentId: profile.id,
      message,
      project,
      allProjects,
      recentMessages,
      aiRoles
    }),
    engine: 'local',
    engineMode: 'local',
    modelUsed: 'QLDA Local Engine',
    providerId: null,
    providerName: 'QLDA Local Engine',
    tokensIn: 0,
    tokensOut: 0,
    costVnd: 0
  };
}

export const generateAgentReply = generateAgentChatReply;

export async function testProviderConnection(provider, modelOverride = '') {
  const startedAt = Date.now();
  if (!provider || typeof provider !== 'object') {
    return {
      ok: false,
      message: 'Không tìm thấy cấu hình nhà cung cấp AI.',
      latencyMs: Date.now() - startedAt,
      model: '',
      engineMode: 'local'
    };
  }

  const kind = String(provider.kind || provider.preset || 'openai_compat').trim().toLowerCase();
  const model = String(modelOverride || pickProviderDefaultModel(provider)).trim();
  const apiKey = String(provider.apiKey || '').trim();

  if (!apiKey && kind !== 'openai_compat') {
    return {
      ok: false,
      message: `Chưa nhập API Key cho tài khoản "${provider.name || provider.id}".`,
      latencyMs: Date.now() - startedAt,
      model,
      engineMode: kind
    };
  }

  if (kind === 'openai_compat' && !String(provider.baseUrl || '').trim()) {
    return {
      ok: false,
      message: 'Chưa nhập Base URL cho nhà cung cấp OpenAI-Compatible.',
      latencyMs: Date.now() - startedAt,
      model,
      engineMode: kind
    };
  }

  try {
    const res = await callProviderLlm({
      provider,
      model,
      systemPrompt: 'Bạn là trợ lý kiểm tra kết nối hệ thống QLDA.',
      userPrompt: 'Trả lời 1 câu ngắn tiếng Việt xác nhận kết nối thành công.',
      temperature: 0.2,
      maxTokens: 60,
      timeoutMs: 10000
    });
    return {
      ok: true,
      message: `Kết nối thành công (${res.model}): ${res.text.slice(0, 140)}`,
      latencyMs: Date.now() - startedAt,
      model: res.model,
      engineMode: res.engineMode
    };
  } catch (err) {
    return {
      ok: false,
      message: err?.message || 'Không thể kết nối tới nhà cung cấp AI.',
      latencyMs: Date.now() - startedAt,
      model,
      engineMode: kind
    };
  }
}

function parseCsvLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function normalizeSeverityTag(raw) {
  const lower = String(raw || '').trim().toLowerCase();
  if (/(bắt\s*buộc|bat_buoc|must|critical|high|nghiêm\s*trọng|cao)/i.test(lower)) return 'bat_buoc';
  if (/(gợi\s*ý|goi_y|nice|low|optional|thấp)/i.test(lower)) return 'goi_y';
  return 'nen';
}

function normalizeTrainingKind(raw) {
  const lower = String(raw || '').trim().toLowerCase();
  if (/(lesson|bài\s*học|bai_hoc|kinh\s*nghiệm)/i.test(lower)) return 'lesson';
  if (/(skill|kỹ\s*năng|ky_nang|playbook|quy\s*trình)/i.test(lower)) return 'skill';
  if (/(doc|tài\s*liệu|tai_lieu|tham\s*chiếu|reference)/i.test(lower)) return 'doc';
  return 'criterion';
}

function parseCsvTrainingFile(fileName, content) {
  const lines = String(content || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const items = [];
  const skipped = [];
  if (lines.length === 0) {
    return {
      file: fileName,
      docType: 'criteria',
      summary: 'Tệp CSV trống, không có dòng dữ liệu nào.',
      model: 'CSV Parser',
      costVnd: 0,
      items: [],
      skipped: ['Tệp không có nội dung.']
    };
  }

  const firstCols = parseCsvLine(lines[0]).map((c) => c.toLowerCase());
  const looksLikeHeader = firstCols.some((c) =>
    ['loai', 'kind', 'type', 'muc_do', 'severity', 'tieu_de', 'title', 'noi_dung', 'rule', 'why'].includes(c)
  );
  const startIdx = looksLikeHeader ? 1 : 0;
  const colIdx = (names, fallback = -1) => {
    if (!looksLikeHeader) return fallback;
    const found = firstCols.findIndex((c) => names.includes(c));
    return found >= 0 ? found : fallback;
  };

  const idxKind = colIdx(['loai', 'kind', 'type'], -1);
  const idxSev = colIdx(['muc_do', 'severity', 'level', 'priority'], -1);
  const idxTitle = colIdx(['tieu_de', 'title', 'name', 'hang_muc'], 0);
  const idxRule = colIdx(['noi_dung', 'rule', 'content', 'desc', 'text', 'body'], 1);
  const idxWhy = colIdx(['why', 'ly_do', 'note', 'ghi_chu'], -1);

  for (let i = startIdx; i < lines.length; i += 1) {
    const cols = parseCsvLine(lines[i]);
    if (cols.every((c) => !c)) continue;

    let kind = 'criterion';
    let severity = 'nen';
    let title = '';
    let rule = '';

    if (looksLikeHeader) {
      kind = idxKind >= 0 ? normalizeTrainingKind(cols[idxKind]) : 'criterion';
      severity = idxSev >= 0 ? normalizeSeverityTag(cols[idxSev]) : 'nen';
      title = String(cols[idxTitle] || '').trim();
      rule = String(cols[idxRule] || '').trim();
      if (idxWhy >= 0 && cols[idxWhy]) {
        rule = rule ? `${rule} (${cols[idxWhy]})` : String(cols[idxWhy]).trim();
      }
    } else if (cols.length >= 4) {
      kind = normalizeTrainingKind(cols[0]);
      severity = normalizeSeverityTag(cols[1]);
      title = cols[2] || '';
      rule = cols.slice(3).join(' — ');
    } else if (cols.length === 3) {
      severity = normalizeSeverityTag(cols[0]);
      title = cols[1] || '';
      rule = cols[2] || '';
    } else if (cols.length === 2) {
      title = cols[0] || '';
      rule = cols[1] || '';
    } else {
      title = cols[0].slice(0, 80);
      rule = cols[0];
    }

    if (!title && !rule) {
      skipped.push(`Dòng ${i + 1}: thiếu tiêu đề và nội dung.`);
      continue;
    }

    const finalTitle = title || rule.slice(0, 72);
    const finalRule = rule || title;
    items.push({
      id: `imp_csv_${i + 1}`,
      kind,
      severity,
      title: finalTitle,
      rule: finalRule,
      text: finalRule,
      body: finalRule
    });
  }

  return {
    file: fileName,
    docType: 'criteria',
    summary: `Đọc trực tiếp từ bảng tiêu chí CSV (0 ₫) — tách được ${items.length} mục.`,
    model: 'CSV Parser',
    costVnd: 0,
    items,
    skipped
  };
}

function parseDeterministicDocItems(fileName, content) {
  const raw = String(content || '').trim();
  const items = [];
  const skipped = [];

  if (!raw) {
    return {
      file: fileName,
      docType: 'document',
      summary: 'Tệp không có nội dung văn bản để phân tích.',
      model: 'QLDA Local Parser',
      costVnd: 0,
      items: [],
      skipped: ['Tệp rỗng.']
    };
  }

  // JSON array/object support
  if (fileName.toLowerCase().endsWith('.json') || raw.startsWith('{') || raw.startsWith('[')) {
    try {
      const parsed = JSON.parse(raw);
      const arr = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed.items)
          ? parsed.items
          : Object.entries(parsed).map(([k, v]) => ({
              title: k,
              rule: typeof v === 'string' ? v : JSON.stringify(v)
            }));
      arr.slice(0, 25).forEach((entry, idx) => {
        if (!entry) return;
        const title = String(entry.title || entry.name || `Mục #${idx + 1}`).trim();
        const body = String(entry.rule || entry.text || entry.body || entry.desc || '').trim();
        if (!title && !body) return;
        items.push({
          id: `imp_json_${idx + 1}`,
          kind: normalizeTrainingKind(entry.kind || entry.type || 'criterion'),
          severity: normalizeSeverityTag(entry.severity || 'nen'),
          title: title || body.slice(0, 70),
          rule: body || title,
          text: body || title,
          body: body || title
        });
      });
      if (items.length > 0) {
        return {
          file: fileName,
          docType: 'structured_json',
          summary: `Phân tích tệp JSON cục bộ (0 ₫) — trích xuất ${items.length} mục huấn luyện.`,
          model: 'QLDA Local Parser',
          costVnd: 0,
          items,
          skipped
        };
      }
    } catch {
      // Fall through to markdown/text parser
    }
  }

  const lines = raw.split(/\r?\n/);
  let currentHeading = '';
  let currentKind = 'criterion';

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (!line) continue;

    const headingMatch = /^#{1,4}\s+(.+)$/.exec(line);
    if (headingMatch) {
      currentHeading = headingMatch[1].trim();
      const lh = currentHeading.toLowerCase();
      if (/(bài\s*học|kinh\s*nghiệm|lesson|lỗi\s*thường\s*gặp)/i.test(lh)) {
        currentKind = 'lesson';
      } else if (/(kỹ\s*năng|playbook|quy\s*trình|skill|hướng\s*dẫn)/i.test(lh)) {
        currentKind = 'skill';
      } else if (/(tài\s*liệu|tham\s*chiếu|biểu\s*mẫu|reference|doc)/i.test(lh)) {
        currentKind = 'doc';
      } else {
        currentKind = 'criterion';
      }
      continue;
    }

    const bulletMatch = /^(?:[-*•]|\d+[.)])\s+(.+)$/.exec(line);
    if (bulletMatch) {
      const body = bulletMatch[1].replace(/\*\*/g, '').trim();
      if (body.length < 6) {
        skipped.push(`Dòng ${i + 1}: quá ngắn để lập quy tắc.`);
        continue;
      }
      const colonIdx = body.indexOf(':');
      const title =
        colonIdx > 2 && colonIdx <= 65
          ? body.slice(0, colonIdx).trim()
          : currentHeading
            ? `${currentHeading} #${items.length + 1}`
            : body.slice(0, 64);
      const rule = colonIdx > 2 && colonIdx <= 65 ? body.slice(colonIdx + 1).trim() : body;
      const severity = /(bắt\s*buộc|tuyệt\s*đối|không\s*được|nghiêm\s*trọng|phải\s+)/i.test(body)
        ? 'bat_buoc'
        : /(nên|khuyến\s*nghị|ưu\s*tiên)/i.test(body)
          ? 'nen'
          : 'goi_y';

      items.push({
        id: `imp_md_${items.length + 1}`,
        kind: currentKind,
        severity,
        title,
        rule: rule || body,
        text: rule || body,
        body: rule || body
      });
      if (items.length >= 20) break;
    }
  }

  // If plain prose with no bullets, store as a reference doc + 1 extracted lesson
  if (items.length === 0) {
    const cleanName = String(fileName || 'Tài liệu huấn luyện').replace(/\.[^.]+$/, '');
    items.push({
      id: 'imp_doc_1',
      kind: 'doc',
      severity: 'nen',
      title: currentHeading || cleanName,
      rule: raw.slice(0, 2000),
      text: raw.slice(0, 2000),
      body: raw.slice(0, 4000)
    });
  }

  return {
    file: fileName,
    docType: 'markdown_playbook',
    summary: `Phân tích cấu trúc tài liệu (0 ₫) — trích xuất ${items.length} mục sẵn sàng duyệt nhập.`,
    model: 'QLDA Local Parser',
    costVnd: 0,
    items,
    skipped
  };
}

export async function analyzeTrainingFile({
  fileName = 'training.md',
  content = '',
  roleProfile = null,
  aiProviders = null,
  aiRoles = null
}) {
  const cleanName = String(fileName || 'training.md').trim();
  const cleanContent = String(content || '').trim();

  if (cleanName.toLowerCase().endsWith('.csv')) {
    return parseCsvTrainingFile(cleanName, cleanContent);
  }

  const profile = roleProfile || (Array.isArray(aiRoles) && aiRoles[0]) || AGENT_PROFILES.pulse;
  const candidates = resolveProviderCandidates(profile, aiProviders);

  if (candidates.length > 0 && cleanContent.length > 0) {
    const cand = candidates[0];
    try {
      const llmPrompt = [
        `Hãy phân tích tài liệu huấn luyện "${cleanName}" dành cho vai trò "${profile.name}" (${profile.role || ''}).`,
        'Trích xuất các quy tắc, bài học, kỹ năng hoặc tài liệu tham chiếu thành JSON THUẦN (không markdown fence) theo cấu trúc:',
        '{"docType":"playbook","summary":"tóm tắt 1 câu","items":[{"kind":"criterion|lesson|skill|doc","severity":"bat_buoc|nen|goi_y","title":"tiêu đề ngắn","rule":"nội dung quy tắc/bài học/kỹ năng"}]}',
        'Tối đa 12 mục quan trọng nhất, viết bằng tiếng Việt rõ ràng.',
        '--- NỘI DUNG TÀI LIỆU ---',
        cleanContent.slice(0, 10000)
      ].join('\n');

      const res = await callProviderLlm({
        provider: cand.provider,
        model: cand.model,
        systemPrompt: 'Bạn là bộ phân tích tài liệu huấn luyện AI Agent của QLDA. Chỉ trả về JSON hợp lệ.',
        userPrompt: llmPrompt,
        temperature: 0.2,
        maxTokens: 1200,
        timeoutMs: 15000
      });

      const jsonMatch = res.text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        const rawItems = Array.isArray(parsed.items) ? parsed.items : [];
        const items = rawItems
          .filter((it) => it && (String(it.title || '').trim() || String(it.rule || it.text || it.body || '').trim()))
          .slice(0, 20)
          .map((it, idx) => {
            const title = String(it.title || `Mục #${idx + 1}`).trim();
            const text = String(it.rule || it.text || it.body || title).trim();
            return {
              id: `imp_ai_${idx + 1}`,
              kind: normalizeTrainingKind(it.kind),
              severity: normalizeSeverityTag(it.severity),
              title,
              rule: text,
              text,
              body: text
            };
          });
        if (items.length > 0) {
          const costVnd = estimateCostVnd(res.model, res.tokensIn, res.tokensOut);
          return {
            file: cleanName,
            docType: String(parsed.docType || 'playbook'),
            summary: String(parsed.summary || `Đã trích xuất ${items.length} mục bằng ${res.model}.`),
            model: res.model,
            providerId: cand.provider.id,
            providerName: cand.provider.name || cand.provider.id,
            tokensIn: res.tokensIn,
            tokensOut: res.tokensOut,
            costVnd,
            items,
            skipped: []
          };
        }
      }
    } catch (err) {
      console.warn('[AI Engine] analyzeTrainingFile LLM fallback to local parser:', err?.message || err);
    }
  }

  return parseDeterministicDocItems(cleanName, cleanContent);
}

export async function testAiConnection(aiConfig = null) {
  const startedAt = Date.now();
  const provider = String(aiConfig?.provider || 'auto').trim().toLowerCase();
  const engine = getAiEngineMode(aiConfig);
  const model = resolveModelForEngine(engine, aiConfig);
  const temperature = resolveTemperature(aiConfig);
  const pingPrompt = 'Trả lời 1 câu ngắn xác nhận kết nối thành công.';

  if (engine === 'local') {
    if (provider === 'gemini') {
      return {
        ok: false,
        engine: 'local',
        model: String(aiConfig?.model || 'gemini-2.5-flash'),
        latencyMs: Date.now() - startedAt,
        reply: '',
        error: 'Chưa có Gemini API Key (trong cấu hình hoặc biến môi trường GEMINI_API_KEY).'
      };
    }
    if (provider === 'openai') {
      return {
        ok: false,
        engine: 'local',
        model: String(aiConfig?.model || 'gpt-4o-mini'),
        latencyMs: Date.now() - startedAt,
        reply: '',
        error: 'Chưa có OpenAI API Key (trong cấu hình hoặc biến môi trường OPENAI_API_KEY).'
      };
    }
    if (provider === 'custom') {
      return {
        ok: false,
        engine: 'local',
        model: String(aiConfig?.model || 'gpt-4o-mini'),
        latencyMs: Date.now() - startedAt,
        reply: '',
        error: 'Chưa nhập Custom Base URL cho mô hình tương thích OpenAI.'
      };
    }

    return {
      ok: true,
      engine: 'local',
      model: 'QLDA Local Rule Engine',
      latencyMs: Date.now() - startedAt,
      reply:
        'Kết nối thành công! Hệ thống đang chạy chế độ AI nội bộ (Local Rule Engine) phản hồi tức thì không cần API Key.',
      error: null
    };
  }

  try {
    if (engine === 'gemini') {
      const apiKey = resolveGeminiKey(aiConfig);
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: pingPrompt }] }],
          generationConfig: { temperature, maxOutputTokens: 80 }
        }),
        signal: AbortSignal.timeout(10000)
      });
      if (!response.ok) {
        const errBody = await response.text().catch(() => '');
        throw new Error(`Gemini HTTP ${response.status}${errBody ? `: ${errBody.slice(0, 140)}` : ''}`);
      }
      const data = await response.json();
      const reply = data?.candidates?.[0]?.content?.parts
        ?.map((p) => p?.text || '')
        .join('')
        .trim();
      return {
        ok: true,
        engine: 'gemini',
        model,
        latencyMs: Date.now() - startedAt,
        reply: reply || 'Kết nối Gemini thành công.',
        error: null
      };
    }

    if (engine === 'openai') {
      const apiKey = resolveOpenAiKey(aiConfig);
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model,
          temperature,
          max_tokens: 80,
          messages: [{ role: 'user', content: pingPrompt }]
        }),
        signal: AbortSignal.timeout(10000)
      });
      if (!response.ok) {
        const errBody = await response.text().catch(() => '');
        throw new Error(`OpenAI HTTP ${response.status}${errBody ? `: ${errBody.slice(0, 140)}` : ''}`);
      }
      const data = await response.json();
      const reply = String(data?.choices?.[0]?.message?.content || '').trim();
      return {
        ok: true,
        engine: 'openai',
        model,
        latencyMs: Date.now() - startedAt,
        reply: reply || 'Kết nối OpenAI thành công.',
        error: null
      };
    }

    // engine === 'custom'
    const endpointUrl = buildCustomCompletionsUrl(resolveCustomBaseUrl(aiConfig));
    const apiKey = resolveCustomKey(aiConfig);
    const headers = { 'Content-Type': 'application/json' };
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

    const response = await fetch(endpointUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        temperature,
        max_tokens: 80,
        messages: [{ role: 'user', content: pingPrompt }]
      }),
      signal: AbortSignal.timeout(12000)
    });
    if (!response.ok) {
      const errBody = await response.text().catch(() => '');
      throw new Error(`Custom LLM HTTP ${response.status}${errBody ? `: ${errBody.slice(0, 140)}` : ''}`);
    }
    const data = await response.json();
    const reply = String(data?.choices?.[0]?.message?.content || '').trim();
    return {
      ok: true,
      engine: 'custom',
      model,
      latencyMs: Date.now() - startedAt,
      reply: reply || 'Kết nối Custom LLM thành công.',
      error: null
    };
  } catch (err) {
    return {
      ok: false,
      engine,
      model,
      latencyMs: Date.now() - startedAt,
      reply: '',
      error: err?.message || 'Không thể kết nối đến mô hình AI.'
    };
  }
}

function summarizeChatContext(chatContext) {
  if (!chatContext) return '';
  if (typeof chatContext === 'string') {
    return chatContext.trim();
  }
  if (Array.isArray(chatContext)) {
    return chatContext
      .slice(-4)
      .map((m) => {
        if (typeof m === 'string') return m.trim();
        const who = m?.sender || m?.role || m?.agentId || 'Người dùng';
        const body = String(m?.text || m?.content || m?.message || '').trim();
        return body ? `${who}: ${body.slice(0, 140)}` : '';
      })
      .filter(Boolean)
      .join(' | ');
  }
  if (typeof chatContext === 'object') {
    const parts = [];
    if (chatContext.agentName || chatContext.agentId) {
      parts.push(`Trợ lý 1-1: ${chatContext.agentName || resolveAgentProfile(chatContext.agentId).name}`);
    }
    if (chatContext.summary) parts.push(String(chatContext.summary).trim());
    if (chatContext.lastUserMessage) parts.push(`Người dùng hỏi: "${String(chatContext.lastUserMessage).trim().slice(0, 120)}"`);
    if (chatContext.lastAiReply) parts.push(`AI phản hồi: "${String(chatContext.lastAiReply).trim().slice(0, 140)}"`);
    return parts.join(' — ');
  }
  return '';
}

function isDeadlineThreatened(title, project) {
  const lower = String(title || '').toLowerCase();
  const blockedCount = (project?.items || []).filter((t) => t.status === 'blocked').length;
  const criticalUatCount = (project?.uat || []).filter((u) =>
    `${u.label || ''} ${u.desc || ''}`.toLowerCase().includes('nghiêm trọng')
  ).length;

  if (blockedCount > 0 || criticalUatCount > 0) return true;
  if (/(trễ|deadline|gấp|khẩn|chặn|block|nghiêm trọng|quá hạn|delay|rủi ro)/i.test(lower)) {
    return true;
  }

  if (project?.deadline) {
    const msLeft = new Date(project.deadline).getTime() - Date.now();
    if (!Number.isNaN(msLeft) && msLeft <= 14 * 24 * 60 * 60 * 1000) {
      return true;
    }
  }
  return false;
}

export function buildMultiAgentDebate(
  title,
  project,
  raisedBy = 'Hệ thống QLDA',
  chatContext = null
) {
  const stamp = nowTimeOnly();
  const baseTs = Date.now();
  const prjCode = project?.code || 'PRJ';
  const prjName = project?.name || 'Dự án nội bộ';
  const deadline = project?.deadline || 'chưa ấn định';
  const techLead = project?.techLead || 'Tech Lead';
  const deptLead = project?.deptLead || project?.dept || 'Phòng ban';
  const blockedCount = (project?.items || []).filter((t) => t.status === 'blocked').length;
  const uatCount = (project?.uat || []).length;
  const pendingCrCount = (project?.crs || []).filter((c) => c.pending).length;
  const deadlineAtRisk = isDeadlineThreatened(title, project);

  const messages = [];
  const contextSummary = summarizeChatContext(chatContext);
  if (contextSummary) {
    messages.push({
      id: `MSG-${baseTs}-0`,
      agentId: 'pulse',
      sender: 'Bối cảnh chuyển tiếp 1-1',
      role: 'Tóm tắt hội thoại 1-1',
      time: stamp,
      isHuman: false,
      stance: 'caution',
      text: `[Chuyển tiếp từ Chat 1-1 bởi ${raisedBy}] Tóm tắt trao đổi trước khi mở War Room cho ${prjCode}: ${contextSummary}`
    });
  }

  messages.push(
    {
      id: `MSG-${baseTs}-1`,
      agentId: 'pulse',
      sender: AGENT_PROFILES.pulse.name,
      role: AGENT_PROFILES.pulse.role,
      time: stamp,
      isHuman: false,
      stance: 'agree',
      text: `[Kích hoạt bởi ${raisedBy}] Ghi nhận điểm nóng "${title}" tại ${prjCode} (${prjName}) — Điểm sức khỏe ${computeHealthScore(project)}/100, ${blockedCount} task bị chặn, ${uatCount} mục UAT, hạn chót ${deadline}. Cần chốt hướng xử lý trong 24h để bảo toàn SLA nghiệm thu.`
    },
    {
      id: `MSG-${baseTs}-2`,
      agentId: 'ba_sa',
      sender: AGENT_PROFILES.ba_sa.name,
      role: AGENT_PROFILES.ba_sa.role,
      time: stamp,
      isHuman: false,
      stance: 'caution',
      text: `Đánh giá nghiệp vụ & kiến trúc cho ${prjCode}: cần đối chiếu lại tiêu chí AC và cấu trúc dữ liệu lõi (${project?.archCore || 'kiến trúc hiện hành'}). Đề nghị ${techLead} xác minh nguyên nhân gốc và phạm vi ảnh hưởng ERD trước khi sửa để tránh lỗi hồi quy.`
    },
    {
      id: `MSG-${baseTs}-3`,
      agentId: 'planner',
      sender: AGENT_PROFILES.planner.name,
      role: AGENT_PROFILES.planner.role,
      time: stamp,
      isHuman: false,
      stance: deadlineAtRisk ? 'oppose' : 'caution',
      text: deadlineAtRisk
        ? `Cảnh báo đường găng Gantt (${prjCode}): chèn thêm xử lý lúc này có nguy cơ làm trượt hạn ${deadline} (${blockedCount} task đang chặn). Nếu bắt buộc làm ngay, cần mở 01 Hotfix task giao ${techLead} và tạm dời hạng mục ưu tiên thấp để giữ mốc Go-Live.`
        : `Phương án điều phối Sprint: có thể mở 01 task ưu tiên giao ${techLead} xử lý trong 3–4 ngày và đặt lịch review nhanh với ${deptLead}, vẫn đảm bảo nhịp tiến độ trước mốc ${deadline}.`
    },
    {
      id: `MSG-${baseTs}-4`,
      agentId: 'scope',
      sender: AGENT_PROFILES.scope.name,
      role: AGENT_PROFILES.scope.role,
      time: stamp,
      isHuman: false,
      stance: 'agree',
      text: `Góc nhìn Scope Freeze (${pendingCrCount} CR đang mở): nếu "${title}" là lỗi chặn nghiệm thu AC v1.0 thì đồng thuận chọn "Tạo Task xử lý ngay"; ngược lại nếu là yêu cầu bổ sung ngoài BRD gốc, hãy chọn "Tạo CR sang V2" để giữ kỷ luật phạm vi.`
    }
  );

  return messages;
}

const MENTION_PATTERNS = [
  { agentId: 'qa', regex: /@(?:qa|kiểm\s*thử|kiem\s*thu|uat|test(?:er)?)(?=[\s,.:;!?)]|$)/gi },
  { agentId: 'planner', regex: /@(?:planner|lập\s*kế\s*hoạch|lap\s*ke\s*hoach|pm|gantt)(?=[\s,.:;!?)]|$)/gi },
  { agentId: 'ba_sa', regex: /@(?:ba(?:_sa)?|kiến\s*trúc|kien\s*truc|architect|sa)(?=[\s,.:;!?)]|$)/gi },
  { agentId: 'scope', regex: /@(?:scope(?:\s*guard)?|phạm\s*vi|pham\s*vi|cr)(?=[\s,.:;!?)]|$)/gi },
  { agentId: 'presenter', regex: /@(?:presenter|thuyết\s*trình|thuyet\s*trinh|roi|slide)(?=[\s,.:;!?)]|$)/gi },
  { agentId: 'pulse', regex: /@(?:pulse|hiệu\s*suất|hieu\s*suat|sla)(?=[\s,.:;!?)]|$)/gi }
];

function detectMentionedAgents(text, aiRoles = null) {
  const input = String(text || '');
  const found = [];

  for (const { agentId, regex } of MENTION_PATTERNS) {
    regex.lastIndex = 0;
    const match = regex.exec(input);
    if (match) {
      found.push({ agentId, index: match.index });
    }
  }

  if (Array.isArray(aiRoles)) {
    for (const r of aiRoles) {
      const rid = String(r?.id || '').trim();
      if (!rid) continue;
      const escaped = rid.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const customRegex = new RegExp(`@${escaped}(?=[\\s,.:;!?)]|$)`, 'i');
      const match = customRegex.exec(input);
      if (match) {
        found.push({ agentId: rid, index: match.index });
      }
    }
  }

  found.sort((a, b) => a.index - b.index);
  const unique = [];
  for (const item of found) {
    if (!unique.includes(item.agentId)) {
      unique.push(item.agentId);
    }
  }
  return unique;
}

function selectComplementaryAgents(text) {
  const lower = String(text || '').toLowerCase();

  if (/(deadline|gantt|sprint|tiến độ|trễ|task|chặn|block|phụ thuộc|lịch)/i.test(lower)) {
    return ['planner', 'scope'];
  }
  if (/(bug|uat|lỗi|test|kiểm thử|nghiệm thu|ký|v1|re-test)/i.test(lower)) {
    return ['qa', 'ba_sa'];
  }
  if (/(cr\b|change request|phạm vi|scope|freeze|v2|v1\.1|phát sinh|thêm tính năng)/i.test(lower)) {
    return ['scope', 'planner'];
  }
  if (/(ý tưởng|roi|thuyết trình|slide|trình bày|biểu đồ|demo|giám đốc)/i.test(lower)) {
    return ['presenter', 'ba_sa'];
  }
  if (/(sla|sức khỏe|hiệu suất|cảnh báo|rủi ro|báo cáo ngày)/i.test(lower)) {
    return ['pulse', 'planner'];
  }
  if (/(erd|kiến trúc|wireframe|swimlane|ac\b|nghiệp vụ|database|api|rbac)/i.test(lower)) {
    return ['ba_sa', 'qa'];
  }
  return ['ba_sa', 'planner'];
}

function determineWarRoomStance(agentId, humanText, project) {
  const lower = String(humanText || '').toLowerCase();
  const blockedCount = (project?.items || []).filter((t) => t.status === 'blocked').length;
  const criticalUatCount = (project?.uat || []).filter((u) =>
    `${u.label || ''} ${u.desc || ''}`.toLowerCase().includes('nghiêm trọng')
  ).length;

  if (agentId === 'scope') {
    if (/(thêm|bổ sung|phát sinh|mở rộng|chèn vào|đổi yêu cầu)/i.test(lower)) {
      return 'oppose';
    }
    if (/(cr|v2|v1\.1|giữ phạm vi|freeze|tách)/i.test(lower)) {
      return 'agree';
    }
    return 'caution';
  }

  if (agentId === 'planner') {
    if (blockedCount > 0 || /(gấp|chèn|rút ngắn|thêm task|trễ)/i.test(lower)) {
      return 'oppose';
    }
    return 'caution';
  }

  if (agentId === 'qa') {
    if (criticalUatCount > 0 || /(bỏ qua|ký luôn|go-live ngay|chưa test)/i.test(lower)) {
      return 'oppose';
    }
    if (/(re-test|test case|kiểm thử|sửa lỗi|fix)/i.test(lower)) {
      return 'agree';
    }
    return 'caution';
  }

  if (agentId === 'ba_sa') {
    if (/(đổi kiến trúc|sửa db|bỏ ac)/i.test(lower)) {
      return 'oppose';
    }
    return 'caution';
  }

  if (agentId === 'presenter') {
    return 'agree';
  }

  // pulse
  return blockedCount > 0 || criticalUatCount > 0 ? 'caution' : 'agree';
}

export async function generateWarRoomReplies({
  thread,
  humanText,
  project,
  allProjects,
  aiConfig = null,
  aiRoles = null,
  aiProviders = null
}) {
  const cleanText = String(humanText || '').trim();
  const mentioned = detectMentionedAgents(cleanText, aiRoles);
  const selectedAgents =
    mentioned.length > 0 ? mentioned : selectComplementaryAgents(cleanText);

  const threadHistory = Array.isArray(thread?.messages) ? thread.messages : [];
  const rollingContext = threadHistory.slice(-4).map((m) => ({ ...m }));

  const lastEntry = rollingContext[rollingContext.length - 1];
  if (!lastEntry || !lastEntry.isHuman || lastEntry.text !== cleanText) {
    rollingContext.push({
      sender: 'Người điều hành',
      role: 'Người điều hành',
      isHuman: true,
      text: cleanText
    });
  }

  const replies = [];
  const baseTs = Date.now();

  for (let i = 0; i < selectedAgents.length; i += 1) {
    const agentId = selectedAgents[i];
    const profile = resolveAgentProfile(agentId, aiRoles);
    const stance = determineWarRoomStance(profile.id, cleanText, project);

    const promptMessage =
      i === 0
        ? `Trong phiên War Room "${thread?.title || 'Thảo luận'}" (${thread?.projectCode || project?.code || 'QLDA'}), người điều hành vừa trao đổi: "${cleanText}". Hãy phản hồi đúng chuyên môn ${profile.name} và đề xuất bước hành động cụ thể.`
        : `Trong phiên War Room "${thread?.title || 'Thảo luận'}" (${thread?.projectCode || project?.code || 'QLDA'}), nối tiếp trao đổi của người điều hành ("${cleanText}") và góc nhìn vừa nêu của ${replies[i - 1].sender}, hãy bổ sung đánh giá chuyên môn từ góc độ ${profile.name} và chốt khuyến nghị.`;

    const aiRes = await generateAgentChatReply({
      agentId: profile.id,
      message: promptMessage,
      project,
      allProjects,
      recentMessages: rollingContext.slice(-4),
      aiConfig,
      aiRoles,
      aiProviders
    });

    const replyMsg = {
      id: `MSG-${baseTs + i + 1}-AI-${profile.id}`,
      agentId: profile.id,
      sender: profile.name,
      role: profile.role,
      time: nowTimeOnly(),
      isHuman: false,
      stance,
      engine: aiRes.engine,
      modelUsed: aiRes.modelUsed,
      providerId: aiRes.providerId,
      providerName: aiRes.providerName,
      tokensIn: aiRes.tokensIn || 0,
      tokensOut: aiRes.tokensOut || 0,
      costVnd: aiRes.costVnd || 0,
      text: aiRes.reply
    };

    replies.push(replyMsg);
    rollingContext.push(replyMsg);
  }

  return replies;
}

function isPrivateIpv4(ip) {
  const match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(ip);
  if (!match) return false;
  const octets = [Number(match[1]), Number(match[2]), Number(match[3]), Number(match[4])];
  if (octets.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return true;
  const [a, b] = octets;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 127) return true; // 127.0.0.0/8
  if (a === 169 && b === 254) return true; // 169.254.0.0/16
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  return false;
}

export function isSafeWebhookUrl(rawUrl) {
  const str = String(rawUrl || '').trim();
  if (!str) return false;

  let parsed;
  try {
    parsed = new URL(str);
  } catch {
    return false;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return false;
  }

  const host = parsed.hostname.toLowerCase().replace(/\.+$/, '');
  if (!host) return false;

  const unbracketed = host.startsWith('[') && host.endsWith(']') ? host.slice(1, -1) : host;

  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    unbracketed === '::1' ||
    unbracketed === '::' ||
    unbracketed === '0:0:0:0:0:0:0:1' ||
    unbracketed.startsWith('fe80:') ||
    unbracketed.startsWith('fc') ||
    unbracketed.startsWith('fd')
  ) {
    return false;
  }

  if (unbracketed.startsWith('::ffff:')) {
    const tail = unbracketed.slice(7);
    if (isPrivateIpv4(tail)) return false;
    if (/^[0-9a-f]{1,4}:[0-9a-f]{1,4}$/i.test(tail)) {
      const [hi, lo] = tail.split(':').map((h) => parseInt(h, 16));
      const mappedIp = `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
      if (isPrivateIpv4(mappedIp)) return false;
    }
  }

  if (isPrivateIpv4(unbracketed)) {
    return false;
  }

  return true;
}

export const isSafeExternalUrl = isSafeWebhookUrl;

const STATUS_LABELS_VI = {
  done: 'Hoàn thành (Done)',
  blocked: 'Bị chặn (Blocked)',
  waiting: 'Chờ phản hồi (Waiting)',
  review: 'Đang kiểm tra (Review)',
  doing: 'Đang làm (Doing)',
  backlog: 'Backlog'
};

function detectTaskStatusFromClause(clause) {
  const lower = String(clause || '').toLowerCase();
  if (/(?:bị\s+chặn|chặn|block(?:ed)?|kẹt|vướng)/i.test(lower)) return 'blocked';
  if (/(?:review|kiểm\s*tra|tech\s*test)/i.test(lower)) return 'review';
  if (/(?:chờ|đợi|phản\s*hồi|waiting)/i.test(lower)) return 'waiting';
  if (/(?:đang\s*làm|triển\s*khai|bắt\s*đầu|doing|in[\s-]?progress)/i.test(lower)) return 'doing';
  if (/(?:đã\s*xong|hoàn\s*thành|hoàn\s*tất|xong|\bdone\b|đạt)/i.test(lower)) return 'done';
  return null;
}

function extractAssigneeFromClause(clause, project) {
  const members = Array.isArray(project?.members) ? project.members : [];
  const lower = String(clause || '').toLowerCase();

  for (const m of members) {
    const fullName = String(m?.name || '').trim();
    if (!fullName) continue;
    if (lower.includes(fullName.toLowerCase())) {
      return fullName;
    }
    const parts = fullName.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      const shortName = parts.slice(-2).join(' ').toLowerCase();
      if (lower.includes(shortName)) {
        return fullName;
      }
    }
  }

  const explicitMatch = /(?:giao\s+cho|phụ\s+trách|assignee|giao)\s*[:\-]?\s*([A-ZÀ-Ỹ][\p{L}\s]{1,35}?)(?=\s*(?:\(|từ\s+\d|\d+\s*ngày|$))/iu.exec(
    clause
  );
  if (explicitMatch && explicitMatch[1]) {
    return explicitMatch[1].trim();
  }

  return null;
}

function extractScheduleFromClause(clause) {
  let start = null;
  let end = null;
  let durationDays = null;

  const isoRange = /từ\s*(\d{4}-\d{2}-\d{2})\s*(?:đến|->|-)\s*(\d{4}-\d{2}-\d{2})/i.exec(clause);
  if (isoRange) {
    start = isoRange[1];
    end = isoRange[2];
  } else {
    const startMatch = /(?:start|bắt\s*đầu)\s*[:=]?\s*(\d{4}-\d{2}-\d{2})/i.exec(clause);
    const endMatch = /(?:end|hạn|kết\s*thúc)\s*[:=]?\s*(\d{4}-\d{2}-\d{2})/i.exec(clause);
    if (startMatch) start = startMatch[1];
    if (endMatch) end = endMatch[1];
  }

  const durMatch = /(\d{1,2})\s*ngày/i.exec(clause);
  if (durMatch) {
    durationDays = Math.max(1, Math.min(60, Number(durMatch[1])));
  }

  return { start, end, durationDays };
}

function cleanExtractedTaskTitle(rawTitle, matchedAssignee) {
  let title = String(rawTitle || '').trim();
  title = title.replace(/\s*\((?:giao\s+cho|phụ\s+trách|assignee)[^)]*\)/gi, '').trim();
  title = title.replace(/\s*(?:từ\s*\d{4}-\d{2}-\d{2}\s*(?:đến|->|-)\s*\d{4}-\d{2}-\d{2})/gi, '').trim();
  title = title.replace(/\s*(?:start|bắt\s*đầu|end|hạn|kết\s*thúc)\s*[:=]?\s*\d{4}-\d{2}-\d{2}/gi, '').trim();
  title = title.replace(/\s*(?:trong\s*)?\d{1,2}\s*ngày\b/gi, '').trim();
  if (matchedAssignee) {
    const escaped = matchedAssignee.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    title = title.replace(new RegExp(`\\s*(?:giao\\s+cho|phụ\\s+trách|assignee|giao)?\\s*[:\\-]?\\s*${escaped}\\s*$`, 'i'), '').trim();
  }
  title = title.replace(/^[:\-–\s]+|[:\-–.\s]+$/g, '').trim();
  return title;
}

export function parseNaturalCommands({ message = '', fileText = '', project = null } = {}) {
  const combinedText = [String(message || '').trim(), String(fileText || '').trim()]
    .filter(Boolean)
    .join('\n');

  if (!combinedText) {
    return { actions: [], notifyGroup: false, notifyReason: '' };
  }

  const rawLines = combinedText.split(/\r?\n/);
  const clauses = [];

  for (const rawLine of rawLines) {
    const stripped = rawLine.replace(/^\s*(?:[-*•]+|\d+[.)]|\[[ xX]\])\s*/, '').trim();
    if (!stripped) continue;

    // Split by semicolons, commas, or "và/and" before a new command verb
    const parts = stripped.split(
      /\s*[;,]\s*|\s+(?:và|and)\s+(?=(?:thêm\s+việc|tạo\s+task|thêm\s+task|bổ\s+sung\s+(?:đầu\s+)?việc|báo\s+lỗi|lỗi\s+nghiêm\s+trọng|phát\s+hiện\s+lỗi|\bbug\b|thêm\s+chức\s+năng|bổ\s+sung\s+tính\s+năng))/i
    );

    for (const part of parts) {
      const cleaned = part.trim();
      if (cleaned) clauses.push(cleaned);
    }
  }

  const actions = [];
  const taskStatusActionIndex = new Map();
  const projectItems = Array.isArray(project?.items) ? project.items : [];

  for (const clause of clauses) {
    // 1. add_feature
    const featureMatch = /(?:thêm\s+chức\s+năng|bổ\s+sung\s+tính\s+năng)\s*[:\-–]?\s*(.+)/i.exec(clause);
    if (featureMatch && featureMatch[1]) {
      const name = featureMatch[1].replace(/^[:\-–\s]+|[.\s]+$/g, '').trim();
      if (name) {
        actions.push({
          type: 'add_feature',
          name,
          ver: 'V1.1',
          label: `Thêm chức năng (V1.1): ${name}`,
          summary: `Bổ sung chức năng "${name}" vào phạm vi V1.1`
        });
        continue;
      }
    }

    // 2. add_uat_issue
    const bugMatch = /(?:báo\s+lỗi|lỗi\s+nghiêm\s+trọng|phát\s+hiện\s+lỗi|\bbug\b)\s*[:\-–]?\s*(.+)/i.exec(clause);
    if (bugMatch && bugMatch[1]) {
      const desc = bugMatch[1].replace(/^[:\-–\s]+|[.\s]+$/g, '').trim() || clause;
      const isCritical = /(?:nghiêm\s*trọng|sập|critical|không\s+chạy|crash|treo)/i.test(clause);
      const severity = isCritical ? 'Lỗi nghiêm trọng' : 'Lỗi thông thường';
      actions.push({
        type: 'add_uat_issue',
        desc,
        severity,
        label: `${severity}: ${desc.slice(0, 60)}`,
        summary: `Ghi nhận ${severity}: "${desc}"`
      });
      continue;
    }

    // 3. add_task
    const taskAddMatch =
      /(?:thêm\s+việc|tạo\s+task|thêm\s+task|bổ\s+sung\s+đầu\s+việc|bổ\s+sung\s+việc)\s*[:\-–]?\s*(.+)/i.exec(
        clause
      );
    if (taskAddMatch && taskAddMatch[1]) {
      const matchedAssignee = extractAssigneeFromClause(clause, project);
      const schedule = extractScheduleFromClause(clause);
      const title = cleanExtractedTaskTitle(taskAddMatch[1], matchedAssignee);
      if (title) {
        const assignee = matchedAssignee || project?.techLead || 'Tech Lead';
        actions.push({
          type: 'add_task',
          title,
          assignee,
          ...(schedule.start ? { start: schedule.start } : {}),
          ...(schedule.end ? { end: schedule.end } : {}),
          ...(schedule.durationDays ? { durationDays: schedule.durationDays } : {}),
          label: `Thêm đầu việc: ${title}`,
          summary: `Tạo đầu việc "${title}" giao ${assignee}`
        });
        continue;
      }
    }

    // 4. update_task_status
    const taskIdMatches = [...clause.matchAll(/\b((?:ST|T)-\d+)\b/gi)];
    if (taskIdMatches.length > 0) {
      const status = detectTaskStatusFromClause(clause);
      if (status) {
        for (const m of taskIdMatches) {
          const taskId = m[1].toUpperCase();
          const existing = projectItems.find(
            (t) => String(t.id || '').toUpperCase() === taskId
          );
          const actionObj = {
            type: 'update_task_status',
            taskId,
            status,
            ...(existing ? { taskTitle: existing.title, previousStatus: existing.status } : {}),
            label: `Cập nhật ${taskId} → ${STATUS_LABELS_VI[status] || status}`,
            summary: `Chuyển ${taskId}${existing ? ` ("${existing.title}")` : ''} sang ${STATUS_LABELS_VI[status] || status}`
          };

          if (taskStatusActionIndex.has(taskId)) {
            actions[taskStatusActionIndex.get(taskId)] = actionObj;
          } else {
            taskStatusActionIndex.set(taskId, actions.length);
            actions.push(actionObj);
          }
        }
      }
    }
  }

  // Smart Group Notification Decision
  const reasons = [];
  const blockedTaskIds = actions
    .filter((a) => a.type === 'update_task_status' && a.status === 'blocked')
    .map((a) => a.taskId);
  if (blockedTaskIds.length > 0) {
    reasons.push(`Có đầu việc bị chặn (${blockedTaskIds.join(', ')}) cần cả nhóm phối hợp tháo gỡ ngay`);
  }

  const criticalBugs = actions.filter(
    (a) => a.type === 'add_uat_issue' && a.severity === 'Lỗi nghiêm trọng'
  );
  if (criticalBugs.length > 0) {
    reasons.push(
      `Phát sinh ${criticalBugs.length} lỗi UAT nghiêm trọng ảnh hưởng trực tiếp cổng nghiệm thu V1`
    );
  }

  if (/(?:trễ\s*hạn|quá\s*hạn|khẩn|báo\s*nhóm|chậm\s*tiến\s*độ|vượt\s*phạm\s*vi)/i.test(combinedText)) {
    reasons.push(
      'Báo cáo có dấu hiệu trễ hạn/khẩn cấp/vượt phạm vi cần thông báo ngay cho Ban quản lý và các bên liên quan'
    );
  }

  const notifyGroup = reasons.length > 0;
  const notifyReason = notifyGroup ? `${reasons.join('; ')}.` : '';

  return { actions, notifyGroup, notifyReason };
}

export async function sendWebhookAlert(webhookUrl, payload) {
  const url = String(webhookUrl || '').trim();
  if (!isSafeWebhookUrl(url)) {
    return {
      delivered: false,
      detail:
        'URL webhook không hợp lệ hoặc bị chặn bởi chính sách chống SSRF (chỉ cho phép http/https công khai, chặn localhost và dải IP nội bộ).'
    };
  }

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(4000)
    });

    if (!response.ok) {
      return {
        delivered: false,
        detail: `Webhook trả về HTTP ${response.status} ${response.statusText || ''}`.trim()
      };
    }

    return {
      delivered: true,
      detail: `Đã gửi cảnh báo thành công (HTTP ${response.status})`
    };
  } catch (err) {
    return {
      delivered: false,
      detail: `Không thể kết nối webhook: ${err?.message || 'Timeout / Network error'}`
    };
  }
}
