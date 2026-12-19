import { getEnabledToolsForRole, buildToolSchemaPrompt } from './aiTools.js';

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

  const MAX_TRAINING_CHARS = 36000;
  let usedTrainingChars = 0;

  const activeLessons = Array.isArray(profile?.lessons)
    ? profile.lessons.filter((l) => l && l.active !== false && String(l.text || '').trim())
    : [];
  if (activeLessons.length > 0) {
    const lessonBlock = `Bài học kinh nghiệm bắt buộc tuân thủ:\n${activeLessons
      .map((l, i) => `${i + 1}. ${String(l.text).trim()}`)
      .join('\n')}`;
    const trimmedLesson =
      lessonBlock.length <= MAX_TRAINING_CHARS
        ? lessonBlock
        : `${lessonBlock.slice(0, MAX_TRAINING_CHARS - 3)}...`;
    sections.push(trimmedLesson);
    usedTrainingChars += trimmedLesson.length;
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
  if (enabledSkills.length > 0 && usedTrainingChars < MAX_TRAINING_CHARS) {
    const skillBlocks = [];
    for (const s of enabledSkills) {
      if (usedTrainingChars >= MAX_TRAINING_CHARS) break;
      const sRef = String(s.ref || '').trim();
      const sName = String(s.name || 'Kỹ năng').trim();
      const sDesc = String(s.desc || '').trim();
      const sBody = String(s.body || '').trim();
      const heading = sRef ? `#### [${sRef}] ${sName}` : `#### ${sName}`;
      const detail =
        sBody && sBody !== sDesc
          ? `${sDesc ? `_${sDesc}_\n` : ''}${sBody}`
          : sDesc || sBody;
      const block = detail ? `${heading}\n${detail}` : heading;
      const remaining = MAX_TRAINING_CHARS - usedTrainingChars;
      if (block.length <= remaining) {
        skillBlocks.push(block);
        usedTrainingChars += block.length;
      } else if (remaining > 40) {
        skillBlocks.push(`${block.slice(0, remaining - 3)}...`);
        usedTrainingChars = MAX_TRAINING_CHARS;
      } else {
        break;
      }
    }
    if (skillBlocks.length > 0) {
      sections.push(`Kỹ năng & Playbook chuyên gia đang bật:\n${skillBlocks.join('\n\n')}`);
    }
  }

  const docs = Array.isArray(profile?.docs)
    ? profile.docs.filter((d) => d && (String(d.title || '').trim() || String(d.body || '').trim()))
    : [];
  if (docs.length > 0 && usedTrainingChars < MAX_TRAINING_CHARS) {
    const docBlocks = [];
    for (const d of docs) {
      if (usedTrainingChars >= MAX_TRAINING_CHARS) break;
      const dTitle = String(d.title || 'Tài liệu tham chiếu').trim();
      const dBody = String(d.body || '').trim();
      const block = `#### ${dTitle}\n${dBody}`;
      const remaining = MAX_TRAINING_CHARS - usedTrainingChars;
      if (block.length <= remaining) {
        docBlocks.push(block);
        usedTrainingChars += block.length;
      } else if (remaining > 40) {
        docBlocks.push(`${block.slice(0, remaining - 3)}...`);
        usedTrainingChars = MAX_TRAINING_CHARS;
      } else {
        break;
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
    archStack: project.archStack || '',
    archCore: project.archCore || '',
    why: project.why || null,
    swimlane: project.swimlane || null,
    wireframe: project.wireframe || null,
    members: Array.isArray(project.members)
      ? project.members.map((m) => ({
          name: m.name,
          role: m.role,
          side: m.side,
          perm: m.perm
        }))
      : [],
    idea: {
      version: idea.version || '',
      preset: idea.preset || '',
      approved: Boolean(idea.approved),
      activeBlocksCount: Array.isArray(idea.activeBlocks) ? idea.activeBlocks.length : 0,
      extractedReqsCount: Array.isArray(idea.extractedReqs) ? idea.extractedReqs.length : 0
    },
    scope: scope.map((s) => ({
      id: s.id,
      name: s.name,
      ...(s.module ? { module: s.module } : {}),
      ac: s.ac || '',
      ver: s.ver,
      uat: s.uat
    })),
    erdTables: erd.map((e) => String(e.head || '').split('(')[0].trim()).filter(Boolean),
    erd: erd.map((e) => ({ head: e.head, body: e.body })),
    items: items.map((i) => ({
      id: i.id,
      title: i.title,
      feature: i.feature,
      sprint: i.sprint,
      assignee: i.assignee,
      side: i.side,
      start: i.start,
      end: i.end,
      pts: i.pts,
      status: i.status,
      dep: i.dep
    })),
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

function parseAgentToolResponse(rawText, enabledToolIdSet) {
  const text = String(rawText || '').trim();
  if (!text) {
    return { reply: '', toolCalls: [], handoff: null };
  }

  let candidate = text
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let parsed = null;
  try {
    parsed = JSON.parse(candidate);
  } catch {
    const firstBrace = candidate.indexOf('{');
    const lastBrace = candidate.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      try {
        parsed = JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
      } catch {
        parsed = null;
      }
    }
  }

  if (!parsed || typeof parsed !== 'object' || typeof parsed.reply !== 'string' || !parsed.reply.trim()) {
    return { reply: text, toolCalls: [], handoff: null };
  }

  const rawCalls = Array.isArray(parsed.tool_calls)
    ? parsed.tool_calls
    : Array.isArray(parsed.toolCalls)
      ? parsed.toolCalls
      : [];

  const toolCalls = [];
  rawCalls.forEach((tc, idx) => {
    if (!tc || typeof tc !== 'object') return;
    const toolName = String(tc.tool || '').trim();
    if (!toolName || !enabledToolIdSet.has(toolName)) return; // Strict RBAC tool guard
    toolCalls.push({
      id: `tc_${Date.now().toString(36)}_${idx + 1}`,
      tool: toolName,
      label: String(tc.label || toolName).trim(),
      preview: String(tc.preview || '').trim(),
      params: tc.params && typeof tc.params === 'object' ? tc.params : {}
    });
  });

  let handoff = null;
  if (parsed.handoff && typeof parsed.handoff === 'object') {
    const hAgent = String(parsed.handoff.agentId || '').trim();
    if (hAgent) {
      handoff = {
        agentId: hAgent,
        label: String(parsed.handoff.label || `Bàn giao cho ${hAgent}`).trim(),
        prompt: String(parsed.handoff.prompt || '').trim()
      };
    }
  }

  return {
    reply: parsed.reply.trim(),
    toolCalls,
    handoff
  };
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

  const enabledTools = project ? getEnabledToolsForRole(profile) : [];
  const enabledToolIdSet = new Set(enabledTools.map((t) => t.id));
  const useToolCalling = Boolean(project && enabledTools.length > 0);

  const historyBlock =
    Array.isArray(recentMessages) && recentMessages.length > 0
      ? `\n\nLịch sử trao đổi gần nhất:\n${recentMessages
          .slice(-8)
          .map((m) => {
            const who =
              m.role === 'assistant' || m.from === 'ai' ? 'AI' : m.sender || m.agentId || 'Người dùng';
            const made = m.slideCount ? ` (đã xuất ${m.slideCount} trang)` : '';
            return `- ${who}: ${m.text || ''}${made}`;
          })
          .join('\n')}`
      : '';

  const toolBlock = useToolCalling
    ? `\n\n${buildToolSchemaPrompt(enabledTools)}\n\nQUY TẮC THỰC THI & ĐỊNH DẠNG ĐẦU RA BẮT BUỘC:\n- Nếu người dùng yêu cầu tạo, sửa, xóa, phân tích cập nhật hoặc lập kế hoạch dữ liệu dự án, HÃY điền các lệnh thực thi vào mảng \`tool_calls\` bằng ĐÚNG tên công cụ trong danh sách trên.\n- Chỉ dùng các công cụ được liệt kê; không tự bịa tên công cụ ngoài danh sách; tuyệt đối không tự ký V1 (signedOff).\n- Trả về DUY NHẤT một đối tượng JSON hợp lệ (không bọc markdown fence, không thêm văn bản ngoài JSON) theo đúng cấu trúc:\n{\n  "reply": "Giải thích ngắn gọn 2-4 dòng bằng tiếng Việt về phân tích và các thao tác bạn đề xuất/thực hiện.",\n  "tool_calls": [\n    { "tool": "ten_cong_cu", "label": "Nhãn ngắn gọn mô tả thao tác", "preview": "Tóm tắt đối tượng ảnh hưởng (VD: T-07, T-08 gắn F-04)", "params": {} }\n  ],\n  "handoff": null\n}\n- Trường \`handoff\` để \`null\` hoặc \`{ "agentId": "presenter|ba_sa|planner|qa|scope|pulse", "label": "Bàn giao ...", "prompt": "Yêu cầu bàn giao cụ thể" }\` nếu bước tiếp theo thuộc vai trò AI khác.`
    : '\n\nHãy trả lời ngắn gọn 3-5 câu bằng tiếng Việt tự nhiên, đúng chuyên môn vai trò của bạn và bám sát dữ liệu thực tế (có dẫn mã dự án/task/UAT/CR nếu có).';

  const userPrompt = `Dữ liệu dự án thời gian thực (JSON):\n${JSON.stringify(summaryJson)}${historyBlock}\n\nCâu hỏi / yêu cầu từ người dùng: ${message}${toolBlock}`;
  const llmMaxTokens = useToolCalling ? 3600 : 2000;
  const llmTimeoutMs = useToolCalling ? 55000 : 45000;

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
        maxTokens: llmMaxTokens,
        timeoutMs: llmTimeoutMs
      });
      const costVnd = estimateCostVnd(res.model, res.tokensIn, res.tokensOut);
      const parsedOut = useToolCalling
        ? parseAgentToolResponse(res.text, enabledToolIdSet)
        : { reply: res.text, toolCalls: [], handoff: null };
      return {
        reply: parsedOut.reply,
        toolCalls: parsedOut.toolCalls,
        handoff: parsedOut.handoff,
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
        maxTokens: llmMaxTokens,
        timeoutMs: llmTimeoutMs
      });
      const costVnd = estimateCostVnd(res.model, res.tokensIn, res.tokensOut);
      const parsedOut = useToolCalling
        ? parseAgentToolResponse(res.text, enabledToolIdSet)
        : { reply: res.text, toolCalls: [], handoff: null };
      return {
        reply: parsedOut.reply,
        toolCalls: parsedOut.toolCalls,
        handoff: parsedOut.handoff,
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
    toolCalls: [],
    handoff: null,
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
      maxTokens: 120,
      timeoutMs: 25000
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
        maxTokens: 1600,
        timeoutMs: 45000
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

// ============================================================================
// AI PRESENTER — Interactive Slide Deck Generator
// ============================================================================

const PRESENTATION_TRIGGER_REGEX =
  /slide|trình bày|thuyết trình|biểu đồ|chart|roi|báo cáo|deck|tổng hợp|ý tưởng|giới thiệu|trình chiếu|sếp|ban giám đốc|phân tích|tạo|làm|vẽ|storyboard|mockup|nghiệm thu|bàn giao/i;

const ALLOWED_AUDIENCE_MODES = new Set(['executive', 'partner', 'handover']);
const ALLOWED_SLIDE_SCENES = new Set([
  'office_overload',
  'ai_assistant',
  'team_collab',
  'executive_growth'
]);
const PARTNER_AUDIENCE_REGEX =
  /phòng ban|đối tác|người dùng|storyboard|mockup|giao diện|cách dùng|nhân viên/i;
const HANDOVER_AUDIENCE_REGEX =
  /nghiệm thu|bàn giao|uat|go-live|hoàn thành|hướng dẫn/i;

export function resolveAudienceMode(audienceMode, message = '') {
  const explicit = String(audienceMode || '').trim().toLowerCase();
  if (ALLOWED_AUDIENCE_MODES.has(explicit)) return explicit;
  const text = String(message || '');
  if (PARTNER_AUDIENCE_REGEX.test(text)) return 'partner';
  if (HANDOVER_AUDIENCE_REGEX.test(text)) return 'handover';
  return 'executive';
}

const SLIDE_COUNT_MIN = 3;
const SLIDE_COUNT_MAX = 14;

export function sanitizeChatHistory(raw, limit = 8) {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(-limit)
    .map((item) => {
      const roleRaw = String(item?.role || item?.from || item?.sender || '').toLowerCase();
      const role =
        roleRaw === 'assistant' || roleRaw === 'ai' || roleRaw === 'model' ? 'assistant' : 'user';
      const text = String(item?.text || item?.content || '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 420);
      const slideCount = Number(item?.slideCount) || 0;
      const slideTitles = Array.isArray(item?.slideTitles)
        ? item.slideTitles
            .map((title) => String(title || '').trim())
            .filter(Boolean)
            .slice(0, 12)
        : [];
      return { role, text, slideCount, slideTitles };
    })
    .filter((item) => item.text || item.slideCount);
}

function clampSlideCount(value) {
  const count = Number(value);
  if (!Number.isFinite(count)) return null;
  return Math.max(SLIDE_COUNT_MIN, Math.min(SLIDE_COUNT_MAX, Math.round(count)));
}

export function parseSlideCount(text) {
  const source = String(text || '');
  const atLeast = source.match(
    /(?:ít\s*nhất|it\s*nhat|tối\s*thiểu|toi\s*thieu|không\s*dưới|khong\s*duoi|at\s*least|minimum)\s*(\d{1,2})/i
  );
  if (atLeast) {
    const count = clampSlideCount(atLeast[1]);
    return count ? { count, atLeast: true, asked: Number(atLeast[1]) } : null;
  }
  const numbered = source.match(/(\d{1,2})\s*(?:slide|trang)\b/i);
  if (numbered) {
    const count = clampSlideCount(numbered[1]);
    return count ? { count, atLeast: false, asked: Number(numbered[1]) } : null;
  }
  return null;
}

function parseSlideTopic(text) {
  const source = String(text || '');
  if (/tính năng|tinh nang|chức năng|chuc nang|phân tích thiết|phan tich thiet|từng hạng mục|tung hang muc/i.test(source)) return 'features';
  if (/roi|biểu đồ|ban giám đốc|hiệu quả đầu tư/i.test(source)) return 'pitch';
  return null;
}

function isSlideCorrection(text) {
  return /sai rồi|sai roi|chưa đúng|chua dung|không đúng|khong dung|không phải|khong phai|làm lại|lam lai|tạo lại|tao lai|tôi bảo|toi bao|đã bảo|da bao|bảo rồi|bao roi/i.test(
    String(text || '')
  );
}

export function resolveSlideRequest(message, history = []) {
  const userLines = sanitizeChatHistory(history)
    .filter((item) => item.role === 'user')
    .map((item) => item.text);
  const current = String(message || '').trim();
  let countSpec = parseSlideCount(current);
  let topic = parseSlideTopic(current);
  const lookBack = !countSpec && (isSlideCorrection(current) || current.length < 80);
  if (lookBack) {
    for (let i = userLines.length - 1; i >= 0; i -= 1) {
      const found = parseSlideCount(userLines[i]);
      if (found) {
        countSpec = found;
        break;
      }
    }
  }
  if (!topic && isSlideCorrection(current)) {
    for (let i = userLines.length - 1; i >= 0; i -= 1) {
      const found = parseSlideTopic(userLines[i]);
      if (found) {
        topic = found;
        break;
      }
    }
  }
  return {
    count: countSpec?.count || null,
    atLeast: Boolean(countSpec?.atLeast),
    asked: countSpec?.asked || null,
    topic
  };
}

export function shouldGeneratePresentation(agentId, message, fileText, history = []) {
  const raw = String(agentId || '').trim().toLowerCase();
  const normalized = AGENT_ALIASES[raw] || raw;
  if (normalized !== 'presenter') return false;
  if (String(fileText || '').trim()) return true;
  if (PRESENTATION_TRIGGER_REGEX.test(String(message || ''))) return true;
  const revision = isSlideCorrection(message) || /thêm|bớt|sửa/i.test(String(message || ''));
  const prior = sanitizeChatHistory(history);
  const hadDeck = prior.some((item) => item.slideCount > 0 || /slide|trang/i.test(item.text));
  return revision && hadDeck;
}

function nowPresentationStamp() {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${mi}`;
}

function parsePresentationJson(rawText) {
  let cleaned = String(rawText || '').trim();
  if (!cleaned) return null;

  // Strip markdown code fences if present
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    return null;
  }

  const candidate = cleaned.slice(firstBrace, lastBrace + 1);
  try {
    const parsed = JSON.parse(candidate);
    if (!parsed || typeof parsed !== 'object') return null;
    if (!Array.isArray(parsed.slides) || parsed.slides.length < 3) return null;
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Strict SVG sanitizer for AI-authored slide artwork.
 * Extracts <svg>...</svg>, strips dangerous tags/attributes/URIs, ensures viewBox, and caps size.
 */
export function sanitizeAiSvg(rawSvg) {
  if (typeof rawSvg !== 'string' || !rawSvg.trim()) return '';

  const match = rawSvg.match(/<svg\b[\s\S]*?<\/svg>/i);
  if (!match) return '';

  let svg = match[0];

  // Strip comments & XML/DOCTYPE declarations
  svg = svg.replace(/<!--[\s\S]*?-->/g, '');
  svg = svg.replace(/<\?[\s\S]*?\?>/g, '');
  svg = svg.replace(/<!DOCTYPE[\s\S]*?>/gi, '');

  // Strip dangerous paired & self-closing tags completely
  const forbiddenTags = [
    'script',
    'foreignObject',
    'iframe',
    'object',
    'embed',
    'style',
    'link',
    'meta',
    'use',
    'image'
  ];
  for (const tag of forbiddenTags) {
    const pairedRe = new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}\\s*>`, 'gi');
    const singleRe = new RegExp(`<${tag}\\b[^>]*\\/?>`, 'gi');
    const closeRe = new RegExp(`<\\/${tag}\\s*>`, 'gi');
    // Repeat until stable to prevent nested bypasses
    let prev;
    do {
      prev = svg;
      svg = svg.replace(pairedRe, '').replace(singleRe, '').replace(closeRe, '');
    } while (svg !== prev);
  }

  // Strip all inline event handlers (onclick=, onmouseover=, onload=, etc.)
  svg = svg.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');

  // Strip javascript: and data:text/html URIs in attributes or anywhere
  svg = svg.replace(
    /\s+(?:xlink:)?(?:href|src|action|formaction)\s*=\s*(?:"\s*(?:javascript:|data\s*:\s*text\/html)[^"]*"|'\s*(?:javascript:|data\s*:\s*text\/html)[^']*'|[^\s>]*(?:javascript:|data\s*:\s*text\/html)[^\s>]*)/gi,
    ''
  );
  svg = svg.replace(/javascript\s*:/gi, '');
  svg = svg.replace(/data\s*:\s*text\/html/gi, '');

  // Ensure root <svg> has viewBox (default 0 0 480 340) and xmlns
  svg = svg.replace(/^<svg\b([^>]*)>/i, (full, attrs) => {
    let updatedAttrs = attrs || '';
    if (!/\bviewBox\s*=/i.test(updatedAttrs)) {
      updatedAttrs = ` viewBox="0 0 480 340"${updatedAttrs}`;
    }
    if (!/\bxmlns\s*=/i.test(updatedAttrs)) {
      updatedAttrs = ` xmlns="http://www.w3.org/2000/svg"${updatedAttrs}`;
    }
    return `<svg${updatedAttrs}>`;
  });

  svg = svg.trim();
  if (!svg || svg.length > 12000) return '';
  if (!/^<svg\b/i.test(svg) || !/<\/svg>$/i.test(svg)) return '';

  return svg;
}

function escapeSvgText(value, maxLen = 36) {
  return String(value || '')
    .trim()
    .slice(0, maxLen)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildFallbackDomainSvg(kind, title = 'QLDA', subtitle = 'Phòng ban') {
  const safeTitle = escapeSvgText(title, 28);
  const safeSub = escapeSvgText(subtitle, 26);

  if (kind === 'visual_split') {
    return `<svg viewBox="0 0 480 340" xmlns="http://www.w3.org/2000/svg"><rect x="8" y="8" width="464" height="324" rx="24" fill="#F8FAFC" stroke="#DBEAFE" stroke-width="2"/><rect x="30" y="34" width="190" height="272" rx="18" fill="#EFF6FF" stroke="#93C5FD" stroke-width="1.5"/><rect x="46" y="54" width="110" height="22" rx="11" fill="#DBEAFE"/><text x="101" y="69" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#1E3A8A">QUY TRÌNH MỚI</text><rect x="46" y="92" width="158" height="46" rx="12" fill="#FFFFFF" stroke="#DBEAFE"/><circle cx="66" cy="115" r="10" fill="#2563EB"/><text x="66" y="119" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#FFFFFF">1</text><text x="86" y="112" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#0F172A">Nhập liệu chuẩn</text><text x="86" y="127" font-family="system-ui, sans-serif" font-size="10" fill="#64748B">${safeSub}</text><rect x="46" y="152" width="158" height="46" rx="12" fill="#FFFFFF" stroke="#DBEAFE"/><circle cx="66" cy="175" r="10" fill="#10B981"/><text x="66" y="179" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#FFFFFF">2</text><text x="86" y="172" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#0F172A">Đối chiếu tự động</text><text x="86" y="187" font-family="system-ui, sans-serif" font-size="10" fill="#64748B">Kiểm tra SLA tức thì</text><rect x="46" y="212" width="158" height="46" rx="12" fill="#FEF3C7" stroke="#F59E0B"/><circle cx="66" cy="235" r="10" fill="#F59E0B"/><text x="66" y="239" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#FFFFFF">3</text><text x="86" y="232" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#0F172A">Phê duyệt &amp; Lưu vết</text><text x="86" y="247" font-family="system-ui, sans-serif" font-size="10" fill="#64748B">100% Audit Log</text><path d="M226 170 L256 170" stroke="#2563EB" stroke-width="3" stroke-linecap="round"/><polygon points="256,164 268,170 256,176" fill="#2563EB"/><rect x="274" y="48" width="176" height="244" rx="18" fill="#1E3A8A"/><rect x="292" y="68" width="140" height="24" rx="12" fill="#2563EB"/><text x="362" y="84" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#EFF6FF">${safeTitle}</text><rect x="292" y="110" width="140" height="68" rx="14" fill="#EFF6FF"/><text x="362" y="138" text-anchor="middle" font-family="system-ui, sans-serif" font-size="24" font-weight="800" fill="#2563EB">-85%</text><text x="362" y="160" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="600" fill="#0F172A">Thời gian xử lý</text><rect x="292" y="194" width="140" height="76" rx="14" fill="#ECFDF5"/><text x="362" y="222" text-anchor="middle" font-family="system-ui, sans-serif" font-size="20" font-weight="800" fill="#10B981">100% RBAC</text><text x="362" y="244" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="600" fill="#0F172A">Minh bạch &amp; An toàn</text></svg>`;
  }

  // Default: hero_cover bespoke architectural card illustration
  return `<svg viewBox="0 0 480 340" xmlns="http://www.w3.org/2000/svg"><rect x="10" y="10" width="460" height="320" rx="26" fill="#EFF6FF" stroke="#DBEAFE" stroke-width="2"/><rect x="34" y="42" width="260" height="200" rx="18" fill="#FFFFFF" stroke="#93C5FD" stroke-width="1.5"/><rect x="52" y="62" width="108" height="22" rx="11" fill="#DBEAFE"/><text x="106" y="77" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#1E3A8A">QLDA PLATFORM</text><text x="52" y="112" font-family="system-ui, sans-serif" font-size="15" font-weight="800" fill="#0F172A">${safeTitle}</text><text x="52" y="132" font-family="system-ui, sans-serif" font-size="11" fill="#64748B">${safeSub}</text><rect x="52" y="152" width="224" height="12" rx="6" fill="#EFF6FF"/><rect x="52" y="152" width="176" height="12" rx="6" fill="#2563EB"/><rect x="52" y="176" width="104" height="44" rx="12" fill="#ECFDF5" stroke="#10B981"/><text x="104" y="196" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="800" fill="#10B981">SLA Chuẩn</text><text x="104" y="211" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10" fill="#0F172A">Theo dõi Realtime</text><rect x="170" y="176" width="106" height="44" rx="12" fill="#FEF3C7" stroke="#F59E0B"/><text x="223" y="196" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="800" fill="#B45309">V1.0 Ready</text><text x="223" y="211" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10" fill="#0F172A">Kiểm thử AC</text><rect x="314" y="56" width="134" height="118" rx="18" fill="#1E3A8A"/><text x="381" y="92" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="600" fill="#93C5FD">HIỆU QUẢ MỤC TIÊU</text><text x="381" y="128" text-anchor="middle" font-family="system-ui, sans-serif" font-size="28" font-weight="800" fill="#FFFFFF">x5</text><text x="381" y="152" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#DBEAFE">Tốc độ xử lý</text><rect x="242" y="214" width="206" height="86" rx="18" fill="#FFFFFF" stroke="#2563EB" stroke-width="2"/><circle cx="274" cy="257" r="18" fill="#DBEAFE"/><path d="M266 257 L272 263 L284 250" fill="none" stroke="#2563EB" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><text x="304" y="251" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="#0F172A">Đồng bộ &amp; Kiểm toán</text><text x="304" y="269" font-family="system-ui, sans-serif" font-size="10" fill="#64748B">Phân quyền RBAC · Audit 100%</text></svg>`;
}

function normalizePresentationDeck(rawDeck, fallbackDeck) {
  const stamp = nowPresentationStamp();
  const allowedLayouts = new Set([
    // 8 High-Contrast Keynote Layouts (v2 Art Director)
    'hero_cover',
    'bento_grid',
    'big_stat',
    'visual_split',
    'comparison_matrix',
    'journey_flow',
    'ui_showcase',
    'roadmap_cta',
    // Legacy layouts preserved for backward compatibility
    'cover',
    'problem_solution',
    'flow',
    'features',
    'chart_roi',
    'roadmap',
    'storyboard',
    'ui_mockup',
    'decision'
  ]);

  const rawSlides = Array.isArray(rawDeck?.slides) ? rawDeck.slides : [];
  const slides = rawSlides
    .filter((s) => s && typeof s === 'object')
    .map((s, idx) => {
      const fbSlide = fallbackDeck.slides[idx] || {};
      const layout = allowedLayouts.has(String(s.layout || '').trim())
        ? String(s.layout).trim()
        : fbSlide.layout || 'hero_cover';

      const base = {
        id: String(s.id || `s${idx + 1}`).trim(),
        layout,
        tag: String(s.tag || fbSlide.tag || `0${idx + 1} · Nội dung`).trim(),
        title: String(s.title || fbSlide.title || `Slide ${idx + 1}`).trim()
      };

      const rawScene = String(s.scene || '').trim();
      if (ALLOWED_SLIDE_SCENES.has(rawScene)) {
        base.scene = rawScene;
      } else if (fbSlide.scene && ALLOWED_SLIDE_SCENES.has(fbSlide.scene)) {
        base.scene = fbSlide.scene;
      }

      if (s.subtitle !== undefined || fbSlide.subtitle) {
        base.subtitle = String(s.subtitle ?? fbSlide.subtitle ?? '').trim();
      }
      if (s.callout !== undefined || fbSlide.callout) {
        base.callout = String(s.callout ?? fbSlide.callout ?? '').trim();
      }

      // Sanitize bespoke AI-authored SVG artwork if present (or fallback SVG for visual layouts)
      const sanitizedSvg = sanitizeAiSvg(s.svgVisual);
      if (sanitizedSvg) {
        base.svgVisual = sanitizedSvg;
      } else if (
        (layout === 'hero_cover' || layout === 'visual_split' || layout === 'journey_flow') &&
        fbSlide.svgVisual
      ) {
        const fbSvg = sanitizeAiSvg(fbSlide.svgVisual);
        if (fbSvg) base.svgVisual = fbSvg;
      }

      // --- 8 New Keynote Layouts ---
      if (layout === 'hero_cover') {
        if (s.kicker !== undefined || fbSlide.kicker) {
          base.kicker = String(s.kicker ?? fbSlide.kicker ?? '').trim();
        }
        const rawMetrics = Array.isArray(s.metrics) && s.metrics.length > 0 ? s.metrics : fbSlide.metrics || [];
        base.metrics = rawMetrics.slice(0, 4).map((m) => ({
          label: String(m?.label || 'Chỉ số').trim(),
          value: String(m?.value || '—').trim(),
          delta: String(m?.delta || '').trim()
        }));
      } else if (layout === 'bento_grid') {
        const rawHero = s.heroTile && typeof s.heroTile === 'object' ? s.heroTile : fbSlide.heroTile || {};
        base.heroTile = {
          badge: String(rawHero.badge || 'Trọng tâm V1').trim(),
          stat: String(rawHero.stat || '100%').trim(),
          title: String(rawHero.title || 'Giá trị cốt lõi').trim(),
          desc: String(rawHero.desc || '').trim()
        };
        const rawTiles = Array.isArray(s.tiles) && s.tiles.length > 0 ? s.tiles : fbSlide.tiles || [];
        base.tiles = rawTiles.slice(0, 4).map((t, i) => ({
          badge: String(t?.badge || `0${i + 1}`).trim(),
          title: String(t?.title || `Hạng mục ${i + 1}`).trim(),
          desc: String(t?.desc || '').trim()
        }));
      } else if (layout === 'big_stat') {
        base.statValue = String(s.statValue || fbSlide.statValue || '85%').trim();
        base.statLabel = String(s.statLabel || fbSlide.statLabel || 'Cải thiện hiệu suất vận hành').trim();
        base.statDelta = String(s.statDelta || fbSlide.statDelta || '').trim();
        const rawChart = Array.isArray(s.chartData) && s.chartData.length > 0 ? s.chartData : fbSlide.chartData || [];
        base.chartData = rawChart.slice(0, 6).map((c) => ({
          label: String(c?.label || 'Chỉ số').trim(),
          before: Number.isFinite(Number(c?.before)) ? Number(c.before) : 10,
          after: Number.isFinite(Number(c?.after)) ? Number(c.after) : 2,
          unit: String(c?.unit || '').trim()
        }));
        base.bullets =
          Array.isArray(s.bullets) && s.bullets.length > 0
            ? s.bullets.map((b) => String(b || '').trim()).filter(Boolean).slice(0, 4)
            : fbSlide.bullets || [];
      } else if (layout === 'visual_split') {
        const side = String(s.visualSide || fbSlide.visualSide || 'left').trim().toLowerCase();
        base.visualSide = side === 'right' ? 'right' : 'left';
        base.visualCaption = String(s.visualCaption || fbSlide.visualCaption || '').trim();
        const rawPoints = Array.isArray(s.points) && s.points.length > 0 ? s.points : fbSlide.points || [];
        base.points = rawPoints.slice(0, 4).map((pt, i) => ({
          badge: String(pt?.badge || `0${i + 1}`).trim(),
          title: String(pt?.title || `Điểm nhấn ${i + 1}`).trim(),
          desc: String(pt?.desc || '').trim()
        }));
      } else if (layout === 'comparison_matrix') {
        base.leftHeader = String(s.leftHeader || fbSlide.leftHeader || 'Hiện tại (Thủ công)').trim();
        base.rightHeader = String(s.rightHeader || fbSlide.rightHeader || 'Giải pháp mới (V1.0)').trim();
        const rawRows = Array.isArray(s.rows) && s.rows.length > 0 ? s.rows : fbSlide.rows || [];
        base.rows = rawRows.slice(0, 5).map((r, i) => ({
          dimension: String(r?.dimension || `Tiêu chí ${i + 1}`).trim(),
          left: String(r?.left || '—').trim(),
          right: String(r?.right || '—').trim()
        }));
        base.verdict = String(s.verdict || fbSlide.verdict || '').trim();
      } else if (layout === 'journey_flow') {
        if (s.persona !== undefined || fbSlide.persona) {
          base.persona = String(s.persona ?? fbSlide.persona ?? '').trim();
        }
        const rawSteps = Array.isArray(s.steps) && s.steps.length > 0 ? s.steps : fbSlide.steps || [];
        base.steps = rawSteps.slice(0, 5).map((st, i) => ({
          step: String(st?.step || `Bước ${i + 1}`).trim(),
          actor: String(st?.actor || 'Hệ thống').trim(),
          title: String(st?.title || `Thao tác ${i + 1}`).trim(),
          outcome: String(st?.outcome || st?.desc || '').trim()
        }));
      } else if (layout === 'ui_showcase') {
        base.screenTitle = String(s.screenTitle || fbSlide.screenTitle || 'Màn hình thao tác chính').trim();
        const fbLeft = fbSlide.leftPanel || { heading: 'Khu vực thao tác', items: [] };
        const fbRight = fbSlide.rightPanel || { heading: 'Kết quả & Đối chiếu', items: [] };
        base.leftPanel = {
          heading: String(s.leftPanel?.heading || fbLeft.heading || 'Khu vực thao tác').trim(),
          items:
            Array.isArray(s.leftPanel?.items) && s.leftPanel.items.length > 0
              ? s.leftPanel.items.map((it) => String(it || '').trim()).filter(Boolean).slice(0, 5)
              : fbLeft.items || []
        };
        base.rightPanel = {
          heading: String(s.rightPanel?.heading || fbRight.heading || 'Kết quả & Đối chiếu').trim(),
          items:
            Array.isArray(s.rightPanel?.items) && s.rightPanel.items.length > 0
              ? s.rightPanel.items.map((it) => String(it || '').trim()).filter(Boolean).slice(0, 5)
              : fbRight.items || []
        };
        const rawAnnotations =
          Array.isArray(s.annotations) && s.annotations.length > 0 ? s.annotations : fbSlide.annotations || [];
        base.annotations = rawAnnotations.slice(0, 4).map((an, i) => ({
          num: Number.isFinite(Number(an?.num)) ? Number(an.num) : i + 1,
          label: String(an?.label || `Bước ${i + 1}`).trim(),
          desc: String(an?.desc || '').trim()
        }));
      } else if (layout === 'roadmap_cta') {
        const rawMs = Array.isArray(s.milestones) && s.milestones.length > 0 ? s.milestones : fbSlide.milestones || [];
        const allowedStatus = new Set(['done', 'doing', 'next']);
        base.milestones = rawMs.slice(0, 6).map((ms, i) => ({
          phase: String(ms?.phase || `Giai đoạn ${i + 1}`).trim(),
          time: String(ms?.time || '').trim(),
          goal: String(ms?.goal || '').trim(),
          status: allowedStatus.has(String(ms?.status || '').toLowerCase())
            ? String(ms.status).toLowerCase()
            : i === 0
              ? 'done'
              : i === 1
                ? 'doing'
                : 'next'
        }));
        if (Array.isArray(s.inScope) && s.inScope.length > 0) {
          base.inScope = s.inScope.map((it) => String(it || '').trim()).filter(Boolean).slice(0, 5);
        } else if (Array.isArray(fbSlide.inScope) && fbSlide.inScope.length > 0) {
          base.inScope = fbSlide.inScope;
        }
        if (Array.isArray(s.outScope) && s.outScope.length > 0) {
          base.outScope = s.outScope.map((it) => String(it || '').trim()).filter(Boolean).slice(0, 5);
        } else if (Array.isArray(fbSlide.outScope) && fbSlide.outScope.length > 0) {
          base.outScope = fbSlide.outScope;
        }
        if (Array.isArray(s.risks) && s.risks.length > 0) {
          base.risks = s.risks.map((r) => String(r || '').trim()).filter(Boolean).slice(0, 4);
        } else if (Array.isArray(fbSlide.risks) && fbSlide.risks.length > 0) {
          base.risks = fbSlide.risks;
        }
        base.decisionAsk = String(s.decisionAsk || fbSlide.decisionAsk || '').trim();
      } else if (layout === 'cover') {
        // --- Legacy Layouts (Backward Compatibility) ---
        const rawMetrics = Array.isArray(s.metrics) && s.metrics.length > 0 ? s.metrics : fbSlide.metrics || [];
        base.metrics = rawMetrics.slice(0, 4).map((m) => ({
          label: String(m?.label || 'Chỉ số').trim(),
          value: String(m?.value || '—').trim(),
          delta: String(m?.delta || '').trim()
        }));
      } else if (layout === 'problem_solution') {
        base.problems =
          Array.isArray(s.problems) && s.problems.length > 0
            ? s.problems.map((p) => String(p || '').trim()).filter(Boolean).slice(0, 5)
            : fbSlide.problems || [];
        base.solutions =
          Array.isArray(s.solutions) && s.solutions.length > 0
            ? s.solutions.map((p) => String(p || '').trim()).filter(Boolean).slice(0, 5)
            : fbSlide.solutions || [];
      } else if (layout === 'flow') {
        const rawSteps = Array.isArray(s.flowSteps) && s.flowSteps.length > 0 ? s.flowSteps : fbSlide.flowSteps || [];
        base.flowSteps = rawSteps.slice(0, 6).map((st, i) => ({
          step: String(st?.step || `Bước ${i + 1}`).trim(),
          actor: String(st?.actor || 'Hệ thống').trim(),
          title: String(st?.title || `Thao tác ${i + 1}`).trim(),
          desc: String(st?.desc || '').trim()
        }));
      } else if (layout === 'features') {
        const rawFeatures = Array.isArray(s.features) && s.features.length > 0 ? s.features : fbSlide.features || [];
        base.features = rawFeatures.slice(0, 8).map((f, i) => ({
          code: String(f?.code || `F-0${i + 1}`).trim(),
          name: String(f?.name || `Tính năng ${i + 1}`).trim(),
          ver: String(f?.ver || 'V1.0').trim(),
          desc: String(f?.desc || '').trim(),
          ...(f?.uat ? { uat: String(f.uat).trim() } : {})
        }));
      } else if (layout === 'chart_roi') {
        base.chartTitle = String(s.chartTitle || fbSlide.chartTitle || 'So sánh Trước & Sau triển khai').trim();
        const rawChart = Array.isArray(s.chartData) && s.chartData.length > 0 ? s.chartData : fbSlide.chartData || [];
        base.chartData = rawChart.slice(0, 6).map((c) => ({
          label: String(c?.label || 'Chỉ số').trim(),
          before: Number.isFinite(Number(c?.before)) ? Number(c.before) : 10,
          after: Number.isFinite(Number(c?.after)) ? Number(c.after) : 2,
          unit: String(c?.unit || '').trim()
        }));
        const rawMetrics = Array.isArray(s.metrics) && s.metrics.length > 0 ? s.metrics : fbSlide.metrics || [];
        base.metrics = rawMetrics.slice(0, 4).map((m) => ({
          label: String(m?.label || 'Hiệu quả').trim(),
          value: String(m?.value || '—').trim(),
          delta: String(m?.delta || '').trim()
        }));
      } else if (layout === 'roadmap') {
        const rawMs = Array.isArray(s.milestones) && s.milestones.length > 0 ? s.milestones : fbSlide.milestones || [];
        const allowedStatus = new Set(['done', 'doing', 'next']);
        base.milestones = rawMs.slice(0, 6).map((ms, i) => ({
          phase: String(ms?.phase || `Giai đoạn ${i + 1}`).trim(),
          time: String(ms?.time || '').trim(),
          goal: String(ms?.goal || '').trim(),
          status: allowedStatus.has(String(ms?.status || '').toLowerCase())
            ? String(ms.status).toLowerCase()
            : i === 0
              ? 'done'
              : i === 1
                ? 'doing'
                : 'next'
        }));
        base.risks =
          Array.isArray(s.risks) && s.risks.length > 0
            ? s.risks.map((r) => String(r || '').trim()).filter(Boolean).slice(0, 5)
            : fbSlide.risks || [];
        base.nextStep = String(s.nextStep || fbSlide.nextStep || '').trim();
      } else if (layout === 'storyboard') {
        base.persona = String(s.persona || fbSlide.persona || 'Chuyên viên phòng ban').trim();
        const defaultScenes = ['office_overload', 'ai_assistant', 'executive_growth'];
        const rawFrames = Array.isArray(s.frames) && s.frames.length > 0 ? s.frames : fbSlide.frames || [];
        base.frames = rawFrames.slice(0, 4).map((fr, i) => {
          const frScene = String(fr?.scene || '').trim();
          const fbFrameScene = fbSlide.frames?.[i]?.scene;
          return {
            step: String(fr?.step || `${i + 1}. Bước ${i + 1}`).trim(),
            scene: ALLOWED_SLIDE_SCENES.has(frScene)
              ? frScene
              : ALLOWED_SLIDE_SCENES.has(fbFrameScene)
                ? fbFrameScene
                : defaultScenes[i % defaultScenes.length],
            caption: String(fr?.caption || '').trim()
          };
        });
      } else if (layout === 'ui_mockup') {
        base.screenTitle = String(s.screenTitle || fbSlide.screenTitle || 'Màn hình thao tác chính').trim();
        const fbLeft = fbSlide.leftPanel || { heading: 'Khu vực thao tác', items: [] };
        const fbRight = fbSlide.rightPanel || { heading: 'Kết quả & Đối chiếu', items: [] };
        base.leftPanel = {
          heading: String(s.leftPanel?.heading || fbLeft.heading || 'Khu vực thao tác').trim(),
          items:
            Array.isArray(s.leftPanel?.items) && s.leftPanel.items.length > 0
              ? s.leftPanel.items.map((it) => String(it || '').trim()).filter(Boolean).slice(0, 5)
              : fbLeft.items || []
        };
        base.rightPanel = {
          heading: String(s.rightPanel?.heading || fbRight.heading || 'Kết quả & Đối chiếu').trim(),
          items:
            Array.isArray(s.rightPanel?.items) && s.rightPanel.items.length > 0
              ? s.rightPanel.items.map((it) => String(it || '').trim()).filter(Boolean).slice(0, 5)
              : fbRight.items || []
        };
        const rawAnnotations =
          Array.isArray(s.annotations) && s.annotations.length > 0 ? s.annotations : fbSlide.annotations || [];
        base.annotations = rawAnnotations.slice(0, 4).map((an, i) => ({
          num: Number.isFinite(Number(an?.num)) ? Number(an.num) : i + 1,
          label: String(an?.label || `Bước ${i + 1}`).trim(),
          desc: String(an?.desc || '').trim()
        }));
      } else if (layout === 'decision') {
        base.inScope =
          Array.isArray(s.inScope) && s.inScope.length > 0
            ? s.inScope.map((it) => String(it || '').trim()).filter(Boolean).slice(0, 6)
            : fbSlide.inScope || [];
        base.outScope =
          Array.isArray(s.outScope) && s.outScope.length > 0
            ? s.outScope.map((it) => String(it || '').trim()).filter(Boolean).slice(0, 6)
            : fbSlide.outScope || [];
        base.decisionAsk = String(s.decisionAsk || fbSlide.decisionAsk || '').trim();
      }

      return base;
    });

  return {
    audienceMode: fallbackDeck.audienceMode || 'executive',
    title: String(rawDeck?.title || fallbackDeck.title).trim(),
    subtitle: String(rawDeck?.subtitle || fallbackDeck.subtitle).trim(),
    audience: String(rawDeck?.audience || fallbackDeck.audience).trim(),
    generatedAt: stamp,
    summary: String(rawDeck?.summary || fallbackDeck.summary).trim(),
    slides: slides.length >= 3 ? slides : fallbackDeck.slides
  };
}

function buildFallbackPresentationDeck({
  message,
  fileText,
  fileName,
  audienceMode,
  project,
  allProjects
}) {
  const mode = resolveAudienceMode(audienceMode, message);
  const stamp = nowPresentationStamp();
  const list = Array.isArray(allProjects) ? allProjects : [];

  const modeAudienceLabel =
    mode === 'partner'
      ? project
        ? `${project.dept || 'Phòng ban đối tác'} & Người dùng cuối`
        : 'Các Phòng ban Đối tác & Người dùng cuối'
      : mode === 'handover'
        ? project
          ? `Hội đồng Nghiệm thu V1 · ${project.dept || 'Phòng ban'} & Công nghệ`
          : 'Hội đồng Nghiệm thu & Bàn giao V1'
        : project
          ? `Ban Giám đốc & Lãnh đạo ${project.dept || 'Phòng ban'}`
          : 'Ban Giám đốc & Lãnh đạo các Phòng ban';

  if (!project) {
    const totalTasks = list.reduce((s, p) => s + (p.items || []).length, 0);
    const doneTasks = list.reduce(
      (s, p) => s + (p.items || []).filter((t) => t.status === 'done').length,
      0
    );
    const blockedCount = list.reduce(
      (s, p) => s + (p.items || []).filter((t) => t.status === 'blocked').length,
      0
    );
    const pct = totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 72;
    const topicHint = String(message || fileName || 'Danh mục chuyển đổi số QLDA').trim().slice(0, 90);
    const topProject = list[0] || { code: 'PRJ-01', name: 'Số hóa quy trình cốt lõi', dept: 'Phòng ban' };

    const portfolioTiles = (
      list.length > 0
        ? list.slice(0, 4)
        : [{ code: 'PRJ-01', name: 'Số hóa quy trình cốt lõi', version: 'v1.0', status: 'Đang triển khai' }]
    ).map((p) => ({
      badge: `${p.code || 'PRJ'} · ${String(p.version || 'V1.0').toUpperCase()}`,
      title: p.name || 'Dự án QLDA',
      desc:
        mode === 'handover'
          ? `[${p.signedOff ? 'Đã ký V1' : 'Đang UAT'}] ${p.dept || 'Phòng ban'} · ${p.status || 'Đang nghiệm thu'}`
          : `${p.dept || 'Phòng ban'} · ${p.waiting || p.status || 'Đang triển khai'} (Hạn: ${p.deadline || 'Theo kế hoạch'})`
    }));

    const sHeroCover = (tag, kicker, subtitleText) => ({
      id: 's1',
      layout: 'hero_cover',
      tag,
      kicker,
      title:
        mode === 'partner'
          ? `Trải nghiệm nền tảng QLDA cho ${list.length} dự án trọng điểm`
          : mode === 'handover'
            ? `Tổng kết Nghiệm thu & Bàn giao V1 (${list.length} dự án)`
            : `Tăng tốc vận hành toàn danh mục với ${list.length} dự án số hóa`,
      subtitle: subtitleText,
      metrics: [
        { label: 'Dự án trọng điểm', value: `${list.length} dự án`, delta: 'Đang theo dõi' },
        { label: 'Tiến độ hoàn thành', value: `${pct}%`, delta: `${doneTasks}/${totalTasks} đầu việc` },
        { label: 'Cần gỡ nghẽn', value: `${blockedCount} task`, delta: blockedCount > 0 ? 'Ưu tiên xử lý' : 'Ổn định' }
      ],
      svgVisual: buildFallbackDomainSvg('hero_cover', `Danh mục ${list.length} dự án`, topProject.dept || 'Liên phòng ban'),
      callout: 'Quản trị xuyên suốt từ Ý tưởng → Đặc tả → Sprint → UAT → Go-Live trên một nền tảng.'
    });

    const sComparisonMatrix = (id, tag, isHandover = false) => ({
      id,
      layout: 'comparison_matrix',
      tag,
      title: isHandover
        ? 'So sánh vận hành Trước & Sau bàn giao V1.0 trên toàn danh mục'
        : 'Loại bỏ thao tác thủ công rời rạc, chuẩn hóa vận hành tập trung',
      leftHeader: 'Quy trình cũ (Thủ công)',
      rightHeader: 'Nền tảng QLDA (V1.0)',
      rows: [
        { dimension: 'Dữ liệu & Đối soát', left: 'Phân tán Excel, email, khó truy vết', right: 'Tập trung MySQL 8, 100% Audit Log' },
        { dimension: 'Cảnh báo SLA', left: 'Hỏi tiến độ thủ công, hay trễ điểm chờ', right: 'Cảnh báo tự động theo từng mốc SLA' },
        { dimension: 'Kiểm soát phạm vi', left: 'Dễ phình yêu cầu gây trượt Go-Live', right: 'Scope Freeze V1.0 & luồng CR minh bạch' },
        { dimension: 'Đo lường ROI', left: 'Cảm tính, thiếu số liệu đối chiếu', right: 'Dashboard giờ công & KPI thời gian thực' }
      ],
      verdict: 'Chuẩn hóa 100% luồng phối hợp giữa Phòng ban và Công nghệ, rút ngắn chu kỳ bàn giao.',
      callout: 'Minh bạch trách nhiệm theo từng mốc SLA, kiểm soát chặt rủi ro trượt hạn.'
    });

    const sBentoGrid = (id, tag, titleText) => ({
      id,
      layout: 'bento_grid',
      tag,
      title: titleText,
      heroTile: {
        badge: mode === 'handover' ? 'KẾT QUẢ UAT V1.0' : 'TRỌNG TÂM DANH MỤC',
        stat: `${pct}%`,
        title: `${doneTasks}/${totalTasks} đầu việc đã hoàn tất`,
        desc:
          mode === 'handover'
            ? 'Toàn bộ hạng mục V1.0 đều gắn tiêu chí nghiệm thu AC rõ ràng trước khi ký bàn giao.'
            : 'Tập trung nguồn lực hoàn tất các dự án sát mốc Go-Live trước khi mở rộng V1.1.'
      },
      tiles: portfolioTiles,
      callout:
        mode === 'handover'
          ? 'Tất cả tính năng V1 đều có biên bản kiểm thử UAT và hướng dẫn sử dụng đính kèm.'
          : 'Ưu tiên gỡ điểm chờ liên phòng ban để đảm bảo tiến độ bàn giao cam kết.'
    });

    const sBigStat = (id, tag) => ({
      id,
      layout: 'big_stat',
      tag,
      title: 'Giảm 85% thời gian xử lý thủ công và rút ngắn chu kỳ báo cáo',
      statValue: '-85%',
      statLabel: 'Thời gian xử lý & tổng hợp dữ liệu hằng tuần',
      statDelta: 'Hoàn vốn dự kiến 4–6 tháng sau Go-Live V1',
      chartData: [
        { label: 'Xử lý 1 hồ sơ (phút)', before: 45, after: 5, unit: 'phút' },
        { label: 'Tổng hợp báo cáo/tuần (giờ)', before: 12, after: 1, unit: 'giờ' },
        { label: 'Tỷ lệ sai sót nhập liệu (%)', before: 14, after: 1, unit: '%' },
        { label: 'Phản hồi điểm chờ SLA (giờ)', before: 24, after: 4, unit: 'giờ' }
      ],
      bullets: [
        'Tự động hóa đối soát giúp cắt giảm thao tác nhập liệu lặp lại.',
        'Chuẩn hóa 100% dữ liệu kèm phân quyền RBAC và nhật ký kiểm toán.',
        'Cảnh báo điểm nghẽn sớm giúp Ban Giám đốc ra quyết định tức thì.'
      ],
      callout: 'Hiệu quả tăng rõ rệt ở khâu tự động hóa tổng hợp dữ liệu và cảnh báo SLA sớm.'
    });

    const sVisualSplit = (id, tag, isPartner = false) => ({
      id,
      layout: 'visual_split',
      tag,
      title: isPartner
        ? `Một ngày làm việc mới của chuyên viên ${topProject.dept || 'Phòng ban'}`
        : 'Kiến trúc vận hành khép kín giúp kiểm soát rủi ro và mở rộng nhanh',
      visualSide: isPartner ? 'left' : 'right',
      visualCaption: isPartner
        ? `Luồng thao tác 3 bước trực quan cho ${topProject.dept || 'Phòng ban'}`
        : 'Mô hình đồng bộ dữ liệu, kiểm soát SLA và lưu vết Audit tập trung',
      svgVisual: buildFallbackDomainSvg('visual_split', topProject.name || 'QLDA', topProject.dept || 'Phòng ban'),
      points: isPartner
        ? [
            { badge: 'TRƯỚC ĐÂY', title: '40 phút đối chiếu rời rạc', desc: 'Phải mở nhiều file Excel và gửi email hỏi tiến độ từng khâu.' },
            { badge: 'THAO TÁC MỚI', title: '1 chạm trên cổng QLDA', desc: 'Cập nhật trạng thái, kiểm tra dữ liệu và hỏi trợ lý AI tiếng Việt.' },
            { badge: 'KẾT QUẢ NGAY', title: 'Số liệu tức thì, lưu vết đủ', desc: 'Tự động cảnh báo hạn SLA và đồng bộ ngay cho quản lý.' }
          ]
        : [
            { badge: 'CHUẨN HÓA', title: 'Phân luồng Standard & Quick Track', desc: 'Mọi dự án đi qua đúng cổng kiểm soát từ Ý tưởng đến Go-Live.' },
            { badge: 'AN TOÀN', title: 'Phân quyền RBAC & Audit Log 100%', desc: 'Mọi thao tác phê duyệt đều lưu vết rõ người thực hiện và thời gian.' },
            { badge: 'MỞ RỘNG', title: 'Sẵn sàng tích hợp V1.1 / V2.0', desc: 'Kiến trúc mô-đun giúp nâng cấp tính năng mà không gián đoạn vận hành.' }
          ],
      callout: isPartner
        ? 'Thao tác trực quan ngay trên trình duyệt, không cần đào tạo phức tạp.'
        : 'Đảm bảo vận hành ổn định ngay từ ngày đầu Go-Live.'
    });

    const sUiShowcase = (id, tag) => ({
      id,
      layout: 'ui_showcase',
      tag,
      title: 'Nhân viên thao tác trọn vẹn chỉ trong 3 bước trên 1 màn hình',
      screenTitle: `Không gian làm việc · ${topProject.name}`,
      leftPanel: {
        heading: 'Danh sách công việc & Bộ lọc SLA',
        items: ['Lọc nhanh hạng mục chờ duyệt', 'Ô nhập yêu cầu / báo lỗi UAT 1 chạm']
      },
      rightPanel: {
        heading: 'Chi tiết đối chiếu & Nhật ký',
        items: ['Hiển thị dữ liệu nguồn & trạng thái AC', 'Nút xác nhận duyệt / phản hồi Công nghệ']
      },
      annotations: [
        { num: 1, label: 'Chọn hồ sơ cần xử lý', desc: 'Tự động gom nhóm theo mức ưu tiên' },
        { num: 2, label: 'Kiểm tra & thao tác', desc: 'Nhập ghi chú hoặc đính kèm tệp đối chiếu' },
        { num: 3, label: 'Xác nhận hoàn tất', desc: 'Hệ thống tự lưu Audit Log & báo SLA' }
      ],
      callout: 'Thiết kế 2 khung song song giúp kiểm chứng dữ liệu tức thì mà không phải chuyển tab.'
    });

    const sJourneyFlow = (id, tag) => ({
      id,
      layout: 'journey_flow',
      tag,
      title: 'Quy trình phối hợp 4 bước giữa Phòng ban & Công nghệ',
      persona: `Đại diện ${topProject.dept || 'Phòng ban'} & Phòng Công nghệ`,
      steps: [
        { step: 'Bước 1', actor: 'Phòng ban', title: 'Gửi nhu cầu & dữ liệu mẫu', outcome: 'Chốt bài toán cốt lõi và KPI kỳ vọng.' },
        { step: 'Bước 2', actor: 'BA & Kiến trúc', title: 'Chốt phạm vi V1.0', outcome: 'Thống nhất chức năng, AC và giao diện mẫu.' },
        { step: 'Bước 3', actor: 'Phòng Công nghệ', title: 'Phát triển & Demo nhanh', outcome: 'Triển khai theo Sprint và mở môi trường Staging.' },
        { step: 'Bước 4', actor: 'Hai bên cùng ký', title: 'UAT & Go-Live chính thức', outcome: 'Xác nhận 100% tính năng V1 đạt AC và bàn giao.' }
      ],
      callout: 'Mỗi bước có đầu mối rõ ràng để tránh điểm chờ kéo dài.'
    });

    const sRoadmapCta = (id, tag, isHandover = false) => ({
      id,
      layout: 'roadmap_cta',
      tag,
      title: isHandover
        ? 'Đủ điều kiện ký nghiệm thu V1.0 & mở lộ trình V1.1 / V2.0'
        : 'Lộ trình chạm mốc Go-Live & Đề xuất khóa phạm vi V1.0',
      milestones: isHandover
        ? [
            { phase: 'V1.0 · Go-Live', time: 'Tuần này', goal: 'Ký nghiệm thu V1, đào tạo người dùng & vận hành chính thức', status: 'doing' },
            { phase: 'V1.1 · Tối ưu', time: 'Tháng +1', goal: 'Tối ưu hiệu năng từ phản hồi thực tế & bổ sung CR ưu tiên', status: 'next' },
            { phase: 'V2.0 · Mở rộng', time: 'Quý tới', goal: 'Mở rộng tích hợp liên phòng ban & báo cáo phân tích sâu', status: 'next' }
          ]
        : [
            { phase: 'Giai đoạn 1', time: 'Tuần 1–2', goal: 'Chốt phạm vi V1.0 & gỡ các task Blocked', status: 'done' },
            { phase: 'Giai đoạn 2', time: 'Tuần 3–4', goal: 'Hoàn tất phát triển lõi và chạy UAT trên Staging', status: 'doing' },
            { phase: 'Giai đoạn 3', time: 'Tuần 5–6', goal: 'Ký nghiệm thu Cổng V1, đào tạo & Go-Live', status: 'next' }
          ],
      inScope: isHandover
        ? [
            'Hoàn tất toàn bộ tính năng lõi V1.0 theo đúng tiêu chí AC',
            'Bàn giao tài liệu hướng dẫn nhanh & phân quyền người dùng',
            'Kích hoạt giám sát SLA và hỗ trợ Hypercare 2 tuần đầu'
          ]
        : [
            'Ưu tiên hoàn tất các tính năng lõi V1.0 của danh mục hiện tại',
            'Gỡ toàn bộ task Blocked và lỗi UAT nghiêm trọng',
            'Thiết lập mốc nghiệm thu rõ ràng cùng đại diện từng phòng ban'
          ],
      outScope: isHandover
        ? ['Cải tiến giao diện phụ (chuyển backlog V1.1)', 'Tích hợp hệ thống ngoài chưa nằm trong BRD V1.0']
        : ['Báo cáo nâng cao ngoài BRD gốc (chuyển sang V1.1)', 'Tích hợp bên thứ ba chưa sẵn sàng API'],
      risks: [
        'Yêu cầu phát sinh ngoài V1.0 cần lập CR sang V1.1 để giữ mốc Go-Live.',
        'Đảm bảo đại diện phòng ban bố trí lịch UAT đúng hạn.'
      ],
      decisionAsk: isHandover
        ? 'Đề xuất Hội đồng duyệt ký biên bản nghiệm thu V1.0 và cho phép Go-Live chính thức.'
        : 'Đề xuất Ban Giám đốc duyệt khóa phạm vi V1.0 và phân bổ 3 ngày UAT cho các Phòng ban.',
      callout: isHandover
        ? 'Mọi tính năng phát sinh sau ký duyệt sẽ được ghi nhận minh bạch vào lộ trình V1.1.'
        : 'Giữ kỷ luật Scope Freeze giúp đảm bảo đúng ngày Go-Live đã cam kết.'
    });

    const slidesByMode = {
      executive: [
        sHeroCover('01 · Tổng quan', 'BAN GIÁM ĐỐC · EXECUTIVE DECK', `Bám sát mục tiêu số hóa liên phòng ban — ${topicHint}`),
        sComparisonMatrix('s2', '02 · Bài toán & Giải pháp', false),
        sBentoGrid('s3', '03 · Danh mục trọng điểm', 'Các dự án ưu tiên đang triển khai đồng bộ'),
        sBigStat('s4', '04 · Hiệu quả & ROI'),
        sVisualSplit('s5', '05 · Kiến trúc & Giá trị vận hành', false),
        sRoadmapCta('s6', '06 · Lộ trình & Đề xuất duyệt', false)
      ],
      partner: [
        sHeroCover('01 · Giới thiệu giải pháp', 'PHÒNG BAN ĐỐI TÁC · USER DECK', `Đồng hành cùng các Phòng ban — ${topicHint}`),
        sVisualSplit('s2', '02 · Kịch bản sử dụng hằng ngày', true),
        sUiShowcase('s3', '03 · Giao diện mẫu thực tế'),
        sJourneyFlow('s4', '04 · Quy trình phối hợp'),
        sBentoGrid('s5', '05 · Tính năng chính', 'Những tính năng phục vụ trực tiếp công việc hằng ngày'),
        sRoadmapCta('s6', '06 · Lịch triển khai & Đào tạo', false)
      ],
      handover: [
        sHeroCover('01 · Tổng kết V1.0', 'NGHIỆM THU & BÀN GIAO V1', `Báo cáo nghiệm thu & bàn giao V1 — ${topicHint}`),
        sBentoGrid('s2', '02 · Kết quả nghiệm thu UAT', 'Trạng thái hoàn thành các hạng mục V1.0'),
        sUiShowcase('s3', '03 · Hướng dẫn thao tác thực tế'),
        sBigStat('s4', '04 · Hiệu quả đạt được'),
        sComparisonMatrix('s5', '05 · Trước & Sau Go-Live V1', true),
        sRoadmapCta('s6', '06 · Lộ trình V1.1 & Ký nghiệm thu', true)
      ]
    };

    const modeSummaryMap = {
      executive: `Đã tạo bộ slide 6 trang (chế độ Ban Giám đốc) cho toàn danh mục ${list.length} dự án QLDA với 6 bố cục Keynote đa dạng kèm minh họa SVG.`,
      partner: `Đã tạo bộ slide 6 trang (chế độ Phòng ban Đối tác) cho danh mục ${list.length} dự án: Giới thiệu, Kịch bản trực quan, Giao diện 3 bước, Quy trình phối hợp, Tính năng chính và Lịch UAT.`,
      handover: `Đã tạo bộ slide 6 trang (chế độ Nghiệm thu & Bàn giao V1) cho danh mục ${list.length} dự án: Tổng kết V1, Kết quả UAT, Hướng dẫn thao tác, Hiệu quả đạt được, So sánh Trước/Sau và Đề xuất ký nghiệm thu.`
    };

    return {
      audienceMode: mode,
      title: `Báo cáo Trình bày Danh mục QLDA (${list.length} dự án)`,
      subtitle: `Tổng hợp hiện trạng triển khai, hiệu quả ROI và lộ trình Go-Live — ${topicHint}`,
      audience: modeAudienceLabel,
      generatedAt: stamp,
      summary: modeSummaryMap[mode],
      slides: slidesByMode[mode]
    };
  }

  // Single-project fallback tailored by audienceMode
  const scope = Array.isArray(project.scope) ? project.scope : [];
  const items = Array.isArray(project.items) ? project.items : [];
  const uat = Array.isArray(project.uat) ? project.uat : [];
  const crs = Array.isArray(project.crs) ? project.crs : [];
  const idea = project.idea || {};
  const why = project.why || {};
  const swimlane = project.swimlane || {};
  const wf = project.wireframe || {};

  const doneCount = items.filter((t) => t.status === 'done').length;
  const blockedTasks = items.filter((t) => t.status === 'blocked');
  const criticalUat = uat.filter((u) =>
    `${u.label || ''} ${u.desc || ''}`.toLowerCase().includes('nghiêm trọng')
  );
  const pendingCrs = crs.filter((c) => c.pending);
  const pct = items.length ? Math.round((doneCount / items.length) * 100) : 0;
  const healthScore = computeHealthScore(project);
  const roiMonths = project.template === 'quick' ? '2–3 tháng' : '4–6 tháng';

  const v1Features = scope.filter((f) => {
    const v = String(f?.ver || 'v1.0').trim().toLowerCase();
    return v === 'v1' || v === 'v1.0';
  });
  const laterFeatures = scope.filter((f) => {
    const v = String(f?.ver || 'v1.0').trim().toLowerCase();
    return v !== 'v1' && v !== 'v1.0';
  });
  const passedUatCount = v1Features.filter((f) => {
    const u = String(f?.uat || '').trim().toLowerCase();
    return (u.includes('đạt') && !u.includes('chưa đạt') && !u.includes('không đạt')) || u === 'pass' || u === 'passed';
  }).length;

  const userSteps = Array.isArray(swimlane.user) ? swimlane.user : [];
  const sysSteps = Array.isArray(swimlane.sys) ? swimlane.sys : [];
  const techSteps = Array.isArray(swimlane.tech) ? swimlane.tech : [];

  const journeySteps = [];
  if (userSteps[0]) {
    journeySteps.push({
      step: 'Bước 1',
      actor: project.dept || 'Phòng ban',
      title: 'Khởi tạo & Nhập liệu',
      outcome: String(userSteps[0]).replace(/^\d+\.\s*/, '').trim()
    });
  }
  if (sysSteps[0]) {
    journeySteps.push({
      step: 'Bước 2',
      actor: 'Hệ thống lõi',
      title: 'Xử lý & Kiểm tra tự động',
      outcome: String(sysSteps[0]).replace(/^\d+\.\s*/, '').trim()
    });
  }
  if (userSteps[1]) {
    journeySteps.push({
      step: 'Bước 3',
      actor: project.deptLead || project.dept || 'Phòng ban',
      title: 'Đối soát & Phê duyệt',
      outcome: String(userSteps[1]).replace(/^\d+\.\s*/, '').trim()
    });
  }
  if (sysSteps[1] || techSteps[0]) {
    journeySteps.push({
      step: 'Bước 4',
      actor: 'Hệ thống & Audit',
      title: 'Lưu trữ, Báo cáo & Cảnh báo',
      outcome: String(sysSteps[1] || techSteps[0]).replace(/^\d+\.\s*/, '').trim()
    });
  }
  if (journeySteps.length < 3) {
    journeySteps.push(
      { step: 'Bước 1', actor: project.dept || 'Phòng ban', title: 'Tiếp nhận dữ liệu đầu vào', outcome: `Cung cấp thông tin nghiệp vụ chuẩn hóa cho ${project.name}.` },
      { step: 'Bước 2', actor: 'Hệ thống', title: 'Xử lý nghiệp vụ tự động', outcome: 'Kiểm tra hợp lệ, tính toán và đồng bộ dữ liệu tập trung.' },
      { step: 'Bước 3', actor: project.deptLead || 'Quản lý', title: 'Phê duyệt & Giám sát', outcome: 'Theo dõi trạng thái theo thời gian thực và ký xác nhận trên hệ thống.' },
      { step: 'Bước 4', actor: 'Báo cáo SLA', title: 'Xuất báo cáo & Lưu vết', outcome: 'Tổng hợp KPI tự động và ghi nhận đầy đủ nhật ký kiểm toán.' }
    );
  }

  const featureTiles =
    scope.length > 0
      ? scope.slice(0, 4).map((f) => ({
          badge: `${f.id || 'F-01'} · ${String(f.ver || 'V1.0').toUpperCase()}`,
          title: f.name || 'Tính năng cốt lõi',
          desc:
            mode === 'handover'
              ? `[UAT: ${f.uat || 'Chưa UAT'}] ${String(f.ac || 'Kiểm thử theo AC trên Staging').slice(0, 95)}`
              : String(f.ac || `Trạng thái UAT: ${f.uat || 'Chưa UAT'}`).slice(0, 100)
        }))
      : [
          {
            badge: 'F-01 · V1.0',
            title: `Nghiệp vụ cốt lõi ${project.name}`,
            desc: `Chuẩn hóa luồng xử lý chính cho ${project.dept || 'phòng ban'} kèm phân quyền RBAC.`
          },
          {
            badge: 'F-02 · V1.0',
            title: 'Đối soát & Cảnh báo SLA',
            desc: 'Tự động kiểm tra dữ liệu và gửi cảnh báo sớm trước hạn xử lý.'
          },
          {
            badge: 'F-03 · V1.0',
            title: 'Báo cáo & Audit Log 100%',
            desc: 'Lưu vết toàn bộ lịch sử phê duyệt và xuất báo cáo 1 chạm.'
          }
        ];

  const risks = [];
  if (blockedTasks.length > 0) {
    risks.push(`Đang có ${blockedTasks.length} đầu việc bị chặn (${blockedTasks.map((t) => t.id).join(', ')}) cần gỡ nghẽn ngay.`);
  }
  if (criticalUat.length > 0) {
    risks.push(`Còn ${criticalUat.length} lỗi UAT nghiêm trọng đang khóa Cổng ký nghiệm thu V1.`);
  }
  if (pendingCrs.length > 0) {
    risks.push(`Có ${pendingCrs.length} Change Request chờ duyệt — cần giữ kỷ luật Scope Freeze V1.0.`);
  }
  if (risks.length === 0) {
    risks.push(
      'Kiểm soát chặt yêu cầu phát sinh ngoài Scope Freeze V1.0 bằng quy trình Change Request (V1.1/V2).',
      `Đảm bảo ${project.deptLead || project.dept} tham gia nghiệm thu UAT đúng lịch trước hạn ${project.deadline}.`
    );
  }

  const inScopeItems =
    v1Features.length > 0
      ? v1Features.slice(0, 4).map((f) => `${f.id}: ${f.name}${mode === 'handover' ? ` (${f.uat || 'Chưa UAT'})` : ''}`)
      : [`Hoàn tất nghiệp vụ cốt lõi V1.0 cho ${project.name}`, 'Đáp ứng đầy đủ phân quyền RBAC và Audit Log'];

  const outScopeItems = [
    ...laterFeatures.slice(0, 2).map((f) => `${f.id} (${String(f.ver || 'V1.1').toUpperCase()}): ${f.name}`),
    ...pendingCrs.slice(0, 2).map((c) => `${c.id} → ${c.target || 'V1.1'}: ${String(c.desc || '').slice(0, 75)}`)
  ];
  if (outScopeItems.length === 0) {
    outScopeItems.push(
      'Các yêu cầu mở rộng ngoài BRD V1.0 (ghi nhận vào backlog V1.1)',
      'Tích hợp hệ thống ngoài chưa có trong cam kết mốc Go-Live hiện tại'
    );
  }

  const personaName = project.deptLead || `Đại diện ${project.dept || 'Phòng ban'}`;
  const firstStepText = journeySteps[0]?.outcome || `Mở ${project.name} và nhập dữ liệu nghiệp vụ chuẩn hóa.`;
  const secondStepText = journeySteps[1]?.outcome || 'Hệ thống tự động kiểm tra, đối chiếu và gợi ý kết quả tức thì.';
  const thirdStepText = journeySteps[2]?.outcome || 'Xác nhận hoàn tất trên 1 màn hình, tự lưu nhật ký kiểm toán.';

  const sHeroCover = (tag, kicker) => ({
    id: 's1',
    layout: 'hero_cover',
    tag,
    kicker,
    title:
      mode === 'partner'
        ? `${project.code}: Trải nghiệm làm việc mới cho ${project.dept || 'Phòng ban'}`
        : mode === 'handover'
          ? `${project.code}: Tổng kết Nghiệm thu & Bàn giao V1`
          : `${project.code}: ${project.name}`,
    subtitle:
      why.goal ||
      `Giải pháp số hóa trọng điểm cho ${project.dept} — Chủ trì kỹ thuật: ${project.techLead || 'Phòng Công nghệ'}.`,
    metrics:
      mode === 'handover'
        ? [
            { label: 'Tính năng V1 đạt UAT', value: `${passedUatCount}/${v1Features.length || scope.length || 1}`, delta: project.signedOff ? 'Đã ký V1' : 'Sẵn sàng ký' },
            { label: 'Tiến độ đầu việc', value: `${pct}%`, delta: `${doneCount}/${items.length} task` },
            { label: 'Lỗi UAT nghiêm trọng', value: `${criticalUat.length}`, delta: criticalUat.length === 0 ? 'Đạt chuẩn mở cổng' : 'Cần đóng ngay' }
          ]
        : [
            { label: 'Tiến độ thực hiện', value: `${pct}%`, delta: `${doneCount}/${items.length} đầu việc` },
            { label: 'Điểm sức khỏe SLA', value: `${healthScore}/100`, delta: healthScore >= 80 ? 'Tốt' : 'Cần theo dõi' },
            { label: 'Mốc Go-Live', value: project.deadline || 'Theo kế hoạch', delta: project.version || 'v1.0' }
          ],
    svgVisual: buildFallbackDomainSvg('hero_cover', project.name || project.code, project.dept || 'Phòng ban'),
    callout: `Điểm chờ hiện tại: ${project.waiting || project.status || 'Đang triển khai đúng lộ trình'}.`
  });

  const sComparisonMatrix = (id, tag, isHandover = false) => ({
    id,
    layout: 'comparison_matrix',
    tag,
    title: isHandover
      ? `Chuyển đổi rõ rệt tại ${project.dept || 'Phòng ban'} sau khi bàn giao ${project.code}`
      : `Giải quyết triệt để điểm nghẽn vận hành tại ${project.dept || 'Phòng ban'}`,
    leftHeader: 'Quy trình hiện tại',
    rightHeader: `Giải pháp ${project.code} (V1.0)`,
    rows: [
      {
        dimension: 'Thao tác lõi',
        left: String(why.problem || 'Xử lý thủ công nhiều bước, tốn thời gian đối soát').slice(0, 72),
        right: String(why.solution || `Tự động hóa trên nền tảng ${project.name}`).slice(0, 72)
      },
      {
        dimension: 'Độ chính xác',
        left: 'Dễ sai sót nhập liệu, khó truy vết lịch sử',
        right: 'Kiểm tra tự động, lưu Audit Log 100%'
      },
      {
        dimension: 'Kiểm soát SLA',
        left: 'Phản hồi chậm, phụ thuộc email rời rạc',
        right: 'Cảnh báo sớm theo thời gian thực'
      },
      {
        dimension: 'Phân quyền & Bảo mật',
        left: 'Chia sẻ file thủ công, khó kiểm soát quyền xem',
        right: 'Phân quyền RBAC chặt chẽ theo vai trò'
      }
    ],
    verdict: why.goal || `Tối ưu quy trình cốt lõi cho ${project.dept || 'Phòng ban'} với kiến trúc ${project.archStack || 'React · Node.js · MySQL 8'}.`,
    callout: `Kiến trúc triển khai: ${project.archStack || 'React 19 · Node.js 26 · MySQL 8'}.`
  });

  const sBentoGrid = (id, tag, titleText) => ({
    id,
    layout: 'bento_grid',
    tag,
    title: titleText,
    heroTile:
      mode === 'handover'
        ? {
            badge: 'KẾT QUẢ NGHIỆM THU UAT',
            stat: `${passedUatCount}/${v1Features.length || scope.length || 1}`,
            title: 'Tính năng V1.0 đã đạt chuẩn AC',
            desc: `Ghi nhận ${criticalUat.length} lỗi nghiêm trọng — ${criticalUat.length === 0 ? 'Đủ điều kiện mở Cổng ký V1.' : 'Cần đóng dứt điểm trước khi ký.'}`
          }
        : {
            badge: `PHẠM VI ${String(project.version || 'V1.0').toUpperCase()}`,
            stat: `${scope.length || featureTiles.length} tính năng`,
            title: `Tập trung 100% cho ${project.dept || 'Phòng ban'}`,
            desc: 'Mỗi tính năng gắn tiêu chí nghiệm thu AC cụ thể, đảm bảo đúng mốc Go-Live.'
          },
    tiles: featureTiles,
    callout:
      mode === 'handover'
        ? `Kết quả UAT hiện tại: ${passedUatCount}/${v1Features.length || scope.length || 1} tính năng V1 đạt chuẩn (${criticalUat.length} lỗi nghiêm trọng).`
        : 'Mọi tính năng V1.0 đều gắn tiêu chí nghiệm thu AC và kiểm thử UAT trước khi bàn giao.'
  });

  const sBigStat = (id, tag) => ({
    id,
    layout: 'big_stat',
    tag,
    title: `Tác động đo lường: Giảm 85% thời gian xử lý & hoàn vốn trong ${roiMonths}`,
    statValue: '-85%',
    statLabel: `Thời gian thao tác thủ công tại ${project.dept || 'Phòng ban'}`,
    statDelta: `Hoàn vốn dự kiến ${roiMonths} (${project.template === 'quick' ? 'Quick Track' : 'Standard Track'})`,
    chartData: [
      { label: 'Xử lý 1 nghiệp vụ (phút)', before: 40, after: 4, unit: 'phút' },
      { label: 'Đối soát mỗi tuần (giờ)', before: 10, after: 1, unit: 'giờ' },
      { label: 'Tỷ lệ sai sót (%)', before: 15, after: 1, unit: '%' },
      { label: 'Độ trễ báo cáo (giờ)', before: 24, after: 1, unit: 'giờ' }
    ],
    bullets: [
      `Giảm mạnh thời gian xử lý hồ sơ cho ${project.dept || 'Phòng ban'}.`,
      `Chuẩn hóa dữ liệu tập trung trên ${project.archStack || 'MySQL 8'} kèm Audit Log.`,
      `Phạm vi V1.0 tinh gọn (${scope.length || 3} tính năng lõi) giúp hoàn vốn nhanh.`
    ],
    callout: why.goal || `Chuẩn hóa 100% dữ liệu vận hành tại ${project.dept} và sẵn sàng mở rộng V1.1/V2.`
  });

  const sVisualSplit = (id, tag, isPartner = false) => ({
    id,
    layout: 'visual_split',
    tag,
    title: isPartner
      ? `Một ngày làm việc mới của ${personaName} (${project.dept || 'Phòng ban'})`
      : `Cơ chế vận hành & Giá trị lõi của ${project.name}`,
    visualSide: isPartner ? 'left' : 'right',
    visualCaption: isPartner
      ? `Chuyển đổi trải nghiệm hằng ngày cho ${project.dept || 'Phòng ban'}`
      : `Kiến trúc xử lý dữ liệu & bảo mật của ${project.code}`,
    svgVisual: buildFallbackDomainSvg('visual_split', project.name || project.code, project.dept || 'Phòng ban'),
    points: isPartner
      ? [
          {
            badge: '1 · TRƯỚC ĐÂY',
            title: 'Mất 30–45 phút xử lý thủ công',
            desc: String(why.problem || `Thao tác rời rạc tại ${project.dept || 'phòng ban'}, khó đối chiếu sai sót.`).slice(0, 95)
          },
          {
            badge: '2 · THAO TÁC MỚI',
            title: 'Xử lý gọn trên 1 màn hình',
            desc: firstStepText.slice(0, 95)
          },
          {
            badge: '3 · KẾT QUẢ NGAY',
            title: 'Hoàn tất trong vài giây',
            desc: String(why.goal || 'Giảm 85% thao tác thủ công và tự động lưu vết đầy đủ.').slice(0, 95)
          }
        ]
      : [
          {
            badge: 'KHỐI LÕI',
            title: idea.activeBlocks?.[0] || 'Tự động hóa quy trình nghiệp vụ',
            desc: secondStepText.slice(0, 95)
          },
          {
            badge: 'KIỂM SOÁT',
            title: 'Phân quyền RBAC & Audit Log',
            desc: 'Mọi thao tác phê duyệt đều lưu vết người dùng và thời gian thực.'
          },
          {
            badge: 'MỞ RỘNG',
            title: 'Sẵn sàng cho V1.1 & V2.0',
            desc: `Xây dựng trên ${project.archStack || 'React · Node.js · MySQL 8'}, dễ nâng cấp theo CR.`
          }
        ],
    callout: isPartner
      ? 'Thiết kế bám sát thao tác thực tế hằng ngày, giảm tối đa số bước nhập liệu.'
      : `Đảm bảo vận hành ổn định, bảo mật dữ liệu cho ${project.dept || 'Phòng ban'}.`
  });

  const sUiShowcase = (id, tag) => ({
    id,
    layout: 'ui_showcase',
    tag,
    title: 'Nhân viên thao tác trọn vẹn chỉ trong 3 bước trên 1 màn hình',
    screenTitle: wf.title || `Màn hình chính · ${project.name}`,
    leftPanel: {
      heading: wf.leftTitle || 'Khu vực nhập liệu & tìm kiếm',
      items: [
        String(wf.leftBody || `Nhập / lọc hồ sơ của ${project.dept || 'phòng ban'} theo trạng thái`).slice(0, 95),
        `Danh sách ${v1Features[0]?.name || 'nghiệp vụ ưu tiên'} & cảnh báo SLA`
      ]
    },
    rightPanel: {
      heading: wf.rightTitle || 'Kết quả xử lý & Đối chiếu',
      items: [
        String(wf.rightBody || 'Hiển thị chi tiết bản ghi, trích dẫn nguồn & trạng thái duyệt').slice(0, 95),
        'Nút xác nhận hoàn tất / báo lỗi trực tiếp cho Phòng Công nghệ'
      ]
    },
    annotations: [
      { num: 1, label: 'Đưa dữ liệu vào', desc: firstStepText.slice(0, 70) },
      { num: 2, label: 'Hệ thống tự xử lý', desc: secondStepText.slice(0, 70) },
      { num: 3, label: 'Kiểm chứng & Xác nhận', desc: thirdStepText.slice(0, 70) }
    ],
    callout: project.uiApproved
      ? 'Giao diện Wireframe đã được Phòng ban phê duyệt làm chuẩn triển khai V1.0.'
      : 'Giao diện mẫu đề xuất — sẵn sàng tinh chỉnh nhanh theo góp ý người dùng trước UAT.'
  });

  const sJourneyFlow = (id, tag) => ({
    id,
    layout: 'journey_flow',
    tag,
    title: `Luồng vận hành 4 bước của ${project.name}`,
    persona: `${personaName} & ${project.techLead || 'Phòng Công nghệ'}`,
    steps: journeySteps.slice(0, 4),
    callout: project.swimlaneApproved
      ? 'Swimlane luồng vận hành đã được các bên phê duyệt.'
      : 'Luồng vận hành đề xuất — sẵn sàng rà soát và chốt cùng đại diện phòng ban.'
  });

  const sRoadmapCta = (id, tag, isHandover = false) => ({
    id,
    layout: 'roadmap_cta',
    tag,
    title: isHandover
      ? `Đề xuất ký nghiệm thu V1.0 cho ${project.code} & lộ trình V1.1`
      : `Lộ trình chạm mốc ${project.deadline || 'Go-Live'} & Khóa phạm vi V1.0`,
    milestones: isHandover
      ? [
          {
            phase: 'V1.0 · Go-Live',
            time: project.deadline || 'Tuần này',
            goal: `Ký nghiệm thu V1, đào tạo ${project.dept || 'Phòng ban'} và vận hành chính thức`,
            status: project.signedOff ? 'done' : 'doing'
          },
          {
            phase: 'V1.1 · Tối ưu',
            time: 'Sau Go-Live 30 ngày',
            goal: `Xử lý ${pendingCrs.length || 2} đề xuất cải tiến & tinh chỉnh theo dữ liệu thực tế`,
            status: 'next'
          },
          {
            phase: 'V2.0 · Mở rộng',
            time: 'Quý tiếp theo',
            goal: 'Mở rộng tích hợp liên phòng ban và tự động hóa báo cáo nâng cao',
            status: 'next'
          }
        ]
      : [
          {
            phase: 'Giai đoạn 1',
            time: 'Khởi tạo & Chốt phạm vi',
            goal: `Chốt ý tưởng (${idea.version || 'v1.0'}), Wireframe & Swimlane cùng ${personaName}`,
            status: idea.approved || project.uiApproved ? 'done' : 'doing'
          },
          {
            phase: 'Giai đoạn 2',
            time: 'Phát triển Sprint & Tích hợp',
            goal: `Hoàn tất ${items.length || 1} đầu việc kỹ thuật (hiện đạt ${pct}%) do ${project.techLead || 'Tech Lead'} phụ trách`,
            status: pct >= 100 ? 'done' : 'doing'
          },
          {
            phase: 'Giai đoạn 3',
            time: `Trước ${project.deadline || 'Go-Live'}`,
            goal: 'Hoàn tất UAT 100% tính năng V1.0, mở Cổng ký nghiệm thu và Go-Live',
            status: project.signedOff ? 'done' : 'next'
          }
        ],
    inScope: inScopeItems,
    outScope: outScopeItems,
    risks,
    decisionAsk: isHandover
      ? criticalUat.length > 0
        ? `Đề xuất đóng dứt điểm ${criticalUat.length} lỗi UAT nghiêm trọng trong 48h để ${personaName} ký biên bản nghiệm thu V1.0.`
        : `Đề xuất ${personaName} và Ban Quản lý duyệt ký biên bản nghiệm thu V1.0 để triển khai Go-Live ngay.`
      : `Đề xuất Ban Giám đốc duyệt chốt phạm vi V1.0 và phân bổ 3 ngày UAT cho ${project.dept || 'Phòng ban'}.`,
    callout: isHandover
      ? 'Toàn bộ tài liệu hướng dẫn nhanh & phân quyền tài khoản đã sẵn sàng bàn giao.'
      : 'Bảo vệ mốc Go-Live bằng kỷ luật Scope Freeze V1.0 và luồng Change Request minh bạch.'
  });

  const extraContextNote = fileName
    ? ` (tích hợp dữ liệu từ tệp ${fileName})`
    : fileText
      ? ' (tích hợp dữ liệu tài liệu đính kèm)'
      : '';

  const slidesByMode = {
    executive: [
      sHeroCover('01 · Tổng quan', `${project.code} · EXECUTIVE KEYNOTE`),
      sComparisonMatrix('s2', '02 · Bài toán & Giải pháp', false),
      sBentoGrid('s3', `03 · Phạm vi ${String(project.version || 'V1.0').toUpperCase()}`, `Các khối giá trị cốt lõi bàn giao (${scope.length || featureTiles.length} hạng mục)`),
      sBigStat('s4', '04 · Hiệu quả & ROI'),
      sVisualSplit('s5', '05 · Kiến trúc & Giá trị vận hành', false),
      sRoadmapCta('s6', '06 · Lộ trình & Đề xuất duyệt', false)
    ],
    partner: [
      sHeroCover('01 · Giới thiệu giải pháp', `${project.code} · DÀNH CHO ${String(project.dept || 'PHÒNG BAN').toUpperCase()}`),
      sVisualSplit('s2', '02 · Kịch bản sử dụng hằng ngày', true),
      sUiShowcase('s3', '03 · Giao diện mẫu thực tế'),
      sJourneyFlow('s4', '04 · Luồng vận hành phối hợp'),
      sBentoGrid('s5', '05 · Tính năng hỗ trợ hằng ngày', `Các chức năng phục vụ trực tiếp ${project.dept || 'Phòng ban'}`),
      sRoadmapCta('s6', '06 · Lịch phối hợp UAT & Go-Live', false)
    ],
    handover: [
      sHeroCover('01 · Tổng kết bàn giao V1', `${project.code} · NGHIỆM THU V1.0`),
      sBentoGrid('s2', '02 · Kết quả nghiệm thu UAT', `Trạng thái kiểm thử ${scope.length || 1} tính năng V1.0`),
      sUiShowcase('s3', '03 · Hướng dẫn thao tác nhanh'),
      sBigStat('s4', '04 · Hiệu quả vận hành đạt được'),
      sComparisonMatrix('s5', '05 · Trước & Sau Go-Live V1', true),
      sRoadmapCta('s6', '06 · Lộ trình V1.1 & Đề xuất ký duyệt', true)
    ]
  };

  const modeSummaryMap = {
    executive: `Đã tạo bộ slide 6 trang (chế độ Ban Giám đốc) cho ${project.code} (${project.name}): Hero Cover, Ma trận So sánh, Bento Grid V1, Big Stat ROI (${roiMonths}), Visual Split và Lộ trình chốt phạm vi.`,
    partner: `Đã tạo bộ slide 6 trang (chế độ Phòng ban Đối tác) cho ${project.code} (${project.name}): Giới thiệu, Kịch bản trực quan của ${personaName}, Giao diện 3 bước, Luồng vận hành, Bento tính năng và Lịch UAT.`,
    handover: `Đã tạo bộ slide 6 trang (chế độ Nghiệm thu & Bàn giao V1) cho ${project.code} (${project.name}): Tổng kết V1, Kết quả UAT (${passedUatCount}/${v1Features.length || scope.length || 1} đạt), Hướng dẫn nhanh, Hiệu quả đạt được, So sánh Trước/Sau và Đề xuất ký nghiệm thu.`
  };

  return {
    audienceMode: mode,
    title: `${project.code} · ${project.name}`,
    subtitle: `${why.goal || `Tối ưu quy trình và số hóa vận hành cho ${project.dept}`}${extraContextNote}`,
    audience: modeAudienceLabel,
    generatedAt: stamp,
    summary: modeSummaryMap[mode],
    slides: slidesByMode[mode]
  };
}

function daysPastDeadlineValue(value) {
  const raw = String(value || '').trim();
  if (!raw) return 0;
  const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const vi = raw.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  const date = iso
    ? new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]))
    : vi
      ? new Date(Number(vi[3]), Number(vi[2]) - 1, Number(vi[1]))
      : null;
  if (!date || Number.isNaN(date.getTime())) return 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  date.setHours(0, 0, 0, 0);
  const diff = Math.round((today.getTime() - date.getTime()) / 86400000);
  return diff > 0 ? diff : 0;
}

function splitBriefParts(text, max = 4) {
  return String(text || '')
    .split(/[.;\n]+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 8)
    .slice(0, max);
}

function stampSlideOrder(slides) {
  return slides.map((slide, idx) => {
    const label = String(slide.tag || 'Nội dung').replace(/^\d{2}\s*·\s*/, '');
    return {
      ...slide,
      id: `s${idx + 1}`,
      tag: `${String(idx + 1).padStart(2, '0')} · ${label}`
    };
  });
}

function countCoveredFeatures(slides, scope) {
  const blob = (Array.isArray(slides) ? slides : [])
    .map((slide) =>
      [
        slide?.title,
        slide?.subtitle,
        slide?.callout,
        slide?.tag,
        JSON.stringify(slide?.heroTile || {}),
        JSON.stringify(slide?.tiles || []),
        JSON.stringify(slide?.features || []),
        JSON.stringify(slide?.points || [])
      ].join(' ')
    )
    .join('\n')
    .toLowerCase();
  return (Array.isArray(scope) ? scope : []).filter((feature) => {
    const id = String(feature?.id || '').trim().toLowerCase();
    const name = String(feature?.name || '').trim().toLowerCase();
    return (id && blob.includes(id)) || (name && blob.includes(name.slice(0, 18)));
  }).length;
}

function buildFeatureFocusedSlides(project, targetCount) {
  const scope = Array.isArray(project?.scope) ? project.scope : [];
  const items = Array.isArray(project?.items) ? project.items : [];
  const uat = Array.isArray(project?.uat) ? project.uat : [];
  const docs = Array.isArray(project?.docs) ? project.docs : [];
  const late = daysPastDeadlineValue(project?.deadline);
  const code = project?.code || 'Dự án';
  const name = project?.name || code;
  const slides = [];
  const push = (slide) => slides.push(slide);
  const target = clampSlideCount(targetCount) || Math.max(scope.length + 2, 6);

  push({
    layout: 'hero_cover',
    tag: 'Các tính năng',
    kicker: `${code} · THEO DỮ LIỆU DỰ ÁN`,
    title: scope.length ? `${scope.length} chức năng của ${name}` : `${name} chưa có chức năng trong phạm vi`,
    subtitle: String(project?.idea?.rawIdea || project?.why?.goal || '').slice(0, 180),
    metrics: [
      { label: 'Chức năng', value: String(scope.length), delta: project?.version || '' },
      { label: 'Đầu việc', value: String(items.length), delta: '' },
      {
        label: 'Hạn',
        value: project?.deadline || 'Chưa chốt',
        delta: late ? `Trễ ${late} ngày` : 'Trong hạn'
      }
    ],
    callout: late
      ? `Hạn ${project.deadline} đã qua ${late} ngày. Các trang dưới lấy từ chức năng đang lưu, không kể mốc go-live như thể còn đúng hạn.`
      : `Bộ slide bám ${scope.length} chức năng đang có trong bảng phạm vi.`
  });

  if (scope.length > 1) {
    push({
      layout: 'bento_grid',
      tag: 'Phạm vi',
      title: `Phạm vi đang có ${scope.length} chức năng`,
      heroTile: {
        badge: scope[0].id || 'F-01',
        stat: scope[0].ver || '',
        title: scope[0].name || 'Chức năng',
        desc: String(scope[0].ac || 'Chưa có tiêu chí AC.').slice(0, 180)
      },
      tiles: scope.slice(1, 5).map((feature) => ({
        badge: feature.id || 'FUNC',
        title: feature.name || 'Chức năng',
        desc: `UAT: ${feature.uat || 'chưa ghi'} · ${feature.ver || ''}`.trim(),
        ver: feature.ver || ''
      })),
      callout: 'Mỗi chức năng được tách một trang riêng tiếp theo.'
    });
  }

  scope.forEach((feature, index) => {
    const parts = splitBriefParts(feature.ac, 4);
    const points = (parts.length ? parts : ['Chưa có tiêu chí AC trong dữ liệu.']).slice(0, 3).map((part, i) => ({
      badge: `0${i + 1}`,
      title: i === 0 ? 'Việc chức năng phải làm' : 'Điều kiện đạt',
      desc: part
    }));
    if (index % 2 === 1) {
      push({
        layout: 'visual_split',
        tag: feature.id || 'Tính năng',
        title: `${feature.id || ''} ${feature.name || ''}`.trim(),
        visualSide: 'right',
        visualCaption: `UAT: ${feature.uat || 'chưa ghi'} · ${feature.ver || ''}`.trim(),
        points,
        callout: `Trạng thái UAT ghi trong hệ thống: ${feature.uat || 'chưa có'}.`
      });
      return;
    }
    push({
      layout: 'bento_grid',
      tag: feature.id || 'Tính năng',
      title: `${feature.id || ''} ${feature.name || ''}`.trim(),
      heroTile: {
        badge: feature.id || 'FUNC',
        stat: feature.ver || '',
        title: feature.name || 'Tính năng',
        desc: parts[0] || 'Chưa có tiêu chí AC trong dữ liệu.'
      },
      tiles: [
        ...parts.slice(1, 4).map((part, i) => ({
          badge: `AC ${i + 1}`,
          title: 'Tiêu chí nghiệm thu',
          desc: part
        })),
        {
          badge: 'UAT',
          title: String(feature.uat || 'Chưa UAT'),
          desc: feature.ver ? `Phiên bản ${feature.ver}` : 'Chưa ghi phiên bản'
        }
      ].slice(0, 4),
      callout: `Trạng thái UAT ghi trong hệ thống: ${feature.uat || 'chưa có'}.`
    });
  });

  if (uat.length) {
    push({
      layout: 'bento_grid',
      tag: 'Nghiệm thu',
      title: `${uat.length} dòng kiểm thử đang lưu trên dự án`,
      heroTile: {
        badge: uat[0].id || 'UAT',
        title: String(uat[0].desc || uat[0].label || 'Kịch bản').slice(0, 90),
        desc: String(uat[0].action || '').slice(0, 160)
      },
      tiles: uat.slice(1, 5).map((row) => ({
        badge: row.id || 'UAT',
        title: String(row.label || 'Test').slice(0, 60),
        desc: String(row.desc || row.action || '').slice(0, 140)
      })),
      callout: 'Chỉ gồm kịch bản đang lưu. Không thêm bộ câu hỏi chưa có trong dữ liệu.'
    });
  }

  if (items.length) {
    const stuck = items.filter((task) => task.status === 'waiting' || task.status === 'blocked').length;
    push({
      layout: 'journey_flow',
      tag: 'Đầu việc',
      title: `${items.length} đầu việc, ${stuck} đang chờ hoặc bị chặn`,
      persona: project?.techLead || 'Nhóm kỹ thuật',
      steps: items.slice(0, 4).map((task, index) => ({
        step: String(index + 1),
        actor: task.assignee || 'Chưa gán',
        title: `${task.id || ''} ${task.title || ''}`.trim().slice(0, 80),
        outcome: `${task.status || 'chưa rõ'} · hạn ${task.end || '—'}`
      })),
      callout: 'Tên người làm là tên ghi trên đầu việc.'
    });
  }

  if (docs.length) {
    push({
      layout: 'bento_grid',
      tag: 'Tài liệu',
      title: `${docs.length} tài liệu đang gắn với dự án`,
      heroTile: {
        badge: docs[0].type || 'DOC',
        title: String(docs[0].title || 'Tài liệu').slice(0, 90),
        desc: `${docs[0].ver || ''} · ${docs[0].status || ''}`.trim()
      },
      tiles: docs.slice(1, 5).map((doc) => ({
        badge: doc.type || 'DOC',
        title: String(doc.title || 'Tài liệu').slice(0, 80),
        desc: `${doc.ver || ''} · ${doc.status || ''}`.trim()
      })),
      callout: 'Trang này lấy tên và trạng thái tài liệu đang có.'
    });
  }

  push({
    layout: 'roadmap_cta',
    tag: 'Việc tiếp theo',
    title: late ? `${code} đã trễ hạn ${late} ngày` : `Việc còn lại trước hạn ${project?.deadline || 'chưa chốt'}`,
    milestones: [
      {
        phase: 'Phạm vi hiện tại',
        time: project?.version || '',
        goal: `${scope.length} chức năng trong bảng phạm vi`,
        status: 'doing'
      },
      {
        phase: 'Hạn đã chốt',
        time: project?.deadline || 'Chưa có',
        goal: project?.status || 'Đang triển khai',
        status: late ? 'doing' : 'next'
      },
      {
        phase: 'Ký nghiệm thu',
        time: project?.signedOff ? 'Đã ký' : 'Chưa ký',
        goal: 'Chỉ ký khi tiêu chí AC của bản V1 đạt',
        status: project?.signedOff ? 'done' : 'next'
      }
    ],
    inScope: scope
      .filter((feature) => /^v1/i.test(String(feature.ver || '')))
      .map((feature) => `${feature.id || ''} ${feature.name || ''}`.trim())
      .slice(0, 5),
    outScope: scope
      .filter((feature) => feature.ver && !/^v1(\.0)?$/i.test(String(feature.ver)))
      .map((feature) => `${feature.id || ''} ${feature.name || ''} (${feature.ver})`.trim())
      .slice(0, 5),
    risks: late ? [`Hạn ${project.deadline} đã qua ${late} ngày.`] : [],
    decisionAsk: 'Trình bày theo các trang chức năng ở trên.',
    callout: project?.status || ''
  });

  let extraPass = 0;
  while (slides.length < target && scope.length && extraPass < scope.length) {
    const feature = scope[extraPass];
    extraPass += 1;
    const parts = splitBriefParts(feature.ac, 3);
    push({
      layout: 'visual_split',
      tag: `${feature.id || 'Tính năng'} · Tiêu chí`,
      title: `Tiêu chí của ${feature.id || ''} ${feature.name || ''}`.trim(),
      visualSide: extraPass % 2 ? 'left' : 'right',
      visualCaption: `UAT: ${feature.uat || 'chưa ghi'}`,
      points: (parts.length ? parts : ['Chưa có AC chi tiết trong dữ liệu.']).slice(0, 3).map((part, i) => ({
        badge: `0${i + 1}`,
        title: i === 0 ? 'Phải làm được' : 'Điều kiện đạt',
        desc: part
      })),
      callout: `${feature.id || ''} · ${feature.ver || ''} · UAT ${feature.uat || 'chưa có'}`.trim()
    });
  }

  return stampSlideOrder(slides.slice(0, target));
}

export function describeDeck(project, slides, request) {
  if (!request?.count && request?.topic !== 'features') return null;
  const count = Array.isArray(slides) ? slides.length : 0;
  const code = project?.code || 'dự án';
  const scopeCount = Array.isArray(project?.scope) ? project.scope.length : 0;
  const capNote =
    request?.asked && request.asked > SLIDE_COUNT_MAX
      ? ` Một lần tạo tối đa ${SLIDE_COUNT_MAX} trang để bộ slide không bị cắt giữa chừng.`
      : '';
  if (request?.topic === 'features') {
    const asked = request.count
      ? request.atLeast
        ? `ít nhất ${request.count}`
        : String(request.count)
      : String(count);
    const short =
      request.count && count < request.count
        ? ` Dữ liệu hiện có ${scopeCount} chức năng nên chưa đủ ${request.count} trang nội dung riêng.`
        : '';
    return `Đã tạo ${count} trang về các tính năng của ${code} (yêu cầu ${asked} trang, phạm vi đang có ${scopeCount} chức năng).${short}${capNote}`;
  }
  if (request?.count && count < request.count) {
    return `Đã tạo ${count} trang. Yêu cầu là ${request.atLeast ? 'ít nhất ' : ''}${request.count} trang; phần còn lại không có thêm dữ liệu thật để tách trang.${capNote}`;
  }
  if (request?.count) {
    return `Đã tạo ${count} trang theo yêu cầu${request.atLeast ? ` (ít nhất ${request.count})` : ''}.${capNote}`;
  }
  return null;
}

export function applySlideRequest(presentation, request, project) {
  const source = presentation && typeof presentation === 'object' ? presentation : {};
  const slides = Array.isArray(source.slides) ? source.slides : [];
  const topic = request?.topic || null;
  const target = request?.count || null;
  const scope = Array.isArray(project?.scope) ? project.scope : [];

  if (topic === 'features' && project) {
    const covered = countCoveredFeatures(slides, scope);
    const need = target || Math.max(scope.length + 2, 6);
    const enoughCoverage = scope.length === 0 || covered >= scope.length;
    if (slides.length >= need && enoughCoverage) {
      const kept =
        target && !request?.atLeast ? slides.slice(0, target) : slides.slice(0, SLIDE_COUNT_MAX);
      return { ...source, slides: stampSlideOrder(kept) };
    }
    const built = buildFeatureFocusedSlides(project, need);
    return {
      ...source,
      title: scope.length ? `${project.code || codeOf(project)} · ${scope.length} tính năng` : source.title,
      subtitle: 'Theo chức năng và tiêu chí đang có trong dự án',
      slides: built
    };
  }

  if (!target) return { ...source, slides };
  if (slides.length >= target) {
    const kept = request.atLeast ? slides.slice(0, SLIDE_COUNT_MAX) : slides.slice(0, target);
    return { ...source, slides: stampSlideOrder(kept) };
  }
  if (!project) return { ...source, slides };
  const filler = buildFeatureFocusedSlides(project, target);
  const padded = slides.slice();
  filler.forEach((slide) => {
    if (padded.length >= target) return;
    if (slide.layout === 'hero_cover' && padded.some((item) => item.layout === 'hero_cover')) return;
    padded.push(slide);
  });
  return { ...source, slides: stampSlideOrder(padded.slice(0, target)) };
}

function codeOf(project) {
  return project?.code || 'Dự án';
}

function buildPresentationBlueprintPrompt(audienceMode, slideRequest = null) {
  const layoutCatalog = `DANH MỤC 8 LAYOUT KEYNOTE ĐỘ TƯƠNG PHẢN CAO (Mỗi slide chọn đúng schema):
1. "hero_cover": { "id", "layout": "hero_cover", "tag", "kicker", "title", "subtitle", "metrics": [{ "label", "value", "delta" }] (3 thẻ), "svgVisual": "<svg viewBox='0 0 480 340' xmlns='http://www.w3.org/2000/svg'>...</svg>", "callout" }
2. "bento_grid": { "id", "layout": "bento_grid", "tag", "title", "heroTile": { "badge", "stat", "title", "desc" }, "tiles": [{ "badge", "title", "desc" }] (3-4 thẻ), "callout" }
3. "big_stat": { "id", "layout": "big_stat", "tag", "title", "statValue", "statLabel", "statDelta", "chartData": [{ "label", "before": 40, "after": 4, "unit": "phút" }] (3-4 chỉ số, before/after là number > 0), "bullets": ["..."] (2-3 ý ngắn), "callout" }
4. "visual_split": { "id", "layout": "visual_split", "tag", "title", "visualSide": "left"|"right", "visualCaption", "svgVisual": "<svg viewBox='0 0 480 340' xmlns='http://www.w3.org/2000/svg'>...</svg>", "points": [{ "badge", "title", "desc" }] (3 điểm nhấn), "callout" }
5. "comparison_matrix": { "id", "layout": "comparison_matrix", "tag", "title", "leftHeader", "rightHeader", "rows": [{ "dimension", "left", "right" }] (3-4 dòng), "verdict", "callout" }
6. "journey_flow": { "id", "layout": "journey_flow", "tag", "title", "persona", "steps": [{ "step", "actor", "title", "outcome" }] (4 bước), "svgVisual"?: "<svg viewBox='0 0 480 340' xmlns='http://www.w3.org/2000/svg'>...</svg>", "callout" }
7. "ui_showcase": { "id", "layout": "ui_showcase", "tag", "title", "screenTitle", "leftPanel": { "heading", "items": ["...", "..."] }, "rightPanel": { "heading", "items": ["...", "..."] }, "annotations": [{ "num": 1, "label", "desc" }, { "num": 2, "label", "desc" }, { "num": 3, "label", "desc" }], "callout" }
8. "roadmap_cta": { "id", "layout": "roadmap_cta", "tag", "title", "milestones": [{ "phase", "time", "goal", "status": "done"|"doing"|"next" }] (3 mốc), "inScope": ["..."], "outScope": ["..."], "risks": ["..."], "decisionAsk", "callout" }

LUẬT NHÌN TRONG 3 GIÂY (bắt buộc, cao hơn mọi gợi ý độ dài cũ):
- Một trang một ý. Người xem hiểu bằng mắt. Cấm đoạn văn, cấm giải thích, cấm viết lại tiêu đề ở phần thân.
- title là câu kết luận duy nhất, tối đa 12 từ.
- subtitle luôn là chuỗi rỗng. callout luôn là chuỗi rỗng.
- desc, outcome, goal, verdict, bullet, annotation, visualCaption: tối đa 8 từ, không dấu chấm.
- Mỗi trang phải có hình: số lớn (metrics, stat, chartData), các bước (steps), hai cột trước/sau (rows), hoặc svgVisual. Cấm trang chỉ toàn chữ.
- NHỊP ĐIỆU: Không lặp cùng một layout ở hai trang liền nhau nếu còn layout khác phù hợp.
- MINH HỌA VECTOR SVG:
  * Chỉ bắt buộc svgVisual trên trang hero_cover khi bộ có từ 6 trang trở xuống. Bộ dài hơn 6 trang: để svgVisual rỗng trên mọi trang, để JSON không bị cắt.
  * Khi có svg, tự viết "<svg viewBox='0 0 480 340' xmlns='http://www.w3.org/2000/svg'>...</svg>" đúng nghiệp vụ dự án.
  * Bảng màu (QLDA Editorial Pastel): #F8FAFC, #EFF6FF, #DBEAFE, #93C5FD, #2563EB, #1E3A8A, #FEF3C7, #F59E0B, #ECFDF5, #10B981, #0F172A, #64748B.
  * Dùng dấu nháy đơn (') trong svgVisual để JSON hợp lệ.
  * CẤM: <script>, URL ngoài, <foreignObject>, <image>, <style>, event handler (onclick...).
- Ràng buộc kiểu dữ liệu: chartData[].before và chartData[].after PHẢI là số (number > 0); milestones[].status chỉ nhận 'done' | 'doing' | 'next'; annotations[].num là 1, 2, 3.
- Khi nói về từng chức năng, ghi đúng mã (ví dụ F-01) trong tiêu đề trang.`;

  const countRule = slideRequest?.count
    ? `SỐ TRANG BẮT BUỘC: ${slideRequest.atLeast ? `không ít hơn ${slideRequest.count}` : `đúng ${slideRequest.count}`} trang. Cấm tự rút về 6 trang.`
    : 'Nếu người dùng không nêu số trang, mặc định 6 trang. Nếu họ nêu số khác, làm đúng số đó.';
  const topicRule =
    slideRequest?.topic === 'features'
      ? 'CHỦ ĐỀ BẮT BUỘC: từng chức năng trong scope. Mỗi chức năng một trang: mã, tên, việc nó làm, tiêu chí AC, trạng thái UAT. Cấm thay bằng bài ROI 6 trang.'
      : slideRequest?.topic === 'pitch'
        ? 'CHỦ ĐỀ: bài giá trị / ROI đúng như câu hiện tại.'
        : 'Nếu người dùng chỉ định chủ đề, bám chủ đề đó. Dàn ý mẫu chỉ dùng khi họ không chỉ định.';
  const audienceHint =
    audienceMode === 'partner'
      ? 'Khán giả gợi ý: người dùng phòng ban. Bỏ gợi ý này nếu câu hiện tại yêu cầu chủ đề khác.'
      : audienceMode === 'handover'
        ? 'Khán giả gợi ý: hội đồng nghiệm thu. Bỏ gợi ý này nếu câu hiện tại yêu cầu chủ đề khác.'
        : 'Khán giả gợi ý: lãnh đạo. Bỏ gợi ý này nếu câu hiện tại yêu cầu chủ đề khác.';
  const optionalOutline =
    slideRequest?.topic === 'features' || slideRequest?.count
      ? 'Không dùng dàn ý 6 trang mẫu khi nó trái với số trang hoặc chủ đề ở trên.'
      : audienceMode === 'partner'
        ? 'Gợi ý khi người dùng không chỉ định: bìa, kịch bản dùng hằng ngày, giao diện, luồng việc, tính năng, lịch UAT.'
        : audienceMode === 'handover'
          ? 'Gợi ý khi người dùng không chỉ định: bìa nghiệm thu, kết quả UAT, hướng dẫn nhanh, hiệu quả, trước/sau, đề xuất ký.'
          : 'Gợi ý khi người dùng không chỉ định: bìa, so sánh trước/sau, khối giá trị, số ROI, cách vận hành, lộ trình xin duyệt.';

  return `YÊU CẦU CỦA NGƯỜI DÙNG LÀ LUẬT CAO NHẤT. Không được ép bộ slide về khung 6 trang nếu họ yêu cầu khác.
${countRule}
${topicRule}
${audienceHint}
${optionalOutline}

${layoutCatalog}`;
}

export async function generatePresentationDeck({
  message = '',
  fileText = '',
  fileName = '',
  audienceMode = '',
  history = [],
  project = null,
  allProjects = [],
  aiConfig = null,
  aiRoles = null,
  aiProviders = null
} = {}) {
  const chatHistory = sanitizeChatHistory(history);
  const slideRequest = resolveSlideRequest(message, chatHistory);
  const resolvedMode = resolveAudienceMode(
    slideRequest.topic === 'features' ? '' : audienceMode,
    slideRequest.topic === 'features' ? '' : message
  );
  const profile = resolveAgentProfile('presenter', aiRoles);
  const fallbackDeck = buildFallbackPresentationDeck({
    message,
    fileText,
    fileName,
    audienceMode: resolvedMode,
    project,
    allProjects
  });

  const summaryJson = buildCompactProjectSummary(project, allProjects);
  const extraProjectDetail = project
    ? {
        swimlane: project.swimlane || null,
        wireframe: project.wireframe || null,
        rawIdea: String(project.idea?.rawIdea || '').slice(0, 1200),
        activeBlocks: Array.isArray(project.idea?.activeBlocks) ? project.idea.activeBlocks : [],
        scopeDetail: (project.scope || []).slice(0, 14).map((s) => ({
          id: s.id,
          name: s.name,
          ver: s.ver,
          uat: s.uat,
          ac: String(s.ac || '').slice(0, 220)
        }))
      }
    : null;

  const blueprintPrompt = buildPresentationBlueprintPrompt(resolvedMode, slideRequest);
  const wantedSlides = slideRequest.count || 6;
  const slideCountLabel = slideRequest.count
    ? `${slideRequest.atLeast ? 'ít nhất ' : ''}${slideRequest.count} slide`
    : 'đúng số trang người dùng yêu cầu, mặc định 6 nếu họ không nêu số';
  const finishPresentation = (parsed) => {
    const base = parsed ? normalizePresentationDeck(parsed, fallbackDeck) : fallbackDeck;
    const fitted = applySlideRequest(base, slideRequest, project);
    const summary = describeDeck(project, fitted.slides, slideRequest);
    return summary ? { ...fitted, summary } : fitted;
  };

  const systemPrompt = `${buildRoleSystemPrompt(profile)}

VAI TRÒ: thiết kế bộ slide tiếng Việt theo đúng câu người dùng vừa gõ. Số trang và chủ đề do người dùng quyết định, không khóa ở 6 trang.
- Nhìn hiểu trong 3 giây. title tối đa 12 từ. subtitle và callout để rỗng. Mọi desc, bullet, outcome, goal tối đa 8 từ, không dấu chấm, không đoạn văn.
- Lấy số liệu từ dữ liệu dự án. Không bịa mốc go-live khi hạn đã qua.
- CHỈ TRẢ VỀ JSON THUẦN (strict JSON), không markdown.

Cấu trúc JSON:
{
  "audienceMode": "${resolvedMode}",
  "title": "Tên bộ slide",
  "subtitle": "Phụ đề ngắn",
  "audience": "${fallbackDeck.audience}",
  "generatedAt": "${nowPresentationStamp()}",
  "summary": "Một câu nói rõ đã tạo bao nhiêu trang và về chủ đề gì",
  "slides": [ ... ${slideCountLabel} ... ]
}

${blueprintPrompt}`;

  const fileSection = String(fileText || '').trim()
    ? `\n\nNội dung tài liệu/ý tưởng đính kèm (${fileName || 'tai_lieu.txt'}):\n${String(fileText).trim().slice(0, 3500)}`
    : '';

  const historyBlock = chatHistory.length
    ? `\n\nCác lượt trước, lượt mới hơn ở dưới. Câu hiện tại thắng nếu trái với lượt trước:\n${chatHistory
        .map((item) => {
          const who = item.role === 'assistant' ? 'AI' : 'Người dùng';
          const made = item.slideCount
            ? ` [đã xuất ${item.slideCount} trang${item.slideTitles.length ? `: ${item.slideTitles.join(' | ')}` : ''}]`
            : '';
          return `- ${who}: ${item.text}${made}`;
        })
        .join('\n')}`
    : '';

  const userPrompt = `Dữ liệu dự án thời gian thực (JSON):\n${JSON.stringify(summaryJson)}${
    extraProjectDetail ? `\n\nChi tiết bổ sung:\n${JSON.stringify(extraProjectDetail)}` : ''
  }${fileSection}${historyBlock}\n\nYêu cầu HIỆN TẠI, phải làm đúng yêu cầu này: ${
    String(message || '').trim() || `Hãy tạo bộ slide theo chế độ ${resolvedMode}.`
  }\nSố trang phải xuất: ${slideCountLabel}.\nHãy xuất JSON gồm đủ số trang đó.`;
  const maxTokens = Math.min(12000, wantedSlides > 6 ? 1600 + wantedSlides * 700 : 6400);

  // 1. Multi-provider routing
  const candidates = resolveProviderCandidates(profile, aiProviders);
  for (const cand of candidates) {
    try {
      const res = await callProviderLlm({
        provider: cand.provider,
        model: cand.model,
        systemPrompt,
        userPrompt,
        temperature: 0.35,
        maxTokens,
        timeoutMs: 120000
      });
      const parsed = parsePresentationJson(res.text);
      if (parsed) {
        const presentation = finishPresentation(parsed);
        const costVnd = estimateCostVnd(res.model, res.tokensIn, res.tokensOut);
        return {
          presentation,
          reply: presentation.summary,
          engine: res.engineMode,
          engineMode: res.engineMode,
          modelUsed: res.model,
          providerId: cand.provider.id,
          providerName: cand.provider.name || cand.provider.id,
          tokensIn: res.tokensIn,
          tokensOut: res.tokensOut,
          costVnd
        };
      }
      console.warn(
        `[AI Presenter] Provider ${cand.provider.id} (${cand.model}) returned non-JSON slide deck, trying next.`
      );
    } catch (err) {
      console.warn(
        `[AI Presenter] Provider ${cand.provider.id} (${cand.model}) failed, trying next:`,
        err?.message || err
      );
    }
  }

  // 2. Legacy aiConfig fallback if no aiProviders succeeded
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
        temperature: 0.35,
        maxTokens,
        timeoutMs: 120000
      });
      const parsed = parsePresentationJson(res.text);
      if (parsed) {
        const presentation = finishPresentation(parsed);
        const costVnd = estimateCostVnd(res.model, res.tokensIn, res.tokensOut);
        return {
          presentation,
          reply: presentation.summary,
          engine: legacyMode,
          engineMode: res.engineMode,
          modelUsed: res.model,
          providerId: legacyProvider.id,
          providerName: legacyProvider.name,
          tokensIn: res.tokensIn,
          tokensOut: res.tokensOut,
          costVnd
        };
      }
    } catch (err) {
      console.warn('[AI Presenter] Legacy provider fallback to local deck:', err?.message || err);
    }
  }

  const localDeck = finishPresentation(null);
  return {
    presentation: localDeck,
    reply: localDeck.summary,
    engine: 'local',
    engineMode: 'local',
    modelUsed: 'QLDA Local Presenter Engine',
    providerId: null,
    providerName: 'QLDA Local Engine',
    tokensIn: 0,
    tokensOut: 0,
    costVnd: 0
  };
}
